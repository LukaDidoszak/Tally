import test from "node:test";
import assert from "node:assert/strict";

import page, { saltLimit } from "../src/pages/itemized-deductions.js";
import salt, { SALT_2026 } from "../src/data/tax/salt-2026.js";
import { validateDataModule } from "../src/data/index.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the SALT data module carries full 2026 provenance", () => {
  assert.deepEqual(validateDataModule(salt), []);
  assert.equal(SALT_2026.cap.single, 40400);
  assert.equal(SALT_2026.cap.mfs, 20200);
  assert.equal(SALT_2026.threshold.single, 505000);
  assert.equal(SALT_2026.floor.single, 10000);
});

test("the SALT cap is full below the threshold and phases down above it", () => {
  assert.equal(saltLimit(200000, "single"), 40400);
  assert.equal(saltLimit(505000, "single"), 40400);
  assert.equal(saltLimit(575000, "single"), 19400);
  assert.equal(saltLimit(650000, "single"), 10000);
  assert.equal(saltLimit(200000, "mfs"), 20200);
});

test("the default itemized total beats the standard deduction", () => {
  const output = compute();
  assert.equal(output.hero.value, "$34,000");
  assert.equal(row(output, "Allowed SALT deduction"), "$16,000");
  assert.equal(row(output, "Total itemized deductions"), "$34,000");
  assert.equal(row(output, "Standard deduction"), "$16,100");
  assert.equal(row(output, "Estimated federal tax saving"), "$4,296");
  assert.match(output.hero.label, /Itemizing/);
});

test("a small itemized total falls back to the standard deduction", () => {
  const output = compute({
    stateLocalTaxes: 1000,
    mortgageInterest: 1000,
    charitable: 500,
    otherDeductions: 0,
  });

  assert.equal(row(output, "Total itemized deductions"), "$2,500");
  assert.equal(output.hero.value, "$16,100");
  assert.equal(row(output, "Estimated federal tax saving"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("standard deduction")));
});

test("the SALT phase-down reduces the allowed deduction above $505,000", () => {
  const output = compute({ magi: 575000, stateLocalTaxes: 40000 });
  assert.equal(row(output, "SALT cap after MAGI phase-down"), "$19,400");
  assert.equal(row(output, "Allowed SALT deduction"), "$19,400");
  assert.ok(output.warnings.some((warning) => warning.includes("phase")));
});

test("above the cap, excess state and local taxes are called out", () => {
  const output = compute({ stateLocalTaxes: 50000 });
  assert.equal(row(output, "Allowed SALT deduction"), "$40,400");
  assert.ok(output.warnings.some((warning) => warning.includes("not deductible")));
});

test("married filing separately uses its own brackets and SALT cap", () => {
  const inputs = { magi: 500000, stateLocalTaxes: 40000, mortgageInterest: 10000, charitable: 5000 };
  const mfs = compute({ ...inputs, status: "mfs" });
  const single = compute({ ...inputs, status: "single" });
  const parse = (value) => Number(String(value).replace(/[^0-9.-]/g, ""));

  assert.equal(row(mfs, "Standard deduction"), "$16,100");
  assert.equal(mfs.kpis.find((kpi) => kpi.label === "Standard deduction").note, "Married filing separately");
  assert.ok(
    parse(row(mfs, "Federal tax with the better choice")) >
      parse(row(single, "Federal tax with the better choice"))
  );
  assert.ok(mfs.warnings.some((warning) => warning.includes("both itemize")));
});

test("a zero-income case stays finite", () => {
  const output = compute({ magi: 0, stateLocalTaxes: 0, mortgageInterest: 0, charitable: 0, otherDeductions: 0 });
  assert.equal(output.hero.value, "$16,100");
  assert.equal(row(output, "Federal tax with the better choice"), "$0");
  assert.ok(!/NaN|Infinity/.test(JSON.stringify(output)));
});
