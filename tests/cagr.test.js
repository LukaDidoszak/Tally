import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/cagr.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default 10-year double-and-a-half annualizes to 9.60%", () => {
  const output = compute();

  // (25,000 / 10,000)^(1/10) - 1 = 9.596%.
  assert.equal(output.hero.value, "9.60%");
  assert.equal(row(output, "Total ROI"), "150.00%");
  assert.equal(row(output, "Real CAGR after inflation"), "6.92%");
  assert.equal(row(output, "Annual return to double in this time"), "7.18%");
  assert.equal(row(output, "Years to double at this CAGR"), "7.6 years");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Total ROI").value, "150.0%");
});

test("the fee comparison keeps the observed ending value and adds the hypothetical no-fee path", () => {
  const output = compute();

  assert.equal(row(output, "Ending value with no fee"), "$26,285");
  assert.equal(row(output, "Gross return before the fee"), "10.15%");
  assert.equal(row(output, "Estimated fee drag"), "$1,285");
  assert.ok(output.warnings.some((warning) => warning.includes("annual fee")));

  const noFee = compute({ fee: 0 });
  assert.equal(row(noFee, "Ending value with no fee"), "$25,000");
  assert.equal(row(noFee, "Estimated fee drag"), "$0");
  assert.equal(noFee.warnings.some((warning) => warning.includes("annual fee")), false);
});

test("a one-year 10% gain has a 10% CAGR and no fee drag", () => {
  const output = compute({ years: 1, end: 11000, fee: 0, inflation: 0 });

  assert.equal(output.hero.value, "10.00%");
  assert.equal(row(output, "Real CAGR after inflation"), "10.00%");
  assert.equal(row(output, "Annual return to double in this time"), "100.00%");
  assert.equal(row(output, "Total gain"), "+$1,000");
});

test("a losing investment shows a negative CAGR and a clear warning", () => {
  const output = compute({ end: 5000 });

  // (5,000 / 10,000)^(1/10) - 1 = -6.696%.
  assert.equal(output.hero.value, "-6.70%");
  assert.equal(row(output, "Total gain"), "-$5,000");
  assert.ok(output.warnings.some((warning) => warning.includes("lost money")));
});

test("a zero starting value fails cleanly instead of inventing a return", () => {
  const output = compute({ start: 0 });

  assert.equal(output.hero.value, "—");
  assert.equal(output.charts.length, 0);
  assert.equal(output.table, null);
  assert.ok(output.warnings.some((warning) => warning.includes("starting value")));
});

test("a zero ending value is a total loss, not an ongoing rate", () => {
  const output = compute({ end: 0 });

  assert.equal(output.hero.value, "-100.00%");
  assert.equal(row(output, "Total gain"), "-$10,000");
  assert.ok(output.warnings.some((warning) => warning.includes("total loss")));
});

test("charts align with their labels and the table has one row per year", () => {
  const output = compute();

  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length, chart.title);
      assert.ok(series.values.every((value) => Number.isFinite(value)), chart.title);
    }
  }
  assert.equal(output.table.rows.length, 10);
  assert.equal(output.table.rows[0].length, 4);
});

test("the page is an investing calculator", () => {
  assert.equal(page.id, "cagr");
  assert.equal(page.category, "investing");
  assert.ok(page.fields.some((field) => field.key === "fee"));
  assert.ok(page.fields.some((field) => field.key === "inflation"));
});
