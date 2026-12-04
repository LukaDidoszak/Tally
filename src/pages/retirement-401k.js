import { IRS_2026 } from "../lib/finance.js";
import { money, num, pct } from "../lib/format.js";

export default {
  id: "401k",
  navTitle: "401(k)",
  title: "401(k) Calculator",
  category: "investing",
  icon: "briefcase",
  blurb: "Project your balance with employer match and 2026 limits.",
  lede: "Your 401(k) has three engines: what you contribute, what your employer adds, and compounding. This projects all three, using the 2026 deferral limits and automatic catch-up contributions by age.",

  fields: [
    {
      key: "currentAge",
      label: "Current age",
      type: "number",
      value: 30,
      min: 18,
      max: 80,
      step: 1,
      suffix: "yrs",
      group: "You",
    },
    {
      key: "retireAge",
      label: "Retirement age",
      type: "number",
      value: 65,
      min: 30,
      max: 90,
      step: 1,
      suffix: "yrs",
      group: "You",
    },
    {
      key: "balance",
      label: "Current balance",
      type: "money",
      value: 25000,
      min: 0,
      step: 1000,
      group: "You",
    },
    {
      key: "salary",
      label: "Annual salary",
      type: "money",
      value: 90000,
      min: 0,
      step: 1000,
      group: "Contributions",
      slider: { min: 20000, max: 400000, step: 1000 },
    },
    {
      key: "deferralPct",
      label: "You contribute",
      type: "percent",
      value: 10,
      min: 0,
      max: 100,
      step: 0.5,
      hint: "Share of salary. Capped at the IRS elective deferral limit.",
      group: "Contributions",
      slider: { min: 0, max: 30, step: 0.5 },
    },
    {
      key: "matchRate",
      label: "Employer matches",
      type: "percent",
      value: 50,
      min: 0,
      max: 200,
      step: 5,
      hint: "Percent of each dollar you contribute, up to the cap below.",
      group: "Contributions",
    },
    {
      key: "matchCap",
      label: "Match cap",
      type: "percent",
      value: 6,
      min: 0,
      max: 25,
      step: 0.5,
      hint: "Percent of salary eligible for the match.",
      group: "Contributions",
    },
    {
      key: "salaryGrowth",
      label: "Salary growth",
      type: "percent",
      value: 3,
      min: 0,
      max: 12,
      step: 0.1,
      hint: "Annual raises.",
      group: "Assumptions",
    },
    {
      key: "annualReturn",
      label: "Investment return",
      type: "percent",
      value: 7,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Annual average, before inflation and fees.",
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      group: "Assumptions",
    },
  ],

  compute(v) {
    const retireAge = Math.max(v.currentAge, v.retireAge);
    const workingYears = Math.max(0, retireAge - v.currentAge);
    const catchUpFor = (age) => {
      if (age >= 60 && age <= 63) return IRS_2026.superCatchUp401k;
      if (age >= 50) return IRS_2026.catchUp401k;
      return 0;
    };

    let balance = Math.max(0, v.balance);
    let salary = Math.max(0, v.salary);
    let employeeTotal = 0;
    let matchTotal = 0;
    let capped = false;
    const rows = [];

    for (let index = 0; index < workingYears; index += 1) {
      const age = v.currentAge + index;
      const limit = IRS_2026.deferral401k + catchUpFor(age);
      const desired = (salary * v.deferralPct) / 100;
      const employee = Math.min(desired, limit);
      if (desired > limit + 0.5) capped = true;

      const eligible = Math.min(employee, (salary * v.matchCap) / 100);
      const match = eligible * (v.matchRate / 100);

      balance = balance * (1 + v.annualReturn / 100) + employee + match;
      employeeTotal += employee;
      matchTotal += match;

      rows.push({
        age: age + 1,
        salary,
        employee,
        match,
        balance,
      });

      salary *= 1 + v.salaryGrowth / 100;
    }

    const growth = balance - v.balance - employeeTotal - matchTotal;
    const yearsToRetire = Math.max(0, retireAge - v.currentAge);
    const realBalance = balance / Math.pow(1 + v.inflation / 100, yearsToRetire);
    const income4 = balance * 0.04;

    const labels = ["Now", ...rows.map((row) => `Age ${row.age}`)];

    let runningEmployee = 0;
    let runningMatch = 0;
    let runningStarting = v.balance;
    const contributedSeries = [
      v.balance,
      ...rows.map((row, index) => {
        runningEmployee += row.employee;
        runningMatch += row.match;
        return v.balance + runningEmployee + runningMatch;
      }),
    ];

    return {
      hero: {
        label: `Projected balance at ${retireAge}`,
        value: money(balance),
        note: `In today's dollars, about ${money(realBalance)} after ${pct(v.inflation, 1)} inflation.`,
      },
      kpis: [
        { label: "You contribute", value: money(employeeTotal), note: `${workingYears} working years` },
        { label: "Employer match", value: money(matchTotal), note: "Free money, if vested" },
        { label: "Investment growth", value: money(growth) },
        { label: "4% rule income", value: money(income4), note: "Per year in retirement" },
      ],
      rows: [
        { label: "Starting balance", value: money(v.balance) },
        { label: "Your contributions", value: money(employeeTotal) },
        { label: "Employer match", value: money(matchTotal) },
        { label: "Investment growth", value: money(growth), tone: "positive" },
        { label: "Projected balance", value: money(balance), total: true },
      ],
      breakdownTitle: "How the balance gets built",
      warnings: capped
        ? [
            `At least one year hits the 2026 employee deferral limit of ${money(IRS_2026.deferral401k)} (plus ${money(IRS_2026.catchUp401k)} at 50+). Extra savings would need another account.`,
          ]
        : [],
      charts: [
        {
          type: "area",
          title: "Balance vs. money contributed",
          subtitle: "The widening gap is investment growth plus employer match.",
          labels,
          fmt: "money",
          series: [
            { name: "Balance", values: [v.balance, ...rows.map((row) => row.balance)] },
            {
              name: "Contributed",
              values: contributedSeries,
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
        {
          type: "stacked",
          title: "Yearly contributions",
          subtitle: "Your deferrals and the employer match, side by side.",
          labels: rows.map((row) => `Age ${row.age}`),
          fmt: "money",
          series: [
            { name: "You", values: rows.map((row) => row.employee) },
            {
              name: "Employer",
              values: rows.map((row) => row.match),
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "Contribution schedule",
        columns: ["Age", "Salary", "Your contribution", "Match", "Balance"],
        rows: rows.map((row) => [
          String(row.age),
          money(row.salary),
          money(row.employee),
          money(row.match),
          money(row.balance),
        ]),
      },
      notes: [
        `2026 employee deferral limit: ${money(IRS_2026.deferral401k)}. Catch-up: ${money(IRS_2026.catchUp401k)} at age 50+, and ${money(IRS_2026.superCatchUp401k)} for ages 60–63.`,
        "If you earned more than $150,000 in the prior year, 2026 catch-up contributions generally must be made to a Roth account under current law.",
        "Employer matching formulas vary. This model matches your contribution up to the stated percentage of salary. Vesting schedules, safe-harbor rules and plan caps are not modeled.",
        "Contributions are treated as happening once a year, and the balance grows at a constant annual return. Real markets vary, and fund fees reduce the result.",
        "Withdrawals before age 59½ generally carry a 10% penalty plus income tax, with exceptions. At retirement, withdrawals are taxed as ordinary income (Roth 401(k) withdrawals are not).",
        "The 4% rule is a rough planning heuristic, not a guarantee. It is shown as one way to translate a balance into annual income.",
      ],
    };
  },
};
