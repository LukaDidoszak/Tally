import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/bonus-tax.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default bonus withholds 22% federal, FICA and 5% state", () => {
  const output = compute();

  assert.equal(output.hero.value, "$6,535");
  assert.equal(row(output, "Federal withholding"), "$2,200");
  assert.equal(row(output, "Social Security"), "$620");
  assert.equal(row(output, "Medicare"), "$145");
  assert.equal(row(output, "Additional Medicare"), "$0");
  assert.equal(row(output, "State withholding"), "$500");
  assert.equal(row(output, "Total withheld"), "$3,465");
  assert.equal(row(output, "Net bonus"), "$6,535");
  assert.equal(row(output, "Actual federal tax at the margin"), "$2,400");
  assert.equal(row(output, "Withheld vs. actual federal tax"), "$200 underwithheld");
  assert.ok(output.warnings.some((warning) => warning.includes("about $200 short")));
});

test("the 37% band applies above $1 million of supplemental wages", () => {
  const output = compute({ bonus: 1200000 });

  assert.equal(row(output, "Federal withholding"), "$294,000");
  assert.ok(output.warnings.some((warning) => warning.includes("37%")));
  assert.ok(
    output.kpis.find((entry) => entry.label === "Federal withheld").note.includes("22%")
  );
});

test("the Social Security wage base caps the Social Security portion", () => {
  const output = compute({ regularWages: 184500, bonus: 10000 });

  assert.equal(row(output, "Social Security"), "$0");
  assert.equal(row(output, "Medicare"), "$145");
  assert.equal(row(output, "Additional Medicare"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("wage base")));
});

test("the additional Medicare tax starts above the filing-status threshold", () => {
  const single = compute({ regularWages: 200000, bonus: 10000 });
  const married = compute({ regularWages: 200000, bonus: 10000, filingStatus: "married" });

  assert.equal(row(single, "Additional Medicare"), "$90");
  assert.equal(row(married, "Additional Medicare"), "$0");
  assert.ok(single.warnings.some((warning) => warning.includes("0.9%")));
});

test("supplemental pay already paid uses the remaining FICA room and counts in actual tax", () => {
  const output = compute({
    bonus: 10000,
    regularWages: 0,
    ytdSupplemental: 180000,
  });

  assert.equal(row(output, "Social Security"), "$279");
  assert.equal(row(output, "Actual federal tax at the margin"), "$2,400");
  assert.ok(output.warnings.some((warning) => warning.includes("wage base")));
});

test("a zero bonus stays at zero without NaN", () => {
  const output = compute({ bonus: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Federal withholding"), "$0");
  assert.equal(row(output, "Net bonus"), "$0");
  assert.equal(row(output, "Withheld vs. actual federal tax"), "Even");
  assert.ok(output.warnings.some((warning) => warning.includes("Enter a bonus")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
  assert.ok(output.charts.every((chart) => chart.series.every((series) => series.values.every(Number.isFinite))));
});

test("the bonus-size chart and table use five points and reconcile to net", () => {
  const output = compute();

  assert.deepEqual(output.charts[1].labels, ["$5,000", "$10,000", "$20,000", "$50,000", "$100,000"]);
  assert.equal(output.charts[1].series[0].values.length, 5);
  assert.equal(output.table.columns.length, 7);
  assert.equal(output.table.rows.length, 5);
  assert.equal(output.table.rows[1][0], "$10,000");
  assert.equal(output.table.rows[1][4], "$6,535");
});

test("excluding FICA leaves only federal and state withholding", () => {
  const output = compute({ includeFica: false });

  assert.equal(row(output, "Social Security"), "$0");
  assert.equal(row(output, "Medicare"), "$0");
  assert.equal(row(output, "Additional Medicare"), "$0");
  assert.equal(row(output, "Net bonus"), "$7,300");
});

test("the page is a planning calculator with the expected metadata", () => {
  const output = compute();
  assert.equal(page.id, "bonus-tax");
  assert.equal(page.category, "planning");
  assert.equal(page.icon, "wallet");
  assert.ok(page.fields.some((field) => field.key === "stateRate"));
  assert.ok(output.notes.some((note) => note.includes("22%")));
  assert.ok(output.notes.some((note) => note.includes("State supplemental")));
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});
