import { money, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "partial-retirement",
  navTitle: "Partial retirement",
  title: "Partial Retirement: The Income Bridge Before Social Security",
  category: "investing",
  icon: "clock",
  blurb: "What a few years of part-time work does for the portfolio and the gap years.",
  lede: "Retirement rarely happens all at once. A few years of part-time income can cover the gap before Social Security starts and leave the portfolio untouched long enough to matter. This page simulates a phased retirement year by year and compares it with stopping work immediately.",

  fields: [
    {
      key: "currentAge",
      label: "Current age",
      type: "number",
      value: 55,
      min: 40,
      max: 85,
      step: 1,
      group: "Your timeline",
      slider: { min: 40, max: 80, step: 1 },
    },
    {
      key: "ssAge",
      label: "Social Security claiming age",
      type: "number",
      value: 67,
      min: 62,
      max: 70,
      step: 1,
      hint: "When benefits start. Claiming before full retirement age permanently reduces the benefit.",
      group: "Your timeline",
    },
    {
      key: "lifeExpectancy",
      label: "Plan through age",
      type: "number",
      value: 90,
      min: 65,
      max: 105,
      step: 1,
      group: "Your timeline",
    },
    {
      key: "portfolio",
      label: "Portfolio today",
      type: "money",
      value: 1000000,
      min: 0,
      step: 10000,
      group: "The money",
      slider: { min: 0, max: 3000000, step: 25000 },
    },
    {
      key: "annualExpenses",
      label: "Annual spending",
      type: "money",
      value: 70000,
      min: 0,
      step: 1000,
      hint: "In today's dollars. The model inflates it each year.",
      group: "The money",
      slider: { min: 20000, max: 250000, step: 1000 },
    },
    {
      key: "partTimeIncome",
      label: "Part-time income per year",
      type: "money",
      value: 40000,
      min: 0,
      step: 1000,
      hint: "Gross income before tax, in today's dollars.",
      group: "The bridge",
      slider: { min: 0, max: 150000, step: 1000 },
    },
    {
      key: "partTimeYears",
      label: "Years of part-time work",
      type: "number",
      value: 5,
      min: 0,
      max: 20,
      step: 1,
      suffix: "yrs",
      group: "The bridge",
      slider: { min: 0, max: 15, step: 1 },
    },
    {
      key: "ssMonthly",
      label: "Social Security benefit at claiming age",
      type: "money",
      value: 2800,
      min: 0,
      step: 100,
      hint: "Monthly benefit in today's dollars, at the claiming age above.",
      group: "The bridge",
      slider: { min: 0, max: 6000, step: 50 },
    },
    {
      key: "returnPct",
      label: "Investment return",
      type: "percent",
      value: 5.5,
      min: 0,
      max: 12,
      step: 0.1,
      hint: "Nominal return after fees.",
      group: "Assumptions",
    },
    {
      key: "inflationPct",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 8,
      step: 0.1,
      hint: "Spending, part-time income and Social Security all rise with inflation.",
      group: "Assumptions",
    },
  ],

  compute(v) {
    const startAge = clamp(Math.round(Number(v.currentAge) || 55), 40, 85);
    const ssAge = clamp(Math.round(Number(v.ssAge) || 67), 62, 70);
    const endAge = Math.max(startAge + 1, clamp(Math.round(Number(v.lifeExpectancy) || 90), 65, 105));
    const portfolio = positive(v.portfolio);
    const annualExpenses = positive(v.annualExpenses);
    const partTimeIncome = positive(v.partTimeIncome);
    const partTimeYears = Math.max(0, Math.min(30, Math.round(Number(v.partTimeYears) || 0)));
    const ssMonthly = positive(v.ssMonthly);
    const ssStart = Math.max(startAge, ssAge);
    const growth = Math.max(0, Number(v.returnPct) || 0) / 100;
    const inflation = Math.max(0, Number(v.inflationPct) || 0) / 100;

    function simulate(withPartTime) {
      let balance = portfolio;
      let depletedAge = null;
      let partTimeEarnings = 0;
      const path = [];

      for (let year = 0; year <= endAge - startAge; year += 1) {
        const age = startAge + year;
        const inflationFactor = Math.pow(1 + inflation, year);
        const expenses = annualExpenses * inflationFactor;
        const partTime =
          withPartTime && year < partTimeYears ? partTimeIncome * inflationFactor : 0;
        const socialSecurity =
          age >= ssStart ? ssMonthly * 12 * inflationFactor : 0;
        const income = partTime + socialSecurity;
        partTimeEarnings += partTime;
        const withdrawal = Math.max(0, expenses - income);
        const surplus = Math.max(0, income - expenses);

        if (withdrawal > 0) {
          balance = Math.max(0, balance - withdrawal);
          if (balance <= 0.005 && depletedAge === null) depletedAge = age;
        } else {
          balance += surplus;
        }
        balance *= 1 + growth;
        path.push({ age, expenses, income, withdrawal, balance });
      }

      return {
        path,
        depletedAge,
        endingBalance: path[path.length - 1]?.balance || 0,
        partTimeEarnings,
      };
    }

    const phased = simulate(true);
    const immediate = simulate(false);

    const balanceAt = (result, age) => {
      const entry = result.path.find((point) => point.age >= age);
      return entry ? entry.balance : result.endingBalance;
    };

    const phasedAtSs = balanceAt(phased, ssStart);
    const immediateAtSs = balanceAt(immediate, ssStart);
    const boostAtSs = phasedAtSs - immediateAtSs;
    const boost = phased.endingBalance - immediate.endingBalance;
    const yearsAdded =
      (phased.depletedAge ?? endAge) - (immediate.depletedAge ?? endAge);
    const firstYear = phased.path[0] || {
      expenses: annualExpenses,
      income: 0,
      withdrawal: annualExpenses,
    };
    const firstYearGap = Math.max(0, firstYear.expenses - firstYear.income);
    const firstYearCoverage =
      firstYear.expenses > 0 ? (firstYear.income / firstYear.expenses) * 100 : 0;

    // Present value of the spending gap if work stops today: expenses minus
    // Social Security, discounted at the assumed nominal return.
    let requiredNow = 0;
    for (let year = 0; year <= endAge - startAge; year += 1) {
      const age = startAge + year;
      const inflationFactor = Math.pow(1 + inflation, year);
      const expenses = annualExpenses * inflationFactor;
      const socialSecurity = age >= ssStart ? ssMonthly * 12 * inflationFactor : 0;
      const gap = Math.max(0, expenses - socialSecurity);
      requiredNow += gap / Math.pow(1 + growth, year);
    }

    const chartLabels = phased.path.map((point) => `Age ${point.age}`);
    const phasedSeries = phased.path.map((point) => point.balance);
    const immediateSeries = immediate.path.map((point) => point.balance);

    const tableAges = [];
    for (let age = startAge; age < endAge; age += 5) tableAges.push(age);
    tableAges.push(endAge);
    const tableRows = tableAges.map((age) => {
      const index = Math.min(phased.path.length - 1, Math.max(0, age - startAge));
      const phasedPoint = phased.path[index];
      const immediatePoint = immediate.path[index];
      return [
        `${age}`,
        money(phasedPoint.expenses),
        money(phasedPoint.income),
        money(phasedPoint.withdrawal),
        money(phasedPoint.balance),
        money(immediatePoint.balance),
      ];
    });

    const warnings = [];
    if (portfolio <= 0) {
      warnings.push(
        "The portfolio is empty, so spending has to come from part-time income and Social Security. Add savings to see the drawdown."
      );
    }
    if (annualExpenses <= 0) {
      warnings.push("Annual spending is zero, so the portfolio only grows. Enter a realistic spending level.");
    }
    if (partTimeYears === 0 || partTimeIncome === 0) {
      warnings.push(
        "No part-time income is entered, so the phased and immediate paths are the same. Add part-time income or years to see the bridge."
      );
    }
    if (partTimeYears > 0 && partTimeIncome > 0 && startAge + partTimeYears < ssStart) {
      warnings.push(
        `Part-time work ends at age ${startAge + partTimeYears}, but Social Security does not start until ${ssStart}. The portfolio must cover ${ssStart - (startAge + partTimeYears)} gap year(s) in between.`
      );
    }
    if (immediate.depletedAge !== null) {
      warnings.push(
        `Stopping work now depletes the portfolio at age ${immediate.depletedAge}. ${
          phased.depletedAge === null
            ? "The part-time path lasts through the plan."
            : `The part-time path lasts until age ${phased.depletedAge}.`
        }`
      );
    } else if (phased.endingBalance < immediate.endingBalance + 1 && partTimeYears > 0) {
      warnings.push(
        "Part-time work does not change the ending portfolio in this run. The extra income is being fully offset by spending or taxes are not modeled."
      );
    }
    if (phased.depletedAge !== null && immediate.depletedAge === null) {
      warnings.push(
        "The phased path depletes earlier than stopping now, which can happen when part-time income pushes spending up or the portfolio is already short. Check the inputs."
      );
    }
    if (partTimeIncome > annualExpenses && partTimeYears > 0) {
      warnings.push(
        "Part-time income covers all spending while it lasts, so the portfolio keeps growing during the bridge years. That is a strong position, but check that the income is realistic."
      );
    }
    if (ssAge < 67) {
      warnings.push(
        "Claiming Social Security before full retirement age permanently reduces the monthly benefit. The benefit entered here should already reflect the claiming-age reduction."
      );
    }
    if (ssStart > endAge) {
      warnings.push(
        "Social Security starts after the plan horizon, so the portfolio covers every year of spending in this run. Extend the plan age to see the benefit."
      );
    }

    return {
      hero: {
        label: `Portfolio at age ${endAge}`,
        value: money(phased.endingBalance),
        note:
          immediate.depletedAge !== null && phased.depletedAge === null
            ? `Stopping work now depletes the portfolio at age ${immediate.depletedAge}; the part-time path stays funded through age ${endAge}.`
            : immediate.depletedAge !== null && phased.depletedAge !== null
              ? `Stopping work now depletes at age ${immediate.depletedAge}; the part-time path extends that to age ${phased.depletedAge}.`
              : `Stopping work now would leave ${money(
                  immediate.endingBalance
                )} at age ${endAge}. The bridge adds ${money(boost)} and ${money(
                  Math.max(0, boostAtSs)
                )} by age ${ssStart}.`,
      },
      kpis: [
        {
          label: `Portfolio at ${ssStart}`,
          value: money(phasedAtSs),
          note: `vs. ${money(immediateAtSs)} if you stop now`,
        },
        {
          label: "Money lasts",
          value:
            phased.depletedAge === null ? `${endAge}+` : `Age ${phased.depletedAge}`,
          note: phased.depletedAge === null ? "Through the plan" : "Portfolio depleted",
        },
        {
          label: "Part-time earnings",
          value: money(phased.partTimeEarnings),
          note: `Over ${partTimeYears} year(s), in future dollars`,
        },
        {
          label: `Extra at ${ssStart}`,
          value: money(boostAtSs),
          note: "Phased minus stopping now",
        },
        {
          label: "Years added",
          value: yearsAdded > 0 ? `${yearsAdded} yrs` : "—",
          note: "Solvency gained from the bridge",
        },
      ],
      rows: [
        { label: "Current age", value: `${startAge}` },
        { label: "Part-time years", value: `${partTimeYears}` },
        { label: "Social Security starts at", value: `${ssStart}` },
        { label: "Annual spending today", value: money(annualExpenses) },
        { label: "Part-time income today", value: money(partTimeIncome) },
        { label: "First-year income", value: money(firstYear.income) },
        { label: "First-year spending", value: money(firstYear.expenses) },
        { label: "First-year gap from the portfolio", value: money(firstYearGap) },
        { label: "First-year spending covered by income", value: pct(firstYearCoverage, 1) },
        { label: "Portfolio today", value: money(portfolio) },
        { label: `Portfolio at ${ssStart}`, value: money(phasedAtSs), total: true },
        { label: `Portfolio at ${ssStart} if you stop now`, value: money(immediateAtSs) },
        {
          label: "Social Security per year at claiming age",
          value: money(ssMonthly * 12),
        },
        { label: `Portfolio at ${endAge}`, value: money(phased.endingBalance), total: true },
        { label: `Portfolio at ${endAge} if you stop now`, value: money(immediate.endingBalance) },
        { label: `Extra portfolio at ${ssStart}`, value: money(boostAtSs) },
        { label: `Extra portfolio at ${endAge}`, value: money(boost) },
        { label: "Years of solvency added", value: yearsAdded > 0 ? `${yearsAdded} yrs` : "—" },
        { label: "Portfolio needed to stop work today", value: money(requiredNow) },
      ],
      breakdownTitle: "The bridge, year by year",
      warnings,
      charts: [
        {
          type: "line",
          title: "Portfolio with and without the bridge",
          subtitle: `Spending rises ${pct(v.inflationPct, 1)} a year; the portfolio earns ${pct(
            v.returnPct,
            1
          )}. Social Security starts at ${ssStart}.`,
          labels: chartLabels,
          fmt: "money",
          series: [
            { name: "Phased retirement", values: phasedSeries, fill: true },
            {
              name: "Stop work now",
              values: immediateSeries,
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
      ],
      table: {
        title: "Every five years",
        columns: [
          "Age",
          "Spending",
          "Income",
          "Portfolio withdrawal",
          "Phased balance",
          "Stop-now balance",
        ],
        rows: tableRows,
      },
      notes: [
        "The model runs in nominal dollars: spending, part-time income and Social Security all rise with the inflation rate, and the portfolio earns the nominal return. Withdrawals happen at the start of each year, before growth.",
        "Social Security is entered as the monthly benefit at the claiming age and is assumed to start exactly at that age. Claiming before full retirement age permanently reduces the benefit; delaying past full retirement age increases it by about 8% a year up to 70.",
        "Part-time income is assumed to last for the number of years entered and to keep pace with inflation. It is gross income, before income tax, payroll tax and any effect on Social Security benefits through the earnings test.",
        "Taxes are not modeled. Traditional retirement withdrawals are ordinary income, part-time wages are subject to payroll tax, and up to 85% of Social Security can be taxable. A Roth-heavy portfolio or a lower-income bridge year can change the after-tax result.",
        "Health insurance before Medicare at 65 is not broken out. If you leave an employer plan early, marketplace premiums or COBRA can be a large additional expense during the bridge years.",
        "Returns are a constant average. Real markets have sequence-of-returns risk: a poor first few years is much more damaging than the same average return earned smoothly.",
        "The required-portfolio figure is the present value of spending minus Social Security through the plan age, with no part-time income. It ignores taxes, one-time costs and anything you want to leave to heirs.",
      ],
      links: [
        {
          label: "Retirement withdrawals",
          description: "Test a fixed withdrawal rate against the same portfolio.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Social Security",
          description: "Estimate the benefit at different claiming ages.",
          href: "#/social-security",
        },
        {
          label: "Retirement savings",
          description: "See how much more saving closes the gap.",
          href: "#/retirement-savings",
        },
        {
          label: "FIRE number",
          description: "Compare a full early retirement with a phased one.",
          href: "#/fire",
        },
        {
          label: "Household retirement",
          description: "Add a spouse, pension and other income sources.",
          href: "#/household-retirement",
        },
      ],
    };
  },
};
