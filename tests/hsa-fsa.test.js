import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/hsa-fsa.js";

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

test("the default self-only HSA saves 24% and leaves an after-tax cost", () => {
  const output = compute();

  assert.equal(output.hero.label, "Annual tax savings");
  assert.equal(output.hero.value, "$1,056");
  assert.equal(row(output, "HSA limit"), "$4,400");
  assert.equal(row(output, "HSA within the limit"), "$4,400");
  assert.equal(row(output, "HSA tax savings"), "$1,056");
  assert.equal(row(output, "Total tax savings"), "$1,056");
  assert.equal(row(output, "After-tax cost of the elections"), "$3,344");
  assert.equal(kpi(output, "HSA limit"), "$4,400");
  assert.equal(kpi(output, "HSA tax savings"), "$1,056");
});

test("family coverage uses the family limit and the age-55 catch-up adds $1,000", () => {
  const family = compute({ coverage: "family", age: 40, hsaContribution: 8750 });
  assert.equal(row(family, "HSA limit"), "$8,750");
  assert.equal(row(family, "HSA tax savings"), "$2,100");
  assert.equal(row(family, "After-tax cost of the elections"), "$6,650");

  const older = compute({ coverage: "family", age: 55, hsaContribution: 8750 });
  assert.equal(row(older, "HSA catch-up"), "$1,000");
  assert.equal(row(older, "HSA limit"), "$9,750");
  assert.equal(row(older, "HSA tax savings"), "$2,100");
  assert.ok(older.warnings.some((warning) => warning.includes("catch-up")));

  const justUnder = compute({ age: 54, hsaContribution: 4400 });
  assert.equal(row(justUnder, "HSA catch-up"), "$0");
  assert.equal(row(justUnder, "HSA limit"), "$4,400");
});

test("employer HSA money uses part of the same annual limit", () => {
  const output = compute({ hsaContribution: 3400, employerHsa: 1000 });

  assert.equal(row(output, "Your HSA contribution"), "$3,400");
  assert.equal(row(output, "Employer HSA contribution"), "$1,000");
  assert.equal(row(output, "HSA within the limit"), "$4,400");
  assert.equal(row(output, "HSA not allowed / over limit"), "$0");
  assert.equal(row(output, "HSA tax savings"), "$816");
  assert.equal(output.hero.value, "$816");
  assert.ok(output.warnings.some((warning) => warning.includes("uses part of the HSA limit")));
  assert.ok(!output.warnings.some((warning) => warning.includes("above the")));
});

test("HSA contributions above the limit are flagged and only the allowed part saves tax", () => {
  const output = compute({ hsaContribution: 5000 });

  assert.equal(row(output, "HSA not allowed / over limit"), "$600");
  assert.equal(row(output, "HSA tax savings"), "$1,056");
  assert.equal(row(output, "After-tax cost of the elections"), "$3,944");
  assert.ok(output.warnings.some((warning) => warning.includes("$600 above")));
  assert.ok(output.warnings.some((warning) => warning.includes("6% excise tax")));
});

test("a health FSA saves tax and shows the unspent amount", () => {
  const output = compute({
    hsaContribution: 0,
    fsaContribution: 3400,
    expectedMedical: 3000,
  });

  assert.equal(row(output, "Health FSA limit"), "$3,400");
  assert.equal(row(output, "Health FSA tax savings"), "$816");
  assert.equal(row(output, "Unused health FSA per year"), "$400");
  assert.equal(row(output, "Unused health FSA over 5 years"), "$2,000");
  assert.equal(row(output, "After-tax cost of the elections"), "$2,584");
  assert.ok(output.warnings.some((warning) => warning.includes("could be unused")));
});

test("dependent care has its own $7,500 limit and savings", () => {
  const output = compute({ hsaContribution: 0, dependentCare: 7500 });

  assert.equal(row(output, "Dependent care FSA limit"), "$7,500");
  assert.equal(row(output, "Dependent care FSA election"), "$7,500");
  assert.equal(row(output, "Dependent care tax savings"), "$1,800");
  assert.equal(row(output, "After-tax cost of the elections"), "$5,700");
  assert.equal(row(output, "HSA tax savings"), "$0");
  assert.equal(row(output, "Unused health FSA per year"), "$0");
});

test("over-limit FSA elections and an HSA/FSA combination are flagged", () => {
  const output = compute({
    hsaContribution: 1000,
    fsaContribution: 4000,
    dependentCare: 8000,
    expectedMedical: 1000,
  });

  assert.equal(row(output, "HSA tax savings"), "$0");
  assert.equal(row(output, "Health FSA tax savings"), "$816");
  assert.equal(row(output, "Dependent care tax savings"), "$1,800");
  assert.ok(output.warnings.some((warning) => warning.includes("general-purpose health FSA")));
  assert.ok(output.warnings.some((warning) => warning.includes("above the $3,400")));
  assert.ok(output.warnings.some((warning) => warning.includes("above the $7,500")));
});

test("Medicare enrollment blocks the HSA catch-up and tax savings", () => {
  const output = compute({
    age: 70,
    medicareEnrolled: true,
    hsaContribution: 4400,
  });

  assert.equal(row(output, "HSA eligible"), "No");
  assert.equal(row(output, "HSA catch-up"), "$0");
  assert.equal(row(output, "HSA tax savings"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("Once you enroll in Medicare")));
  assert.ok(!output.warnings.some((warning) => warning.includes("catch-up is included")));
});

test("zero elections produce a finite zero result and aligned charts", () => {
  const output = compute({
    hsaContribution: 0,
    employerHsa: 0,
    fsaContribution: 0,
    dependentCare: 0,
  });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "HSA balance after 5 years"), "$0");
  assert.equal(row(output, "Total tax savings"), "$0");
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));

  for (const chart of output.charts) {
    assert.ok(chart.labels.length > 0);
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every(Number.isFinite));
    }
  }
});

test("the projection follows the selected years and return", () => {
  const five = compute();
  const ten = compute({ years: 10 });

  assert.equal(five.charts[1].labels.length, 6);
  assert.equal(ten.charts[1].labels.length, 11);
  assert.notEqual(row(five, "HSA balance after 5 years"), row(ten, "HSA balance after 5 years"));
  assert.equal(ten.table.columns.length, 4);
  assert.equal(ten.table.rows.length, 3);
  assert.ok(ten.notes.length >= 6);
  assert.ok(ten.links.every((link) => link.href.startsWith("#/")));
});

test("the page reports its metadata and 2026 limits", () => {
  assert.equal(page.id, "hsa-fsa");
  assert.equal(page.category, "budgeting");
  assert.equal(page.icon, "shield");
  assert.ok(page.fields.some((field) => field.key === "coverage"));
  assert.equal(page.fields.find((field) => field.key === "hsaContribution").value, 4400);
});
