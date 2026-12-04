import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/major-purchase.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function table(output, title) {
  return output.tables.find((entry) => entry.title === title);
}

test("sales tax is added to the price before the savings target", () => {
  const output = compute();

  // $4,000 x 8% = $320.
  assert.equal(row(output, "Sales tax (8.0%)"), "$320");
  assert.equal(row(output, "All-in price"), "$4,320");
  assert.equal(output.hero.label, "Time to save at your current pace");
  assert.equal(output.hero.value, "9 mo");
});

test("the current savings habit reaches the target with a little interest", () => {
  const output = compute();

  // $1,000 grows at 4% APY while $400 is added monthly; month 9 crosses $4,320.
  assert.equal(row(output, "Time to save"), "9 mo");
  assert.equal(row(output, "Interest earned while saving"), "$79");
  assert.match(output.hero.note, /\$4,320/);
});

test("the target-date monthly amount solves the same compound growth", () => {
  const output = compute();
  const r = 0.04 / 12;
  const growth = Math.pow(1 + r, 12);
  const annuity = (growth - 1) / r;
  const expected = (4320 - 1000 * growth) / annuity;

  // About $268 a month for a 12-month target.
  assert.equal(row(output, "Monthly needed for 12 months"), `$${Math.round(expected)}`);
  assert.equal(row(output, "Monthly needed for 12 months"), "$268");
  assert.equal(table(output, "Monthly amount to buy sooner").rows[2][1], "$268");
});

test("financing adds interest on the price, with sales tax paid upfront", () => {
  const output = compute();

  // $4,000 at 24% APR over 24 months: about $211 a month and $1,076 of interest.
  assert.equal(row(output, "Amount financed"), "$4,000");
  assert.equal(row(output, "Monthly payment"), "$211");
  assert.equal(row(output, "Total interest"), "$1,076");
  assert.equal(row(output, "Total financed cost"), "$5,396");
  assert.equal(row(output, "Extra cost vs. paying cash"), "$1,076");
  assert.equal(row(output, "Payment share of take-home"), "3.5%");
  assert.ok(output.warnings.some((warning) => warning.includes("26.9% of the purchase price")));
});

test("the payment cap sets a maximum financed price", () => {
  const output = compute();

  // $6,000 take-home x 10% = $600 a month; at 24% for 24 months that supports about $11,348.
  assert.equal(row(output, "Payment cap (10% of take-home)"), "$600");
  assert.equal(row(output, "Affordable financed price at that cap"), "$11,348");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Affordable at your cap").value,
    "$11,348"
  );

  const tight = compute({ income: 1000 });
  assert.ok(tight.warnings.some((warning) => warning.includes("above your 10% cap")));

  const noIncome = compute({ income: 0 });
  assert.equal(row(noIncome, "Affordable financed price at that cap"), "—");
  assert.equal(noIncome.kpis.find((entry) => entry.label === "Affordable at your cap").value, "$0");
});

test("a 0% offer costs only the all-in price", () => {
  const output = compute({ apr: 0 });

  assert.equal(row(output, "Total interest"), "$0");
  assert.equal(row(output, "Total financed cost"), "$4,320");
  assert.equal(row(output, "Extra cost vs. paying cash"), "$0");
  assert.ok(!output.warnings.some((warning) => warning.includes("APR")));
});

test("cash already saved means no waiting and no financing", () => {
  const output = compute({ current: 5000 });

  assert.equal(output.hero.label, "You already have the cash");
  assert.equal(row(output, "Time to save"), "Now");
  assert.ok(output.warnings.some((warning) => warning.includes("already cover")));
});

test("zero income and zero savings do not divide by zero or print NaN", () => {
  const output = compute({ income: 0, monthly: 0, current: 0, apy: 0 });

  assert.equal(row(output, "Payment share of take-home"), "—");
  assert.equal(output.hero.value, "Add savings");
  assert.ok(output.warnings.some((warning) => warning.includes("never reaches")));

  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every((value) => Number.isFinite(value)));
    }
  }
});

test("both tables cover four terms and the page reports metadata", () => {
  const output = compute();

  assert.equal(output.tables.length, 2);
  assert.equal(table(output, "Monthly amount to buy sooner").rows.length, 4);
  assert.equal(table(output, "Financing at 24.00% APR").rows.length, 4);
  assert.equal(table(output, "Financing at 24.00% APR").rows[1][0], "24 months");
  assert.equal(table(output, "Financing at 24.00% APR").rows[1][1], "$211");

  assert.equal(page.id, "major-purchase");
  assert.equal(page.category, "budgeting");
  assert.equal(page.icon, "wallet");
  assert.ok(output.notes.length >= 6);
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});
