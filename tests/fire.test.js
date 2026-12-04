import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/fire.js";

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

test("the default plan produces the standard FIRE family", () => {
  const output = compute();

  assert.equal(output.hero.value, "$1,500,000");
  assert.match(output.hero.note, /4\.0% withdrawal rate/);
  assert.match(output.hero.note, /\$60,000 a year in today's dollars/);

  assert.equal(row(output, "FIRE number"), "$1,500,000");
  assert.equal(row(output, "Lean FIRE (70% of spending)"), "$1,050,000");
  assert.equal(row(output, "Fat FIRE (150% of spending)"), "$2,250,000");
  assert.equal(row(output, "Barista FIRE (after part-time income)"), "$1,500,000");

  // 1,500,000 / 1.05^30 = 347,066.5 at a 5% real return.
  assert.equal(row(output, "Coast FIRE at age 65"), "$347,066");
  assert.equal(row(output, "Years to FI"), "23 yrs");
  assert.equal(row(output, "FI age"), "58");
  assert.equal(kpi(output, "Coast FIRE"), "$347,066");
  assert.equal(page.fields.find((field) => field.key === "annualReturn").label, "Expected real return");
});

test("part-time income lowers the Barista target but not the headline FIRE number", () => {
  const output = compute({ partTimeIncome: 20000 });

  assert.equal(output.hero.value, "$1,500,000");
  assert.equal(row(output, "Barista FIRE (after part-time income)"), "$1,000,000");
  assert.match(
    output.hero.note,
    /\$20,000 of part-time income/
  );
  assert.ok(output.charts[1].labels.includes("Barista FIRE"));
});

test("zero spending produces a zero target instead of dividing into nothing", () => {
  const output = compute({ annualSpending: 0, partTimeIncome: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(kpi(output, "Years to FI"), "Now");
  assert.equal(kpi(output, "Coast FIRE"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("Annual spending is $0")));
  assert.ok(output.charts[0].series.every((series) => series.values.every(Number.isFinite)));
});

test("no savings and no return never reaches the target within the cap", () => {
  const output = compute({
    portfolio: 0,
    monthlySavings: 0,
    annualReturn: 0,
  });

  assert.equal(kpi(output, "Years to FI"), "80+ yrs");
  assert.equal(kpi(output, "FI age"), "—");
  assert.ok(output.warnings.some((warning) => warning.includes("does not reach the FIRE number")));
  assert.ok(output.warnings.some((warning) => warning.includes("no monthly savings")));
});

test("an aggressive withdrawal rate is called out", () => {
  const output = compute({ withdrawalRate: 8 });

  assert.equal(output.hero.value, "$750,000");
  assert.ok(output.warnings.some((warning) => warning.includes("well above the 4%")));
});

test("a portfolio already past the target reports now, not a fake projection", () => {
  const output = compute({ portfolio: 2000000 });

  assert.equal(kpi(output, "Years to FI"), "Now");
  assert.equal(kpi(output, "FI age"), "35");
  assert.equal(output.kpis.find((entry) => entry.label === "Coast FIRE").note, "Already met");
  assert.equal(
    output.table.rows[0][3],
    "$0"
  );
});

test("the chart runs to the FI date even when it falls past age 100", () => {
  const output = compute({ age: 100, retirementAge: 100 });

  assert.equal(kpi(output, "FI age"), "123");
  assert.ok(output.charts[0].labels.includes("Age 123"));
  assert.equal(output.charts[0].labels.at(-1), "Age 128");
  assert.ok(output.warnings.some((warning) => warning.includes("past 100")));
});

test("the return assumption in the notes follows the entered rate", () => {
  const output = compute({ annualReturn: 8 });
  assert.ok(output.notes.some((note) => note.includes("8.0% real return")));
});

test("the page is an investing calculator with a projection chart and table", () => {
  const output = compute();

  assert.equal(page.id, "fire");
  assert.equal(page.category, "investing");
  assert.equal(output.charts.length, 2);
  assert.equal(output.charts[0].labels.length, output.charts[0].series[0].values.length);
  assert.equal(output.table.rows.length, output.charts[0].labels.length);
  assert.ok(output.notes.length >= 6);
});
