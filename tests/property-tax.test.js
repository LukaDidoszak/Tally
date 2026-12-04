import test from "node:test";
import assert from "node:assert/strict";

import propertyTax from "../src/pages/property-tax.js";

function defaults() {
  return Object.fromEntries(propertyTax.fields.map((field) => [field.key, field.value]));
}

const closeTo = (actual, expected, tolerance = 0.01) => {
  assert.ok(
    Math.abs(Number(actual) - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`
  );
};

test("the default California home has a $3,150 annual property tax", () => {
  const output = propertyTax.compute(defaults());
  assert.equal(output.hero.value, "$3,150");
  assert.equal(
    output.kpis.find((kpi) => kpi.label === "Monthly property tax").value,
    "$263"
  );
  assert.equal(
    output.rows.find((row) => row.label === "Estimated closing costs").value,
    "$3,375"
  );
  assert.equal(
    output.rows.find((row) => row.label === "Effective property-tax rate").value,
    "0.70%"
  );
});

test("the 10-year property tax compounds at the entered growth rate", () => {
  const output = propertyTax.compute(defaults());
  const expected = 3150 * ((Math.pow(1.03, 10) - 1) / 0.03);
  const row = output.rows.find((item) => item.label === "10-year property tax");
  closeTo(Number(row.value.replace(/[$,]/g, "")), expected, 1);
});

test("a low-tax state changes the annual bill and closing cost", () => {
  const output = propertyTax.compute({ ...defaults(), state: "HI" });
  assert.equal(output.hero.value, "$1,305");
  assert.equal(
    output.rows.find((row) => row.label === "Estimated closing costs").value,
    "$2,925"
  );
  assert.equal(output.hero.note.includes("Hawaii"), true);
});

test("a closing-cost override replaces the state average percentage", () => {
  const output = propertyTax.compute({ ...defaults(), closingOverridePct: 2 });
  assert.equal(
    output.rows.find((row) => row.label === "Estimated closing costs").value,
    "$9,000"
  );
  assert.equal(
    output.rows.find((row) => row.label === "Closing-cost rate").value,
    "2.00%"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("override")));
});

test("zero home value does not produce NaN or a fake tax bill", () => {
  const output = propertyTax.compute({ ...defaults(), homeValue: 0 });
  assert.equal(output.hero.value, "$0");
  assert.ok(output.rows.every((row) => !/NaN|Infinity/.test(String(row.value))));
  assert.ok(output.charts.every((chart) => chart.series.every((series) => series.values.every(Number.isFinite))));
  assert.ok(output.warnings.some((warning) => warning.includes("Enter a home value")));
});

test("the state comparison and year chart cover the expected rows", () => {
  const output = propertyTax.compute(defaults());
  assert.equal(output.charts[0].labels.length, 10);
  assert.equal(output.charts[0].series[0].values.length, 10);
  assert.equal(output.charts[1].labels.length, 10);
  assert.equal(output.charts[1].series[1].values.length, 10);
  assert.equal(output.table.columns.length, 4);
  assert.equal(output.table.rows.length, 51);
  assert.ok(output.table.rows.every((row) => row.length === 4));
});

test("the page reports its metadata and honest state-average notes", () => {
  assert.equal(propertyTax.id, "property-tax");
  assert.equal(propertyTax.category, "home");
  assert.equal(propertyTax.icon, "home");
  assert.ok(propertyTax.compute(defaults()).notes.some((note) => note.includes("state averages")));
  assert.ok(propertyTax.compute(defaults()).links.every((link) => link.href.startsWith("#/")));
});
