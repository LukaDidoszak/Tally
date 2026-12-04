import test from "node:test";
import assert from "node:assert/strict";

import collegeCost from "../src/pages/college-cost.js";
import { COLLEGE_SECTORS } from "../src/data/cost/college-2026.js";

function defaults(page) {
  return Object.fromEntries(page.fields.map((field) => [field.key, field.value]));
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default public in-state plan shows the inflated four-year gap", () => {
  const output = collegeCost.compute(defaults(collegeCost));

  assert.equal(output.hero.label, "Projected shortfall");
  assert.equal(output.hero.value, "$196,248");
  assert.equal(row(output, "First-year cost at enrollment"), "$66,588");
  assert.equal(row(output, "4-year net bill"), "$287,003");
  assert.equal(row(output, "Projected 529 balance"), "$90,755");
  assert.equal(row(output, "Monthly needed to cover the net bill"), "$1,034");
  assert.equal(row(output, "Net bill in today's dollars"), "$128,120");
});

test("the default 529 projection is 5,000 plus 300 a month at 5% for 15 years", () => {
  const output = collegeCost.compute(defaults(collegeCost));
  const balance = Number(row(output, "Projected 529 balance").replace(/[$,]/g, ""));

  assert.ok(balance > 90000 && balance < 91500);
});

test("grants reduce both the inflated bill and today's net cost", () => {
  const base = collegeCost.compute(defaults(collegeCost));
  const withGrants = collegeCost.compute({ ...defaults(collegeCost), grantsPerYear: 5000 });

  assert.notEqual(
    row(withGrants, "4-year net bill"),
    row(base, "4-year net bill"),
    "a grant should change the net bill"
  );
  assert.equal(row(withGrants, "Net bill in today's dollars"), "$108,120");
  assert.ok(
    withGrants.charts[0].series[0].values.every(Number.isFinite),
    "the savings chart should stay finite with grants"
  );
});

test("a more expensive school type raises the first-year price", () => {
  const publicIn = collegeCost.compute(defaults(collegeCost));
  const privateSchool = collegeCost.compute({
    ...defaults(collegeCost),
    schoolType: "private-four",
  });

  const publicFirst = Number(row(publicIn, "First-year cost at enrollment").replace(/[$,]/g, ""));
  const privateFirst = Number(row(privateSchool, "First-year cost at enrollment").replace(/[$,]/g, ""));

  assert.ok(privateFirst > publicFirst * 2);
  assert.equal(privateSchool.rows[0].value, "Private nonprofit four-year");
});

test("zero years to enroll is handled as a bill due now, not NaN", () => {
  const output = collegeCost.compute({ ...defaults(collegeCost), yearsUntilEnroll: 0 });

  assert.equal(row(output, "First-year cost at enrollment"), "$32,030");
  assert.equal(row(output, "Projected 529 balance"), "$5,000");
  assert.ok(
    output.kpis.some((kpi) => kpi.label === "Needed now"),
    "the monthly label should become a lump-sum label"
  );
  assert.ok(
    output.rows.every((entry) => !/NaN|Infinity/.test(String(entry.value))),
    "zero years should not create a non-finite row"
  );
});

test("the charts, tables and school-type menu stay aligned", () => {
  const output = collegeCost.compute(defaults(collegeCost));

  assert.equal(output.charts.length, 2);
  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length, chart.title);
      assert.ok(series.values.every(Number.isFinite), chart.title);
    }
  }

  const schoolTable = output.tables[0];
  assert.equal(schoolTable.rows.length, COLLEGE_SECTORS.length);
  for (const tableRow of schoolTable.rows) {
    assert.equal(tableRow.length, schoolTable.columns.length);
  }

  const giftTable = output.tables[1];
  assert.ok(giftTable.rows.some((tableRow) => tableRow[1].includes("$19,000")));
  assert.ok(giftTable.rows.some((tableRow) => tableRow[1].includes("$95,000")));
  assert.ok(giftTable.rows.some((tableRow) => tableRow[1].includes("$20,000 per beneficiary per year")));
});

test("the page reports its metadata, provenance and honest limits", () => {
  const output = collegeCost.compute(defaults(collegeCost));

  assert.equal(collegeCost.id, "college-cost");
  assert.equal(collegeCost.category, "budgeting");
  assert.equal(collegeCost.icon, "cap");
  assert.ok(output.notes.some((note) => note.includes("College Board")));
  assert.ok(output.notes.some((note) => note.includes("sticker prices")));
  assert.ok(output.notes.some((note) => note.includes("529")));
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});

test("a zero grant and zero savings do not produce absurd output", () => {
  const output = collegeCost.compute({
    ...defaults(collegeCost),
    currentSavings: 0,
    monthly: 0,
    grantsPerYear: 0,
  });

  assert.ok(output.hero.value.length > 0);
  assert.ok(output.rows.every((entry) => !/NaN|Infinity/.test(String(entry.value))));
  assert.ok(output.charts.every((chart) => chart.series.every((series) => series.values.every(Number.isFinite))));
});
