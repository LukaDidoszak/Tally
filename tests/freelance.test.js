import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/freelance.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("default revenue covers costs, tax and the take-home target", () => {
  const output = compute();

  assert.equal(output.hero.value, "$160,317");
  assert.equal(row(output, "Total business costs"), "$46,032");
  assert.equal(row(output, "Profit before tax"), "$114,286");
  assert.equal(row(output, "Tax reserve"), "$34,286");
  assert.equal(row(output, "Take-home after tax"), "$80,000");
  assert.equal(row(output, "Required annual revenue"), "$160,317");
  assert.equal(row(output, "Required hourly rate"), "$139.41");
  assert.equal(row(output, "Billable hours per year"), "1,150");
  assert.equal(row(output, "Profit margin"), "71.3%");
});

test("the quarterly reserve is a quarter of the annual tax and the hourly rate reconciles", () => {
  const output = compute();

  assert.equal(output.kpis.find((entry) => entry.label === "Quarterly tax reserve").value, "$8,571");
  assert.equal(output.kpis.find((entry) => entry.label === "Required hourly rate").value, "$139.41");
  assert.equal(output.kpis.find((entry) => entry.label === "Take-home per billable hour").value, "$69.57");
  assert.equal(row(output, "Break-even revenue"), "$33,333");
  assert.equal(row(output, "Break-even billable hours"), "239");
});

test("the rate table trades hours for an hourly rate at the same revenue", () => {
  const output = compute();
  const twenty = output.table.rows.find((entry) => entry[0] === "20 hrs");
  const forty = output.table.rows.find((entry) => entry[0] === "40 hrs");

  assert.equal(twenty[1], "$174.26");
  assert.equal(forty[1], "$87.13");
  assert.equal(twenty[2], "$160,317");
  assert.equal(forty[2], "$160,317");
});

test("a 100% tax rate is capped and warned about instead of dividing by zero", () => {
  const output = compute({ taxRate: 100 });

  assert.equal(output.hero.value, "$1,811,111");
  assert.ok(output.warnings.some((warning) => warning.includes("caps the rate at 95%")));
  assert.ok(output.rows.every((entry) => !entry.value.includes("NaN")));
});

test("zero billable hours leave the revenue target but no hourly rate", () => {
  const output = compute({ billableHours: 0 });

  assert.equal(row(output, "Required hourly rate"), "$0.00");
  assert.equal(row(output, "Billable hours per year"), "0");
  assert.equal(row(output, "Break-even billable hours"), "0");
  assert.ok(output.warnings.some((warning) => warning.includes("Billable hours are 0")));
});

test("the page is registered as a planning calculator", () => {
  assert.equal(page.id, "freelance");
  assert.equal(page.category, "planning");
  assert.ok(page.fields.some((field) => field.key === "billableHours"));
  assert.ok(page.fields.some((field) => field.key === "taxRate"));
});
