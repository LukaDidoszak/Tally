import { IRS_2026 } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

export default {
  id: "roth-vs-traditional",
  navTitle: "Roth vs. traditional IRA",
  title: "Roth vs. Traditional IRA",
  category: "investing",
  icon: "split",
  blurb: "Pay tax now or later — and see which leaves more.",
  lede: "The difference comes down to your tax rate now versus your tax rate in retirement. This compares the two using the same pre-tax budget, so neither account gets an unfair head start.",

  fields: [
    {
      key: "contribution",
      label: "Annual amount set aside",
      type: "money",
      value: 7500,
      min: 0,
      step: 100,
      hint: "Pre-tax equivalent. The 2026 IRA limit is $7,500, plus $1,100 at 50+.",
      group: "Your plan",
      slider: { min: 500, max: 15000, step: 100 },
    },
    {
      key: "years",
      label: "Years until retirement",
      type: "number",
      value: 30,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Your plan",
      slider: { min: 1, max: 50, step: 1 },
    },
    {
      key: "annualReturn",
      label: "Annual return",
      type: "percent",
      value: 7,
      min: 0,
      max: 15,
      step: 0.1,
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "taxNow",
      label: "Your tax rate today",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 0.5,
      hint: "Marginal federal + state rate on the next dollar.",
      group: "Taxes",
    },
    {
      key: "taxRetire",
      label: "Tax rate in retirement",
      type: "percent",
      value: 22,
      min: 0,
      max: 50,
      step: 0.5,
      hint: "The rate you expect on withdrawals.",
      group: "Taxes",
    },
  ],

  compute(v) {
    const years = Math.max(1, v.years);
    const r = v.annualReturn / 100;
    const factor = r === 0 ? years : (Math.pow(1 + r, years) - 1) / r;

    const annual = Math.max(0, v.contribution);
    const tradGross = annual * factor;
    const rothStart = annual * (1 - v.taxNow / 100);
    const rothGross = rothStart * factor;

    const tradAfterTax = tradGross * (1 - v.taxRetire / 100);
    const rothAfterTax = rothGross;
    const difference = rothAfterTax - tradAfterTax;
    const rothWins = difference >= 0;

    const labels = ["Now"];
    const tradSeries = [0];
    const rothSeries = [0];
    for (let year = 1; year <= years; year += 1) {
      const f = r === 0 ? year : (Math.pow(1 + r, year) - 1) / r;
      labels.push(`Yr ${year}`);
      tradSeries.push(annual * f * (1 - v.taxRetire / 100));
      rothSeries.push(annual * (1 - v.taxNow / 100) * f);
    }

    const rothTaxPaid = annual * years * (v.taxNow / 100);
    const tradTaxAtEnd = tradGross - tradAfterTax;

    return {
      hero: {
        label: `${rothWins ? "Roth" : "Traditional"} leaves more after tax`,
        value: money(Math.abs(difference)),
        note: rothWins
          ? `The Roth finish is ${money(Math.abs(difference))} ahead because you expect a lower tax bill now than later.`
          : `Traditional wins here because you expect to withdraw at a lower rate than you pay today.`,
      },
      kpis: [
        { label: "Traditional after tax", value: money(tradAfterTax) },
        { label: "Roth after tax", value: money(rothAfterTax) },
        {
          label: "Break-even rate",
          value: pct(v.taxNow, 1),
          note: "Same result if retirement rate matches",
        },
        { label: "Tax paid on Roth", value: money(rothTaxPaid), note: "Over the whole period" },
      ],
      rows: [
        { label: "Pre-tax amount per year", value: money(annual) },
        { label: "Traditional balance before tax", value: money(tradGross) },
        { label: "Tax at withdrawal", value: money(tradTaxAtEnd) },
        { label: "Traditional after tax", value: money(tradAfterTax) },
        { label: "Roth amount invested", value: money(rothStart), note: "after paying tax now" },
        { label: "Roth after tax", value: money(rothAfterTax) },
        {
          label: rothWins ? "Roth advantage" : "Traditional advantage",
          value: money(Math.abs(difference)),
          total: true,
          tone: "positive",
        },
      ],
      breakdownTitle: "The same budget, two tax paths",
      warnings:
        annual > IRS_2026.ira + IRS_2026.iraCatchUp
          ? [
              `The 2026 IRA limit is ${money(IRS_2026.ira)} (${money(IRS_2026.ira + IRS_2026.iraCatchUp)} at 50+). Anything above that would need a workplace plan or a taxable account.`,
            ]
          : [],
      charts: [
        {
          type: "line",
          title: "After-tax value over time",
          subtitle: "Traditional is shown after the retirement tax haircut; Roth is already tax-free.",
          labels,
          fmt: "money",
          series: [
            { name: "Traditional", values: tradSeries, fill: true },
            { name: "Roth", values: rothSeries, color: "var(--chart-2)" },
          ],
        },
        {
          type: "bar",
          title: "Final after-tax value",
          subtitle: `Contributing ${money(annual)} a year for ${years} years at ${pct(v.annualReturn, 1)}.`,
          labels: ["Traditional", "Roth"],
          fmt: "money",
          series: [{ name: "After tax", values: [tradAfterTax, rothAfterTax] }],
        },
      ],
      table: {
        title: "Value by year",
        columns: ["Year", "Traditional after tax", "Roth after tax"],
        rows: labels.slice(1).map((label, index) => [
          label,
          money(tradSeries[index + 1]),
          money(rothSeries[index + 1]),
        ]),
      },
      notes: [
        "Both accounts invest the same pre-tax budget: the traditional IRA invests the full amount, while the Roth IRA pays tax first and invests what is left. That is the fairest apples-to-apples comparison.",
        "The model assumes contributions land at the end of each year, a constant return, and a single tax rate at withdrawal. Real withdrawals are taxed progressively.",
        `2026 IRA limit is ${money(IRS_2026.ira)} under 50, or ${money(IRS_2026.ira + IRS_2026.iraCatchUp)} at 50+. Contributions above that need a workplace plan or a taxable account.`,
        "Roth IRA eligibility phases out at higher incomes. Traditional IRA deductibility also depends on income and whether you have a workplace plan. Neither rule is modeled here.",
        "Traditional withdrawals are required after age 73 in most cases (RMDs); Roth IRAs have no lifetime RMDs. State taxes, estate planning and tax diversification can all change the answer.",
        "Many people use both: traditional contributions for the current deduction, Roth money for tax-free flexibility later.",
      ],
    };
  },
};
