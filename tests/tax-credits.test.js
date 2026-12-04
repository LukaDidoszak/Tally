import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/tax-credits.js";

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

test("the default family gets the 2026 child, earned income and saver's credits", () => {
  const output = compute();

  assert.equal(output.hero.label, "Estimated refund");
  assert.equal(output.hero.value, "$3,651");
  assert.equal(row(output, "Child tax credit allowed"), "$2,200");
  assert.equal(row(output, "Nonrefundable child tax credit"), "$2,000");
  assert.equal(row(output, "Additional child tax credit"), "$200");
  assert.equal(row(output, "Earned income tax credit"), "$3,451");
  assert.equal(row(output, "Saver's credit allowed"), "$0");
  assert.equal(row(output, "Total refundable credits"), "$3,651");
  assert.equal(row(output, "Refund"), "$3,651");
  assert.equal(kpi(output, "Total credits"), "$5,651");
});

test("the child tax credit phases out by $50 per $1,000 or part over the threshold", () => {
  const atThreshold = compute({ agi: 200000, children: 2, taxLiability: 5000 });
  assert.equal(row(atThreshold, "Child tax credit phase-out"), "$0");
  assert.equal(row(atThreshold, "Child tax credit allowed"), "$4,400");

  const oneThousandOver = compute({ agi: 201000, children: 2, taxLiability: 5000 });
  assert.equal(row(oneThousandOver, "Child tax credit phase-out"), "$50");
  assert.equal(row(oneThousandOver, "Child tax credit allowed"), "$4,350");

  const partialThousand = compute({ agi: 200001, children: 2, taxLiability: 5000 });
  assert.equal(row(partialThousand, "Child tax credit phase-out"), "$50");

  const married = compute({
    filingStatus: "married",
    agi: 401000,
    children: 1,
    taxLiability: 5000,
  });
  assert.equal(row(married, "Child tax credit phase-out"), "$50");
});

test("the additional child tax credit is limited by earned income and remaining credit", () => {
  const output = compute({ earnedIncome: 5000, taxLiability: 0, agi: 5000 });
  // 15% of ($5,000 - $2,500) = $375, below the $1,700 per-child cap.
  assert.equal(row(output, "Additional child tax credit"), "$375");
  assert.equal(row(output, "Nonrefundable child tax credit"), "$0");
  // The same low earnings also produce a $1,700 EITC, so the refund is $2,075.
  assert.equal(output.hero.value, "$2,075");

  const noEarned = compute({ earnedIncome: 0, taxLiability: 2000, agi: 0 });
  assert.equal(row(noEarned, "Additional child tax credit"), "$0");
  assert.ok(noEarned.warnings.some((warning) => warning.includes("earned income above")));
});

test("the EITC phases out and reaches zero at the top of its range", () => {
  const atThreshold = compute({ agi: 23890, earnedIncome: 23890 });
  assert.equal(row(atThreshold, "Earned income tax credit"), "$4,427");

  const partial = compute({ agi: 30000, earnedIncome: 30000 });
  assert.equal(row(partial, "Earned income tax credit"), "$3,451");

  const completed = compute({ agi: 51593, earnedIncome: 51593 });
  assert.equal(row(completed, "Earned income tax credit"), "$0");

  const above = compute({ agi: 60000, earnedIncome: 60000 });
  assert.equal(row(above, "Earned income tax credit"), "$0");
});

test("the EITC phase-out uses the greater of AGI and earned income", () => {
  const output = compute({ agi: 20000, earnedIncome: 30000 });
  assert.equal(row(output, "Earned income tax credit"), "$3,451");

  const overLimit = compute({ investmentIncome: 12201 });
  assert.equal(row(overLimit, "Earned income tax credit"), "$0");
  assert.ok(overLimit.warnings.some((warning) => warning.includes("Investment income")));
  assert.ok(overLimit.charts[1].series[0].values.every((value) => value === 0));
});

test("the saver's credit is nonrefundable and uses the 2026 AGI tiers", () => {
  const fifty = compute({
    agi: 20000,
    earnedIncome: 20000,
    children: 0,
    retirementContributions: 2000,
    taxLiability: 5000,
  });
  // 50% tier, $2,000 cap, and enough tax liability to use it.
  assert.equal(row(fifty, "Saver's credit (tentative)"), "$1,000");
  assert.equal(row(fifty, "Saver's credit allowed"), "$1,000");
  assert.equal(fifty.hero.label, "Estimated balance due");
  assert.equal(fifty.hero.value, "$4,000");

  const twenty = compute({
    agi: 25000,
    earnedIncome: 25000,
    children: 0,
    retirementContributions: 2000,
    taxLiability: 5000,
  });
  assert.equal(row(twenty, "Saver's credit allowed"), "$400");

  const ten = compute({
    agi: 30000,
    earnedIncome: 30000,
    children: 0,
    retirementContributions: 2000,
    taxLiability: 5000,
  });
  assert.equal(row(ten, "Saver's credit allowed"), "$200");

  const none = compute({
    agi: 50000,
    earnedIncome: 50000,
    children: 0,
    retirementContributions: 2000,
    taxLiability: 5000,
  });
  assert.equal(row(none, "Saver's credit allowed"), "$0");
});

test("the saver's credit is limited by tax left after the child tax credit", () => {
  const output = compute({
    agi: 20000,
    earnedIncome: 20000,
    children: 1,
    retirementContributions: 2000,
    taxLiability: 2500,
  });

  // CTC uses $2,200 of the $2,500 liability, leaving $300 for the tentative $1,000 saver's credit.
  assert.equal(row(output, "Nonrefundable child tax credit"), "$2,200");
  assert.equal(row(output, "Saver's credit allowed"), "$300");
  assert.ok(output.warnings.some((warning) => warning.includes("nonrefundable")));
});

test("married couples can count up to $4,000 of retirement contributions", () => {
  const output = compute({
    filingStatus: "married",
    agi: 40000,
    earnedIncome: 40000,
    children: 0,
    retirementContributions: 4000,
    taxLiability: 5000,
  });

  assert.equal(row(output, "Saver's credit (tentative)"), "$2,000");
  assert.equal(row(output, "Saver's credit allowed"), "$2,000");
});

test("zero income and zero children still produce a finite result", () => {
  const output = compute({
    agi: 0,
    earnedIncome: 0,
    children: 0,
    otherDependents: 0,
    retirementContributions: 0,
    taxLiability: 0,
  });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Child tax credit allowed"), "$0");
  assert.equal(row(output, "Earned income tax credit"), "$0");
  assert.equal(row(output, "Saver's credit allowed"), "$0");
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
  assert.ok(output.charts.every((chart) => chart.series.every((series) => series.values.every(Number.isFinite))));
});

test("the charts and table line up with their labels", () => {
  const output = compute();

  for (const chart of output.charts) {
    assert.ok(chart.labels.length > 0);
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every(Number.isFinite));
    }
  }

  assert.equal(output.table.columns.length, 2);
  assert.ok(output.table.rows.every((row) => row.length === 2));
  assert.ok(output.notes.length >= 6);
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});

test("the page reports its metadata and the 2026 credit fields", () => {
  assert.equal(page.id, "tax-credits");
  assert.equal(page.category, "planning");
  assert.equal(page.icon, "coins");
  assert.ok(page.fields.some((field) => field.key === "children"));
  assert.ok(page.fields.some((field) => field.key === "retirementContributions"));
});
