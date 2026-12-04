import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/life-insurance.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function tableRow(output, label) {
  return output.table.rows.find((entry) => entry[0] === label);
}

test("the DIME estimate subtracts savings and existing coverage", () => {
  const output = compute();

  assert.equal(row(output, "Income replacement need"), "$1,200,000");
  assert.equal(row(output, "Total need (DIME)"), "$1,565,000");
  assert.equal(row(output, "Total resources"), "$150,000");
  assert.equal(row(output, "Life insurance gap"), "$1,415,000");
  assert.equal(output.hero.value, "$1,415,000");
  assert.equal(row(output, "Gap as a multiple of income"), "17.7×");
  assert.equal(tableRow(output, "Total need (DIME)")[1], "$1,565,000");
});

test("the disability gap is monthly expenses minus disability income", () => {
  const output = compute();

  assert.equal(row(output, "Monthly disability gap"), "$3,000");
  assert.equal(row(output, "Annual disability gap"), "$36,000");
  assert.equal(row(output, "Waiting-period reserve"), "$15,000");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Disability gap").value,
    "$3,000"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("falls $3,000 short")));
});

test("existing coverage above the estimate reports a surplus instead of a negative gap", () => {
  const output = compute({ existingCoverage: 2000000 });

  assert.equal(output.hero.label, "Life insurance need covered");
  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Life insurance gap"), "$0");
  assert.equal(tableRow(output, "Surplus over the estimate")[1], "$485,000");
  assert.ok(output.warnings.some((warning) => warning.includes("exceed the DIME estimate")));
});

test("disability income that covers expenses is reported without inventing a gap", () => {
  const output = compute({ monthlyExpenses: 3000, disabilityIncome: 3500 });

  assert.equal(row(output, "Monthly disability gap"), "$0");
  assert.equal(row(output, "Annual disability gap"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("covers 117%")));
});

test("zero income still builds a coverage need and avoids NaN multiples", () => {
  const output = compute({ income: 0 });

  assert.equal(output.hero.value, "$215,000");
  assert.equal(row(output, "Gap as a multiple of income"), "0.0×");
  assert.ok(output.warnings.some((warning) => warning.includes("annual income")));
  assert.ok(output.rows.every((entry) => !entry.value.includes("NaN")));
});

test("the page is registered as a planning calculator", () => {
  assert.equal(page.id, "life-insurance");
  assert.equal(page.category, "planning");
  assert.ok(page.fields.some((field) => field.key === "existingCoverage"));
  assert.ok(page.fields.some((field) => field.key === "disabilityIncome"));
});
