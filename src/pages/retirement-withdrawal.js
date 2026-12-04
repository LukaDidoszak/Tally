import { money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "retirement-withdrawal",
  navTitle: "Retirement withdrawals",
  title: "Retirement Withdrawal Calculator",
  category: "planning",
  icon: "withdraw",
  blurb: "How long a portfolio lasts once you start drawing from it.",
  lede: "Saving is half the job; spending the money is the other half. This draws an inflation-adjusted income from a portfolio and shows how the balance evolves — and when it runs out.",

  fields: [
    {
      key: "portfolio",
      label: "Starting portfolio",
      type: "money",
      value: 1000000,
      min: 0,
      step: 10000,
      group: "The portfolio",
      slider: { min: 100000, max: 5000000, step: 25000 },
    },
    {
      key: "withdrawal",
      label: "First-year withdrawal",
      type: "money",
      value: 40000,
      min: 0,
      step: 1000,
      hint: "Withdrawn at the start of the year.",
      group: "The portfolio",
      slider: { min: 0, max: 200000, step: 1000 },
    },
    {
      key: "annualReturn",
      label: "Investment return",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Average annual return after fees.",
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
      hint: "Withdrawals rise each year to keep pace.",
      group: "Assumptions",
    },
    {
      key: "years",
      label: "Years to plan for",
      type: "number",
      value: 30,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Assumptions",
      slider: { min: 5, max: 50, step: 1 },
    },
  ],

  compute(v) {
    const years = Math.max(1, v.years);
    const startingWithdrawal = Math.max(0, v.withdrawal);
    let balance = Math.max(0, v.portfolio);
    let withdrawal = startingWithdrawal;
    let totalWithdrawn = 0;
    let depletedYear = null;
    const rows = [];

    for (let year = 1; year <= years; year += 1) {
      const start = balance;
      const taken = Math.min(withdrawal, start);
      const afterWithdrawal = Math.max(0, start - taken);
      const growth = afterWithdrawal * (v.annualReturn / 100);
      balance = afterWithdrawal + growth;
      totalWithdrawn += taken;

      if (balance <= 0.01 && depletedYear === null) depletedYear = year;
      if (depletedYear !== null) balance = 0;

      rows.push({
        year,
        start,
        withdrawal: taken,
        growth,
        end: balance,
      });

      withdrawal *= 1 + v.inflation / 100;
    }

    const last = rows[rows.length - 1];
    const monthly = startingWithdrawal / 12;
    const fourPercent = (Math.max(0, v.portfolio) * 0.04) / 12;
    const withdrawalRate = v.portfolio > 0 ? (startingWithdrawal / v.portfolio) * 100 : 0;

    return {
      hero: depletedYear
        ? {
            label: "The portfolio runs out",
            value: `Year ${depletedYear}`,
            note: `At ${money(startingWithdrawal)} a year, rising ${pct(v.inflation, 1)} annually, the money lasts about ${monthsLabel(depletedYear * 12)}.`,
          }
        : {
            label: `Balance after ${years} years`,
            value: money(last.end),
            note: `You withdraw ${money(totalWithdrawn)} in total, starting at ${money(startingWithdrawal)} a year.`,
          },
      kpis: [
        { label: "Monthly income", value: money(monthly), note: "Year 1" },
        { label: "Withdrawal rate", value: pct(withdrawalRate, 1), note: "Of starting portfolio" },
        { label: "Money lasts", value: depletedYear ? monthsLabel(depletedYear * 12) : `${years}+ years` },
        { label: "4% rule income", value: money(fourPercent), note: "Per month, year 1" },
      ],
      rows: [
        { label: "Starting portfolio", value: money(v.portfolio) },
        { label: "First-year withdrawal", value: money(startingWithdrawal) },
        { label: "Monthly in year 1", value: money(monthly) },
        { label: "Withdrawal rate", value: pct(withdrawalRate, 1) },
        { label: "Total withdrawn", value: money(totalWithdrawn) },
        {
          label: depletedYear ? "Depleted in" : "Balance at end",
          value: depletedYear ? `Year ${depletedYear}` : money(last.end),
          total: true,
        },
      ],
      breakdownTitle: "The plan",
      warnings: [
        ...(depletedYear
          ? [`The portfolio is exhausted in year ${depletedYear}. A lower withdrawal, a higher return or a shorter horizon would extend it.`]
          : []),
        ...(withdrawalRate > 5
          ? [`A ${pct(withdrawalRate, 1)} initial withdrawal rate is above the common 4% starting point and is more likely to run out over 30 years.`]
          : []),
      ],
      charts: [
        {
          type: "line",
          title: "Portfolio balance",
          subtitle: "Withdrawals rise with inflation; the remaining balance grows at the assumed return.",
          labels: ["Start", ...rows.map((row) => `Yr ${row.year}`)],
          fmt: "money",
          series: [
            {
              name: "Balance",
              values: [Math.max(0, v.portfolio), ...rows.map((row) => row.end)],
              fill: true,
            },
          ],
        },
      ],
      table: {
        title: "Year-by-year withdrawals",
        columns: ["Year", "Start balance", "Withdrawal", "Growth", "End balance"],
        rows: rows.map((row) => [
          `Year ${row.year}`,
          money(row.start),
          money(row.withdrawal),
          money(row.growth),
          money(row.end),
        ]),
      },
      notes: [
        "The withdrawal happens at the start of each year, then the remaining balance grows at the assumed return. That ordering is slightly conservative.",
        "Returns are a constant average. Real portfolios experience sequence-of-returns risk: a bad first few years hurts much more than the same losses later.",
        "The 4% rule is a rough starting point from historical US data, not a guarantee. It assumes a 30-year horizon and a diversified portfolio.",
        "Taxes, investment fees and required minimum distributions are not modeled. Withdrawals from traditional accounts are taxable as ordinary income.",
        "Social Security, pensions, annuities and part-time income can reduce how much the portfolio needs to cover.",
      ],
    };
  },
};
