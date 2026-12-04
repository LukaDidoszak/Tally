import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/historical-backtest.js";
import returns, { RETURNS } from "../src/data/market/returns-1970-2025.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the bundled return series is complete and carries provenance", () => {
  assert.equal(returns.meta.id, "market-returns-1970-2025");
  assert.equal(returns.meta.year, 2025);
  assert.match(returns.meta.source, /Damodaran/);
  assert.match(returns.meta.sourceUrl, /histretSP/);
  assert.equal(RETURNS.length, 56);
  assert.equal(RETURNS[0].year, 1970);
  assert.equal(RETURNS.at(-1).year, 2025);
  assert.equal(RETURNS[0].stock, 3.56);
  assert.equal(RETURNS[0].bond, 16.75);
  assert.equal(RETURNS.at(-1).stock, 17.78);
  assert.equal(RETURNS.at(-1).bond, 7.8);
  assert.ok(RETURNS.every((row) => Number.isFinite(row.stock) && Number.isFinite(row.bond)));
});

test("the default 1970–2025 replay reconciles its rows and charts", () => {
  const output = compute();

  assert.equal(row(output, "Window"), "1970–2025");
  assert.equal(row(output, "Years"), "56");
  assert.equal(row(output, "Total contributed"), "$346,000");
  assert.equal(output.table.rows.length, 56);
  assert.equal(output.table.columns.length, 6);
  for (const chart of output.charts) {
    assert.equal(chart.labels.length, 57);
    for (const series of chart.series) {
      assert.equal(series.values.length, 57);
      assert.ok(series.values.every(Number.isFinite));
    }
  }
  assert.ok(output.notes.some((note) => note.includes("Damodaran")));
  assert.ok(output.notes.some((note) => note.includes("not a forecast")));
});

test("a 100% stock replay beats a 100% bond replay over the full period", () => {
  const stock = compute({ stockAllocation: 100 });
  const bond = compute({ stockAllocation: 0 });
  const stockFinal = Number(row(stock, "Ending balance").replace(/[$,]/g, ""));
  const bondFinal = Number(row(bond, "Ending balance").replace(/[$,]/g, ""));

  assert.ok(stockFinal > bondFinal);
  assert.ok(
    Number(row(stock, "Portfolio CAGR").replace("%", "")) >
      Number(row(bond, "Portfolio CAGR").replace("%", ""))
  );
  assert.equal(row(stock, "Stock allocation"), "100%");
  assert.equal(row(bond, "Stock allocation"), "0%");
});

test("reversed and out-of-range years are repaired with a warning", () => {
  const reversed = compute({ startYear: 2020, endYear: 2010 });
  assert.equal(row(reversed, "Window"), "2010–2020");
  assert.ok(reversed.warnings.some((warning) => warning.includes("reversed")));

  const outside = compute({ startYear: 1900, endYear: 2030 });
  assert.equal(row(outside, "Window"), "1970–2025");
  assert.ok(outside.warnings.some((warning) => warning.includes("clamped")));
});

test("withdrawals can deplete the portfolio and the depletion is reported", () => {
  const output = compute({
    initial: 1000,
    monthly: 0,
    stockAllocation: 0,
    annualWithdrawal: 100000,
    startYear: 2000,
    endYear: 2005,
  });

  assert.ok(output.warnings.some((warning) => warning.includes("reaches $0")));
  assert.equal(row(output, "Ending balance"), "$0");
});

test("the inflation toggle reports a real ending balance", () => {
  const output = compute({ annualWithdrawal: 10000, inflationAdjust: true, inflation: 3 });

  assert.equal(row(output, "Inflation-adjusted withdrawals"), "Yes · 3.0%");
  assert.ok(output.rows.some((entry) => entry.label === "Ending balance in today's dollars"));
});

test("the page is an investing calculator with a historical data source", () => {
  assert.equal(page.id, "historical-backtest");
  assert.equal(page.category, "investing");
  assert.ok(page.sources.some((source) => source.url.includes("histretSP")));
  assert.ok(page.fields.some((field) => field.key === "stockAllocation"));
});
