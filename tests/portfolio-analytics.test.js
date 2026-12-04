import test from "node:test";
import assert from "node:assert/strict";

import page, { parseReturnSeries } from "../src/pages/portfolio-analytics.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function close(actual, expected, tolerance = 0.02) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} !== ${expected}`);
}

test("the parser accepts commas, whitespace, percent signs and parentheses", () => {
  assert.deepEqual(parseReturnSeries("10%, -5\n20, (3)").values, [10, -5, 20, -3]);
  assert.deepEqual(parseReturnSeries("1 2\t3;4").values, [1, 2, 3, 4]);
  assert.deepEqual(parseReturnSeries("").values, []);
  assert.deepEqual(parseReturnSeries("10, nope, NaN").invalid, ["nope", "NaN"]);
});

test("the default series produces finite analytics and aligned charts", () => {
  const output = compute();

  assert.equal(output.hero.label, "Compound annual growth rate");
  assert.match(output.hero.value, /^\d+\.\d{2}%$/);
  assert.equal(output.table.rows.length, 12);
  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every(Number.isFinite));
    }
  }
  assert.ok(output.notes.some((note) => note.includes("user-supplied")));
});

test("a simple three-year series matches CAGR, average, best, worst and drawdown", () => {
  const output = compute({ returns: "10, -5, 20", riskFree: 2 });
  const row = (label) => output.rows.find((entry) => entry.label === label)?.value;

  assert.equal(row("Arithmetic average"), "8.33%");
  assert.equal(row("Best year"), "20.00%");
  assert.equal(row("Worst year"), "-5.00%");
  assert.equal(row("$100 grew to"), "$125.40");
  assert.equal(row("Maximum drawdown"), "5.00%");
  const cagr = Number(output.hero.value.replace("%", ""));
  close(cagr, 7.85, 0.03);
  assert.ok(output.charts[0].series[0].values.length === 4);
});

test("a benchmark is compared only when the year count matches", () => {
  const matched = compute({ returns: "10, -5, 20", benchmark: "5, 5, 5" });
  assert.ok(matched.rows.some((row) => row.label === "Benchmark CAGR"));
  assert.equal(matched.charts[0].series.length, 2);
  assert.equal(matched.charts[0].series[1].values.length, 4);
  assert.equal(matched.table.columns.length, 4);

  const mismatched = compute({ returns: "10, -5, 20", benchmark: "5, 5" });
  assert.ok(!mismatched.rows.some((row) => row.label === "Benchmark CAGR"));
  assert.ok(mismatched.warnings.some((warning) => warning.includes("same number of years")));
});

test("invalid or too-short input is reported instead of producing NaN", () => {
  for (const returns of ["10", "10, nope", "", "10, 20, 30, bad"]) {
    const output = compute({ returns });
    assert.equal(output.hero.label, "Add at least two annual returns");
    assert.ok(output.rows.length > 0);
    assert.equal(output.charts.length, 0);
    assert.ok(output.warnings.length > 0);
  }
});

test("zero volatility and a negative Sharpe are called out", () => {
  const flat = compute({ returns: "5, 5, 5", riskFree: 2 });
  assert.equal(flat.kpis.find((kpi) => kpi.label === "Volatility").value, "0.00%");
  assert.ok(flat.warnings.some((warning) => warning.includes("Every return is identical")));

  const negative = compute({ returns: "1, 2, 3", riskFree: 5 });
  assert.ok(negative.warnings.some((warning) => warning.includes("below the risk-free rate")));
  assert.match(negative.kpis.find((kpi) => kpi.label === "Sharpe ratio").value, /^-/);
});

test("the page registry metadata and user-supplied citation are present", () => {
  assert.equal(page.id, "portfolio-analytics");
  assert.equal(page.category, "investing");
  assert.ok(page.fields.some((field) => field.key === "returns" && field.type === "textarea"));
  assert.ok(page.sources.some((source) => source.url.includes("investor.gov")));
});
