import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/multi-year-tax.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function kpi(output, label) {
  return output.kpis.find((entry) => entry.label === label)?.value;
}

test("the default projection restates ten years of pay in today's dollars", () => {
  const output = compute();

  assert.equal(output.hero.label, "Take-home in year 10 (today's dollars)");
  assert.equal(output.hero.value, "$77,784");
  assert.equal(kpi(output, "First-year take-home"), "$77,708");
  assert.equal(kpi(output, "Final-year take-home"), "$77,784");
  assert.equal(kpi(output, "Total taxes"), "$326,459");
  assert.equal(kpi(output, "Real salary growth"), "0.49%");
  assert.equal(row(output, "Final-year gross (today's $)"), "$125,372");
  assert.equal(row(output, "Final nominal salary"), "$156,573");
  assert.equal(output.table.rows.length, 10);
  assert.equal(output.table.rows[0].length, output.table.columns.length);
});

test("zero salary produces zero taxes and a warning instead of NaN", () => {
  const output = compute({ currentIncome: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(kpi(output, "Total taxes"), "$0");
  assert.equal(output.table.rows.length, 10);
  assert.ok(output.warnings.some((warning) => warning.includes("salary above $0")));
  assert.ok(
    output.charts.every((chart) =>
      chart.series.every((series) => series.values.every(Number.isFinite))
    )
  );
});

test("zero growth and zero inflation hold the same real salary and tax", () => {
  const output = compute({ incomeGrowth: 0, inflation: 0 });

  assert.equal(kpi(output, "First-year take-home"), "$77,708");
  assert.equal(kpi(output, "Final-year take-home"), "$77,708");
  assert.equal(kpi(output, "Total taxes"), "$302,916");
  assert.equal(kpi(output, "Real salary growth"), "0.00%");
  assert.equal(output.warnings.length, 0);
});

test("growth below inflation is called out as a real pay cut", () => {
  const output = compute({ incomeGrowth: -5 });

  assert.equal(kpi(output, "Real salary growth"), "-7.32%");
  assert.equal(output.hero.value, "$42,913");
  assert.ok(output.warnings.some((warning) => warning.includes("real purchasing power falls")));
});

test("a contribution above the 2026 employee limit is flagged", () => {
  const output = compute({ preTaxPct: 40 });

  assert.equal(row(output, "First-year gross (today's $)"), "$120,000");
  assert.equal(output.table.rows[0][2], "$48,000");
  assert.ok(output.warnings.some((warning) => warning.includes("exceeds the 2026 employee limit")));
  assert.equal(output.hero.value, "$52,251");
});

test("a one-year projection is finite and explains the missing raise path", () => {
  const output = compute({ years: 1 });

  assert.equal(output.hero.label, "Take-home in year 1 (today's dollars)");
  assert.equal(output.table.rows.length, 1);
  assert.ok(output.warnings.some((warning) => warning.includes("single-year projection")));
  assert.equal(output.charts[0].labels.length, 1);
});

test("the page is a planning calculator with sources and law-change caveats", () => {
  const output = compute();

  assert.equal(page.id, "multi-year-tax");
  assert.equal(page.category, "planning");
  assert.ok(page.sources.length >= 2);
  assert.ok(output.notes.some((note) => note.includes("legislation changes")));
  assert.ok(output.notes.some((note) => note.includes("not a tax return")));
  assert.equal(output.charts[0].labels.length, output.charts[0].series[0].values.length);
  assert.equal(output.charts[1].labels.length, output.charts[1].series[0].values.length);
});
