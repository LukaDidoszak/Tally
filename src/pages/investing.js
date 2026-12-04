import { grow } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

export default {
  id: "investing",
  navTitle: "Quick growth",
  title: "Quick Compound Growth Projection",
  category: "investing",
  icon: "chart",
  blurb: "A one-scenario projection of a lump sum and a monthly habit.",
  lede: "A quick projection of one plan: a lump sum, a monthly contribution, a return and time. For present value, target contributions, required rates or years, or different compounding frequencies, use the TVM workbench.",

  fields: [
    {
      key: "initial",
      label: "Starting amount",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      group: "Your plan",
      slider: { min: 0, max: 100000, step: 500 },
    },
    {
      key: "monthly",
      label: "Monthly contribution",
      type: "money",
      value: 500,
      min: 0,
      step: 25,
      group: "Your plan",
      slider: { min: 0, max: 3000, step: 25 },
    },
    {
      key: "annualReturn",
      label: "Expected annual return",
      type: "percent",
      value: 7,
      min: -20,
      max: 20,
      step: 0.1,
      hint: "A broad stock index has historically returned roughly 7% after inflation, but not in a straight line.",
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "years",
      label: "Years invested",
      type: "number",
      value: 30,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Assumptions",
      slider: { min: 1, max: 50, step: 1 },
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Used to show the balance in today's dollars.",
      group: "Assumptions",
    },
  ],

  compute(v) {
    const years = Math.max(1, v.years);
    const result = grow({
      initial: v.initial,
      monthly: v.monthly,
      annualReturn: v.annualReturn,
      years,
    });

    const realBalance = result.balance / Math.pow(1 + v.inflation / 100, years);
    const realContributed = result.contributed / Math.pow(1 + v.inflation / 100, years);
    const doubling = v.annualReturn > 0 ? 72 / v.annualReturn : Infinity;

    const labels = result.series.map((point) => (point.year === 0 ? "Now" : `Yr ${point.year}`));

    return {
      hero: {
        label: `Balance after ${years} years`,
        value: money(result.balance),
        note: `${money(result.contributed)} contributed · ${money(result.growth)} from investment growth.`,
      },
      kpis: [
        { label: "Total contributed", value: money(result.contributed) },
        { label: "Investment growth", value: money(result.growth) },
        { label: "In today's dollars", value: money(realBalance), note: `${pct(v.inflation, 1)} inflation` },
        {
          label: "Money doubles",
          value: Number.isFinite(doubling) ? `~${doubling.toFixed(0)} yrs` : "—",
          note: "At this return, before inflation",
        },
      ],
      rows: [
        { label: "Starting amount", value: money(v.initial) },
        { label: "Monthly contributions", value: money(v.monthly) },
        { label: "Total contributed", value: money(result.contributed) },
        { label: "Growth", value: money(result.growth), tone: "positive" },
        { label: "Balance in today's dollars", value: money(realBalance) },
        { label: "Contributions in today's dollars", value: money(realContributed) },
      ],
      breakdownTitle: "Where the money comes from",
      charts: [
        {
          type: "area",
          title: "Balance vs. contributions",
          subtitle: "The gap is compound growth. Contributions are added at the end of each month.",
          labels,
          fmt: "money",
          series: [
            { name: "Portfolio balance", values: result.series.map((point) => point.balance) },
            {
              name: "Money contributed",
              values: result.series.map((point) => point.contributed),
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
      ],
      table: {
        title: "Year-by-year growth",
        columns: ["Year", "Contributed", "Balance", "Growth", "In today's $"],
        rows: result.series
          .filter((point) => point.year > 0)
          .map((point) => [
            `Year ${point.year}`,
            money(point.contributed),
            money(point.balance),
            money(point.balance - point.contributed),
            money(point.balance / Math.pow(1 + v.inflation / 100, point.year)),
          ]),
      },
      links: [
        {
          label: "Solve the other variables in the TVM workbench",
          description: "The workbench handles present value, target contributions, required rates and years, and different compounding frequencies.",
          href: "#/tvm",
        },
      ],
      notes: [
        "Returns are applied monthly at a constant rate. Real markets fall, stall and recover; a smooth 7% line is a planning tool, not a forecast.",
        "The model ignores fund expense ratios, trading costs and taxes, all of which reduce real returns. A 1% annual fee can take a meaningful bite over decades.",
        "Inflation adjustment uses the same rate every year and shows what the ending balance would buy in today's dollars.",
        "Past performance does not predict future returns. This is an estimate, not a promise.",
      ],
    };
  },
};
