import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/lifetime-net-worth.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default lifetime path reconciles net worth and shows retirement", () => {
  const output = compute();

  assert.equal(output.hero.label, "Net worth at 90");
  assert.equal(output.hero.value, "$18,296,210");
  assert.equal(row(output, "Starting net worth"), "$385,000");
  assert.equal(row(output, "Starting home equity"), "$150,000");
  assert.equal(row(output, "Net worth at retirement"), "$6,033,035");
  assert.equal(output.kpis.find((entry) => entry.label === "Net worth at retirement").value, "$6,033,035");
  assert.equal(output.table.rows.length, 11);
  assert.equal(output.table.columns.length, 8);
  assert.ok(output.charts[0].labels.length > 40);
  assert.ok(output.charts[0].series.every((series) => series.values.length === output.charts[0].labels.length));
});

test("zero income is reported as a drawdown, not a broken calculation", () => {
  const output = compute({ annualIncome: 0 });

  assert.ok(output.warnings.some((warning) => warning.includes("no income")));
  assert.ok(output.warnings.some((warning) => warning.includes("Financial assets run short")));
  assert.match(output.hero.label, /Financial assets short/);
  assert.ok(Number.isFinite(Number(output.hero.value.replace(/[$,]/g, ""))));
  const financialSeries = output.charts[0].series.find((series) => series.name === "Financial assets");
  assert.ok(financialSeries.values[1] < financialSeries.values[0], "working deficit should reduce assets");
  assert.ok(Number(row(output, "Working-year asset withdrawals").replace(/[$,]/g, "")) > 0);
  assert.ok(output.charts[0].series.every((series) => series.values.every(Number.isFinite)));
  assert.equal(output.table.rows[0].length, output.table.columns.length);
});

test("an inheritance is inflated and is not reported as working-year savings", () => {
  const base = compute();
  const withInheritance = compute({ inheritance: 100000, inheritanceAge: 70 });
  const parse = (value) => Number(String(value).replace(/[^0-9.-]/g, ""));
  const at70 = withInheritance.table.rows.find((entry) => entry[0] === "70");
  const base70 = base.table.rows.find((entry) => entry[0] === "70");
  const diff = parse(at70[5]) - parse(base70[5]);

  assert.equal(row(withInheritance, "Savings while working"), row(base, "Savings while working"));
  assert.equal(at70[3], base70[3], "the Saved column should not count an inheritance");
  assert.ok(
    Math.abs(
      diff -
        100000 *
          Math.pow(1 + BASE.inflation / 100, 30) *
          (1 + BASE.investmentReturn / 100)
    ) < 3,
    "inheritance should grow with inflation before it is applied"
  );
});

test("retirement before the current age is clamped and warned about", () => {
  const output = compute({ currentAge: 70, retirementAge: 60, lifeExpectancy: 80 });

  assert.ok(output.warnings.some((warning) => warning.includes("before your current age")));
  assert.ok(output.rows.some((entry) => entry.label === "Net worth at retirement"));
  assert.ok(output.charts[0].labels.length === 11);
  assert.ok(output.charts[0].series.every((series) => series.values.every(Number.isFinite)));
  assert.equal(output.table.rows.every((entry) => entry.length === 8), true);
});

test("zero income and zero spending still produce a finite path", () => {
  const output = compute({ annualIncome: 0, annualSpending: 0 });

  assert.equal(output.hero.label, "Net worth at 90");
  assert.ok(output.warnings.some((warning) => warning.includes("no income")));
  assert.equal(output.warnings.some((warning) => warning.includes("Financial assets run short")), false);
  assert.ok(output.rows.every((entry) => !/NaN|Infinity/.test(String(entry.value))));
});

test("the page is registered as a planning calculator with the expected controls", () => {
  assert.equal(page.id, "lifetime-net-worth");
  assert.equal(page.category, "planning");
  assert.ok(page.fields.some((field) => field.key === "retirementAge"));
  assert.ok(page.fields.some((field) => field.key === "inheritanceAge"));
  const output = compute();
  assert.ok(output.notes.some((note) => note.includes("not a forecast")));
});
