import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/student-loan-repayment.js";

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

test("the default comparison pits standard, IDR, PSLF and refinance against each other", () => {
  const output = compute();

  assert.equal(row(output, "Standard payment"), "$397");
  assert.equal(row(output, "Income-driven payment"), "$301");
  assert.equal(row(output, "Protected income"), "$23,940");
  assert.equal(row(output, "Discretionary income"), "$36,060");
  assert.equal(row(output, "PSLF forgiveness"), "$16,321");
  assert.equal(row(output, "Lowest estimated net cost"), "PSLF");
  assert.equal(output.hero.value, "$36,060");
  assert.deepEqual(tableRow(output, "PSLF"), [
    "PSLF",
    "$301",
    "$36,060",
    "$16,321",
    "$0",
    "$36,060",
  ]);
});

test("the standard plan pays the full balance and has no forgiveness", () => {
  const output = compute();
  const standard = tableRow(output, "Standard 10-year");

  assert.equal(standard[1], "$397");
  assert.equal(standard[3], "$0");
  assert.equal(standard[4], "$0");
  assert.ok(Number(standard[2].replace(/[$,]/g, "")) > 35000);
});

test("PSLF off removes PSLF from the eligible comparison and flags the caveat", () => {
  const output = compute({ pslfEligible: false });

  assert.equal(row(output, "PSLF forgiveness"), "Not eligible");
  assert.equal(tableRow(output, "PSLF")[1], "Not eligible");
  assert.equal(output.hero.label, "Refinance has the lowest estimated net cost");
  assert.ok(output.warnings.some((warning) => warning.includes("PSLF is off")));
});

test("zero income produces a $0 IDR payment, a growing balance and finite outputs", () => {
  const output = compute({ income: 0 });

  assert.equal(row(output, "Income-driven payment"), "$0");
  assert.equal(row(output, "Tax on IDR forgiveness"), "$28,155");
  assert.equal(output.hero.label, "PSLF has the lowest estimated net cost");
  assert.equal(output.hero.value, "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("Income is $0")));
  assert.ok(output.warnings.some((warning) => warning.includes("below the monthly interest")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
});

test("a higher income caps the IDR payment at the standard payment and eliminates the subsidy", () => {
  const output = compute({ income: 250000 });

  assert.equal(row(output, "Income-driven payment"), "$397");
  assert.equal(row(output, "IDR forgiveness"), "$0");
  assert.equal(row(output, "Tax on IDR forgiveness"), "$0");
});

test("refinance costs create a break-even and do not quietly disappear", () => {
  const output = compute({ refinanceCosts: 2000, refinanceRate: 4, refinanceTerm: 15 });

  assert.ok(row(output, "Refinance break-even").includes("mo"));
  assert.ok(output.warnings.every((warning) => !warning.includes("never break even")));
});

test("the table covers all four plans and the chart aligns with its labels", () => {
  const output = compute();

  assert.equal(output.table.rows.length, 4);
  for (const chart of output.charts) {
    assert.equal(chart.labels.length, chart.series[0].values.length);
    assert.ok(chart.series[0].values.every(Number.isFinite));
  }
  assert.ok(output.notes.length >= 6);
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});

test("the page is a saving calculator with repayment and forgiveness inputs", () => {
  assert.equal(page.id, "student-loan-repayment");
  assert.equal(page.category, "saving");
  assert.equal(page.icon, "cap");
  assert.ok(page.fields.some((field) => field.key === "idrPercent"));
  assert.ok(page.fields.some((field) => field.key === "pslfEligible"));
  assert.ok(page.sources.length >= 2);
});
