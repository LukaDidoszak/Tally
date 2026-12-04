import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/raise.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("a 5% raise on $70,000 is $73,500, or 2.4% after 2.5% inflation", () => {
  const output = compute();

  assert.equal(output.hero.value, "$73,500");
  assert.equal(row(output, "Raise amount"), "$3,500");
  assert.equal(row(output, "New salary"), "$73,500");
  assert.equal(row(output, "Real raise"), "2.4%");
  assert.equal(row(output, "New monthly pay"), "$6,125");
  assert.equal(row(output, "New biweekly pay"), "$2,827");
  assert.equal(row(output, "Extra per biweekly paycheck"), "$135");
  assert.equal(row(output, "Salary needed to keep pace this year"), "$71,750");
  assert.equal(row(output, "First-year real gain"), "$1,750");
});

test("the yearly table shows a one-time raise losing ground to inflation", () => {
  const output = compute();

  assert.equal(output.table.rows.length, 3);
  assert.deepEqual(output.table.rows[0], ["Year 1", "$73,500", "$71,707", "$3,500"]);
  assert.deepEqual(output.table.rows[2], ["Year 3", "$73,500", "$68,252", "$10,500"]);
  assert.equal(row(output, "Value after 3 years in today's dollars"), "$68,252");
  assert.equal(row(output, "Salary needed after 3 years to keep pace"), "$75,382");
  assert.ok(output.warnings.some((warning) => warning.includes("does not keep pace")));
});

test("a raise below inflation is reported as a real pay cut", () => {
  const output = compute({ raisePct: 2, inflation: 4 });

  assert.equal(output.hero.value, "$71,400");
  assert.equal(row(output, "Real raise"), "-1.9%");
  assert.equal(row(output, "First-year real gain"), "-$1,400");
  assert.ok(output.warnings.some((warning) => warning.includes("below the 4.0% inflation")));
});

test("a zero salary does not produce NaN or Infinity", () => {
  const output = compute({ currentSalary: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Raise amount"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("current salary")));
  assert.ok(output.rows.every((entry) => !entry.value.includes("NaN")));
});

test("the page is registered as a planning calculator", () => {
  assert.equal(page.id, "raise");
  assert.equal(page.category, "planning");
  assert.ok(page.fields.some((field) => field.key === "inflation"));
});
