import { rmdStartAge } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

const ORDER = {
  "taxable-first": ["taxable", "deferred", "roth"],
  "deferred-first": ["deferred", "taxable", "roth"],
  "roth-first": ["roth", "taxable", "deferred"],
};

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function realReturn(nominalPct, inflationPct) {
  return (1 + nominalPct / 100) / (1 + inflationPct / 100) - 1;
}

function totalOf(balances) {
  return balances.taxable + balances.deferred + balances.roth;
}

/**
 * Withdraw enough gross dollars to deliver an after-tax spending need.
 * Taxable and Roth withdrawals are treated as tax-free; deferred withdrawals
 * carry the entered flat tax rate. This is a planning approximation, not a
 * progressive tax return.
 */
function withdrawForNeed(need, balances, order, taxRate) {
  const target = Math.max(0, need);
  const rate = clamp(taxRate, 0, 0.6);
  const result = {
    taxable: 0,
    deferred: 0,
    roth: 0,
    withdrawn: 0,
    tax: 0,
    shortfall: 0,
  };

  if (target <= 0) return result;

  if (order === "proportional") {
    const netCapacity =
      balances.taxable + balances.roth + balances.deferred * (1 - rate);
    const fraction = netCapacity > 0 ? Math.min(1, target / netCapacity) : 0;
    result.taxable = balances.taxable * fraction;
    result.roth = balances.roth * fraction;
    result.deferred = balances.deferred * fraction;
    result.tax = result.deferred * rate;
    result.withdrawn = result.taxable + result.deferred + result.roth;
    result.shortfall = Math.max(0, target - (result.withdrawn - result.tax));
    balances.taxable -= result.taxable;
    balances.deferred -= result.deferred;
    balances.roth -= result.roth;
    return result;
  }

  let remaining = target;
  for (const source of ORDER[order] || ORDER["taxable-first"]) {
    if (remaining <= 0) break;
    const balance = Math.max(0, balances[source]);
    if (balance <= 0) continue;

    if (source === "deferred") {
      const grossNeeded = remaining / (1 - rate);
      const gross = Math.min(balance, grossNeeded);
      const net = gross * (1 - rate);
      balances.deferred -= gross;
      result.deferred += gross;
      result.tax += gross * rate;
      result.withdrawn += gross;
      remaining = Math.max(0, remaining - net);
    } else {
      const gross = Math.min(balance, remaining);
      balances[source] -= gross;
      result[source] += gross;
      result.withdrawn += gross;
      remaining = Math.max(0, remaining - gross);
    }
  }

  result.shortfall = remaining;
  return result;
}

