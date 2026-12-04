import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/temporary-tax-deductions.js";
import temporary, { TEMPORARY_DEDUCTIONS_2026 } from "../src/data/tax/temporary-deductions-2026.js";
import { validateDataModule } from "../src/data/index.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, applyDeductions: true, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the data module carries the 2026 OBBBA parameters and provenance", () => {
  assert.deepEqual(validateDataModule(temporary), []);
  assert.equal(temporary.meta.id, "temporary-deductions-2026");
  assert.equal(temporary.meta.year, 2026);
  assert.match(temporary.meta.sourceUrl, /irs\.gov/);
  assert.equal(TEMPORARY_DEDUCTIONS_2026.effectiveThrough, 2028);
  assert.equal(TEMPORARY_DEDUCTIONS_2026.senior.maxPerPerson, 6000);
  assert.equal(TEMPORARY_DEDUCTIONS_2026.tips.max, 25000);
  assert.equal(TEMPORARY_DEDUCTIONS_2026.overtime.maxSingle, 12500);
  assert.equal(TEMPORARY_DEDUCTIONS_2026.carLoanInterest.max, 10000);
});

test("temporary deductions are opt-in and off by default", () => {
  const output = compute({ applyDeductions: false });
  const field = page.fields.find((entry) => entry.key === "applyDeductions");

  assert.equal(field.value, false);
  assert.equal(output.hero.label, "Potential federal tax savings");
  assert.equal(output.hero.value, "$4,194");
  assert.equal(row(output, "Taxable income (deductions not applied)"), "$63,900");
  assert.equal(row(output, "Federal tax savings applied"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("apply switch is off")));
});

test("the page applies all four caps and the senior phase-out when switched on", () => {
  const output = compute();

  assert.equal(output.hero.value, "$4,194");
  assert.equal(row(output, "Senior deduction allowed"), "$5,700");
  assert.equal(row(output, "Tips deduction allowed"), "$10,000");
  assert.equal(row(output, "Overtime deduction allowed"), "$5,000");
  assert.equal(row(output, "Car-loan interest allowed"), "$3,000");
  assert.equal(row(output, "Total temporary deductions"), "$23,700");
  assert.equal(row(output, "Taxable income after deductions"), "$40,200");
  assert.equal(row(output, "Estimated federal tax savings"), "$4,194");
});

test("a senior-only case gets the $6,000 base reduced by 6% over $75,000", () => {
  const output = compute({ tips: 0, overtime: 0, carInterest: 0 });

  assert.equal(row(output, "Senior deduction allowed"), "$5,700");
  assert.equal(row(output, "Total temporary deductions"), "$5,700");
  assert.equal(row(output, "Estimated federal tax savings"), "$1,254");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Work deductions").value, "$0");
});

test("a fully phased-out high-MAGI case allows nothing and saves no tax", () => {
  const output = compute({ magi: 500000 });

  assert.equal(row(output, "Senior deduction allowed"), "$0");
  assert.equal(row(output, "Tips deduction allowed"), "$0");
  assert.equal(row(output, "Overtime deduction allowed"), "$0");
  assert.equal(row(output, "Car-loan interest allowed"), "$0");
  assert.equal(row(output, "Total temporary deductions"), "$0");
  assert.equal(row(output, "Estimated federal tax savings"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("No temporary deduction")));
});

test("tips step down by $100 only after each full $1,000 over the threshold", () => {
  const output = compute({
    magi: 151500,
    seniorCount: 0,
    age65: false,
    overtime: 0,
    carInterest: 0,
  });

  assert.equal(row(output, "Tips deduction allowed"), "$9,900");
});

test("car-loan interest rounds the excess up to the next $1,000 step", () => {
  const output = compute({
    magi: 100500,
    age65: false,
    seniorCount: 0,
    tips: 0,
    overtime: 0,
    carInterest: 10000,
  });

  assert.equal(row(output, "Car-loan interest allowed"), "$9,800");
});

test("turning off the senior eligibility toggle removes the senior deduction", () => {
  const output = compute({ age65: false });

  assert.equal(row(output, "Senior deduction allowed"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("senior toggle is off")));
});

test("the page is a planning calculator with source links and charts", () => {
  assert.equal(page.id, "temporary-tax-deductions");
  assert.equal(page.category, "planning");
  assert.ok(page.sources.length >= 2);
  assert.equal(compute().charts.length, 2);
});
