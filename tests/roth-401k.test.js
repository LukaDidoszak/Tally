import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/roth-401k.js";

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

test("the default comparison taxes the employer match on both sides", () => {
  const output = compute();

  assert.equal(output.hero.label, "Traditional leaves more after tax");
  assert.equal(output.hero.value, "$24,258");
  assert.equal(kpi(output, "Traditional after tax"), "$1,229,857");
  assert.equal(kpi(output, "Roth after tax"), "$1,205,599");
  assert.equal(kpi(output, "Employee contributions"), "$360,000");
  assert.equal(kpi(output, "Employer match"), "$108,000");
  assert.equal(row(output, "Roth employee contribution"), "$9,120");
  assert.equal(row(output, "Tax paid to fund the Roth side"), "$2,880");
  assert.equal(output.table.rows.length, 30);
  assert.equal(output.charts[0].labels.length, 31);
});

test("the 2026 catch-up is included when a worker reaches age 50 or 60", () => {
  const fifty = compute({ age: 55, salary: 300000, deferralPct: 20 });
  const sixty = compute({ age: 62, salary: 200000, deferralPct: 30 });

  assert.equal(row(fifty, "Catch-up for your age"), "$8,000");
  assert.equal(row(fifty, "Total employee limit"), "$32,500");
  assert.equal(row(sixty, "Catch-up for your age"), "$11,250");
  assert.equal(row(sixty, "Total employee limit"), "$35,750");
  assert.equal(row(sixty, "Traditional employee contribution"), "$35,750");
  assert.match(
    sixty.warnings.find((warning) => warning.includes("capped at")),
    /\$35,750/
  );
});

test("a Roth deferral below the match cap produces a smaller employer match", () => {
  const output = compute({ salary: 100000, deferralPct: 3 });

  assert.equal(row(output, "Traditional employer match"), "$45,000");
  assert.equal(row(output, "Roth-side employer match"), "$34,200");
  assert.ok(output.warnings.some((warning) => warning.includes("match is smaller too")));
});

test("zero years and zero salary return a finite hero instead of a false winner", () => {
  const noYears = compute({ years: 0 });
  const noSalary = compute({ salary: 0 });

  assert.equal(noYears.hero.label, "No years to compare");
  assert.equal(noYears.hero.value, "$0");
  assert.equal(noSalary.hero.label, "No contribution to compare");
  assert.equal(noSalary.hero.value, "$0");
  assert.ok(
    noYears.charts.every((chart) =>
      chart.series.every((series) => series.values.every(Number.isFinite))
    )
  );
  assert.equal(noSalary.table.rows.length, 30);
});

test("the page is an investing calculator with source links and caveats", () => {
  const output = compute();

  assert.equal(page.id, "roth-401k");
  assert.equal(page.category, "investing");
  assert.ok(page.sources.length >= 2);
  assert.ok(output.notes.some((note) => note.includes("required minimum distributions")));
  assert.ok(output.notes.some((note) => note.includes("employer match")));
  assert.equal(output.table.rows[0].length, output.table.columns.length);
});
