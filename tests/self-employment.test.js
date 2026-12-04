import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/self-employment.js";
import {
  contractorTax,
  selfEmploymentTax,
} from "../src/lib/self-employment.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default W-2-versus-contractor comparison separates cash and benefits", () => {
  const output = compute();

  assert.equal(output.hero.label, "W-2 comes out ahead");
  assert.equal(output.hero.value, "$3,793");
  assert.equal(row(output, "W-2 take-home pay"), "$85,952");
  assert.equal(row(output, "W-2 benefits value"), "$12,000");
  assert.equal(row(output, "W-2 package after tax"), "$97,952");
  assert.equal(row(output, "Net profit"), "$135,000");
  assert.equal(row(output, "Self-employment tax"), "$19,075");
  assert.equal(row(output, "QBI deduction"), "$21,873");
  assert.equal(row(output, "Contractor after-tax cash"), "$94,160");
  assert.equal(row(output, "Quarterly tax reserve"), "$10,210");
  assert.equal(row(output, "Contractor revenue to match the W-2 package"), "$156,231");
});

test("zero contractor profit produces no SE tax or invented take-home", () => {
  const output = compute({
    w2Salary: 0,
    w2Benefits: 0,
    contractorGross: 0,
    expenses: 0,
  });

  assert.equal(output.hero.label, "The two paths are even");
  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Self-employment tax"), "$0");
  assert.equal(row(output, "Contractor after-tax cash"), "$0");
  assert.equal(row(output, "Quarterly tax reserve"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("does not exceed business expenses")));
});

test("self-employment tax stops Social Security at the 2026 wage base", () => {
  const result = selfEmploymentTax(400000, "single");

  assert.equal(result.base, 369400);
  assert.equal(result.socialSecurity, 22878);
  assert.equal(result.medicare, 10712.6);
  assert.equal(result.additional, 1524.6);
  assert.equal(result.total, 35115.2);
  assert.equal(result.halfDeduction, 17557.6);
  assert.ok(result.total < 400000 * 0.153);
});

test("the QBI toggle changes federal tax without changing SE tax", () => {
  const on = contractorTax({
    gross: 150000,
    expenses: 15000,
    status: "single",
    state: "CA",
    qbiEligible: true,
  });
  const off = contractorTax({
    gross: 150000,
    expenses: 15000,
    status: "single",
    state: "CA",
    qbiEligible: false,
  });

  assert.ok(on.qbiDeduction > 0);
  assert.equal(off.qbiDeduction, 0);
  assert.equal(on.se.total, off.se.total);
  assert.ok(off.federal.tax > on.federal.tax);
  assert.ok(off.afterTax < on.afterTax);
});

test("the quarterly reserve is one quarter of federal, SE and state tax", () => {
  const result = contractorTax({
    gross: 150000,
    expenses: 15000,
    status: "single",
    state: "CA",
    qbiEligible: true,
  });

  assert.ok(Math.abs(result.quarterlyReserve - result.totalTax / 4) < 0.01);
  assert.ok(
    Math.abs(
      result.quarterlyReserve -
        (result.se.total + result.federal.tax + result.state.tax) / 4
    ) < 0.01
  );
});

test("the page is registered as a planning calculator with tax source links", () => {
  assert.equal(page.id, "self-employment");
  assert.equal(page.category, "planning");
  assert.ok(page.sources.length >= 2);
  assert.ok(page.fields.some((field) => field.key === "qbiEligible"));
});
