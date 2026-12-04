import { money, num, pct } from "../lib/format.js";

/**
 * Accept a pasted series of annual returns. Percent signs and parentheses
 * around negatives are fine; non-numeric tokens are reported, not zeroed.
 */
function parseSeries(text) {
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

function sampleCovariance(left, right) {
  if (left.length < 2 || left.length !== right.length) return 0;
  const leftMean = mean(left);
  const rightMean = mean(right);
  return (
    left.reduce(
      (sum, value, index) => sum + (value - leftMean) * (right[index] - rightMean),
      0
    ) /
    (left.length - 1)
  );
}

function equityCurve(values) {
  const curve = [100];
  for (const value of values) {
    curve.push(curve[curve.length - 1] * (1 + value / 100));
  }
  return curve;
}

function drawdowns(curve) {
  const result = [];
  let peak = curve[0] || 0;
  for (const value of curve) {
    peak = Math.max(peak, value);
    result.push(peak > 0 ? ((peak - value) / peak) * 100 : 0);
  }
  return result;
}

function maxDrawdown(curve) {
  return Math.max(0, ...drawdowns(curve));
}

export default {
  id: "portfolio-risk",
  navTitle: "Portfolio risk",
  title: "Portfolio Risk, Beta & Stress Test",
  category: "investing",
  icon: "chart",
  blurb: "Beta, alpha, correlation, VaR and a market shock on a pasted return series.",
  lede: "Risk is more than a single volatility number. Paste your annual returns and a benchmark to see how the portfolio moves with the market, how much of the return came from that exposure, and what a bad tail year or a market shock could cost.",

  fields: [
    {
      key: "returns",
      label: "Portfolio annual returns (%)",
      type: "textarea",
      value: "12, 8, -4, 18, 6, -12, 22, 9, 3, 15, -7, 11",
      rows: 5,
      placeholder: "12, 8, -4, 18 …",
      hint: "One return per year, separated by commas, spaces or new lines. Enter 8 for 8%, not 0.08.",
      group: "Return series",
    },
    {
      key: "benchmark",
      label: "Benchmark annual returns (%)",
      type: "textarea",
      value: "10, 7, -2, 15, 5, -10, 18, 8, 4, 12, -5, 9",
      rows: 5,
      placeholder: "Same number of annual returns as the portfolio",
      hint: "Use the same years as the portfolio. A different length disables beta, alpha and correlation.",
      group: "Return series",
    },
    {
      key: "riskFree",
      label: "Risk-free rate",
      type: "percent",
      value: 2,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "Used for alpha. A short-term Treasury rate is the usual proxy.",
      group: "Return series",
    },
    {
      key: "marketShock",
      label: "Stress-test market return",
      type: "percent",
      value: -20,
      min: -60,
      max: 0,
      step: 1,
      hint: "A hypothetical market move. The portfolio's estimated response is beta times this shock.",
      group: "Stress test",
      slider: { min: -50, max: 0, step: 1 },
    },
  ],

  compute(v) {
    const portfolio = parseSeries(v.returns);
    const benchmark = parseSeries(v.benchmark);
    const riskFree = Math.max(0, Number(v.riskFree) || 0);
    const shock = Math.min(0, Math.max(-60, Number(v.marketShock) || 0));
    const values = portfolio.values;
    const n = values.length;
    const valid = portfolio.invalid.length === 0 && n >= 2;

    if (!valid) {
      return {
        hero: {
          label: "Add at least two annual returns",
          value: "—",
          note:
            portfolio.invalid.length > 0
              ? `These entries are not numbers: ${portfolio.invalid.slice(0, 5).join(", ")}.`
              : "Risk statistics need at least two observations.",
        },
        kpis: [
          { label: "Observations", value: num(n) },
          { label: "Invalid entries", value: num(portfolio.invalid.length) },
          { label: "Risk-free rate", value: pct(riskFree, 1) },
        ],
        rows: [
          { label: "Portfolio observations", value: num(n) },
          { label: "Invalid entries", value: num(portfolio.invalid.length) },
          { label: "Minimum needed", value: "2" },
          { label: "Benchmark observations", value: num(benchmark.values.length) },
          { label: "Stress shock", value: pct(shock, 0) },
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
          "A return of 10 means +10%; use -10 for a loss. The series is treated as annual observations in the order entered.",
          "This is an estimate for planning, not investment advice or a performance report.",
        ],
        links: [
          {
            label: "Return analytics",
            description: "Volatility, Sharpe, Sortino and drawdown from the same series.",
            href: "#/portfolio-analytics",
          },
          {
            label: "Stress-test retirement withdrawals",
            description: "See how a bad early sequence changes a retirement plan.",
            href: "#/monte-carlo",
          },
        ],
      };
    }

    const average = mean(values);
    const volatility = sampleVolatility(values);
    const curve = equityCurve(values);
    const drawdownCurve = drawdowns(curve);
    const worstDrawdown = maxDrawdown(curve);
    const best = Math.max(...values);
    const worst = Math.min(...values);
    const finalIndex = curve[curve.length - 1];

    const benchmarkAligned =
      benchmark.invalid.length === 0 &&
      benchmark.values.length === n &&
      n >= 2;
    const benchmarkValues = benchmarkAligned ? benchmark.values : [];
    const benchmarkAverage = benchmarkAligned ? mean(benchmarkValues) : null;
    const benchmarkVolatility = benchmarkAligned ? sampleVolatility(benchmarkValues) : null;
    const benchmarkCurve = benchmarkAligned ? equityCurve(benchmarkValues) : null;

    let beta = null;
    let alpha = null;
    let correlation = null;
    let rSquared = null;
    let stressReturn = null;

    if (benchmarkAligned) {
      const covariance = sampleCovariance(values, benchmarkValues);
      const varianceBenchmark = sampleVolatility(benchmarkValues) ** 2;
      if (varianceBenchmark > 0) {
        beta = covariance / varianceBenchmark;
        alpha = average - (riskFree + beta * (benchmarkAverage - riskFree));
        stressReturn = beta * shock;
      }
      if (volatility > 0 && benchmarkVolatility > 0) {
        correlation = covariance / (volatility * benchmarkVolatility);
        rSquared = correlation ** 2;
      }
    }

    const sorted = [...values].sort((left, right) => left - right);
    const tailCount = Math.max(1, Math.ceil(n * 0.05));
    const tailAverage = mean(sorted.slice(0, tailCount));
    const var95 = Math.max(0, -(average - 1.645 * volatility));
    const cvar95 = Math.max(0, -tailAverage);

    const labels = ["Start", ...values.map((_, index) => `Year ${index + 1}`)];
    const chartSeries = [
      { name: "Portfolio", values: curve, fill: true },
      ...(benchmarkCurve
        ? [{ name: "Benchmark", values: benchmarkCurve, color: "var(--chart-2)" }]
        : []),
    ];

    const tableRows = values.map((value, index) => [
      `Year ${index + 1}`,
      pct(value, 2),
      benchmarkAligned ? pct(benchmarkValues[index], 2) : "—",
      money(curve[index + 1], 2),
      pct(drawdownCurve[index + 1], 1),
    ]);

    const warnings = [];
    if (portfolio.invalid.length) {
      warnings.push(
        `These portfolio entries are not numbers and were skipped: ${portfolio.invalid
          .slice(0, 5)
          .join(", ")}.`
      );
    }
    if (benchmark.invalid.length) {
      warnings.push(
        `The benchmark has non-numeric entries (${benchmark.invalid
          .slice(0, 5)
          .join(", ")}); beta and alpha were not calculated.`
      );
    } else if (benchmark.values.length && !benchmarkAligned) {
      warnings.push(
        `The benchmark has ${num(benchmark.values.length)} returns but the portfolio has ${num(
          n
        )}. Use the same years for both to calculate beta, alpha and correlation.`
      );
    }
    if (n < 10) {
      warnings.push(
        "Fewer than ten observations makes beta, volatility and tail estimates very sensitive to one or two years."
      );
    }
    if (benchmarkAligned && benchmarkVolatility === 0) {
      warnings.push(
        "Every benchmark return is identical, so the benchmark has no variance and beta cannot be calculated from it."
      );
    }
    if (volatility === 0) {
      warnings.push("Every portfolio return is identical, so volatility and the risk ratios are not meaningful.");
    }
    if (beta !== null && beta < 0) {
      warnings.push(
        "Beta is negative: in this sample the portfolio moved opposite the benchmark. That can be diversification, but with a short series it can also be noise."
      );
    }
    if (worstDrawdown > 30) {
      warnings.push(
        `The worst peak-to-trough decline in this series is ${pct(
          worstDrawdown,
          1
        )}. Check that you could stay invested through a decline that size.`
      );
    }
    if (beta !== null && shock < 0) {
      warnings.push(
        `A ${pct(shock, 0)} market shock with a beta of ${num(
          beta,
          2
        )} implies an estimated portfolio return of ${pct(
          stressReturn,
          1
        )}. Diversification and non-linear reactions can make the actual result different.`
      );
    }

    return {
      hero:
        beta !== null
          ? {
              label: "Beta vs. benchmark",
              value: num(beta, 2),
              note: `Alpha ${pct(alpha, 2)} · correlation ${num(
                correlation,
                2
              )} · ${num(n)} annual observations.`,
            }
          : {
              label: "Annual volatility",
              value: pct(volatility, 2),
              note: "Add a benchmark with the same number of years to calculate beta and alpha.",
            },
      kpis: [
        {
          label: "Volatility",
          value: pct(volatility, 2),
          note: "Sample standard deviation",
        },
        {
          label: "Beta",
          value: beta === null ? "—" : num(beta, 2),
          note: beta === null ? "Needs aligned benchmark" : "Sensitivity to the benchmark",
        },
        {
          label: "Alpha",
          value: alpha === null ? "—" : pct(alpha, 2),
          note: alpha === null ? "Needs aligned benchmark" : "Return beyond beta exposure",
        },
        {
          label: "VaR 95%",
          value: pct(var95, 1),
          note: "One-year parametric loss threshold",
        },
      ],
      rows: [
        { label: "Observations", value: num(n) },
        { label: "Average annual return", value: pct(average, 2) },
        { label: "Volatility", value: pct(volatility, 2) },
        {
          label: "Benchmark average",
          value: benchmarkAverage === null ? "—" : pct(benchmarkAverage, 2),
        },
        {
          label: "Benchmark volatility",
          value: benchmarkVolatility === null ? "—" : pct(benchmarkVolatility, 2),
        },
        { label: "Beta", value: beta === null ? "—" : num(beta, 2) },
        {
          label: "Correlation",
          value: correlation === null ? "—" : num(correlation, 2),
        },
        { label: "R-squared", value: rSquared === null ? "—" : num(rSquared, 2) },
        {
          label: `Alpha vs. ${pct(riskFree, 1)} risk-free`,
          value: alpha === null ? "—" : pct(alpha, 2),
        },
        { label: "Value at risk 95%", value: pct(var95, 1) },
        { label: "Conditional VaR 95%", value: pct(cvar95, 1) },
        {
          label: `Stress return (${pct(shock, 0)} market)`,
          value: stressReturn === null ? "—" : pct(stressReturn, 1),
        },
        { label: "Maximum drawdown", value: pct(worstDrawdown, 1) },
        { label: "Best year", value: pct(best, 2) },
        { label: "Worst year", value: pct(worst, 2) },
        { label: "$100 grew to", value: money(finalIndex, 2), total: true },
      ],
      breakdownTitle: "Risk and benchmark statistics",
      warnings,
      charts: [
        {
          type: "line",
          title: "Growth of $100",
          subtitle: "The path if the annual returns happened in the order entered.",
          labels,
          fmt: "money",
          series: chartSeries,
        },
      ],
      table: {
        title: "Year-by-year returns and drawdown",
        columns: ["Year", "Portfolio", "Benchmark", "Portfolio $100", "Drawdown"],
        rows: tableRows,
      },
      notes: [
        "Beta measures how much the portfolio moved per unit of benchmark movement in this sample: covariance divided by benchmark variance. A beta of 1.2 means the portfolio moved about 20% more than the benchmark, not that it will do so next year.",
        "Alpha is Jensen's alpha: the average portfolio return minus the return explained by the risk-free rate and beta times the benchmark's excess return. It is a sample statistic, not proof of skill, and it is very noisy over short periods.",
        "Value at risk here is parametric: mean minus 1.645 standard deviations for a 95% one-year threshold. It assumes returns are roughly normal, which understates fat tails and cannot capture a crash that has not happened in the sample.",
        "Conditional VaR (expected shortfall) averages the worst 5% of the observed years. It answers a different question from VaR: if the tail is hit, how bad is it on average?",
        "The stress test is mechanical: beta times the hypothetical market return. Real portfolios have options, credit risk, sector concentration and correlations that change in a crisis, so the actual loss can be larger.",
        "The maximum drawdown is measured on the growth-of-$100 curve without contributions or withdrawals. Adding money during a decline changes the dollar loss but not the percentage drawdown of the invested balance.",
        "Returns are user-supplied and annual. A short, hand-picked or back-filled series can make any strategy look safe or dangerous. Past returns do not reliably predict future returns.",
        "This is a planning estimate, not investment advice, a performance report or a risk-management system.",
      ],
      links: [
        {
          label: "Return analytics",
          description: "Sharpe, Sortino, CAGR and the same drawdown from this series.",
          href: "#/portfolio-analytics",
        },
        {
          label: "Monte Carlo retirement",
          description: "Turn return and volatility assumptions into a range of outcomes.",
          href: "#/monte-carlo",
        },
        {
          label: "Historical backtest",
          description: "See how a portfolio would have behaved through real market history.",
          href: "#/historical-backtest",
        },
        {
          label: "Rebalance the portfolio",
          description: "Bring the risk exposure back to its target after a big move.",
          href: "#/portfolio-rebalance",
        },
      ],
    };
  },
};