export default {
  id: "retirement-income",
  navTitle: "Retirement income",
  title: "Retirement Income & Withdrawal Sequencing",
  category: "planning",
  icon: "withdraw",
  blurb: "Retirement age, income gap, Roth conversions and which account to spend first.",
  lede: "A retirement plan is not only a balance; it is a sequence of withdrawals from taxable, tax-deferred and Roth accounts. This model projects the accounts to retirement, fills an after-tax spending target from the accounts in your chosen order, and shows how a Roth conversion ladder changes the mix and the tax bill.",

  sources: [
    {
      label: "IRS required minimum distribution rules",
      url: "https://www.irs.gov/retirement-plans/retirement-plan-and-ira-required-minimum-distributions-faqs",
    },
  ],

  fields: [
    {
      key: "currentAge",
      label: "Current age",
      type: "number",
      value: 45,
      min: 18,
      max: 90,
      step: 1,
      suffix: "yrs",
      group: "You",
    },
    {
      key: "retirementAge",
      label: "Retirement age",
      type: "number",
      value: 65,
      min: 18,
      max: 95,
      step: 1,
      suffix: "yrs",
      group: "You",
    },
    {
      key: "lifeExpectancy",
      label: "Plan through age",
      type: "number",
      value: 90,
      min: 40,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "A planning horizon, not a prediction. The model stops at this age.",
      group: "You",
    },
    {
      key: "taxableBalance",
      label: "Taxable brokerage balance",
      type: "money",
      value: 150000,
      min: 0,
      step: 5000,
      hint: "Money not in a retirement account. Withdrawals are treated as tax-free here.",
      group: "Today's accounts",
      slider: { min: 0, max: 2000000, step: 5000 },
    },
    {
      key: "deferredBalance",
      label: "Traditional 401(k) / IRA balance",
      type: "money",
      value: 500000,
      min: 0,
      step: 5000,
      hint: "Pre-tax money. Withdrawals and conversions are taxed at the rate below.",
      group: "Today's accounts",
      slider: { min: 0, max: 5000000, step: 5000 },
    },
    {
      key: "rothBalance",
      label: "Roth balance",
      type: "money",
      value: 100000,
      min: 0,
      step: 5000,
      hint: "After-tax money. Qualified withdrawals are treated as tax-free.",
      group: "Today's accounts",
      slider: { min: 0, max: 2000000, step: 5000 },
    },
    {
      key: "annualContribution",
      label: "Annual retirement contribution",
      type: "money",
      value: 20000,
      min: 0,
      step: 1000,
      hint: "Total across the accounts, in today's dollars. Contributions stop at retirement.",
      group: "Saving",
      slider: { min: 0, max: 100000, step: 1000 },
    },
    {
      key: "contributionType",
      label: "New contributions go to",
      type: "select",
      value: "traditional",
      cast: "string",
      options: [
        { value: "traditional", label: "Traditional (pre-tax)" },
        { value: "roth", label: "Roth (after-tax)" },
        { value: "mixed", label: "Half traditional, half Roth" },
      ],
      group: "Saving",
    },
    {
      key: "preReturn",
      label: "Return before retirement",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Nominal annual return, before inflation and fees.",
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "retirementReturn",
      label: "Return in retirement",
      type: "percent",
      value: 4,
      min: 0,
      max: 12,
      step: 0.1,
      hint: "Usually lower and more conservative than the accumulation return.",
      group: "Assumptions",
      slider: { min: 0, max: 10, step: 0.1 },
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Used to convert nominal returns to real returns. Spending is shown in today's dollars.",
      group: "Assumptions",
    },
    {
      key: "desiredSpending",
      label: "Desired annual spending",
      type: "money",
      value: 80000,
      min: 0,
      step: 1000,
      hint: "After-tax spending target in today's dollars, including travel and healthcare.",
      group: "Retirement income",
      slider: { min: 20000, max: 300000, step: 1000 },
    },
    {
      key: "socialSecurity",
      label: "Social Security",
      type: "money",
      value: 30000,
      min: 0,
      step: 1000,
      hint: "Annual benefit in today's dollars, before any tax on the benefit.",
      group: "Retirement income",
    },
    {
      key: "pension",
      label: "Pension",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Annual pension in today's dollars.",
      group: "Retirement income",
    },
    {
      key: "otherIncome",
      label: "Other guaranteed income",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Annuity, rental income or part-time work you want to count.",
      group: "Retirement income",
    },
    {
      key: "retirementTaxRate",
      label: "Tax rate on traditional withdrawals",
      type: "percent",
      value: 22,
      min: 0,
      max: 60,
      step: 1,
      hint: "A flat effective rate for planning. Real withdrawals are taxed progressively.",
      group: "Taxes",
    },
    {
      key: "conversionTaxRate",
      label: "Tax rate on Roth conversions",
      type: "percent",
      value: 22,
      min: 0,
      max: 60,
      step: 1,
      hint: "Paid from the taxable account when it has enough money.",
      group: "Taxes",
    },
    {
      key: "annualRothConversion",
      label: "Annual Roth conversion",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Converted from traditional to Roth each retirement year until RMD age. Set to $0 to skip.",
      group: "Roth conversion ladder",
    },
    {
      key: "withdrawalOrder",
      label: "Withdrawal order",
      type: "select",
      value: "taxable-first",
      cast: "string",
      options: [
        { value: "taxable-first", label: "Taxable first, then traditional, Roth last" },
        { value: "deferred-first", label: "Traditional first, then taxable, Roth last" },
        { value: "roth-first", label: "Roth first, then taxable, traditional" },
        { value: "proportional", label: "Proportional across all accounts" },
      ],
      hint: "Taxable-first is the common “Roth last” strategy: spend taxable money, then pre-tax money, and preserve Roth for later.",
      group: "Withdrawal order",
    },
  ],

  compute(v) {
    const currentAge = Math.round(clamp(toNumber(v.currentAge), 18, 90));
    const retirementAge = Math.round(clamp(toNumber(v.retirementAge), 18, 95));
    const lifeExpectancy = Math.round(clamp(toNumber(v.lifeExpectancy), 40, 100));
    const inflation = clamp(toNumber(v.inflation), 0, 10);
    const preReturn = realReturn(clamp(toNumber(v.preReturn), 0, 20), inflation);
    const retireReturn = realReturn(
      clamp(toNumber(v.retirementReturn), 0, 20),
      inflation
    );
    const desiredSpending = Math.max(0, toNumber(v.desiredSpending));
    const socialSecurity = Math.max(0, toNumber(v.socialSecurity));
    const pension = Math.max(0, toNumber(v.pension));
    const otherIncome = Math.max(0, toNumber(v.otherIncome));
    const guaranteedIncome = socialSecurity + pension + otherIncome;
    const retirementTaxRate = clamp(toNumber(v.retirementTaxRate), 0, 60) / 100;
    const conversionTaxRate = clamp(toNumber(v.conversionTaxRate), 0, 60) / 100;
    const annualContribution = Math.max(0, toNumber(v.annualContribution));
    const contributionType = String(v.contributionType || "traditional");
    const annualRothConversion = Math.max(0, toNumber(v.annualRothConversion));
    const withdrawalOrder = String(v.withdrawalOrder || "taxable-first");

    let balances = {
      taxable: Math.max(0, toNumber(v.taxableBalance)),
      deferred: Math.max(0, toNumber(v.deferredBalance)),
      roth: Math.max(0, toNumber(v.rothBalance)),
    };
    const startingBalances = { ...balances };
    // A retirement age before today is treated as retiring immediately; this
    // keeps the age labels monotonic while the warning explains the input.
    const effectiveRetirementAge = Math.max(currentAge, retirementAge);
    const workingYears = Math.max(0, effectiveRetirementAge - currentAge);
    const retirementYears = Math.max(0, lifeExpectancy - effectiveRetirementAge);
    const rmdAge = rmdStartAge(2026 - currentAge);

    const points = [
      {
        age: currentAge,
        label: `Age ${currentAge}`,
        ...balances,
        total: totalOf(balances),
      },
    ];
    let contributions = 0;
    let conversionTotal = 0;
    let conversionTaxTotal = 0;

    for (let year = 0; year < workingYears; year += 1) {
      balances.taxable *= 1 + preReturn;
      balances.deferred *= 1 + preReturn;
      balances.roth *= 1 + preReturn;
      if (contributionType === "roth") {
        balances.roth += annualContribution;
      } else if (contributionType === "mixed") {
        balances.deferred += annualContribution / 2;
        balances.roth += annualContribution / 2;
      } else {
        balances.deferred += annualContribution;
      }
      contributions += annualContribution;
      points.push({
        age: currentAge + year + 1,
        label: `Age ${currentAge + year + 1}`,
        ...balances,
        total: totalOf(balances),
      });
    }

    const portfolioAtRetirement = totalOf(balances);
    const firstYearNeed = Math.max(0, desiredSpending - guaranteedIncome);
    const fourPercentIncome = portfolioAtRetirement * 0.04;
    const sustainableIncome = guaranteedIncome + fourPercentIncome;
    const incomeGap = Math.max(0, desiredSpending - sustainableIncome);

    const rows = [];
    let totalWithdrawals = 0;
    let totalTaxes = conversionTaxTotal;
    let depletedAge = null;
    let firstYearWithdrawal = 0;

    for (let year = 0; year < retirementYears; year += 1) {
      const age = effectiveRetirementAge + year;
      const spending = desiredSpending;
      const need = Math.max(0, spending - guaranteedIncome);
      const start = totalOf(balances);

      let conversion = 0;
      let conversionTax = 0;
      if (
        annualRothConversion > 0 &&
        age < rmdAge &&
        balances.deferred > 0 &&
        balances.taxable > 0
      ) {
        conversion = Math.min(annualRothConversion, balances.deferred);
        const affordableTax =
          conversionTaxRate > 0 ? balances.taxable / conversionTaxRate : Infinity;
        conversion = Math.min(conversion, affordableTax);
        conversionTax = conversion * conversionTaxRate;
        balances.deferred -= conversion;
        balances.roth += conversion;
        balances.taxable -= conversionTax;
        conversionTotal += conversion;
        conversionTaxTotal += conversionTax;
        totalTaxes += conversionTax;
      }

      const withdrawal = withdrawForNeed(
        need,
        balances,
        withdrawalOrder,
        retirementTaxRate
      );
      if (year === 0) firstYearWithdrawal = withdrawal.withdrawn;
      totalWithdrawals += withdrawal.withdrawn;
      totalTaxes += withdrawal.tax;

      const afterWithdrawal = totalOf(balances);
      const shortfall = withdrawal.shortfall > 0.01;
      if (shortfall && depletedAge === null) depletedAge = age;

      if (!shortfall) {
        balances = {
          taxable: balances.taxable * (1 + retireReturn),
          deferred: balances.deferred * (1 + retireReturn),
          roth: balances.roth * (1 + retireReturn),
        };
      }

      const end = totalOf(balances);
      rows.push({
        age,
        spending,
        guaranteed: guaranteedIncome,
        need,
        withdrawal: withdrawal.withdrawn,
        tax: withdrawal.tax + conversionTax,
        conversion,
        conversionTax,
        taxable: balances.taxable,
        deferred: balances.deferred,
        roth: balances.roth,
        end,
        shortfall,
      });
      points.push({
        age,
        label: `Age ${age}`,
        ...balances,
        total: end,
      });

      if (shortfall) break;
    }

    const last = rows.at(-1);
    const endingBalance = last ? last.end : portfolioAtRetirement;
    const chartTaxable = points.map((point) => point.taxable);
    const chartDeferred = points.map((point) => point.deferred);
    const chartRoth = points.map((point) => point.roth);

    const warnings = [];
    if (retirementAge <= currentAge) {
      warnings.push(
        "Retirement age is at or before your current age. The projection starts retirement immediately and there is no time for new contributions."
      );
    }
    if (lifeExpectancy <= retirementAge) {
      warnings.push(
        "The planning horizon ends at or before retirement, so there are no retirement years to model. Set a later plan-through age."
      );
    }
    if (desiredSpending <= 0) {
      warnings.push("Add a spending target to see how long the portfolio lasts.");
    }
    if (guaranteedIncome > desiredSpending && desiredSpending > 0) {
      warnings.push(
        "Guaranteed income covers the entered spending target, so the portfolio is not needed for the basic plan. It may still be needed for taxes, healthcare or later care."
      );
    }
    if (annualRothConversion > 0 && balances.taxable <= 0) {
      warnings.push(
        "The Roth conversion ladder needs taxable money to pay the conversion tax. With no taxable balance left, conversions stop."
      );
    }
    if (annualRothConversion > 0 && retirementAge >= rmdAge) {
      warnings.push(
        `The Roth conversion window used here ends at RMD age ${rmdAge}. Because retirement starts at ${retirementAge}, the conversion ladder has no years left to run; start it earlier or enter a lower retirement age.`
      );
    }
    if (annualRothConversion > 0 && retirementTaxRate > 0) {
      warnings.push(
        "Roth conversions add taxable income in the conversion year. A flat conversion tax rate is used here; a real ladder has to fit inside brackets, IRMAA and other phase-outs."
      );
    }
    if (depletedAge !== null) {
      warnings.push(
        `The portfolio cannot cover the full spending target at age ${depletedAge}. Social Security, a pension or a lower spending target would extend it.`
      );
    }
    if (retirementYears > 0 && firstYearWithdrawal / Math.max(1, portfolioAtRetirement) > 0.05) {
      warnings.push(
        "The first-year withdrawal is above 5% of the portfolio. That is a high starting rate for a multi-decade retirement."
      );
    }

    return {
      hero: depletedAge !== null
        ? {
            label: "Portfolio falls short at",
            value: `Age ${depletedAge}`,
            note: `The plan targets ${money(desiredSpending)} a year after tax in today's dollars, with ${money(guaranteedIncome)} of guaranteed income.`,
          }
        : {
            label: `Balance at age ${lifeExpectancy}`,
            value: money(endingBalance),
            note: `After ${retirementYears} retirement years, ${money(totalWithdrawals)} of gross withdrawals and ${money(totalTaxes)} of modeled taxes.`,
          },
      kpis: [
        {
          label: "Portfolio at retirement",
          value: money(portfolioAtRetirement),
          note: `At age ${effectiveRetirementAge}, in today's dollars`,
        },
        {
          label: "Income gap",
          value: money(incomeGap),
          note: `${money(desiredSpending)} spending − ${money(sustainableIncome)} sustainable income`,
        },
        {
          label: "First-year withdrawal",
          value: money(firstYearWithdrawal),
          note: `${pct(
            portfolioAtRetirement > 0
              ? (firstYearWithdrawal / portfolioAtRetirement) * 100
              : 0,
            1
          )} of the portfolio`,
        },
        {
          label: "Roth conversions",
          value: money(conversionTotal),
          note: `${money(conversionTaxTotal)} conversion tax paid`,
        },
      ],
      rows: [
        { label: "Current age", value: String(currentAge) },
        { label: "Years to retirement", value: `${workingYears}` },
        { label: "Portfolio today", value: money(totalOf(startingBalances)) },
        { label: "New contributions", value: money(contributions) },
        { label: "Portfolio at retirement", value: money(portfolioAtRetirement), total: true },
        { label: "Desired spending", value: money(desiredSpending) },
        { label: "Guaranteed income", value: money(guaranteedIncome) },
        { label: "First-year after-tax need", value: money(firstYearNeed) },
        { label: "4% portfolio income", value: money(fourPercentIncome) },
        { label: "Sustainable income", value: money(sustainableIncome) },
        { label: "Income gap", value: money(incomeGap) },
        { label: "Withdrawal order", value: withdrawalOrder.replace("-", " ") },
        { label: "Total gross withdrawals", value: money(totalWithdrawals) },
        { label: "Total modeled taxes", value: money(totalTaxes) },
        { label: "Roth conversions", value: money(conversionTotal) },
        {
          label: depletedAge !== null ? "Portfolio depleted at" : "Ending balance",
          value: depletedAge !== null ? `Age ${depletedAge}` : money(endingBalance),
          total: true,
        },
        { label: "RMD age used for conversion window", value: `Age ${rmdAge}` },
      ],
      breakdownTitle: "The retirement plan",
      warnings,
      charts: [
        {
          type: "stacked",
          title: "Account balances by age",
          subtitle: "Today's dollars. The stack shows taxable, traditional and Roth money before each year's withdrawal.",
          labels: points.map((point) => point.label),
          fmt: "money",
          series: [
            { name: "Taxable", values: chartTaxable },
            { name: "Traditional", values: chartDeferred, color: "var(--chart-2)" },
            { name: "Roth", values: chartRoth, color: "var(--chart-3)" },
          ],
        },
        {
          type: "line",
          title: "After-tax spending need vs. guaranteed income",
          subtitle: "The gap is what the portfolio has to fund each year.",
          labels: rows.map((row) => `Age ${row.age}`),
          fmt: "money",
          series: [
            { name: "Spending target", values: rows.map((row) => row.spending) },
            {
              name: "Guaranteed income",
              values: rows.map((row) => row.guaranteed),
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
      ],
      table: {
        title: "Year-by-year retirement income",
        columns: [
          "Age",
          "Spending",
          "Guaranteed",
          "Withdrawal",
          "Tax",
          "Conversion",
          "Taxable",
          "Traditional",
          "Roth",
          "End balance",
        ],
        rows: rows.map((row) => [
          String(row.age),
          money(row.spending),
          money(row.guaranteed),
          money(row.withdrawal),
          money(row.tax),
          money(row.conversion),
          money(row.taxable),
          money(row.deferred),
          money(row.roth),
          money(row.end),
        ]),
      },
      notes: [
        "All balances and spending are shown in today's dollars. Nominal returns are converted to real returns using the inflation assumption, so a $80,000 target stays $80,000 of purchasing power each year.",
        "The spending target is after tax. Taxable and Roth withdrawals are treated as tax-free; traditional withdrawals are grossed up by the flat tax rate so the after-tax need is met. Real tax law is progressive and includes state tax, Social Security taxation, IRMAA and credits.",
        "Withdrawal order matters. Taxable-first is the common “Roth last” approach; deferred-first spends pre-tax money early; Roth-first preserves taxable and traditional money but gives up tax-free growth. Proportional withdrawals take the same share from each account.",
        "Roth conversions move money from traditional to Roth during retirement before the RMD age used here. Conversion tax is paid from the taxable account; if taxable money runs out, the conversion is reduced or stops. Conversions can raise Medicare IRMAA and other phase-outs in the conversion year.",
        "Contributions are added once a year and grow at a constant real return. Returns are not a sequence of market years; a bad first decade can change the answer materially. Fees, fund expenses and taxes on taxable-account growth are not modeled.",
        "Social Security, pension and other income are entered by you in today's dollars and treated as guaranteed and tax-free. Actual Social Security may be partly taxable, and benefits are not guaranteed at the entered amount.",
        "Required minimum distributions are not forced in the year-by-year table. The model uses RMD age only as the end of the conversion window. A real RMD can increase taxable withdrawals and taxes even if you do not need the money.",
        "The sustainable-income KPI uses a 4% portfolio withdrawal as a rough check, not a guarantee. The year-by-year table uses your actual spending target and account order.",
        "This is a planning model, not a tax return or an investment recommendation. Revisit it after a job change, a market drop, a health change or a change in tax law.",
      ],
      links: [
        {
          label: "Estimate your Social Security",
          description: "Replace the guaranteed-income input with a benefit estimate.",
          href: "#/social-security",
        },
        {
          label: "Test the withdrawal rate",
          description: "See how a constant inflation-adjusted withdrawal behaves.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Check the tax on withdrawals",
          description: "Put the taxable portion into the federal and state estimator.",
          href: "#/federal-tax",
        },
      ],
    };
  },
};
