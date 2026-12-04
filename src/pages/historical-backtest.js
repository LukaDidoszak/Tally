import { data as MARKET, meta as MARKET_META } from "../data/market/returns-1970-2025.js";
import { money, num, pct } from "../lib/format.js";

function clamp(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function blend(stock, bond, stockAllocation) {
  const weight = stockAllocation / 100;
  return stock * weight + bond * (1 - weight);
}

function drawdown(curve) {
  let peak = curve[0] || 0;
  let worst = 0;
  for (const value of curve) {
    peak = Math.max(peak, value);
    if (peak > 0) worst = Math.max(worst, ((peak - value) / peak) * 100);
  }
  return worst;
}

export default {
  id: "historical-backtest",
  navTitle: "Historical backtest",
  title: "Historical Stock & Bond Backtest",
  category: "investing",
  icon: "chart",
  blurb: "Replay actual 1970–2025 stock and bond returns on a simple portfolio.",
  lede:
    "Simulations are useful, but history is the sequence we actually lived through. This page replays annual U.S. stock and 10-year Treasury returns from 1970 through 2025, with a stock/bond mix, monthly contributions and optional inflation-adjusted withdrawals.",

  sources: [
    { label: "Damodaran historical returns", url: MARKET_META.sourceUrl },
    { label: "Source spreadsheet", url: MARKET_META.extractUrl },
  ],

  fields: [
    {
      key: "startYear",
      label: "Start year",
      type: "number",
      value: 1970,
      min: 1970,
      max: 2025,
      step: 1,
      hint: "The bundled series covers 1970–2025.",
      group: "The window",
    },
    {
      key: "endYear",
      label: "End year",
      type: "number",
      value: 2025,
      min: 1970,
      max: 2025,
      step: 1,
      group: "The window",
    },
    {
      key: "initial",
      label: "Starting investment",
      type: "money",
      value: 10000,
      min: 0,
      step: 1000,
      group: "The portfolio",
      slider: { min: 0, max: 1000000, step: 5000 },
    },
    {
      key: "monthly",
      label: "Monthly contribution",
      type: "money",
      value: 500,
      min: 0,
      step: 50,
      group: "The portfolio",
      slider: { min: 0, max: 5000, step: 50 },
    },
    {
      key: "stockAllocation",
      label: "Stock allocation",
      type: "percent",
      value: 60,
      min: 0,
      max: 100,
      step: 5,
      hint: "The rest is invested in 10-year U.S. Treasury bonds. Rebalanced annually.",
      group: "The portfolio",
      slider: { min: 0, max: 100, step: 5 },
    },
    {
      key: "annualWithdrawal",
      label: "Annual withdrawal",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Taken in equal monthly amounts, starting in the first month.",
      group: "Withdrawals",
    },
    {
      key: "inflationAdjust",
      label: "Raise withdrawals with inflation",
      type: "toggle",
      value: false,
      hint: "Uses the inflation rate below, not the CPI series, so it is an assumption rather than a historical replay.",
      group: "Withdrawals",
    },
    {
      key: "inflation",
      label: "Inflation assumption",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 15,
      step: 0.1,
      group: "Withdrawals",
    },
  ],

  compute(v) {
    let start = Math.round(clamp(v.startYear, 1970, 2025));
    let end = Math.round(clamp(v.endYear, 1970, 2025));
    const warnings = [];
    if (start > end) {
      [start, end] = [end, start];
      warnings.push(`The start year was after the end year, so the window was reversed to ${start}–${end}.`);
    }
    if (Number(v.startYear) < 1970 || Number(v.startYear) > 2025 || Number(v.endYear) < 1970 || Number(v.endYear) > 2025) {
      warnings.push("The window was clamped to the bundled 1970–2025 range.");
    }

    const allocation = clamp(v.stockAllocation, 0, 100);
    const initial = Math.max(0, Number(v.initial) || 0);
    const monthly = Math.max(0, Number(v.monthly) || 0);
    const annualWithdrawal = Math.max(0, Number(v.annualWithdrawal) || 0);
    const inflation = clamp(v.inflation, 0, 15);
    const rows = MARKET.returns.filter((row) => row.year >= start && row.year <= end);

    if (rows.length === 0) {
      return {
        hero: { label: "No historical window", value: "$0", note: "Choose years inside 1970–2025." },
        kpis: [{ label: "Years selected", value: "0" }],
        rows: [{ label: "Years selected", value: "0" }],
        warnings: ["Choose a start and end year inside 1970–2025."],
        charts: [],
        notes: ["The bundled series covers 1970–2025."],
      };
    }

    let balance = initial;
    let withdrawal = annualWithdrawal;
    let totalContributions = initial;
    let index = 100;
    const indexCurve = [100];
    const tableRows = [];
    let depletedYear = null;

    for (const row of rows) {
      const annual = blend(row.stock, row.bond, allocation);
      index *= 1 + annual / 100;
      indexCurve.push(index);
      const monthlyRate = Math.pow(1 + annual / 100, 1 / 12) - 1;
      const monthlyWithdrawal = withdrawal / 12;

      for (let month = 0; month < 12; month += 1) {
        balance = balance * (1 + monthlyRate) + monthly;
        totalContributions += monthly;
        if (monthlyWithdrawal > 0) balance -= monthlyWithdrawal;
        if (balance < 0) balance = 0;
      }

      if (balance <= 0 && depletedYear === null) depletedYear = row.year;
      tableRows.push({
        year: row.year,
        stock: row.stock,
        bond: row.bond,
        annual,
        balance,
        index,
      });

      if (v.inflationAdjust) withdrawal *= 1 + inflation / 100;
    }

    const years = rows.length;
    const final = tableRows[tableRows.length - 1];
    const cagr = index > 0 ? (Math.pow(index / 100, 1 / years) - 1) * 100 : 0;
    const best = tableRows.reduce((winner, row) => (row.annual > winner.annual ? row : winner), tableRows[0]);
    const worst = tableRows.reduce((loser, row) => (row.annual < loser.annual ? row : loser), tableRows[0]);
    const maxDrawdown = drawdown(indexCurve);
    const realFinal = v.inflationAdjust
      ? final.balance / Math.pow(1 + inflation / 100, years)
      : final.balance;

    if (depletedYear !== null) {
      warnings.push(`The portfolio reaches $0 in ${depletedYear}. Later contributions can restart it in this model, but the withdrawal plan is not sustainable through the full window.`);
    }
    if (years < 10) {
      warnings.push("A window shorter than ten years is dominated by one or two market events. It is a scenario, not a long-run average.");
    }
    if (allocation === 0) {
      warnings.push("With 0% stocks, the result is a pure 10-year Treasury bond replay. It still has interest-rate and inflation risk.");
    }
    if (allocation === 100) {
      warnings.push("With 100% stocks, the result has no bond ballast. The historical drawdown is shown before fees, taxes and investor behavior.");
    }

    return {
      hero: {
        label: `Balance at the end of ${end}`,
        value: money(final.balance),
        note: `${money(totalContributions)} contributed in total. ${v.inflationAdjust ? `About ${money(realFinal)} in today's dollars at ${pct(inflation, 1)} inflation.` : "Nominal dollars; inflation is not removed."}`,
      },
      kpis: [
        {
          label: "Portfolio CAGR",
          value: pct(cagr, 2),
          note: "Time-weighted, before cash flows",
        },
        {
          label: "Max drawdown",
          value: pct(maxDrawdown, 1),
          note: "Peak-to-trough on the growth index",
        },
        {
          label: "Best year",
          value: pct(best.annual, 1),
          note: `${best.year}`,
        },
        {
          label: "Worst year",
          value: pct(worst.annual, 1),
          note: `${worst.year}`,
        },
      ],
      rows: [
        { label: "Window", value: `${start}–${end}` },
        { label: "Years", value: num(years) },
        { label: "Stock allocation", value: pct(allocation, 0) },
        { label: "Starting investment", value: money(initial) },
        { label: "Monthly contribution", value: money(monthly) },
        { label: "Total contributed", value: money(totalContributions) },
        { label: "Annual withdrawal", value: money(annualWithdrawal) },
        { label: "Inflation-adjusted withdrawals", value: v.inflationAdjust ? `Yes · ${pct(inflation, 1)}` : "No" },
        { label: "Portfolio CAGR", value: pct(cagr, 2) },
        { label: "Best year", value: `${pct(best.annual, 1)} (${best.year})` },
        { label: "Worst year", value: `${pct(worst.annual, 1)} (${worst.year})` },
        { label: "Maximum drawdown", value: pct(maxDrawdown, 2) },
        { label: "Ending balance", value: money(final.balance), total: true },
        ...(v.inflationAdjust
          ? [{ label: "Ending balance in today's dollars", value: money(realFinal), total: true }]
          : []),
      ],
      breakdownTitle: "The historical replay",
      warnings,
      charts: [
        {
          type: "line",
          title: "Portfolio balance",
          subtitle: "Monthly contributions and withdrawals are applied using each year's blended return.",
          labels: ["Start", ...tableRows.map((row) => `${row.year}`)],
          fmt: "money",
          series: [{ name: "Balance", values: [initial, ...tableRows.map((row) => row.balance)], fill: true }],
        },
        {
          type: "line",
          title: "Growth of $100",
          subtitle: "A cash-flow-free index of the selected stock/bond mix, rebased to 100.",
          labels: ["Start", ...tableRows.map((row) => `${row.year}`)],
          fmt: "money",
          series: [{ name: "Index", values: indexCurve, color: "var(--chart-2)" }],
        },
      ],
      table: {
        title: "Year-by-year historical return",
        columns: ["Year", "Stocks", "Bonds", "Blend", "Ending balance", "Index"],
        rows: tableRows.map((row) => [
          `${row.year}`,
          pct(row.stock, 2),
          pct(row.bond, 2),
          pct(row.annual, 2),
          money(row.balance),
          money(row.index, 2),
        ]),
      },
      notes: [
        "Stock returns are the S&P 500 total return, including dividends. Bond returns are 10-year U.S. Treasury bond returns. Both are nominal annual percentages from Aswath Damodaran's January 2026 update of the historical returns table.",
        "The portfolio is rebalanced to the selected stock/bond mix once a year. Monthly contributions and withdrawals use a monthly equivalent of that year's blended annual return, so the intra-year path is an approximation, not a replay of monthly prices.",
        "CAGR is time-weighted and ignores the size and timing of contributions. It answers how the selected mix compounded, not the return on the dollars you personally invested. The ending balance includes the cash flows.",
        "The maximum drawdown is measured on the growth-of-$100 index before contributions and withdrawals. A real account's dollar drawdown can look different because money is added or spent along the way.",
        "Withdrawals are taken in equal monthly amounts. The inflation toggle raises them by the inflation assumption you enter, not by the actual CPI series, so that version is not a pure historical replay.",
        "The 1970–2025 window is one path through one country's markets. It includes stagflation, the 1982 bond rally, the 2000–02 and 2008 drawdowns and the 2022 stock/bond decline, but it is still a small sample and not a forecast.",
        "Taxes, fund fees, trading costs, fund tracking error and investor behavior are not modeled. A real backtest needs the actual funds, cash-flow dates and costs.",
      ],
      links: [
        {
          label: "Run a seeded Monte Carlo",
          description: "Compare the historical path with thousands of simulated ones.",
          href: "#/monte-carlo",
        },
        {
          label: "Plan retirement withdrawals",
          description: "Test a constant inflation-adjusted withdrawal against a portfolio.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Analyze your own return series",
          description: "Paste annual returns and calculate volatility, Sharpe and drawdown.",
          href: "#/portfolio-analytics",
        },
      ],
    };
  },
};
