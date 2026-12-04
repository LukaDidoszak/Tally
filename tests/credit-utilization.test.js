import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/credit-utilization.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default utilization is 27.1% across two cards", () => {
  const output = compute();

  assert.equal(output.hero.value, "27.1%");
  assert.equal(row(output, "Total balance"), "$5,700");
  assert.equal(row(output, "Total credit limit"), "$21,000");
  assert.equal(output.kpis.find((entry) => entry.label === "Largest card").value, "30.0%");
  assert.equal(
    output.kpis.find((entry) => entry.label === "To reach target").value,
    "Below target"
  );
  assert.equal(
    output.kpis.find((entry) => entry.label === "Fee card advantage").value,
    "-$5"
  );
  assert.equal(row(output, "Rewards on spending"), "$360");
  assert.equal(row(output, "No-fee card rewards"), "$270");
  assert.equal(row(output, "Net rewards after fee"), "$265");
  assert.equal(row(output, "Break-even spending"), "$19,000");
});

test("payments lower utilization and the card table shows the path to target", () => {
  const output = compute();
  const paymentTable = output.tables.find(
    (table) => table.title === "Utilization after a payment"
  );
  const cardTable = output.tables.find((table) => table.title === "Card by card");

  assert.deepEqual(paymentTable.rows, [
    ["$500", "$5,200", "24.8%", "At or below"],
    ["$1,000", "$4,700", "22.4%", "At or below"],
    ["$2,000", "$3,700", "17.6%", "At or below"],
  ]);
  assert.deepEqual(cardTable.rows[0], [
    "Card 1",
    "$4,500",
    "$15,000",
    "30.0%",
    "$0",
    "$3,000",
  ]);
  assert.deepEqual(cardTable.rows[1], [
    "Card 2",
    "$1,200",
    "$6,000",
    "20.0%",
    "$0",
    "$600",
  ]);
});

test("a 10% target requires a real payment and is flagged", () => {
  const output = compute({ targetUtil: 10 });

  assert.equal(row(output, "Balance to reach 10%"), "$3,600");
  assert.equal(output.kpis.find((entry) => entry.label === "To reach target").value, "$3,600");
  assert.ok(output.warnings.some((warning) => warning.includes("above your 10% target")));
});

test("the annual-fee break-even is the fee divided by the rate gap", () => {
  const even = compute({ fee: 100, rewardsRate: 3, altRate: 1, spending: 5000 });

  assert.equal(row(even, "Break-even spending"), "$5,000");
  assert.equal(row(even, "Net rewards after fee"), "$50");
  assert.equal(row(even, "Fee card advantage"), "$0");

  const never = compute({ fee: 95, rewardsRate: 1, altRate: 2 });
  assert.equal(row(never, "Break-even spending"), "Never");
  assert.ok(never.warnings.some((warning) => warning.includes("never repay")));
});

test("zero limits do not produce NaN or a fake utilization", () => {
  const output = compute({ limit1: 0, limit2: 0 });

  assert.equal(output.hero.value, "—");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Overall utilization").value,
    "—"
  );
  assert.equal(row(output, "Total credit limit"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("Add at least one credit limit")));
  assert.ok(output.warnings.some((warning) => warning.includes("has a balance but no credit limit")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
  assert.deepEqual(output.charts[0].series[0].values, [0, 0, 0]);
  assert.equal(output.charts[0].reference.value, 30);
});

test("a card over its limit is called out per card", () => {
  const output = compute({ balance1: 16000, limit1: 15000 });

  assert.equal(output.kpis.find((entry) => entry.label === "Largest card").value, "106.7%");
  assert.ok(output.warnings.some((warning) => warning.includes("over its limit by $1,000")));
});

test("the page is registered as a saving calculator", () => {
  assert.equal(page.id, "credit-utilization");
  assert.equal(page.category, "saving");
  assert.ok(page.fields.some((field) => field.key === "targetUtil"));
});
