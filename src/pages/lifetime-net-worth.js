import { balanceAt, loanPayment } from "../lib/finance.js";
import { money } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "lifetime-net-worth",
  navTitle: "Lifetime net worth",
  title: "Lifetime Net Worth Projection",
  category: "planning",
  icon: "chart",
  blurb: "A year-by-year path from today's balance sheet to retirement and beyond.",
  lede: "Project net worth year by year from your current age through retirement. The model separates financial assets, home equity and debt, then shows the retirement balance, the end-of-plan balance and whether the plan runs short. It is a scenario, not a forecast.",

  fields: [
    {
      key: "currentAge",
      label: "Current age",
      type: "number",
      value: 40,
      min: 18,
      max: 99,
      step: 1,
      suffix: "yrs",
      group: "Timeline",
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
      hint: "If this is at or below your current age, the plan starts in retirement immediately.",
      group: "Timeline",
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
      key: "currentAssets",
      label: "Financial assets today",
      type: "money",
      value: 250000,
      min: 0,
      step: 5000,
      hint: "Cash, brokerage and retirement accounts, before subtracting debt.",
      group: "Today's balance sheet",
      slider: { min: 0, max: 2000000, step: 5000 },
    },
    {
      key: "currentDebts",
      label: "Non-mortgage debts",
      type: "money",
      value: 15000,
      min: 0,
      step: 1000,
      hint: "Student loans, cards, auto loans and other balances.",
      group: "Today's balance sheet",
    },
    {
      key: "homeValue",
      label: "Home value",
      type: "money",
      value: 450000,
      min: 0,
      step: 5000,
      group: "Today's balance sheet",
    },
    {
      key: "mortgage",
      label: "Mortgage balance",
      type: "money",
      value: 300000,
      min: 0,
      step: 5000,
      group: "Today's balance sheet",
    },
    {
      key: "mortgageRate",
      label: "Mortgage rate",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Used only to amortize the existing mortgage.",
      group: "Today's balance sheet",
    },
    {
      key: "mortgageYearsLeft",
      label: "Mortgage years remaining",
      type: "number",
      value: 25,
      min: 0,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Today's balance sheet",
    },
    {
      key: "annualIncome",
      label: "Annual income",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      hint: "Gross household income before taxes; today's dollars.",
      group: "Cash flow",
      slider: { min: 0, max: 500000, step: 1000 },
    },
    {
      key: "annualSpending",
      label: "Annual spending",
      type: "money",
      value: 70000,
      min: 0,
      step: 1000,
      hint: "Living costs excluding the mortgage payment, in today's dollars.",
      group: "Cash flow",
    },
    {
      key: "incomeGrowth",
      label: "Income growth",
      type: "percent",
      value: 3,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Nominal annual raises, before inflation.",
      group: "Cash flow",
    },
    {
      key: "investmentReturn",
      label: "Investment return",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Average annual return on financial assets.",
      group: "Assumptions",
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Grows spending, income, home value and Social Security.",
      group: "Assumptions",
    },
    {
      key: "socialSecurity",
      label: "Social Security at retirement",
      type: "money",
      value: 30000,
      min: 0,
      step: 1000,
      hint: "Annual benefit in today's dollars, starting at retirement.",
      group: "Retirement",
    },
    {
      key: "majorExpense",
      label: "One-time expense",
      type: "money",
      value: 50000,
      min: 0,
      step: 5000,
      hint: "A lump sum such as a wedding, care cost or home repair.",
      group: "Life events",
    },
    {
      key: "majorExpenseAge",
      label: "Expense age",
      type: "number",
      value: 55,
      min: 18,
      max: 105,
      step: 1,
      suffix: "yrs",
      group: "Life events",
    },
    {
      key: "inheritance",
      label: "One-time inheritance",
      type: "money",
      value: 0,
      min: 0,
      step: 5000,
      group: "Life events",
    },
    {
      key: "inheritanceAge",
      label: "Inheritance age",
      type: "number",
      value: 70,
      min: 18,
      max: 105,
      step: 1,
      suffix: "yrs",
      group: "Life events",
    },
  ],

  compute(v) {
    const currentAge = Math.round(clamp(toNumber(v.currentAge), 18, 99));
    const requestedRetirement = Math.round(clamp(toNumber(v.retirementAge), 18, 100));
    const retirementAge = Math.max(currentAge, requestedRetirement);
    const lifeExpectancy = Math.max(
      currentAge + 1,
      Math.round(clamp(toNumber(v.lifeExpectancy), 19, 105))
    );

    const startingFinancial = Math.max(0, toNumber(v.currentAssets));
    const otherDebts = Math.max(0, toNumber(v.currentDebts));
    const homeValue = Math.max(0, toNumber(v.homeValue));
    const mortgage = Math.max(0, toNumber(v.mortgage));
    const mortgageRate = Math.max(0, toNumber(v.mortgageRate));
    const mortgageYears = Math.max(0, toNumber(v.mortgageYearsLeft));
    const mortgageTermMonths = Math.round(mortgageYears * 12);

    const baseIncome = Math.max(0, toNumber(v.annualIncome));
    const baseSpending = Math.max(0, toNumber(v.annualSpending));
    const incomeGrowth = Math.max(0, toNumber(v.incomeGrowth)) / 100;
    const investmentReturn = Math.max(0, toNumber(v.investmentReturn)) / 100;
    const inflation = Math.max(0, toNumber(v.inflation)) / 100;
    const baseSocialSecurity = Math.max(0, toNumber(v.socialSecurity));
    const majorExpense = Math.max(0, toNumber(v.majorExpense));
    const majorExpenseAge = Math.round(clamp(toNumber(v.majorExpenseAge), 18, 105));
    const inheritance = Math.max(0, toNumber(v.inheritance));
    const inheritanceAge = Math.round(clamp(toNumber(v.inheritanceAge), 18, 105));

    // Existing mortgage balance by year. The loan payment is fixed in nominal
    // dollars; the home value and all cash flows are grown with inflation.
    const mortgagePayment = mortgage > 0 ? loanPayment(mortgage, mortgageRate, mortgageYears) : 0;
    const mortgageAtAge = (age) => {
      if (mortgage <= 0 || mortgageTermMonths <= 0) return 0;
      const months = Math.max(0, (age - currentAge) * 12);
      return balanceAt(mortgage, mortgageRate, mortgageTermMonths, months);
    };

    let financial = startingFinancial;
    let cumulativeSavings = 0;
    let cumulativeWorkingWithdrawals = 0;
    let cumulativeRetirementWithdrawals = 0;
    let depletionAge = null;
    let retirementBalance = null;
    let peakNetWorth = -Infinity;
    let peakAge = currentAge;
    const rows = [];

    const openingMortgage = mortgageAtAge(currentAge);
    const openingHome = homeValue;
    const openingNet =
      startingFinancial + openingHome - openingMortgage - otherDebts;
    peakNetWorth = openingNet;

    for (let age = currentAge; age <= lifeExpectancy; age += 1) {
      const yearsFromStart = age - currentAge;
      const inflationFactor = Math.pow(1 + inflation, yearsFromStart);
      const home = homeValue * inflationFactor;
      const mortgageBalance = mortgageAtAge(age);
      // A fixed debt balance does not grow with inflation, and the mortgage
      // payment stops when its remaining term ends (even if still working).
      const otherDebtBalance = otherDebts;
      const mortgageActive = mortgage > 0 && mortgageTermMonths > 0 && yearsFromStart < mortgageYears;
      const mortgageOutflow = mortgageActive ? mortgagePayment : 0;
      const working = age < retirementAge;
      const retired = age >= retirementAge;
      const income = working ? baseIncome * Math.pow(1 + incomeGrowth, yearsFromStart) : 0;
      const spending = baseSpending * inflationFactor;
      const socialSecurity = retired ? baseSocialSecurity * inflationFactor : 0;
      const major = Math.abs(age - majorExpenseAge) < 0.5 ? majorExpense * inflationFactor : 0;
      const windfall = Math.abs(age - inheritanceAge) < 0.5 ? inheritance * inflationFactor : 0;
      const incomeSurplus = working
        ? Math.max(0, income - spending - mortgageOutflow - major)
        : 0;

      // Treat working-year deficits as real withdrawals, not as free spending.
      // One-time inflows are added once, whether they arrive before or after
      // retirement; the previous version netted and then re-added a windfall.
      const cashIn = income + socialSecurity + windfall;
      const cashOut = spending + mortgageOutflow + major;
      const netCash = cashIn - cashOut;
      const contribution = Math.max(0, netCash);
      const withdrawal = Math.max(0, -netCash);

      let taken = 0;
      if (contribution > 0) {
        financial += contribution;
        // Report savings funded by income, not an inheritance that happens to
        // land in the same year.
        if (working) cumulativeSavings += incomeSurplus;
      }
      if (withdrawal > 0) {
        taken = Math.min(withdrawal, financial);
        financial -= taken;
        if (working) cumulativeWorkingWithdrawals += taken;
        else cumulativeRetirementWithdrawals += taken;
        if (withdrawal > taken && depletionAge === null) depletionAge = age;
      }

      // Financial assets earn a return after the year's cash flow. A negative
      // balance is not allowed; the shortfall is reported instead of inventing
      // negative assets.
      financial = Math.max(0, financial) * (1 + investmentReturn);

      const netWorth = financial + home - mortgageBalance - otherDebtBalance;
      if (netWorth > peakNetWorth) {
        peakNetWorth = netWorth;
        peakAge = age;
      }
      if (age === retirementAge) retirementBalance = netWorth;

      rows.push({
        age,
        working,
        income,
        spending,
        socialSecurity,
        contribution,
        savings: incomeSurplus,
        withdrawal: taken,
        financial,
        home,
        mortgage: mortgageBalance,
        otherDebts: otherDebtBalance,
        netWorth,
        major,
        windfall,
      });
    }

    const last = rows.at(-1);
    const finalFinancial = last?.financial || 0;
    const finalNetWorth = last?.netWorth || 0;
    const homeEquityEnd = (last?.home || 0) - (last?.mortgage || 0);
    const totalContributions = cumulativeSavings;
    const totalWorkingWithdrawals = cumulativeWorkingWithdrawals;
    const totalWithdrawals = cumulativeRetirementWithdrawals;
    const retirementNetWorth = retirementBalance ?? rows.find((row) => row.age === retirementAge)?.netWorth ?? openingNet;

    const warnings = [];
    if (requestedRetirement < currentAge) {
      warnings.push(
        `Retirement age ${requestedRetirement} is before your current age ${currentAge}; the projection starts in retirement at ${currentAge}.`
      );
    }
    if (depletionAge !== null) {
      warnings.push(
        `Financial assets run short in the year you turn ${depletionAge}. The net worth line can remain positive because it includes home equity, but the plan needs lower spending, more savings or a later retirement.`
      );
    }
    if (finalFinancial === 0 && !depletionAge) {
      warnings.push("Financial assets reach $0 by the end of the plan.");
    }
    if (baseIncome === 0 && currentAge < retirementAge) {
      warnings.push("With no income before retirement, the plan relies entirely on existing assets and investment growth.");
    }
    if (baseSpending > baseIncome && currentAge < retirementAge) {
      warnings.push("Spending is higher than income before retirement, so the plan is drawing down assets while still working.");
    }
    if (majorExpense > 0 && (majorExpenseAge < currentAge || majorExpenseAge > lifeExpectancy)) {
      warnings.push("The one-time expense age is outside the projection window, so that expense is not included.");
    }
    if (inheritance > 0 && (inheritanceAge < currentAge || inheritanceAge > lifeExpectancy)) {
      warnings.push("The inheritance age is outside the projection window, so that inheritance is not included.");
    }
    if (retirementAge >= lifeExpectancy) {
      warnings.push("Retirement begins at or after the end of the plan, so there are no retirement years to model.");
    }

    const chartRows = rows;
    const tableRows = rows.filter(
      (row) =>
        row.age === currentAge ||
        row.age === retirementAge ||
        row.age === lifeExpectancy ||
        row.age % 5 === 0 ||
        row.age === majorExpenseAge ||
        row.age === inheritanceAge
    );

    const retirementRow = rows.find((row) => row.age === retirementAge);
    const endHomeEquity = rows.at(-1)?.home - rows.at(-1)?.mortgage || 0;

    return {
      hero: {
        label:
          depletionAge !== null
            ? `Financial assets short at ${depletionAge}`
            : `Net worth at ${lifeExpectancy}`,
        value: money(finalNetWorth),
        note:
          depletionAge !== null
            ? `Financial assets are exhausted in the year you turn ${depletionAge}; the projection still shows ${money(
                finalNetWorth
              )} of net worth, mostly home equity and remaining assets.`
            : `${money(finalFinancial)} of financial assets plus ${money(Math.max(0, endHomeEquity))} of home equity at the end of the plan.`,
      },
      kpis: [
        {
          label: "Net worth at retirement",
          value: money(retirementNetWorth),
          note: `At age ${retirementAge}`,
        },
        {
          label: "Financial assets at retirement",
          value: money(retirementRow?.financial || 0),
          note: "After the first retirement-year withdrawal",
        },
        {
          label: "Peak net worth",
          value: money(peakNetWorth),
          note: `At age ${peakAge}`,
        },
        {
          label: depletionAge !== null ? "Shortfall begins" : "End financial assets",
          value: depletionAge !== null ? `Age ${depletionAge}` : money(finalFinancial),
          note: depletionAge !== null ? "Retirement withdrawals exceed assets" : "Plan horizon",
        },
      ],
      rows: [
        { label: "Starting net worth", value: money(openingNet) },
        { label: "Starting financial assets", value: money(startingFinancial) },
        { label: "Starting home equity", value: money(homeValue - openingMortgage) },
        { label: "Other debts", value: money(otherDebts) },
        { label: "Annual income today", value: money(baseIncome) },
        { label: "Annual spending today", value: money(baseSpending) },
        { label: "Savings while working", value: money(totalContributions) },
        { label: "Working-year asset withdrawals", value: money(totalWorkingWithdrawals) },
        { label: "Retirement withdrawals", value: money(totalWithdrawals) },
        {
          label: "Net worth at retirement",
          value: money(retirementNetWorth),
          total: true,
        },
        {
          label: `Net worth at ${lifeExpectancy}`,
          value: money(finalNetWorth),
          total: true,
        },
        {
          label: "Home equity at end",
          value: money(Math.max(0, endHomeEquity)),
        },
      ],
      breakdownTitle: "The lifetime path",
      warnings,
      charts: [
        {
          type: "line",
          title: "Net worth over time",
          subtitle: "Financial assets plus home equity minus mortgage and other debts, in nominal dollars.",
          labels: chartRows.map((row) => `${row.age}`),
          fmt: "money",
          series: [
            { name: "Net worth", values: chartRows.map((row) => row.netWorth), fill: true },
            {
              name: "Financial assets",
              values: chartRows.map((row) => row.financial),
              color: "var(--chart-2)",
            },
            {
              name: "Home equity",
              values: chartRows.map((row) => Math.max(0, row.home - row.mortgage)),
              color: "var(--chart-3)",
              dash: true,
            },
          ],
        },
      ],
      table: {
        title: "Projection by age",
        columns: [
          "Age",
          "Income",
          "Spending",
          "Saved",
          "Withdrawn",
          "Financial assets",
          "Home equity",
          "Net worth",
        ],
        rows: tableRows.map((row) => [
          `${row.age}`,
          money(row.income),
          money(row.spending),
          money(row.savings),
          money(row.withdrawal),
          money(row.financial),
          money(Math.max(0, row.home - row.mortgage)),
          money(row.netWorth),
        ]),
      },
      notes: [
        "This is a deterministic scenario. It assumes constant returns, constant inflation, no taxes, no investment fees and no long-term care or healthcare shock. Real paths will differ.",
        "Employment income grows with the income-growth assumption; spending, Social Security, home value and the one-time expense and inheritance grow with inflation. The mortgage payment is fixed in nominal dollars and the existing mortgage is amortized at the rate and remaining term entered.",
        "Social Security starts at the retirement age entered. It is not reduced for claiming early or increased for delayed claiming; use the Social Security page to test claiming ages.",
        "Working-year savings are income minus spending, mortgage principal and interest, and any one-time expense. A working-year deficit is withdrawn from financial assets, not ignored. Retirement withdrawals cover spending less Social Security; the model does not gross up withdrawals for income tax.",
        "Net worth includes home equity but that does not mean the home is spendable. Selling costs, capital gains, property taxes, maintenance and the need to live somewhere are not modeled.",
        "A one-time expense or inheritance is applied in the year the age is reached, grown with inflation. Amounts outside the projection window are ignored and called out.",
        "A shortfall is reported when financial assets cannot cover a retirement withdrawal. Net worth can still look positive because home equity remains; that is not the same as having cash to spend.",
        "This is a planning estimate, not a forecast, recommendation or guarantee. Test several return, inflation, spending and longevity assumptions before relying on any single path.",
      ],
    };
  },
};

