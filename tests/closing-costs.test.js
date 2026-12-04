import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/closing-costs.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default purchase needs $62,550 at closing", () => {
  const output = compute();

  assert.equal(output.hero.value, "$62,550");
  assert.equal(row(output, "Cash to close"), "$62,550");
  assert.equal(row(output, "Loan amount"), "$405,000");
  assert.equal(row(output, "Closing costs"), "$13,500");
  assert.equal(row(output, "Discount points"), "$4,050");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Loan-to-value").value,
    "90.0%"
  );
  assert.equal(
    output.kpis.find((entry) => entry.label === "PMI per month").value,
    "$186"
  );
  assert.equal(
    output.kpis.find((entry) => entry.label === "30-year P&I").value,
    "$2,560"
  );
  assert.equal(
    output.kpis.find((entry) => entry.label === "15-year P&I").value,
    "$3,363"
  );
});

test("the term comparison and points table carry the loan math", () => {
  const output = compute();
  const terms = output.tables.find((table) => table.title === "15-year vs. 30-year");
  const points = output.tables.find((table) => table.title === "What the discount points buy");

  assert.deepEqual(terms.rows, [
    ["30 years", "6.50%", "$2,560", "$516,555", "$921,555"],
    ["15 years", "5.75%", "$3,363", "$200,369", "$605,369"],
  ]);
  assert.deepEqual(points.rows.slice(0, 3), [
    ["Points cost", "$4,050"],
    ["Monthly savings", "$67"],
    ["Break-even", "5 yrs"],
  ]);
  assert.equal(row(output, "Interest saved with the 15-year"), "$316,186");
  assert.equal(row(output, "HELOC payment"), "$492");
  assert.equal(row(output, "PMI payments"), "9 yrs 1 mo");
  assert.equal(row(output, "PMI total"), "$20,233");
});

test("a non-default term changes the chart and table labels", () => {
  const output = compute({ term: 20 });

  assert.deepEqual(output.charts[1].labels, ["20-year interest", "20-year + PMI", "15-year interest"]);
  assert.equal(
    output.tables.find((table) => table.title === "15-year vs. 20-year").rows[0][0],
    "20 years"
  );
  assert.equal(
    output.kpis.find((entry) => entry.label === "20-year P&I").value,
    "$3,020"
  );
});

test("a 15-year term labels the main loan and the comparison separately", () => {
  const output = compute({ term: 15 });

  assert.deepEqual(output.charts[1].labels, [
    "15-year interest (main)",
    "15-year + PMI",
    "15-year interest (comparison)",
  ]);
  const comparison = output.tables.find((table) => table.title === "15-year rate comparison");
  assert.equal(comparison.rows[0][0], "15 years (main)");
  assert.equal(comparison.rows[1][0], "15 years (comparison)");
  assert.ok(output.rows.some((row) => row.label === "15-year principal & interest (comparison)"));
  assert.ok(output.rows.some((row) => row.label === "15-year total interest (comparison)"));
  assert.ok(output.rows.some((row) => row.label === "Interest saved with the comparison rate"));
  assert.ok(output.warnings.some((warning) => warning.includes("both 15-year terms")));
  assert.ok(!output.warnings.some((warning) => warning.includes("more a month than the 15-year") && warning.includes("15-year payment")));
});

test("a 20% down payment removes PMI", () => {
  const output = compute({ downPct: 20 });

  assert.equal(output.hero.value, "$107,100");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Loan-to-value").value,
    "80.0%"
  );
  assert.equal(output.kpis.find((entry) => entry.label === "PMI per month").value, "$0");
  assert.equal(row(output, "PMI payments"), "None");
  assert.ok(!output.warnings.some((warning) => warning.includes("PMI adds")));
  assert.equal(output.charts[1].labels.length, 2);
});

test("paying no points has no break-even cost", () => {
  const output = compute({ pointsPct: 0 });

  assert.equal(row(output, "Discount points"), "$0");
  assert.equal(output.hero.value, "$58,500");
  assert.equal(
    output.tables.find((table) => table.title === "What the discount points buy").rows[2][1],
    "Now"
  );
});

test("points that would take decades to repay are flagged", () => {
  const output = compute({ pointsPct: 3, rate: 6.5, rateNoPoints: 6.6 });

  assert.ok(output.warnings.some((warning) => warning.includes("pay back")));
  assert.equal(
    output.kpis.find((entry) => entry.label === "30-year P&I").value,
    "$2,560"
  );
});

test("the higher 15-year payment is called out", () => {
  const output = compute();

  assert.ok(output.warnings.some((warning) => warning.includes("$803 more a month")));
});

test("an empty purchase does not produce NaN", () => {
  const output = compute({ price: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Loan-to-value").value,
    "—"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("Enter a home price")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
});

test("the page is registered as a home calculator", () => {
  assert.equal(page.id, "closing-costs");
  assert.equal(page.category, "home");
  assert.ok(page.fields.some((field) => field.key === "pointsPct"));
});
