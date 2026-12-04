import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/retirement-savings.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function kpi(output, label) {
  return output.kpis.find((entry) => entry.label === label);
}

function amount(text) {
  return Number(String(text).replace(/[^0-9.-]/g, ""));
}

test("the default plan inflates the goal and reports the shortfall", () => {
  // 60,000 x 1.025^30 = 125,854; at a 4% withdrawal rate that needs 3,146,351.
  const output = compute();

  assert.equal(row(output, "Income goal at retirement"), "$125,854");
  assert.equal(row(output, "Nest egg needed"), "$3,146,351");
  assert.ok(Math.abs(amount(row(output, "Projected nest egg")) - 1285418) < 1000);
  assert.ok(Math.abs(amount(row(output, "Shortfall")) - 1860933) < 1000);
  assert.equal(output.hero.label, "Projected nest egg at 65");

  // The required monthly amount solves the same future-value equation:
  // 80,000 x 1.005^360 + PMT x ((1.005^360 - 1) / 0.005) = 3,146,351.
  assert.ok(Math.abs(amount(kpi(output, "Required monthly").value) - 2653) <= 2);
  assert.match(kpi(output, "Required monthly").note, /more than now/);
});

test("the required contribution reproduces the nest egg target", () => {
  const output = compute();
  const chart = output.charts[1];

  assert.deepEqual(chart.labels, ["Your plan", "Add $250 a month", "Required contribution"]);
  assert.equal(chart.series[0].values.length, 3);
  assert.ok(Math.abs(chart.series[0].values[2] - 3146351) < 10);
});

test("the projected balance is below the goal, so the money does not last the full retirement", () => {
  const output = compute();
  const lasting = kpi(output, "Money lasts");

  assert.equal(lasting.value, "13 yrs");
  assert.match(lasting.note, /\$60,000 a year/);
  assert.ok(output.warnings.some((warning) => warning.includes("less than the 25 years")));
});

test("a contribution large enough to clear the goal removes the shortfall", () => {
  const output = compute({ monthlyContribution: 5000 });

  assert.equal(kpi(output, "Gap at retirement").value, "No gap");
  assert.ok(!output.warnings.some((warning) => warning.includes("short of the")));
  assert.match(output.hero.note, /above the/);
});

test("retiring immediately cannot solve a monthly contribution", () => {
  const output = compute({ retirementAge: 35 });

  assert.equal(row(output, "Nest egg needed"), "$1,500,000");
  assert.equal(row(output, "Years to retirement"), "0");
  assert.equal(kpi(output, "Required monthly").value, "—");
  assert.ok(output.warnings.some((warning) => warning.includes("retirement age after")));
});

test("the page is an investing calculator with a balance table and notes", () => {
  const output = compute();

  assert.equal(page.id, "retirement-savings");
  assert.equal(page.category, "investing");
  assert.equal(output.charts[0].labels.length, output.charts[0].series[0].values.length);
  assert.equal(output.table.rows[0][0], "Age 35");
  assert.equal(output.table.rows.at(-1)[0], "Age 65");
  assert.ok(output.notes.length >= 6);
});
