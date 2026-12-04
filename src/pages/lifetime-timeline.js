import { money, moneyCompact, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "lifetime-timeline",
  navTitle: "Lifetime timeline",
  title: "Lifetime Money Timeline",
  category: "planning",
  icon: "clock",
  blurb: "A year-by-year path from today's paycheck to retirement spending.",
  lede: "See the whole arc in one place: income while you work, what you save, when Social Security starts, and how long the portfolio lasts once the paychecks stop. It is a single deterministic path, not a forecast, but it makes the trade-offs between saving now and spending later visible.",

  fields: [
    {
      key: "currentAge",
      label: "Current age",
      type: "number",
      value: 35,
      min: 18,
      max: 95,
      step: 1,
      suffix: "yrs",
      group: "Timeline",
      slider: { min: 18, max: 75, step: 1 },
    },
    {
      key: "retirementAge",
      label: "Retirement age",
      type: "number",
      value: 65,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      group: "Timeline",
      slider: { min: 40, max: 80, step: 1 },
    },
    {
      key: "lifeExpectancy",
      label: "Plan through age",
      type: "number",
      value: 90,
      min: 19,
      max: 105,
      step: 1,
      suffix: "yrs",
      hint: "A planning horizon, not a prediction.",
      group: "Timeline",
    },
    {
      key: "afterTaxIncome",
      label: "After-tax income today",
      type: "money",
      value: 75000,
      min: 0,
      step: 1000,
      hint: "Take-home pay after income tax, payroll tax and retirement contributions.",
      group: "Working years",
      slider: { min: 0, max: 300000, step: 1000 },
    },
    {
      key: "incomeGrowthPct",
      label: "Annual income growth",
      type: "percent",
      value: 3,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Nominal raises, including inflation.",
      group: "Working years",
    },
    {
      key: "savingsRatePct",
      label: "Share of income saved",
      type: "percent",
      value: 15,
      min: 0,
      max: 70,
      step: 1,
      hint: "Includes retirement contributions, brokerage and cash savings.",
      group: "Working years",
      slider: { min: 0, max: 50, step: 1 },
    },
    {
      key: "currentSavings",
      label: "Savings and investments today",
      type: "money",
      value: 100000,
      min: 0,
      step: 5000,
      group: "Working years",
    },
    {
      key: "returnPct",
      label: "Investment return",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Average nominal annual return before fees and taxes.",
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "inflationPct",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      group: "Assumptions",
    },
    {
      key: "retirementSpending",
      label: "Retirement spending today's dollars",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      hint: "Annual spending in retirement, expressed in today's purchasing power.",
      group: "Retirement",
      slider: { min: 0, max: 200000, step: 1000 },
    },
    {
      key: "ssMonthlyAt67",
      label: "Social Security at 67",
      type: "money",
      value: 2800,
      min: 0,
      step: 50,
      hint: "Monthly benefit in today's dollars. The model starts it at 67 or at retirement, whichever is later.",
      group: "Retirement",
    },
  ],

  compute(v) {
    const currentAge = Math.round(clamp(Number(v.currentAge) || 35, 18, 95));
    const requestedRetirement = Math.round(clamp(Number(v.retirementAge) || 65, 18, 100));
    const retirementAge = Math.max(currentAge, requestedRetirement);
    const lifeExpectancy = Math.max(
      currentAge + 1,
      Math.round(clamp(Number(v.lifeExpectancy) || 90, 19, 105))
    );

    const incomeToday = positive(v.afterTaxIncome);
    const incomeGrowth = clamp(Number(v.incomeGrowthPct) || 0, 0, 20) / 100;
    const savingsRate = clamp(Number(v.savingsRatePct) || 0, 0, 90) / 100;
    const returnRate = clamp(Number(v.returnPct) || 0, 0, 20) / 100;
    const inflation = clamp(Number(v.inflationPct) || 0, 0, 15) / 100;
    const spendingToday = positive(v.retirementSpending);
    const ssMonthlyToday = positive(v.ssMonthlyAt67);
    const ssStartAge = Math.max(67, retirementAge);

    let portfolio = positive(v.currentSavings);
    let portfolioAtRetirement = portfolio;
    let lifetimeEarnings = 0;
    let lifetimeSaved = 0;
    let lifetimeSS = 0;
    let lifetimeWithdrawals = 0;
    let lifetimeShortfall = 0;
    let firstRetirementSpending = 0;
    let firstRetirementWithdrawal = 0;
    let depletionAge = null;

    const rows = [];
    for (let age = currentAge; age <= lifeExpectancy; age += 1) {
      const years = age - currentAge;
      const inflationFactor = Math.pow(1 + inflation, years);
      const working = age < retirementAge;
      const retired = age >= retirementAge;
      const income = working ? incomeToday * Math.pow(1 + incomeGrowth, years) : 0;
      const savings = working ? income * savingsRate : 0;
      const spending = retired ? spendingToday * inflationFactor : 0;
      const socialSecurity =
        retired && age >= ssStartAge ? ssMonthlyToday * 12 * inflationFactor : 0;
      const withdrawal = retired ? Math.max(0, spending - socialSecurity) : 0;

      if (age === retirementAge) portfolioAtRetirement = portfolio;

      portfolio *= 1 + returnRate;

      let savedThisYear = 0;
      if (working && savings > 0) {
        portfolio += savings;
        savedThisYear = savings;
        lifetimeEarnings += income;
        lifetimeSaved += savings;
      }

      let taken = 0;
      if (retired) {
        taken = Math.min(withdrawal, portfolio);
        portfolio -= taken;
        lifetimeWithdrawals += taken;
        lifetimeSS += socialSecurity;
        const shortfall = Math.max(0, withdrawal - taken);
        if (shortfall > 0.005) {
          lifetimeShortfall += shortfall;
          if (depletionAge === null) depletionAge = age;
        }
        if (firstRetirementSpending === 0) {
          firstRetirementSpending = spending;
          firstRetirementWithdrawal = withdrawal;
        }
      }

      portfolio = Math.max(0, portfolio);
      rows.push({
        age,
        working,
        retired,
        income,
        savings: savedThisYear,
        spending,
        socialSecurity,
        withdrawal: taken,
        withdrawalTarget: withdrawal,
        portfolio,
      });
    }

    const last = rows[rows.length - 1];
    const endingPortfolio = last?.portfolio || 0;
    const peakPortfolio = Math.max(...rows.map((row) => row.portfolio), 0);
    const peakAge = rows.find((row) => row.portfolio === peakPortfolio)?.age ?? currentAge;
    const firstWithdrawalRate =
      portfolioAtRetirement > 0 ? (firstRetirementWithdrawal / portfolioAtRetirement) * 100 : 0;

    const tableRows = rows
      .filter(
        (row) =>
          row.age === currentAge ||
          row.age === retirementAge ||
          row.age === lifeExpectancy ||
          row.age === depletionAge ||
          row.age % 5 === 0
      )
      .map((row) => [
        `${row.age}`,
        row.working ? money(row.income) : "—",
        money(row.savings),
        row.retired ? money(row.spending) : "—",
        row.retired ? money(row.socialSecurity) : "—",
        row.retired ? money(row.withdrawal) : "—",
        money(row.portfolio),
      ]);

    const warnings = [];
    if (requestedRetirement < currentAge) {
      warnings.push(
        `Retirement age ${requestedRetirement} is before your current age; the projection begins in retirement at ${currentAge}.`
      );
    }
    if (depletionAge !== null) {
      warnings.push(
        `The portfolio runs out around age ${depletionAge}, and later withdrawals fall ${money(
          lifetimeShortfall
        )} short over the plan. Lower retirement spending, save more, retire later or plan for more return.`
      );
    }
    if (savingsRate === 0 && currentAge < retirementAge) {
      warnings.push(
        "With no savings rate, the plan relies only on the current portfolio and investment growth."
      );
    }
    if (retirementAge < 67) {
      warnings.push(
        "Retirement begins before Social Security at 67, so the portfolio must bridge the gap years without that income."
      );
    }
    if (firstWithdrawalRate > 5 && retirementAge <= lifeExpectancy) {
      warnings.push(
        `First-year withdrawals are ${pct(
          firstWithdrawalRate,
          1
        )} of the portfolio at retirement. Rates above roughly 4–5% are more likely to deplete over a long retirement.`
      );
    }
    if (retirementAge >= lifeExpectancy) {
      warnings.push("Retirement begins at or after the end of the plan, so there are no retirement years to model.");
    }
    if (incomeToday === 0 && currentAge < retirementAge) {
      warnings.push("With no after-tax income before retirement, only the current portfolio can grow.");
    }

    return {
      hero:
        depletionAge !== null
          ? {
              label: `Portfolio runs short at ${depletionAge}`,
              value: money(endingPortfolio),
              note: `The plan needs ${money(lifetimeShortfall)} more in today's spending power than the portfolio can provide.`,
            }
          : {
              label: `Portfolio at ${lifeExpectancy}`,
              value: money(endingPortfolio),
              note: `${money(portfolioAtRetirement)} at retirement, then ${money(
                lifetimeWithdrawals
              )} of withdrawals through age ${lifeExpectancy}.`,
            },
      kpis: [
        {
          label: "Portfolio at retirement",
          value: moneyCompact(portfolioAtRetirement),
          note: `At age ${retirementAge}`,
        },
        {
          label: "First-year withdrawal",
          value: money(firstRetirementWithdrawal),
          note: `${pct(firstWithdrawalRate, 1)} of the portfolio`,
        },
        {
          label: "Lifetime earnings",
          value: moneyCompact(lifetimeEarnings),
          note: "After-tax income while working",
        },
        {
          label: depletionAge !== null ? "Money runs out" : "Ending portfolio",
          value: depletionAge !== null ? `Age ${depletionAge}` : moneyCompact(endingPortfolio),
          note: depletionAge !== null ? "Portfolio exhausted" : `At age ${lifeExpectancy}`,
        },
      ],
      rows: [
        { label: "Years until retirement", value: `${Math.max(0, retirementAge - currentAge)}` },
        { label: "Portfolio at retirement", value: money(portfolioAtRetirement), total: true },
        { label: "First-year retirement spending", value: money(firstRetirementSpending) },
        {
          label: "First-year Social Security",
          value: money(rows.find((row) => row.retired)?.socialSecurity || 0),
        },
        { label: "First-year withdrawal", value: money(firstRetirementWithdrawal) },
        { label: "Withdrawal rate at retirement", value: pct(firstWithdrawalRate, 1) },
        { label: "Lifetime after-tax earnings", value: money(lifetimeEarnings) },
        { label: "Lifetime savings", value: money(lifetimeSaved) },
        { label: "Lifetime Social Security", value: money(lifetimeSS) },
        { label: "Lifetime withdrawals", value: money(lifetimeWithdrawals) },
        { label: "Peak portfolio", value: money(peakPortfolio), total: false },
        { label: "Peak portfolio age", value: `${peakAge}` },
        {
          label: "Ending portfolio",
          value: money(endingPortfolio),
          total: true,
        },
        {
          label: depletionAge !== null ? "Withdrawal shortfall" : "Plan status",
          value: depletionAge !== null ? money(lifetimeShortfall) : "Funded through the horizon",
        },
      ],
      breakdownTitle: "The lifetime arc",
      warnings,
      charts: [
        {
          type: "line",
          title: "Portfolio over a lifetime",
          subtitle: "Nominal dollars: savings accumulate while you work, then withdrawals draw the balance down.",
          labels: rows.map((row) => `${row.age}`),
          fmt: "money",
          series: [{ name: "Portfolio", values: rows.map((row) => row.portfolio), fill: true }],
        },
        (() => {
          const keyRows = rows.filter(
            (row) => row.age % 10 === 0 || row.age === retirementAge
          );
          const cashflowRows = keyRows.length
            ? keyRows
            : [rows[0], rows[rows.length - 1]].filter(
                (row, index, list) => list.findIndex((item) => item.age === row.age) === index
              );
          return {
            type: "bar",
            title: "Annual cash flow at key ages",
            subtitle: "Income while working; spending, Social Security and withdrawals in retirement.",
            labels: cashflowRows.map((row) => `${row.age}`),
            fmt: "money",
            series: [
              {
                name: "Income / Social Security",
                values: cashflowRows.map((row) => (row.working ? row.income : row.socialSecurity)),
              },
              {
                name: "Spending / withdrawal",
                values: cashflowRows.map((row) => (row.retired ? row.withdrawalTarget : 0)),
                color: "var(--chart-2)",
              },
            ],
          };
        })(),
      ],
      table: {
        title: "Timeline by age",
        columns: ["Age", "Income", "Saved", "Spending", "Social Security", "Withdrawal", "Portfolio"],
        rows: tableRows,
      },
      notes: [
        "This is a deterministic, nominal-dollar path: constant returns, constant inflation, no taxes, no fees and no market shocks. Real results will differ, sometimes a lot.",
        "While you work, savings are a fixed share of after-tax income. The model does not subtract living expenses during working years, so the savings rate should be the amount you actually invest, not gross income minus a guessed budget.",
        "Retirement spending is entered in today's dollars and inflated to each retirement year. Social Security is also entered in today's dollars and inflated; it begins at age 67 or at retirement, whichever is later, so retiring before 67 creates bridge years with no Social Security.",
        "The portfolio earns its return before the year's contribution or withdrawal. Withdrawals are limited to the available balance; a shortfall is reported instead of allowing a negative portfolio.",
        "Sequence risk is not modeled. Two paths with the same average return can end very differently if the bad years arrive early in retirement. Use the historical backtest or Monte Carlo page to test that risk.",
        "Taxes are already removed from the income figure, but withdrawals from traditional retirement accounts will be taxed as ordinary income. A taxable brokerage also loses some return to tax drag. Both would reduce the spendable amount.",
        "Healthcare, long-term care, housing moves, inheritances, college costs and other one-time events are not included. Add them as separate scenarios before relying on the end balance.",
        "The ending portfolio is not a target. Running out exactly at the planning horizon leaves no margin for living longer, higher inflation or a bad market; many planners test to age 95 or 100.",
      ],
      links: [
        {
          label: "Project lifetime net worth",
          description: "Add home equity, debts and one-time life events to the path.",
          href: "#/lifetime-net-worth",
        },
        {
          label: "Test retirement withdrawals",
          description: "Compare fixed and dynamic withdrawal rules.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Check the retirement income gap",
          description: "Break the retirement budget into guaranteed and portfolio income.",
          href: "#/retirement-income",
        },
        {
          label: "Run a Monte Carlo simulation",
          description: "See how a range of market paths changes the odds.",
          href: "#/monte-carlo",
        },
      ],
    };
  },
};
