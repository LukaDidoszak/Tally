import { money, num, pct } from "../lib/format.js";

/**
 * Parse a pasted series of annual returns. Percent signs and parentheses
 * around negative values are accepted; anything else that is not a finite
 * number is reported rather than silently treated as zero.
 */
export function parseReturnSeries(text) {
  const values = [];
  const invalid = [];
  const tokens = String(text ?? "")
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  for (const raw of tokens) {
    let token = raw.replace(/%$/, "");
    if (/^\(.*\)$/.test(token)) token = `-${token.slice(1, -1)}`;
    const value = Number(token);
    if (Number.isFinite(value)) values.push(value);
    else invalid.push(raw);
  }

  return { values, invalid };
}

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function sampleVolatility(values) {
  if (values.length < 2) return 0;
  const average = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);
  return Math.sqrt(Math.max(0, variance));
}

function equityCurve(values) {
  const curve = [100];
  for (const value of values) {
    curve.push(curve[curve.length - 1] * (1 + value / 100));
  }
  return curve;
}

function maxDrawdown(curve) {
  let peak = curve[0] || 0;
  let worst = 0;
  for (const value of curve) {
    peak = Math.max(peak, value);
    if (peak > 0) worst = Math.max(worst, ((peak - value) / peak) * 100);
  }
  return worst;
}

function analyze(values, riskFree) {
  const count = values.length;
  const average = mean(values);
  const volatility = sampleVolatility(values);
  const curve = equityCurve(values);
  const finalIndex = curve[curve.length - 1];
  const cagr = count > 0 && finalIndex > 0 ? (Math.pow(finalIndex / 100, 1 / count) - 1) * 100 : 0;
  const excess = average - riskFree;
  const sharpe = volatility > 0 ? excess / volatility : null;
  const downside = Math.sqrt(
    values.reduce((sum, value) => sum + Math.min(0, value - riskFree) ** 2, 0) / count
  );
  const sortino = downside > 0 ? excess / downside : null;
  const best = count ? Math.max(...values) : 0;
  const worst = count ? Math.min(...values) : 0;

  return {
    count,
    average,
    cagr,
    volatility,
    sharpe,
    sortino,
    downside,
    maxDrawdown: maxDrawdown(curve),
    best,
    worst,
    finalIndex,
    curve,
  };
}

