import { money, pct } from "../lib/format.js";

export default {
  id: "inflation",
  navTitle: "Inflation",
  title: "Inflation Calculator",
  category: "planning",
  icon: "inflation",
  blurb: "What today's dollars buy later, and what later dollars are worth.",
  lede: "Inflation quietly changes the meaning of every number in your plan. See what a purchase will cost in the future, or what a future balance is worth in today's money.",

  fields: [
    {
      key: "amount",
      label: "Amount today",
      type: "money",
      value: 100000,
      min: 0,
      step: 1000,
      group: "The amount",
      slider: { min: 1000, max: 1000000, step: 1000 },
    },
    {
      key: "rate",
      label: "Annual inflation",
      type: "percent",
      value: 3,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "The long-run US average is roughly 3%, but it varies.",
      group: "Assumptions",
      slider: { min: 0, max: 10, step: 0.1 },
    },
    {
      key: "years",
      label: "Years from now",
      type: "number",
      value: 20,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Assumptions",
      slider: { min: 1, max: 50, step: 1 },
    },
    {
      key: "mode",
      label: "Show me",
      type: "select",
      value: "cost",
      cast: "string",
      options: [
        { value: "cost", label: "What it will cost" },
        { value: "power", label: "What it will be worth" },
      ],
      group: "Assumptions",
    },
  ],

  compute(v) {
    const years = Math.max(1, v.years);
    const amount = Math.max(0, v.amount);
    const factor = Math.pow(1 + v.rate / 100, years);
    const futureCost = amount * factor;
    const purchasingPower = amount / factor;
    const cumulative = (factor - 1) * 100;

    const labels = ["Now"];
    const costSeries = [amount];
    const powerSeries = [amount];
    for (let year = 1; year <= years; year += 1) {
      labels.push(`Yr ${year}`);
      const f = Math.pow(1 + v.rate / 100, year);
      costSeries.push(amount * f);
      powerSeries.push(amount / f);
    }

    return {
      hero:
        v.mode === "power"
          ? {
              label: `What ${money(amount)} will be worth in ${years} years`,
              value: money(purchasingPower),
              note: `In today's purchasing power, at ${pct(v.rate, 1)} inflation. That is ${pct(cumulative, 0)} less buying power.`,
            }
          : {
              label: `What ${money(amount)} buys today costs in ${years} years`,
              value: money(futureCost),
              note: `At ${pct(v.rate, 1)} annual inflation. You would need ${money(futureCost - amount)} more for the same thing.`,
            },
      kpis: [
        { label: "Future cost", value: money(futureCost) },
        { label: "Purchasing power", value: money(purchasingPower) },
        { label: "Cumulative inflation", value: pct(cumulative, 0) },
        { label: "Extra needed", value: money(futureCost - amount) },
      ],
      rows: [
        { label: "Amount today", value: money(amount) },
        { label: "Inflation rate", value: pct(v.rate, 1) },
        { label: "Years", value: String(years) },
        { label: "Cost in the future", value: money(futureCost) },
        { label: "Future money in today's dollars", value: money(purchasingPower) },
        { label: "Loss in purchasing power", value: pct(cumulative, 0), tone: "positive" },
        { label: "Amount needed to keep pace", value: money(futureCost), total: true },
      ],
      breakdownTitle: "The arithmetic",
      charts: [
        {
          type: "line",
          title: "Cost vs. purchasing power",
          subtitle: "A fixed amount of money buys less each year; the same basket costs more.",
          labels,
          fmt: "money",
          series: [
            { name: "Future cost of today's basket", values: costSeries, fill: true },
            { name: "Purchasing power of today's cash", values: powerSeries, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Every five years",
        columns: ["Year", "Cost of today's basket", "Value of today's cash"],
        rows: [5, 10, 15, 20, 25, 30, 40, 50]
          .filter((year) => year <= years)
          .map((year) => {
            const f = Math.pow(1 + v.rate / 100, year);
            return [`Year ${year}`, money(amount * f), money(amount / f)];
          }),
      },
      notes: [
        "Inflation is compounded annually at a constant rate. Actual inflation moves around and varies by category — housing, food, healthcare and tuition do not rise in lockstep.",
        "The CPI is a national average. Your personal inflation rate depends on what you actually buy and where you live.",
        "The model ignores taxes. If your savings earn interest, the after-tax return needs to beat inflation to preserve purchasing power.",
        "For long-run planning, 2.5%–3% is a common assumption for US inflation, but no rate is guaranteed.",
      ],
    };
  },
};
