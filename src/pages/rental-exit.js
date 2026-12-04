import { balanceAt, loanPayment } from "../lib/finance.js";
import { netInvestmentIncomeTax } from "../lib/capital-gains.js";
import { irr } from "../lib/irr.js";
import { money, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "rental-exit",
  navTitle: "Rental sale & recapture",
  title: "Rental Property Exit: Sale, Recapture & Return",
  category: "home",
  icon: "home",
  blurb: "What you keep after selling a rental, including depreciation recapture.",
  lede: "A rental's sale price is not the money you keep. Selling costs, the mortgage payoff, depreciation recapture and capital gains tax all come out first. This page walks from the sale price to the after-tax proceeds and the annualized return on the cash you put in.",

  fields: [
    {
      key: "purchasePrice",
      label: "Purchase price",
      type: "money",
      value: 400000,
      min: 0,
      step: 5000,
      group: "The property",
      slider: { min: 100000, max: 1500000, step: 5000 },
    },
    {
      key: "purchaseCosts",
      label: "Purchase closing costs",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      group: "The property",
    },
    {
      key: "downPayment",
      label: "Down payment",
      type: "money",
      value: 80000,
      min: 0,
      step: 1000,
      group: "The property",
    },
    {
      key: "mortgageBalance",
      label: "Mortgage balance today",
      type: "money",
      value: 280000,
      min: 0,
      step: 1000,
      hint: "The payoff quote, not the original loan amount.",
      group: "The property",
    },
    {
      key: "mortgageRate",
      label: "Mortgage rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 20,
      step: 0.1,
      group: "The property",
    },
    {
      key: "originalTerm",
      label: "Original loan term",
      type: "number",
      value: 30,
      min: 1,
      max: 40,
      suffix: "yrs",
      group: "The property",
    },
    {
      key: "yearsHeld",
      label: "Years held",
      type: "number",
      value: 7,
      min: 0,
      max: 40,
      suffix: "yrs",
      group: "The sale",
      slider: { min: 1, max: 30, step: 1 },
    },
    {
      key: "appreciation",
      label: "Annual appreciation",
      type: "percent",
      value: 3.5,
      min: -10,
      max: 15,
      step: 0.1,
      group: "The sale",
    },
    {
      key: "sellingCostPct",
      label: "Selling costs",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Commissions, title, transfer taxes and seller concessions.",
      group: "The sale",
    },
    {
      key: "monthlyRent",
      label: "Monthly rent",
      type: "money",
      value: 2800,
      min: 0,
      step: 50,
      group: "Operating",
    },
    {
      key: "vacancy",
      label: "Vacancy allowance",
      type: "percent",
      value: 5,
      min: 0,
      max: 30,
      step: 0.5,
      group: "Operating",
    },
    {
      key: "operatingExpenses",
      label: "Annual operating expenses",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      hint: "Taxes, insurance, repairs, management and utilities you pay.",
      group: "Operating",
    },
    {
      key: "depreciationTaken",
      label: "Depreciation taken",
      type: "money",
      value: 80000,
      min: 0,
      step: 1000,
      hint: "Cumulative depreciation deductions claimed (or allowed) while you owned it.",
      group: "Taxes",
    },
    {
      key: "ordinaryRate",
      label: "Ordinary tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 1,
      hint: "Used for depreciation recapture, capped at 25% for real property.",
      group: "Taxes",
    },
    {
      key: "ltcgRate",
      label: "Long-term capital gains rate",
      type: "percent",
      value: 15,
      min: 0,
      max: 30,
      step: 1,
      group: "Taxes",
    },
    {
      key: "otherIncome",
      label: "Other taxable income",
      type: "money",
      value: 150000,
      min: 0,
      step: 1000,
      hint: "Used to test the 3.8% net investment income tax.",
      group: "Taxes",
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: [
        { value: "single", label: "Single" },
        { value: "married", label: "Married filing jointly" },
      ],
      group: "Taxes",
    },
  ],

  compute(v) {
    const purchase = positive(v.purchasePrice);
    const purchaseCosts = positive(v.purchaseCosts);
    const down = positive(v.downPayment);
    const mortgageBalance = positive(v.mortgageBalance);
    const mortgageRate = Math.max(0, Math.min(30, Number(v.mortgageRate) || 0));
    const originalTerm = Math.max(1, Math.min(40, Math.round(Number(v.originalTerm) || 30)));
    const yearsHeld = Math.max(1, Math.min(50, Math.round(Number(v.yearsHeld) || 1)));
    const appreciation = Math.max(-20, Math.min(30, Number(v.appreciation) || 0));
    const sellingPct = Math.max(0, Math.min(15, Number(v.sellingCostPct) || 0)) / 100;
    const rent = positive(v.monthlyRent);
    const vacancy = Math.max(0, Math.min(30, Number(v.vacancy) || 0)) / 100;
    const opex = positive(v.operatingExpenses);
    const depreciation = positive(v.depreciationTaken);
    const ordinaryRate = Math.max(0, Math.min(50, Number(v.ordinaryRate) || 0));
    const ltcgRate = Math.max(0, Math.min(30, Number(v.ltcgRate) || 0));
    const otherIncome = positive(v.otherIncome);
    const status = v.filingStatus === "married" ? "married" : "single";

    const originalLoan = Math.max(0, purchase - down);
    const monthlyMortgage = loanPayment(originalLoan, mortgageRate, originalTerm);
    const annualMortgage = monthlyMortgage * 12;

    const salePrice = purchase * Math.pow(1 + appreciation / 100, yearsHeld);
    const sellingCosts = salePrice * sellingPct;
    const netProceeds = salePrice - sellingCosts - mortgageBalance;

    const adjustedBasis = Math.max(0, purchase + purchaseCosts - depreciation);
    const gain = salePrice - sellingCosts - adjustedBasis;
    const recaptureBase = Math.min(depreciation, Math.max(0, gain));
    const recaptureTax = recaptureBase * (Math.min(25, ordinaryRate) / 100);
    const remainingGain = Math.max(0, gain - recaptureBase);
    const capitalGainsTax = remainingGain * (ltcgRate / 100);
    const niit = netInvestmentIncomeTax({
      magi: otherIncome + Math.max(0, gain),
      netInvestmentIncome: Math.max(0, gain),
      status,
    }).tax;
    const totalTax = recaptureTax + capitalGainsTax + niit;
    const afterTaxProceeds = netProceeds - totalTax;

    const annualCashFlow = rent * 12 * (1 - vacancy) - opex - annualMortgage;
    const cumulativeCashFlow = annualCashFlow * yearsHeld;
    const invested = down + purchaseCosts;
    const totalProfit = afterTaxProceeds + cumulativeCashFlow - invested;

    const flows = [-invested];
    for (let year = 1; year <= Math.max(1, yearsHeld); year += 1) {
      flows.push(annualCashFlow + (year === yearsHeld ? afterTaxProceeds : 0));
    }
    const annualized = irr(flows);
    const noi = rent * 12 * (1 - vacancy) - opex;
    const capRate = purchase > 0 ? (noi / purchase) * 100 : 0;
    const cashOnCash = invested > 0 ? (annualCashFlow / invested) * 100 : 0;

    const labels = ["Now"];
    const equitySeries = [purchase - originalLoan];
    const valueSeries = [purchase];
    for (let year = 1; year <= Math.max(1, yearsHeld); year += 1) {
      const value = purchase * Math.pow(1 + appreciation / 100, year);
      // The sale math uses the payoff the user entered. Use that same figure
      // in the sale year so equity and proceeds reconcile; earlier years stay
      // an amortization estimate from the original loan terms.
      const balance =
        year === yearsHeld
          ? mortgageBalance
          : balanceAt(originalLoan, mortgageRate, originalTerm * 12, year * 12);
      labels.push(`Yr ${year}`);
      valueSeries.push(value);
      equitySeries.push(value - balance);
    }

    const rows = [
      { label: "Sale price", value: money(salePrice) },
      { label: "Selling costs", value: money(sellingCosts) },
      { label: "Mortgage payoff", value: money(mortgageBalance) },
      { label: "Net sale proceeds", value: money(netProceeds) },
      { label: "Adjusted basis", value: money(adjustedBasis) },
      { label: "Total gain", value: money(gain) },
      { label: "Depreciation recapture tax", value: money(recaptureTax) },
      { label: "Capital gains tax", value: money(capitalGainsTax) },
      { label: "Net investment income tax", value: money(niit) },
      { label: "Total tax at sale", value: money(totalTax), total: true },
      { label: "After-tax sale proceeds", value: money(afterTaxProceeds), total: true },
      { label: "Annual cash flow while owned", value: money(annualCashFlow) },
      { label: "Cumulative cash flow", value: money(cumulativeCashFlow) },
      { label: "Cash invested at purchase", value: money(invested) },
      { label: "Total profit", value: money(totalProfit), total: true },
      { label: "Annualized return (IRR)", value: annualized === null ? "—" : pct(annualized, 2) },
      { label: "Cap rate", value: pct(capRate, 2) },
      { label: "Cash-on-cash return", value: pct(cashOnCash, 2) },
    ];

    const warnings = [];
    if (gain > 0) {
      warnings.push(
        `The sale produces a ${money(gain)} gain. Depreciation recapture is taxed first (up to 25%), then the rest at long-term capital gains rates. The $250,000/$500,000 home-sale exclusion does not apply to a rental you did not live in.`
      );
    }
    if (salePrice < mortgageBalance + sellingCosts) {
      warnings.push(
        "Selling costs and the mortgage payoff exceed the sale price. You would need to bring cash to closing."
      );
    }
    if (annualCashFlow < 0) {
      warnings.push(
        `The property runs a ${money(Math.abs(annualCashFlow))} annual cash deficit before taxes. The sale return depends on appreciation making up for it.`
      );
    }
    if (niit > 0) {
      warnings.push(
        `The 3.8% net investment income tax adds ${money(niit)} because your other income plus the gain is above the ${status === "married" ? "$250,000" : "$200,000"} threshold.`
      );
    }
    if (yearsHeld < 1) {
      warnings.push("A holding period under one year can turn the gain into short-term capital gain, taxed at ordinary rates.");
    }

    return {
      hero: {
        label: "After-tax proceeds from the sale",
        value: money(afterTaxProceeds),
        note: `${money(salePrice)} sale minus ${money(sellingCosts)} selling costs, ${money(
          mortgageBalance
        )} payoff and ${money(totalTax)} of tax.`,
      },
      kpis: [
        { label: "Total gain", value: money(gain), note: `On a ${money(adjustedBasis)} adjusted basis` },
        { label: "Tax at sale", value: money(totalTax), note: "Recapture + capital gains + NIIT" },
        {
          label: "Annualized return",
          value: annualized === null ? "—" : pct(annualized, 2),
          note: "Cash flows plus the sale",
        },
        { label: "Total profit", value: money(totalProfit), note: `After ${money(invested)} invested` },
      ],
      rows,
      breakdownTitle: "From sale price to profit",
      warnings,
      charts: [
        {
          type: "line",
          title: "Property value and equity",
          subtitle: "Equity is the appreciated value minus the mortgage balance; the sale year uses the payoff you entered.",
          labels,
          fmt: "money",
          series: [
            { name: "Property value", values: valueSeries },
            { name: "Your equity", values: equitySeries, color: "var(--chart-2)", fill: true },
          ],
        },
      ],
      table: {
        title: "Annual cash flow and equity",
        columns: ["Year", "Property value", "Mortgage balance", "Equity", "Cash flow"],
        rows: labels.slice(1).map((label, index) => {
          const year = index + 1;
          const value = valueSeries[year];
          const balance =
            year === yearsHeld
              ? mortgageBalance
              : balanceAt(originalLoan, mortgageRate, originalTerm * 12, year * 12);
          return [label, money(value), money(balance), money(value - balance), money(annualCashFlow)];
        }),
      },
      notes: [
        "The mortgage payoff is entered directly and is used in the sale math. The sale year in the equity chart and table uses the same figure; earlier years are an amortization estimate from the original loan amount, rate and term, so interim balances can differ from your actual loan.",
        "Depreciation recapture is taxed at your ordinary rate up to a 25% cap for real property. The remaining gain is taxed at the long-term capital gains rate you enter, plus the 3.8% net investment income tax where it applies.",
        "The home-sale exclusion ($250,000 single / $500,000 joint) is not available for a pure rental. A former residence may qualify for a reduced exclusion if you meet the ownership and use tests.",
        "Passive activity losses, state income tax, mortgage interest deductibility and property-tax deductions are not modeled. A CPA should review a real sale, especially with suspended losses.",
        "The IRR treats the down payment and purchase costs as the initial investment, adds each year's cash flow, and adds the after-tax sale proceeds in the final year.",
        "Appreciation is assumed to be smooth. Real estate prices can fall, and a forced sale in a downturn can turn a paper gain into a loss.",
      ],
      links: [
        {
          label: "Model the rental while you own it",
          description: "Cap rate, cash-on-cash and the full operating picture.",
          href: "#/rental-property",
        },
        {
          label: "Compare paying off the mortgage vs. investing",
          description: "The same equity can be used in different ways.",
          href: "#/home-equity-decisions",
        },
        {
          label: "Capital gains tax",
          description: "See how the gain stacks on your other income.",
          href: "#/capital-gains",
        },
      ],
    };
  },
};
