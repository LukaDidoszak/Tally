import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/rental-property.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default rental produces $16,416 of NOI but negative cash flow", () => {
  const output = compute();

  assert.equal(row(output, "Net operating income"), "$16,416");
  assert.equal(row(output, "Annual debt service"), "$20,957");
  assert.equal(row(output, "Annual cash flow"), "-$4,541");
  assert.equal(row(output, "Monthly cash flow"), "-$378");
  assert.equal(row(output, "Monthly mortgage P&I"), "$1,746");
  assert.equal(output.hero.value, "-$4,541");
  assert.equal(output.kpis.find((entry) => entry.label === "Cap rate").value, "4.7%");
  assert.equal(output.kpis.find((entry) => entry.label === "Cash-on-cash").value, "-5.2%");
  assert.equal(output.kpis.find((entry) => entry.label === "DSCR").value, "0.78×");
  assert.equal(row(output, "Gross rent multiplier"), "12.2×");
  assert.ok(output.warnings.some((warning) => warning.includes("loses $4,541")));
});

test("the five-year projection grows rent and tracks principal", () => {
  const output = compute();

  assert.equal(output.table.rows.length, 5);
  assert.deepEqual(output.table.rows[4], [
    "Year 5",
    "$30,794",
    "$12,318",
    "$18,476",
    "$20,957",
    "-$2,481",
    "$405,746",
    "$247,095",
  ]);

  const wealth = output.charts[1];
  assert.deepEqual(wealth.labels, ["Appreciation", "Principal paid", "Cash flow", "Total"]);
  const [appreciation, principal, cashFlow, total] = wealth.series[0].values;
  assert.ok(Math.abs(appreciation - 55745.93) < 1);
  assert.ok(Math.abs(principal - 15404.58) < 1);
  assert.ok(Math.abs(cashFlow + 17630.37) < 1);
  assert.ok(Math.abs(total - 53520.13) < 1);
});

test("raising the rent turns the cash flow positive", () => {
  const output = compute({ rent: 4000 });

  assert.equal(output.hero.value, "$11,203");
  assert.equal(output.kpis.find((entry) => entry.label === "Cap rate").value, "9.2%");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Cash-on-cash").value,
    "12.8%"
  );
  assert.equal(output.kpis.find((entry) => entry.label === "DSCR").value, "1.53×");
  assert.ok(!output.warnings.some((warning) => warning.includes("loses")));
});

test("no rent removes the income ratios without producing NaN", () => {
  const output = compute({ rent: 0 });

  assert.equal(output.hero.value, "-$28,157");
  assert.equal(row(output, "Gross rent multiplier"), "—");
  assert.equal(output.kpis.find((entry) => entry.label === "Cap rate").value, "-2.1%");
  assert.ok(output.warnings.some((warning) => warning.includes("Add monthly rent")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
  assert.equal(output.table.rows.length, 5);
});

test("the page is registered as a home calculator", () => {
  assert.equal(page.id, "rental-property");
  assert.equal(page.category, "home");
  assert.ok(page.fields.some((field) => field.key === "vacancyPct"));
});
