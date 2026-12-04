import { money, moneyCompact, num, pct } from "../lib/format.js";
import { simulateMonteCarlo } from "../lib/monte-carlo.js";

export default {
  id: "monte-carlo",
  navTitle: "Monte Carlo",
  title: "Seeded Monte Carlo Retirement Projection",
  category: "investing",
  icon: "chart",
  blurb: "A range of retirement outcomes from thousands of seeded market paths.",
  lede:
    "A single average return hides the range of outcomes. This projection runs thousands of deterministic market paths from one seed, then shows the middle, the unlucky tenth and the lucky tenth. Change the seed or inputs to explore the spread; the result is a planning range, not a forecast.",

  sources: [
    {
      label: "SEC investor bulletin on diversification",
      url: "https://www.investor.gov/introduction-investing/investing-basics/glossary/diversification",
    },
  ],

  fields: [
    {
      key: "startingPortfolio",
      label: "Starting portfolio",
      type: "money",
      value: 1000000,
      min: 0,
      step: 10000,
      group: "The plan",
      slider: { min: 0, max: 3000000, step: 25000 },
    },
    {
      key: "annualContribution",
      label: "Annual contribution",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Set this to $0 for a retirement drawdown, or add savings while still working.",
      group: "The plan",
      slider: { min: 0, max: 100000, step: 1000 },
    },
    {
      key: "annualWithdrawal",
      label: "First-year withdrawal",
      type: "money",
      value: 40000,
      min: 0,
      step: 1000,
      hint: "Withdrawn at the end of each year, then increased with inflation.",
      group: "The plan",
      slider: { min: 0, max: 200000, step: 1000 },
    },
    {
      key: "years",
      label: "Years to project",
      type: "number",
      value: 30,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "The plan",
      slider: { min: 5, max: 50, step: 1 },
    },
    {
      key: "expectedReturn",
      label: "Expected annual return",
      type: "percent",
      value: 6.5,
      min: -20,
      max: 30,
      step: 0.1,
      hint: "The arithmetic average return before fees and taxes.",
      group: "Market assumptions",
    },
    {
      key: "volatility",
      label: "Annual volatility",
      type: "percent",
      value: 15,
      min: 0,
      max: 80,
      step: 0.5,
      hint: "Standard deviation of annual returns. A 60/40 portfolio is often lower than an all-stock one.",
      group: "Market assumptions",
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "Raises the withdrawal each year.",
      group: "Market assumptions",
    },
    {
      key: "trials",
      label: "Number of trials",
      type: "number",
      value: 2000,
      min: 100,
      max: 5000,
      step: 100,
      suffix: "runs",
      hint: "Capped at 5,000 so the page stays responsive.",
      group: "Simulation",
    },
    {
      key: "seed",
      label: "Random seed",
      type: "number",
      value: 42,
      min: 0,
      max: 999999999,
      step: 1,
      hint: "The same seed and inputs always produce the same paths.",
      group: "Simulation",
    },
  ],

  compute(v) {
    const result = simulateMonteCarlo({
      startingPortfolio: v.startingPortfolio,
      annualContribution: v.annualContribution,
      years: v.years,
      expectedReturn: v.expectedReturn,
      volatility: v.volatility,
      inflation: v.inflation,
      annualWithdrawal: v.annualWithdrawal,
      trials: v.trials,
      seed: v.seed,
    });

    const labels = ["Now", ...result.bands.slice(1).map((band) => `Yr ${band.year}`)];
    const histogramLabels = result.histogram.map((bin) =>
      bin.from === 0
        ? `$0–${moneyCompact(bin.to)}`
        : `${moneyCompact(bin.from)}–${moneyCompact(bin.to)}`
    );

    const warnings = [];
    if (result.successRate < 50) {
      warnings.push(
        `Only ${pct(result.successRate, 1)} of these paths end with money left. Lower the withdrawal, shorten the horizon or raise the assumed return to see a different range.`
      );
    }
    if (result.successRate === 100) {
      warnings.push(
        "Every path in this seeded run ends with money left. That does not mean the plan is guaranteed; a different seed or a worse sequence can still fail."
      );
    }
    if (result.annualContribution > 0 && result.annualWithdrawal > 0) {
      warnings.push(
        "Contributions and withdrawals are both positive. The model adds the contribution before applying the return, then spends at the end of the year, which is unusual for a retirement plan."
      );
    }
    if (result.annualWithdrawal === 0) {
      warnings.push("The withdrawal is $0, so this is an accumulation projection rather than a drawdown test.");
    }
    if (result.volatility > 25) {
      warnings.push(
        "Volatility above 25% produces very wide paths. Check that the assumption matches the portfolio you actually hold."
      );
    }

    return {
      hero: {
        label: "Paths with money left",
        value: pct(result.successRate, 1),
        note: `${num(result.successCount)} of ${num(result.trials)} seeded paths finish with a balance. The median ending balance is ${money(
          result.median
        )}.`,
      },
      kpis: [
        {
          label: "Median ending balance",
          value: money(result.median),
          note: "50th percentile of the simulated paths",
        },
        {
          label: "Unlucky tenth",
          value: money(result.p10),
          note: "10th percentile — 10% ended below this",
        },
        {
          label: "Lucky tenth",
          value: money(result.p90),
          note: "90th percentile — 10% ended above this",
        },
        {
          label: "Depleted paths",
          value: num(result.depletedCount),
          note: `Out of ${num(result.trials)} runs`,
        },
      ],
      rows: [
        { label: "Starting portfolio", value: money(result.startingPortfolio) },
        { label: "Annual contribution", value: money(result.annualContribution) },
        { label: "First-year withdrawal", value: money(result.annualWithdrawal) },
        { label: "Projection length", value: `${result.years} years` },
        { label: "Expected return", value: pct(result.expectedReturn, 1) },
        { label: "Volatility", value: pct(result.volatility, 1) },
        { label: "Inflation", value: pct(result.inflation, 1) },
        { label: "Trials", value: num(result.trials) },
        { label: "Seed", value: num(result.seed) },
        { label: "Worst simulated ending", value: money(result.minEnding) },
        { label: "10th percentile", value: money(result.p10) },
        { label: "Median", value: money(result.median), total: true },
        { label: "90th percentile", value: money(result.p90) },
        { label: "Best simulated ending", value: money(result.maxEnding) },
        { label: "Success rate", value: pct(result.successRate, 1), total: true },
      ],
      breakdownTitle: "The simulated range",
      warnings,
      charts: [
        {
          type: "line",
          title: "Balance range by year",
          subtitle: "10th, 50th and 90th percentiles across the seeded paths.",
          labels,
          fmt: "money",
          series: [
            { name: "10th percentile", values: result.bands.map((band) => band.p10) },
            {
              name: "Median",
              values: result.bands.map((band) => band.p50),
              fill: true,
            },
            { name: "90th percentile", values: result.bands.map((band) => band.p90) },
          ],
        },
        {
          type: "bar",
          title: "Distribution of ending balances",
          subtitle: `How the ${num(result.trials)} endings fall into ${result.histogram.length} equal-width bins.`,
          labels: histogramLabels,
          fmt: "number",
          series: [
            {
              name: "Trials",
              values: result.histogram.map((bin) => bin.count),
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "Percentiles by year",
        columns: ["Year", "10th percentile", "Median", "90th percentile"],
        rows: result.bands.map((band) => [
          band.year === 0 ? "Now" : `Year ${band.year}`,
          money(band.p10),
          money(band.p50),
          money(band.p90),
        ]),
      },
      notes: [
        "Each path draws an independent annual return from a normal distribution with the expected return and volatility you enter. Real returns cluster, reverse and occasionally jump outside a normal curve.",
        "The model adds the annual contribution, applies the return, then subtracts the withdrawal at the end of the year. The first withdrawal is in year 1 and grows with the inflation rate. A portfolio that reaches zero stays depleted.",
        "The seed controls the pseudo-random sequence. The same seed and inputs produce the same paths and the same percentiles; changing the seed shows how much the sample itself can move the result.",
        "The success rate is the share of paths with any money left after the horizon, not the probability that your plan succeeds. It is sensitive to the return, volatility and withdrawal assumptions, and it is not a forecast.",
        "Taxes, investment fees, required minimum distributions, Social Security, pensions, annuities and long-term care costs are not modeled. A real plan needs a cash-flow and tax model, not only a portfolio balance.",
        "A 10th-percentile result is not a worst case. The simulation can produce paths below it, and the normal-return assumption understates the chance of a prolonged bad sequence.",
      ],
      links: [
        {
          label: "Compare with a constant-return withdrawal plan",
          description: "See the same portfolio with one average return and no randomness.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Estimate retirement income",
          description: "Add Social Security, a pension and a multi-year spending path.",
          href: "#/retirement-income",
        },
        {
          label: "Check the historical sequence",
          description: "Replay actual stock and bond returns instead of simulated ones.",
          href: "#/historical-backtest",
        },
      ],
    };
  },
};
