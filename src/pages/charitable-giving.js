import { STD_DEDUCTION } from "../lib/finance.js";
import { longTermGainTax, netInvestmentIncomeTax } from "../lib/capital-gains.js";
import { money } from "../lib/format.js";

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married filing jointly" },
  { value: "hoh", label: "Head of household" },
  { value: "mfs", label: "Married filing separately" },
];

export const QCD_LIMIT_2026 = 111000;
const QCD_AGE = 70.5;

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, toNumber(value)));
}

function statusKey(value) {
  return STATUS_OPTIONS.some((option) => option.value === value) ? value : "single";
}

export default {
  id: "charitable-giving",
  navTitle: "Charitable giving",
  title: "Charitable Giving Tax Calculator",
  category: "planning",
  icon: "shield",
  blurb: "Cash, appreciated stock, donor-advised funds and QCDs, compared after tax.",
  lede: "A charitable gift costs less than its face value when it reduces your tax bill. The route matters: cash, appreciated stock, a donor-advised fund that bunches several years of giving, and a qualified charitable distribution from an IRA each produce a different after-tax cost. This page compares them under the 2026 rules.",

  sources: [
    {
      label: "IRS Publication 526: charitable contributions",
      url: "https://www.irs.gov/publications/p526",
    },
    {
      label: "IRS Publication 590-B: IRA distributions and QCDs",
      url: "https://www.irs.gov/publications/p590b",
    },
    {
      label: "IRS: charitable contribution deductions",
      url: "https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contribution-deductions",
    },
  ],

  fields: [
    {
      key: "donation",
      label: "Cash gift this year",
      type: "money",
      value: 10000,
      min: 0,
      step: 250,
      hint: "The amount you would give in cash. Ignored when the appreciated-stock toggle is on.",
      group: "The gift",
      slider: { min: 0, max: 100000, step: 500 },
    },
    {
      key: "appreciated",
      label: "Donate appreciated stock instead",
      type: "toggle",
      value: false,
      hint: "Donating stock held more than one year usually deducts the full market value and avoids the capital gains tax you would owe on a sale.",
      group: "The gift",
    },
    {
      key: "currentValue",
      label: "Stock value if donated",
      type: "money",
      value: 10000,
      min: 0,
      step: 250,
      group: "The gift",
      showWhen: (state) => Boolean(state.appreciated),
    },
    {
      key: "costBasis",
      label: "Stock cost basis",
      type: "money",
      value: 4000,
      min: 0,
      step: 250,
      hint: "What you paid for the shares, including reinvested dividends.",
      group: "The gift",
      showWhen: (state) => Boolean(state.appreciated),
    },
    {
      key: "years",
      label: "Years of giving to bunch",
      type: "number",
      value: 2,
      min: 1,
      max: 5,
      step: 1,
      suffix: "yrs",
      hint: "A donor-advised fund lets you deduct several years of gifts in one tax year, then grant the money out over time.",
      group: "The gift",
    },
    {
      key: "agi",
      label: "Adjusted gross income (AGI)",
      type: "money",
      value: 200000,
      min: 0,
      step: 1000,
      hint: "Charitable deductions are limited to a share of AGI, and the 2026 0.5% floor is also based on AGI.",
      group: "Your tax picture",
      slider: { min: 0, max: 1000000, step: 5000 },
    },
    {
      key: "status",
      label: "Filing status",
      type: "select",
      value: "married",
      cast: "string",
      options: STATUS_OPTIONS,
      group: "Your tax picture",
    },
    {
      key: "marginalRate",
      label: "Marginal federal tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 1,
      hint: "The rate on the last dollar of income. The deduction is worth the most when it offsets income in this bracket.",
      group: "Your tax picture",
    },
    {
      key: "otherItemized",
      label: "Other itemized deductions",
      type: "money",
      value: 30000,
      min: 0,
      step: 500,
      hint: "Mortgage interest, the SALT deduction and other Schedule A items, excluding charitable gifts.",
      group: "Your tax picture",
    },
    {
      key: "applyFloor",
      label: "Apply the 2026 0.5% AGI charitable floor",
      type: "toggle",
      value: true,
      hint: "The 2026 law disallows the first 0.5% of AGI of itemized charitable contributions. Turn this off to see the pre-2026 comparison.",
      group: "Your tax picture",
    },
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 72,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "A qualified charitable distribution from an IRA is available from age 70½.",
      group: "Your tax picture",
    },
  ],

  compute(v) {
    const status = statusKey(v.status);
    const agi = nonNegative(v.agi);
    const marginalRate = clamp(v.marginalRate, 0, 60) / 100;
    const standardDeduction = STD_DEDUCTION[status];
    const otherItemized = nonNegative(v.otherItemized);
    const years = Math.max(1, Math.min(5, Math.round(toNumber(v.years) || 1)));
    const age = clamp(v.age, 18, 100);
    const appreciated = Boolean(v.appreciated);
    const stockValue = nonNegative(v.currentValue);
    const costBasis = Math.min(stockValue, nonNegative(v.costBasis));
    const cashGift = nonNegative(v.donation);
    const applyFloor = Boolean(v.applyFloor);
    const floor = applyFloor ? agi * 0.005 : 0;
    const cashLimit = agi * 0.6;
    const stockLimit = agi * 0.3;

    function allowedCharitable(amount, isStock) {
      const limit = isStock ? stockLimit : cashLimit;
      const afterFloor = Math.max(0, amount - floor);
      return Math.min(afterFloor, limit);
    }

    // The value of the gift is the extra deduction it creates, not the whole
    // gap over the standard deduction: other itemized deductions may already
    // clear the standard deduction without any charitable gift.
    const baselineDeduction = Math.max(standardDeduction, otherItemized);
    function savingsFor(itemized) {
      return Math.max(0, Math.max(standardDeduction, itemized) - baselineDeduction) * marginalRate;
    }

    const cashDeduction = allowedCharitable(cashGift, false);
    const cashItemized = cashDeduction + otherItemized;
    const cashSavings = savingsFor(cashItemized);
    const cashCost = Math.max(0, cashGift - cashSavings);

    const stockDeduction = allowedCharitable(stockValue, true);
    const stockItemized = stockDeduction + otherItemized;
    const stockSavings = savingsFor(stockItemized);
    const gain = Math.max(0, stockValue - costBasis);
    const gainTaxIfSold =
      gain > 0
        ? longTermGainTax({
            ordinaryTaxable: Math.max(0, agi - standardDeduction),
            longTermGain: gain,
            status,
          }).tax +
          netInvestmentIncomeTax({
            magi: Math.max(0, agi - standardDeduction) + gain,
            netInvestmentIncome: gain,
            status,
          }).tax
        : 0;
    const capitalGainsAvoided = appreciated ? gainTaxIfSold : 0;
    const stockCost = Math.max(0, stockValue - stockSavings - capitalGainsAvoided);

    const bunchAmount = cashGift * years;
    const bunchDeduction = allowedCharitable(bunchAmount, false);
    const bunchItemized = bunchDeduction + otherItemized;
    const bunchSavings = savingsFor(bunchItemized);
    const bunchCostPerYear = Math.max(0, (bunchAmount - bunchSavings) / years);

    const annualItemizedEach = allowedCharitable(cashGift, false) + otherItemized;
    const annualSavingsEach = savingsFor(annualItemizedEach);
    const annualTotalSavings = annualSavingsEach * years;
    const bunchAdvantage = bunchSavings - annualTotalSavings;

    const qcdEligible = age >= QCD_AGE;
    const qcdAmount = qcdEligible ? Math.min(cashGift, QCD_LIMIT_2026) : 0;
    const hasGift = cashGift > 0 || (appreciated && stockValue > 0);
    const qcdSaving = qcdAmount * marginalRate;
    const qcdCost = Math.max(0, qcdAmount - qcdSaving);

    const cashCostPerDollar = cashGift > 0 ? cashCost / cashGift : 0;
    const stockCostPerDollar = stockValue > 0 ? stockCost / stockValue : 0;
    const bunchCostPerDollar = bunchAmount > 0 ? (bunchAmount - bunchSavings) / bunchAmount : 0;
    const qcdCostPerDollar = qcdAmount > 0 ? qcdCost / qcdAmount : 0;

    const routes = [
      {
        id: "cash",
        name: "Cash gift",
        cost: cashCost,
        costPerDollar: cashCostPerDollar,
        savings: cashSavings,
        capitalGainsAvoided: 0,
        deduction: cashDeduction,
        itemized: cashItemized,
      },
      {
        id: "stock",
        name: "Appreciated stock",
        cost: stockCost,
        costPerDollar: stockCostPerDollar,
        savings: stockSavings,
        capitalGainsAvoided,
        deduction: stockDeduction,
        itemized: stockItemized,
      },
      {
        id: "bunch",
        name: `Donor-advised fund (${years} years)`,
        cost: bunchCostPerYear,
        costPerDollar: bunchCostPerDollar,
        savings: bunchSavings / years,
        capitalGainsAvoided: 0,
        deduction: bunchDeduction / years,
        itemized: bunchItemized,
      },
    ];
    if (qcdEligible && qcdAmount > 0) {
      routes.push({
        id: "qcd",
        name: "Qualified charitable distribution",
        cost: qcdCost,
        costPerDollar: qcdCostPerDollar,
        savings: qcdSaving,
        capitalGainsAvoided: 0,
        deduction: 0,
        itemized: 0,
      });
    }
    const best = routes.reduce((winner, route) =>
      route.costPerDollar < winner.costPerDollar ? route : winner
    );
    const bestCents = (best.costPerDollar * 100).toFixed(1);

    const warnings = [];
    if (applyFloor && cashGift > 0) {
      warnings.push(
        `The 0.5% AGI floor disallows the first ${money(floor)} of charitable contributions. The deduction uses only the amount above that floor, up to the AGI limit.`
      );
    }
    if (cashGift > cashLimit) {
      warnings.push(
        `A cash gift above ${money(cashLimit)} (60% of AGI) is limited this year. The excess can generally be carried forward for up to five years.`
      );
    }
    if (appreciated && stockValue > stockLimit) {
      warnings.push(
        `A gift of appreciated stock above ${money(stockLimit)} (30% of AGI) is limited this year. The excess can generally be carried forward, subject to the same limits.`
      );
    }
    if (cashGift > 0 && cashItemized <= standardDeduction) {
      warnings.push(
        `With ${money(cashItemized)} of itemized deductions, the ${money(
          standardDeduction
        )} standard deduction is still larger. A cash gift produces no current income-tax saving unless other deductions push you over the standard deduction.`
      );
    }
    if (cashGift <= 0 && (!appreciated || stockValue <= 0)) {
      warnings.push("Enter a cash gift or an appreciated stock gift to compare the routes.");
    }
    if (appreciated && gain <= 0) {
      warnings.push(
        "The stock's value is at or below its cost basis, so there is no built-in capital gain to avoid. Selling it first and donating the cash may be simpler."
      );
    }
    if (qcdEligible) {
      warnings.push(
        `At age ${age}, a QCD of up to ${money(
          QCD_LIMIT_2026
        )} can go directly from an IRA to charity. It is excluded from income, counts toward an RMD, and does not require itemizing.`
      );
    }
    if (bunchAdvantage > 0) {
      warnings.push(
        `Bunching ${years} years of gifts through a donor-advised fund produces about ${money(
          bunchAdvantage
        )} more tax saving than giving the same total year by year, because only one year clears the standard deduction.`
      );
    }
    if (otherItemized > standardDeduction) {
      warnings.push(
        "Other itemized deductions already exceed the standard deduction, so the charitable gift is fully marginal and bunching adds less value than it would for someone below the standard deduction."
      );
    }
    if (appreciated && stockValue > 0 && gain > 0) {
      warnings.push(
        `Donating the stock avoids ${money(
          gainTaxIfSold
        )} of capital gains tax that a sale would trigger. The charity can sell the shares without tax; you should not claim a deduction for the same shares if you already sold them.`
      );
    }

    const tableRows = [
      [
        "Cash gift",
        money(cashDeduction),
        money(cashSavings),
        "—",
        money(cashCost),
        `${(cashCostPerDollar * 100).toFixed(1)}¢`,
      ],
      [
        "Appreciated stock",
        money(stockDeduction),
        money(stockSavings),
        money(capitalGainsAvoided),
        money(stockCost),
        `${(stockCostPerDollar * 100).toFixed(1)}¢`,
      ],
      [
        `Bunch ${years} years (per year)`,
        money(bunchDeduction / years),
        money(bunchSavings / years),
        "—",
        money(bunchCostPerYear),
        `${(bunchCostPerDollar * 100).toFixed(1)}¢`,
      ],
    ];
    if (qcdEligible) {
      tableRows.push([
        "QCD from IRA",
        "Not a deduction",
        money(qcdSaving),
        "—",
        money(qcdCost),
        `${(qcdCostPerDollar * 100).toFixed(1)}¢`,
      ]);
    } else {
      tableRows.push(["QCD from IRA", "Not eligible", "—", "—", "—", "—"]);
    }

    return {
      hero: {
        label: hasGift ? "Lowest after-tax cost per $1 given" : "Enter a gift to compare",
        value: hasGift ? `${bestCents}¢ per $1` : "—",
        note: hasGift
          ? `${best.name} is the most tax-efficient route with these inputs, after the deduction, the standard-deduction trade-off and any capital gains tax avoided.`
          : "Set a cash gift or turn on appreciated stock to see the after-tax cost of each route.",
      },
      kpis: [
        {
          label: "Income tax saved",
          value: money(best.savings),
          note: best.name,
        },
        {
          label: "Capital gains tax avoided",
          value: money(capitalGainsAvoided),
          note: appreciated ? "By donating the stock instead of selling it" : "Turn on stock gifting to compare",
        },
        {
          label: "After-tax cost",
          value: money(best.cost),
          note: "The amount the gift really costs you",
        },
        {
          label: "Charitable deduction",
          value: best.id === "qcd" ? "Not a deduction" : money(best.deduction),
          note:
            best.id === "qcd"
              ? "A QCD is excluded from income; the 0.5% AGI floor does not apply"
              : applyFloor
                ? `After the ${money(floor)} 0.5% AGI floor`
                : "Pre-2026 floor comparison",
        },
      ],
      rows: [
        { label: "Adjusted gross income", value: money(agi) },
        { label: "Standard deduction", value: money(standardDeduction) },
        { label: "0.5% AGI charitable floor", value: money(floor) },
        { label: "Cash gift", value: money(cashGift) },
        { label: "Cash deduction allowed", value: money(cashDeduction) },
        { label: "Other itemized deductions", value: money(otherItemized) },
        { label: "Itemized total with the cash gift", value: money(cashItemized) },
        { label: "Cash income-tax saving", value: money(cashSavings) },
        { label: "Cash after-tax cost", value: money(cashCost) },
        {
          label: "Appreciated stock deduction",
          value: appreciated ? money(stockDeduction) : "—",
        },
        {
          label: "Built-in capital gain",
          value: appreciated ? money(gain) : "—",
        },
        {
          label: "Capital gains tax avoided",
          value: appreciated ? money(capitalGainsAvoided) : "—",
        },
        {
          label: "Stock after-tax cost",
          value: appreciated ? money(stockCost) : "—",
        },
        { label: `Bunch ${years} years of gifts`, value: money(bunchAmount) },
        { label: "Bunch-year deduction", value: money(bunchDeduction) },
        { label: "Bunch-year tax saving", value: money(bunchSavings) },
        { label: "Bunching advantage vs. annual", value: money(bunchAdvantage) },
        {
          label: "QCD eligible",
          value: qcdEligible ? "Yes" : "Age 70½ or older",
        },
        { label: "QCD amount", value: qcdEligible ? money(qcdAmount) : "—" },
        { label: "QCD income-tax saving", value: qcdEligible ? money(qcdSaving) : "—" },
        { label: "QCD after-tax cost", value: qcdEligible ? money(qcdCost) : "—" },
      ],
      breakdownTitle: "What each route costs",
      warnings,
      charts: [
        {
          type: "bar",
          title: "After-tax cost of the same gift",
          subtitle: "Lower is better. The QCD is shown only when the age test is met.",
          labels: ["Cash", "Stock", "Bunch / yr", qcdEligible ? "QCD" : "QCD (n/a)"],
          fmt: "money",
          series: [
            {
              name: "After-tax cost",
              values: [
                cashCost,
                stockCost,
                bunchCostPerYear,
                qcdEligible ? qcdCost : cashGift,
              ],
            },
          ],
        },
      ],
      table: {
        title: "Strategy comparison",
        columns: [
          "Strategy",
          "Deduction",
          "Income tax saved",
          "Capital gains avoided",
          "After-tax cost",
          "Cost per $1",
        ],
        rows: tableRows,
      },
      notes: [
        "The 2026 standard deduction is $16,100 for single filers, $32,200 for married filing jointly, $24,150 for head of household and $16,100 for married filing separately. A charitable gift only produces an income-tax saving when total itemized deductions exceed that amount.",
        "The 2026 law adds a 0.5%-of-AGI floor to itemized charitable deductions. This page applies it to cash, stock and donor-advised fund gifts; turn the toggle off to see the pre-2026 comparison. The temporary non-itemizer charitable deduction is not modeled.",
        "Cash gifts to public charities are generally deductible up to 60% of AGI; appreciated long-term stock is generally deductible at fair market value up to 30% of AGI. Excess amounts can usually be carried forward for up to five years. Private foundations and other donees have lower limits.",
        "Donating appreciated stock held more than one year usually lets you deduct the full market value and avoid the capital gains tax a sale would trigger. Stock held one year or less generally produces a deduction limited to cost basis.",
        "A donor-advised fund lets you take the deduction in a high-income year and recommend grants over time. The comparison assumes the same total is given either way and that AGI stays constant; it ignores DAF administration fees and investment growth inside the fund.",
        "A qualified charitable distribution must go directly from an IRA to an eligible charity, requires age 70½ or older, and is capped at $111,000 per person in 2026. It is excluded from income rather than deducted, can count toward an RMD, and is not available from an ongoing SEP or SIMPLE IRA. The QCD saving shown here applies your marginal rate; if you have little taxable income, the actual benefit is smaller.",
        "The model uses one marginal federal rate. It ignores state income tax, the Pease-style limitation (not in effect for 2026), the alternative minimum tax, phase-outs of other deductions and the interaction between the charitable deduction and the SALT cap. It is a planning estimate, not a tax return.",
        "Keep the written acknowledgment from each charity and use Form 8283 for noncash gifts over $500; a qualified appraisal is generally required for noncash gifts over $5,000. The deduction is only as good as the substantiation.",
      ],
      links: [
        {
          label: "Itemized vs. standard deduction",
          description: "See whether your other deductions already clear the standard deduction.",
          href: "#/itemized-deductions",
        },
        {
          label: "Capital gains tax",
          description: "Estimate the tax a sale would trigger before you decide to donate stock.",
          href: "#/capital-gains",
        },
        {
          label: "Tax credits",
          description: "Compare deductions with credits, which reduce tax dollar for dollar.",
          href: "#/tax-credits",
        },
        {
          label: "Estate and gift tax",
          description: "Coordinate lifetime giving with the estate tax exemption.",
          href: "#/estate-tax",
        },
      ],
    };
  },
};
