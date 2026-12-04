import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/hourly-salary.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("hourly mode adds regular pay and overtime on a 2,080-hour year", () => {
  const output = compute();

  assert.equal(output.hero.value, "$61,750");
  assert.equal(row(output, "Regular pay"), "$52,000");
  assert.equal(row(output, "Overtime pay"), "$9,750");
  assert.equal(row(output, "Annual pay"), "$61,750");
  assert.equal(row(output, "Regular paid hours per year"), "2,080");
  assert.equal(row(output, "Overtime hours per year"), "260");
  assert.equal(row(output, "Overtime hourly rate"), "$37.50");
  assert.equal(row(output, "Monthly pay"), "$5,146");
  assert.equal(row(output, "Biweekly pay"), "$2,375");
  assert.equal(row(output, "Weekly pay"), "$1,188");
  assert.equal(row(output, "Per 8-hour day"), "$200");
  assert.equal(row(output, "Effective hourly rate"), "$26.39");
});

test("salary mode converts the salary back to an hourly equivalent and prices overtime", () => {
  const output = compute({ mode: "salary" });

  assert.equal(output.hero.label, "Equivalent hourly rate");
  assert.equal(output.hero.value, "$28.85");
  assert.equal(row(output, "Base hourly equivalent"), "$28.85");
  assert.equal(row(output, "Overtime pay"), "$11,250");
  assert.equal(row(output, "Annual pay"), "$71,250");
  assert.equal(row(output, "Effective hourly rate"), "$30.45");
  assert.match(output.hero.note, /\$60,000/);
});

test("zero paid hours produce zero pay, a warning and finite chart values", () => {
  const output = compute({ hoursPerWeek: 0, overtimeHours: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Annual pay"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("paid hours per week")));
  assert.ok(output.charts.every((chart) => chart.series.every((series) => series.values.every(Number.isFinite))));
});

test("a zero paid-week count is reported instead of dividing by zero", () => {
  const output = compute({ weeksPerYear: 0 });

  assert.equal(output.hero.value, "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("paid week")));
  assert.ok(output.rows.every((entry) => !entry.value.includes("NaN")));
});

test("the page is registered as a planning calculator with both modes", () => {
  assert.equal(page.id, "hourly-salary");
  assert.equal(page.category, "planning");
  const mode = page.fields.find((field) => field.key === "mode");
  assert.deepEqual(
    mode.options.map((option) => option.value),
    ["hourly", "salary"]
  );
});