export default {
  id: "portfolio-analytics",
  navTitle: "Return analytics",
  title: "Portfolio Analytics from Pasted Returns",
  category: "investing",
  icon: "chart",
  blurb: "Turn a pasted return series into volatility, Sharpe, Sortino and drawdown.",
  lede:
    "Paste annual returns from a fund, a portfolio or your own record. The page calculates the compound growth rate, volatility, risk-adjusted ratios and the worst peak-to-trough decline. It needs only the series you provide and does not fetch prices or holdings.",

  sources: [
    {
      label: "Investor.gov: return definition",
      url: "https://www.investor.gov/introduction-investing/investing-basics/glossary/return",
    },
  ],

  fields: [
    {
      key: "returns",
      label: "Annual returns (%)",
      type: "textarea",
      value: "12, 8, -4, 18, 6, -12, 22, 9, 3, 15, -7, 11",
      rows: 5,
      placeholder: "12, 8, -4, 18 …",
      hint: "One return per year, separated by commas, spaces or new lines. Enter 8 for 8%, not 0.08.",
      group: "Your series",
    },
    {
      key: "riskFree",
      label: "Risk-free rate",
      type: "percent",
      value: 2,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "Used for the Sharpe and Sortino ratios, not for the growth calculation.",
      group: "Your series",
    },
    {
      key: "benchmark",
      label: "Benchmark returns (optional)",
      type: "textarea",
      value: "",
      rows: 4,
      placeholder: "Optional: same number of annual returns",
      hint: "A benchmark with the same number of years is compared on the chart and in the table.",
      group: "Benchmark",
    },
  ],

  compute(v) {
    const portfolio = parseReturnSeries(v.returns);
    const benchmark = parseReturnSeries(v.benchmark);
    const riskFree = Math.max(0, Number(v.riskFree) || 0);
    const valid = portfolio.invalid.length === 0 && portfolio.values.length >= 2;
    const benchmarkValid =
      benchmark.invalid.length === 0 && benchmark.values.length === portfolio.values.length;

    if (!valid) {
      return {
        hero: {
          label: "Add at least two annual returns",
          value: "$0",
          note:
            portfolio.invalid.length > 0
              ? `These entries are not numbers: ${portfolio.invalid.slice(0, 5).join(", ")}.`
              : "The analytics need at least two observations to calculate a standard deviation.",
        },
        kpis: [
          { label: "Observations", value: num(portfolio.values.length) },
          { label: "Invalid entries", value: num(portfolio.invalid.length) },
          { label: "Risk-free rate", value: pct(riskFree, 1) },
        ],
        rows: [
          { label: "Portfolio observations", value: num(portfolio.values.length) },
          { label: "Invalid entries", value: num(portfolio.invalid.length) },
          { label: "Minimum needed", value: "2" },
          { label: "Benchmark observations", value: num(benchmark.values.length) },
        ],
        breakdownTitle: "What is missing",
        warnings: [
          "Enter at least two annual percentage returns, separated by commas, spaces or new lines.",
          ...(portfolio.invalid.length
            ? [`Remove or correct these non-numeric entries: ${portfolio.invalid.slice(0, 8).join(", ")}.`]
            : []),
        ],
        charts: [],
        notes: [
          "Returns are user-supplied. This page does not fetch prices, holdings, dividends or a benchmark from the internet.",
          "The series is treated as annual percentage changes in the order entered. A return of 10 means +10%; use -10 for a loss.",
          "This is an estimate for planning, not investment advice or a performance report.",
        ],
      };
    }

    const stats = analyze(portfolio.values, riskFree);
    const benchmarkStats = benchmarkValid ? analyze(benchmark.values, riskFree) : null;
    const labels = ["Start", ...portfolio.values.map((_, index) => `Year ${index + 1}`)];

    const warnings = [];
    if (benchmark.invalid.length) {
      warnings.push(
        `The benchmark has non-numeric entries (${benchmark.invalid
          .slice(0, 5)
          .join(", ")}); it was not used.`
      );
    } else if (benchmark.values.length && !benchmarkValid) {
      warnings.push(
        `The benchmark has ${num(benchmark.values.length)} returns but the portfolio has ${num(
          stats.count
        )}. Use the same number of years to compare them directly.`
      );
    }
    if (stats.count < 10) {
      warnings.push(
        "Fewer than ten observations makes volatility, Sharpe and drawdown very sensitive to one year. Treat the ratios as a sketch."
      );
    }
    if (stats.volatility === 0) {
      warnings.push("Every return is identical, so volatility and the Sharpe ratio are not meaningful.");
    }
    if (stats.sharpe !== null && stats.sharpe < 0) {
      warnings.push("The portfolio's average return is below the risk-free rate, so the Sharpe ratio is negative.");
    }
    if (stats.maxDrawdown > 30) {
      warnings.push(
        `The largest peak-to-trough decline is ${pct(stats.maxDrawdown, 1)}. Check that you could stay invested through a decline that size.`
      );
    }

    const tableRows = portfolio.values.map((value, index) => [
      `Year ${index + 1}`,
      pct(value, 2),
      money(stats.curve[index + 1], 2),
      benchmarkStats ? money(benchmarkStats.curve[index + 1], 2) : "—",
    ]);

    const chartSeries = [
      { name: "Portfolio", values: stats.curve, fill: true },
      ...(benchmarkStats
        ? [{ name: "Benchmark", values: benchmarkStats.curve, color: "var(--chart-2)" }]
        : []),
    ];

    return {
      hero: {
        label: "Compound annual growth rate",
        value: pct(stats.cagr, 2),
        note: `${money(stats.finalIndex, 2)} grew from $100 over ${stats.count} annual observations.`,
      },
      kpis: [
        { label: "Volatility", value: pct(stats.volatility, 2), note: "Sample standard deviation" },
        {
          label: "Sharpe ratio",
          value: stats.sharpe === null ? "—" : num(stats.sharpe, 2),
          note: `Excess over ${pct(riskFree, 1)} risk-free`,
        },
        {
          label: "Sortino ratio",
          value: stats.sortino === null ? "—" : num(stats.sortino, 2),
          note: "Downside deviation only",
        },
        {
          label: "Max drawdown",
          value: pct(stats.maxDrawdown, 1),
          note: "Worst peak-to-trough decline",
        },
      ],
      rows: [
        { label: "Observations", value: num(stats.count) },
        { label: "Arithmetic average", value: pct(stats.average, 2) },
        { label: "Compound annual growth rate", value: pct(stats.cagr, 2), total: true },
        { label: "Volatility", value: pct(stats.volatility, 2) },
        { label: "Sharpe ratio", value: stats.sharpe === null ? "—" : num(stats.sharpe, 2) },
        { label: "Sortino ratio", value: stats.sortino === null ? "—" : num(stats.sortino, 2) },
        { label: "Maximum drawdown", value: pct(stats.maxDrawdown, 2) },
        { label: "Best year", value: pct(stats.best, 2) },
        { label: "Worst year", value: pct(stats.worst, 2) },
        { label: "$100 grew to", value: money(stats.finalIndex, 2), total: true },
        ...(benchmarkStats
          ? [
              { label: "Benchmark CAGR", value: pct(benchmarkStats.cagr, 2) },
              {
                label: "Portfolio minus benchmark",
                value: pct(stats.cagr - benchmarkStats.cagr, 2),
              },
            ]
          : []),
      ],
      breakdownTitle: "What the series says",
      warnings,
      charts: [
        {
          type: "line",
          title: "Growth of $100",
          subtitle: "The ending value if the annual returns happened in the order entered.",
          labels,
          fmt: "money",
          series: chartSeries,
        },
        {
          type: "bar",
          title: "Annual returns",
          subtitle: "Each bar is one observation. The order is preserved in the table.",
          labels: portfolio.values.map((_, index) => `Year ${index + 1}`),
          fmt: "percent",
          series: [{ name: "Return", values: portfolio.values, color: "var(--chart-2)" }],
        },
      ],
      table: {
        title: "Return series",
        columns: ["Year", "Return", "Portfolio $100", "Benchmark $100"],
        rows: tableRows,
      },
      notes: [
        "Returns are user-supplied. This page does not fetch prices, holdings, dividends or a benchmark from the internet.",
        "CAGR is the geometric average of the entered series; the arithmetic average can be higher when returns are volatile. Both use the order and values you paste.",
        "Volatility is the sample standard deviation of annual returns. Sharpe divides average excess return by volatility; Sortino divides it by downside deviation below the risk-free rate. Neither ratio accounts for fees, taxes or the timing of contributions.",
        "Maximum drawdown is measured on the growth-of-$100 curve, not on a portfolio with contributions or withdrawals. It shows the worst peak-to-trough decline in this series.",
        "A short or hand-picked series can make any strategy look good or bad. Past returns do not reliably predict future returns, and the order of returns matters for withdrawals.",
        "This is an estimate for planning, not investment advice or a performance report.",
      ],
    };
  },
};
