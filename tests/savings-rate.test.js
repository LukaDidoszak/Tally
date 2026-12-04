import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/savings-rate.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function kpi(output, label) {
  return output.kpis.find((entry) => entry.label === label)?.value;
}

test("the default rates use gross and take-home denominators", () => {
  const output = compute();

  // 1,500 x 12 = 18,000; 18,000 / 120,000 = 15.0%; 18,000 / 90,000 = 20.0%.
  assert.equal(output.hero.value, "15.0%");
  assert.match(output.hero.note, /\$18,000 saved out of \$120,000 gross/);
  assert.equal(kpi(output, "Rate on take-home"), "20.0%");
  assert.equal(kpi(output, "Debt-to-assets"), "72.0%");
  assert.equal(row(output, "Left after savings and debt"), "$62,400");
});

test("the 20% targets are solved from each denominator", () => {
  const output = compute();

  assert.equal(row(output, "Monthly savings for a 20% gross rate"), "$2,000");
  assert.equal(row(output, "Monthly savings for a 20% take-home rate"), "$1,500");
});

test("the rough years-to-FI heuristic uses 25 times spending", () => {
  const output = compute();

  // Spending is 90,000 - 18,000 = 72,000; 25 x 72,000 / 18,000 = 100 years.
  assert.equal(kpi(output, "Years to FI (rough)"), "100+ yrs");
  assert.equal(row(output, "Rough years to financial independence"), "100+ yrs");
});

test("the scenario table redirects extra savings from spending", () => {
  const output = compute();
  const rows = output.table.rows;

  assert.deepEqual(rows[0], ["$1,500", "$18,000", "15.0%", "20.0%", "100+ yrs"]);
  assert.deepEqual(rows[1], ["$1,600", "$19,200", "16.0%", "21.3%", "92 yrs"]);
  assert.deepEqual(rows[2], ["$1,750", "$21,000", "17.5%", "23.3%", "82 yrs"]);
  assert.deepEqual(rows[3], ["$2,000", "$24,000", "20.0%", "26.7%", "69 yrs"]);
});

test("zero income produces em dashes instead of NaN", () => {
  const output = compute({ grossIncome: 0, takeHome: 0 });

  assert.equal(output.hero.value, "—");
  assert.equal(kpi(output, "Rate on take-home"), "—");
  assert.equal(row(output, "Monthly savings for a 20% gross rate"), "—");
  assert.ok(output.warnings.some((warning) => warning.includes("Add gross income")));
  assert.ok(output.charts.every((chart) => chart.series.every((series) => series.values.every(Number.isFinite))));
});

test("no savings never reaches the rough FI date", () => {
  const output = compute({ monthlySavings: 0 });

  assert.equal(output.hero.value, "0.0%");
  assert.equal(kpi(output, "Years to FI (rough)"), "Never");
  assert.ok(output.warnings.some((warning) => warning.includes("savings rate is 0%")));
});

test("zero assets does not invent a debt ratio, and zero debt is a real 0%", () => {
  assert.equal(kpi(compute({ assets: 0, liabilities: 50000 }), "Debt-to-assets"), "—");
  assert.equal(kpi(compute({ liabilities: 0 }), "Debt-to-assets"), "0.0%");
});

test("the page is a saving calculator with aligned scenario charts", () => {
  const output = compute();

  assert.equal(page.id, "savings-rate");
  assert.equal(page.category, "saving");
  assert.equal(output.charts[1].labels.length, output.charts[1].series[0].values.length);
  assert.equal(output.charts[1].labels.length, 4);
  assert.ok(output.notes.length >= 6);
});
