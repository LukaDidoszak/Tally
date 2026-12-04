import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/college-savings.js";
import { grow } from "../src/lib/finance.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function parseMoney(text) {
  return Number(String(text).replace(/[^0-9.-]/g, ""));
}

const TOTAL_COST = 28000 * Math.pow(1.05, 15) * (1 + 1.05 + 1.05 ** 2 + 1.05 * 1.05 * 1.05);

test("the four-year bill inflates every year of school", () => {
  const output = compute();

  // $28,000 grows at 5% for 15 years to about $58,210 for the first year.
  assert.equal(row(output, "Projected first-year cost"), "$58,210");
  assert.equal(row(output, "Projected 4-year cost"), "$250,892");
  assert.equal(output.kpis.find((entry) => entry.label === "4-year cost").value, "$250,892");
});

test("the 529 balance uses monthly contributions and compound returns", () => {
  const output = compute();
  const expected = grow({ initial: 5000, monthly: 300, annualReturn: 5, years: 15 }).balance;

  assert.equal(row(output, "Projected balance at enrollment"), `$${Math.round(expected).toLocaleString("en-US")}`);
  assert.equal(row(output, "Projected balance at enrollment"), "$90,755");
  assert.equal(output.hero.label, "Projected shortfall");
});

test("the shortfall reconciles the projected balance with the projected bill", () => {
  const output = compute();
  const balance = parseMoney(row(output, "Projected balance at enrollment"));
  const cost = parseMoney(row(output, "Projected 4-year cost"));
  const gap = parseMoney(output.hero.value);

  assert.ok(Math.abs(cost - balance - gap) < 1);
  assert.equal(gap, Math.round(TOTAL_COST - grow({ initial: 5000, monthly: 300, annualReturn: 5, years: 15 }).balance));
});

test("the monthly amount needed covers the whole inflated bill", () => {
  const output = compute();
  const r = 0.05 / 12;
  const months = 180;
  const growth = Math.pow(1 + r, months);
  const annuity = (growth - 1) / r;
  const expected = (TOTAL_COST - 5000 * growth) / annuity;

  assert.equal(row(output, "Monthly needed to cover the bill"), `$${Math.round(expected)}`);
  assert.equal(row(output, "Monthly needed to cover the bill"), "$899");
});

test("today's dollars strip the tuition inflation back out", () => {
  const output = compute();

  assert.equal(
    row(output, "Projected bill in today's dollars"),
    `$${Math.round(TOTAL_COST / Math.pow(1.05, 15)).toLocaleString("en-US")}`
  );
  assert.equal(row(output, "Projected bill in today's dollars"), "$120,684");
});

test("a larger monthly contribution produces a surplus instead of a shortfall", () => {
  const output = compute({ monthly: 2000 });
  const balance = grow({ initial: 5000, monthly: 2000, annualReturn: 5, years: 15 }).balance;

  assert.equal(output.hero.label, "Projected surplus");
  assert.equal(
    output.hero.value,
    `$${Math.round(balance - TOTAL_COST).toLocaleString("en-US")}`
  );
  assert.ok(!output.warnings.some((warning) => warning.includes("short of the projected")));
});

test("a state benefit is contribution times rate times years", () => {
  const output = compute({ stateBenefit: 5 });

  // $300 x 12 months x 5% x 15 years = $2,700, before any compounding or caps.
  assert.equal(row(output, "State tax benefit (simple)"), "$2,700");
  assert.ok(output.warnings.some((warning) => warning.includes("State deductions")));
});

test("zero cost and zero contribution do not produce NaN", () => {
  const output = compute({ annualCost: 0, monthly: 0, current: 0, returnPct: 0 });

  assert.equal(row(output, "Projected 4-year cost"), "$0");
  assert.equal(output.hero.label, "Projected cost is covered");
  assert.equal(output.hero.value, "Fully covered");
  assert.ok(output.warnings.some((warning) => warning.includes("current annual cost")));

  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every((value) => Number.isFinite(value)));
    }
  }
});

test("the year table and school-year chart cover the full timeline", () => {
  const output = compute();

  assert.equal(output.table.rows.length, 15);
  assert.equal(output.table.rows[0][0], "Year 1");
  assert.equal(output.charts[0].labels.length, 16);
  assert.deepEqual(output.charts[1].labels, ["Year 1", "Year 2", "Year 3", "Year 4"]);

  assert.equal(page.id, "college-savings");
  assert.equal(page.category, "budgeting");
  assert.equal(page.icon, "cap");
  assert.ok(output.notes.length >= 6);
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});
