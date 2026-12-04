import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/net-worth.js";
import { LATEST_NET_WORTH_DATASET } from "../src/data/index.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default balance sheet reconciles assets, debts and net worth", () => {
  const output = compute();

  assert.equal(output.hero.value, "$300,000");
  assert.equal(row(output, "Total assets"), "$565,000");
  assert.equal(row(output, "Total liabilities"), "$265,000");
  assert.equal(row(output, "Net worth"), "$300,000");
  assert.equal(row(output, "Home equity"), "$110,000");
  assert.equal(row(output, "Liquid assets"), "$85,000");
  assert.equal(row(output, "Liquid net worth"), "-$180,000");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Debt-to-assets").value,
    "46.9%"
  );
});

test("the balance sheet table carries the same amounts as the breakdown", () => {
  const output = compute();
  const table = Object.fromEntries(output.table.rows);

  assert.equal(output.table.rows.length, 15);
  assert.equal(table["Total assets"], "$565,000");
  assert.equal(table["Total liabilities"], "$265,000");
  assert.equal(table["Net worth"], "$300,000");
  assert.equal(table["Home equity"], "$110,000");
  assert.equal(table["Liquid assets"], "$85,000");
  assert.equal(table["Liquid net worth"], "-$180,000");
});

test("the four-bar chart groups financial assets, home, other assets and debts", () => {
  const output = compute();
  const chart = output.charts[0];

  assert.equal(chart.type, "bar");
  assert.deepEqual(chart.labels, ["Financial assets", "Home", "Other assets", "Debts"]);
  assert.deepEqual(chart.series[0].values, [205000, 350000, 10000, -265000]);
});

test("negative net worth is reported without pretending the debts are zero", () => {
  const output = compute({
    cash: 0,
    investments: 0,
    retirement: 0,
    home: 0,
    other: 0,
    mortgage: 0,
    student: 0,
    credit: 10000,
    otherDebt: 0,
  });

  assert.equal(output.hero.value, "-$10,000");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Debt-to-assets").value,
    "—"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("Negative net worth")));
});

test("an underwater home produces negative home equity and a warning", () => {
  const output = compute({ home: 200000, mortgage: 250000 });

  assert.equal(row(output, "Home equity"), "-$50,000");
  assert.ok(output.warnings.some((warning) => warning.includes("above the home value")));
});

test("an empty balance sheet does not invent a debt ratio", () => {
  const output = compute({
    cash: 0,
    investments: 0,
    retirement: 0,
    home: 0,
    other: 0,
    mortgage: 0,
    student: 0,
    credit: 0,
    otherDebt: 0,
  });

  assert.equal(output.hero.value, "$0");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Debt-to-assets").value,
    "—"
  );
});

test("the percentile handoff carries the age and net worth", () => {
  const output = compute();

  assert.equal(
    output.links[0].href,
    "#/net-worth-percentile?age=38&netWorth=300000"
  );
  assert.match(output.links[0].description, /someone 38/);
  assert.match(
    output.links[0].description,
    new RegExp(`${LATEST_NET_WORTH_DATASET.meta.year} Survey of Consumer Finances`)
  );
  assert.equal(output.links[1].href, "#/savings-rate");
});

test("the page is registered as a planning calculator", () => {
  assert.equal(page.id, "net-worth");
  assert.equal(page.category, "planning");
  assert.ok(page.fields.some((field) => field.key === "mortgage"));
});
