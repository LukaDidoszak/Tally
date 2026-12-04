import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/retirement-income.js";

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

test("the default plan fills the after-tax spending need and leaves a balance", () => {
  const output = compute();

  assert.equal(output.hero.label, "Balance at age 90");
  assert.equal(output.hero.value, "$1,089,668");
  assert.equal(row(output, "Portfolio at retirement"), "$2,028,575");
  assert.equal(row(output, "First-year after-tax need"), "$50,000");
  assert.equal(row(output, "Income gap"), "$0");
  assert.equal(kpi(output, "First-year withdrawal"), "$50,000");
  assert.equal(output.table.rows.length, 25);
  assert.equal(output.charts[0].labels.length, 46);
});

test("the withdrawal order changes the gross withdrawal and the ending balance", () => {
  const taxableFirst = compute();
  const deferredFirst = compute({ withdrawalOrder: "deferred-first" });
  const rothFirst = compute({ withdrawalOrder: "roth-first" });

  assert.equal(kpi(taxableFirst, "First-year withdrawal"), "$50,000");
  assert.equal(kpi(deferredFirst, "First-year withdrawal"), "$64,103");
  assert.equal(kpi(rothFirst, "First-year withdrawal"), "$50,000");
  assert.ok(deferredFirst.hero.value !== taxableFirst.hero.value);
  assert.ok(rothFirst.hero.value !== taxableFirst.hero.value);
  assert.equal(
    row(deferredFirst, "Total modeled taxes") > row(taxableFirst, "Total modeled taxes"),
    true
  );
});

test("a Roth conversion ladder moves money and pays conversion tax from taxable savings", () => {
  const output = compute({ annualRothConversion: 20000 });

  assert.equal(kpi(output, "Roth conversions"), "$120,000");
  assert.match(
    output.kpis.find((entry) => entry.label === "Roth conversions").note,
    /\$26,400 conversion tax paid/
  );
  assert.equal(row(output, "Total modeled taxes"), "$300,800");
  assert.ok(output.warnings.some((warning) => warning.includes("taxable money")));
  assert.ok(
    output.notes.some((note) => note.includes("Conversions can raise Medicare IRMAA"))
  );
});

test("the portfolio depletion age is reported when spending is too high", () => {
  const output = compute({ desiredSpending: 160000 });

  assert.equal(output.hero.label, "Portfolio falls short at");
  assert.equal(output.hero.value, "Age 79");
  assert.equal(kpi(output, "Income gap"), "$48,857");
  assert.equal(output.table.rows.length, 15);
  assert.ok(output.warnings.some((warning) => warning.includes("cannot cover the full spending target")));
});

test("retiring immediately produces a finite zero-contribution plan", () => {
  const output = compute({ retirementAge: 45, lifeExpectancy: 50 });

  assert.equal(row(output, "Years to retirement"), "0");
  assert.equal(row(output, "New contributions"), "$0");
  assert.equal(output.hero.label, "Balance at age 50");
  assert.equal(output.table.rows.length, 5);
  assert.ok(output.warnings.some((warning) => warning.includes("no time for new contributions")));
});

test("an empty portfolio does not produce NaN or divide by zero", () => {
  const output = compute({
    taxableBalance: 0,
    deferredBalance: 0,
    rothBalance: 0,
    annualContribution: 0,
  });

  assert.equal(output.hero.label, "Portfolio falls short at");
  assert.equal(output.hero.value, "Age 65");
  assert.equal(kpi(output, "Portfolio at retirement"), "$0");
  assert.equal(kpi(output, "First-year withdrawal"), "$0");
  assert.ok(
    output.charts[0].series.every((series) =>
      series.values.every((value) => Number.isFinite(value))
    )
  );
  assert.ok(
    output.table.rows.every((cells) => cells.every((cell) => !/NaN|Infinity/.test(cell)))
  );
});

test("the page is registered in the planning category with visible sources and notes", () => {
  const output = compute();

  assert.equal(page.id, "retirement-income");
  assert.equal(page.category, "planning");
  assert.ok(page.sources.length > 0);
  assert.ok(output.notes.length >= 8);
  assert.equal(output.charts[0].labels.length, output.charts[0].series[0].values.length);
  assert.equal(output.table.rows[0].length, output.table.columns.length);
});
