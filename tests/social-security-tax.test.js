import test from "node:test";
import assert from "node:assert/strict";

import socialSecurityTax from "../src/pages/social-security-tax.js";
import { irmaaBand, taxableSocialSecurity } from "../src/lib/social-security.js";

function defaults(page) {
  return Object.fromEntries(page.fields.map((field) => [field.key, field.value]));
}

test("the default benefit has $13,850 taxable and $3,082 of federal tax", () => {
  const out = socialSecurityTax.compute(defaults(socialSecurityTax));
  assert.equal(out.hero.value, "$13,850");
  assert.equal(
    out.rows.find((row) => row.label === "Taxable Social Security").value,
    "$13,850"
  );
  assert.equal(out.rows.find((row) => row.label === "Adjusted gross income (AGI)").value, "$43,850");
  assert.equal(out.rows.find((row) => row.label === "Federal income tax").value, "$3,082");
  assert.equal(out.rows.find((row) => row.label === "IRMAA band").value, "Standard");
  assert.equal(out.rows.find((row) => row.label === "Annual Part B + D").value, "$2,435");
});

test("married filing jointly uses the higher provisional-income thresholds", () => {
  const result = taxableSocialSecurity({
    ssBenefit: 30000,
    otherIncome: 30000,
    filingStatus: "married",
  });
  assert.equal(result.provisionalIncome, 45000);
  assert.equal(result.taxable, 6850);
  assert.equal(result.base1, 32000);
  assert.equal(result.base2, 44000);
});

test("tax-exempt interest raises provisional income without becoming taxable income", () => {
  const out = socialSecurityTax.compute({
    ...defaults(socialSecurityTax),
    otherIncome: 20000,
    taxExemptInterest: 5000,
  });
  assert.equal(out.rows.find((row) => row.label === "Provisional income").value, "$40,000");
  assert.equal(out.rows.find((row) => row.label === "Taxable Social Security").value, "$9,600");
  assert.equal(out.rows.find((row) => row.label === "Adjusted gross income (AGI)").value, "$29,600");
  assert.equal(out.rows.find((row) => row.label === "MAGI for IRMAA").value, "$34,600");
});

test("a high income reaches the 85% cap and the top IRMAA band", () => {
  const out = socialSecurityTax.compute({
    ...defaults(socialSecurityTax),
    otherIncome: 600000,
  });
  assert.equal(out.hero.value, "$25,500");
  assert.equal(out.rows.find((row) => row.label === "IRMAA band").value, "Tier 5");
  assert.equal(out.rows.find((row) => row.label === "Part B monthly premium").value, "$689.90");
  assert.equal(out.rows.find((row) => row.label === "Annual Part B + D").value, "$9,371");
  assert.ok(out.warnings.some((warning) => warning.includes("two years earlier")));
});

test("the IRMAA helper uses the standard band at the threshold and the next band above it", () => {
  const standard = irmaaBand(109000, "single");
  assert.equal(standard.index, 0);
  assert.equal(standard.partB, 202.9);
  const next = irmaaBand(109001, "single");
  assert.equal(next.index, 1);
  assert.equal(next.partB, 284.1);
  const top = irmaaBand(750000, "married");
  assert.equal(top.index, 5);
  assert.equal(top.partB, 689.9);
  assert.equal(irmaaBand(749999, "married").index, 4);
  assert.equal(irmaaBand(500000, "single").index, 5);
  assert.equal(irmaaBand(499999, "single").index, 4);
});

test("zero benefits and zero income produce zero, not NaN", () => {
  const out = socialSecurityTax.compute({
    ...defaults(socialSecurityTax),
    ssBenefit: 0,
    otherIncome: 0,
    taxExemptInterest: 0,
  });
  assert.equal(out.hero.value, "$0");
  assert.equal(out.rows.find((row) => row.label === "Federal income tax").value, "$0");
  assert.ok(out.warnings.some((warning) => warning.includes("No Social Security benefit")));
  for (const row of out.rows) {
    assert.ok(!/NaN|Infinity/.test(String(row.value)), row.label);
  }
});

test("the taxable-benefit curve and IRMAA table have aligned, finite values", () => {
  const out = socialSecurityTax.compute(defaults(socialSecurityTax));
  const curve = out.charts[0];
  assert.equal(curve.labels.length, 31);
  assert.equal(curve.series[0].values.length, curve.labels.length);
  assert.ok(curve.series[0].values.every(Number.isFinite));
  const bars = out.charts[1];
  assert.equal(bars.labels.length, 6);
  assert.equal(bars.series[0].values.length, 6);
  assert.ok(bars.series[0].values.every(Number.isFinite));
  assert.equal(out.table.columns.length, 6);
  assert.equal(out.table.rows.length, 6);
  for (const row of out.table.rows) assert.equal(row.length, out.table.columns.length);
});

test("the page reports its metadata and full notes", () => {
  const out = socialSecurityTax.compute(defaults(socialSecurityTax));
  assert.equal(socialSecurityTax.id, "social-security-tax");
  assert.equal(socialSecurityTax.title, "Social Security Taxation & Medicare IRMAA");
  assert.equal(socialSecurityTax.category, "planning");
  assert.equal(socialSecurityTax.icon, "shield");
  assert.ok(out.notes.length >= 6);
  for (const link of out.links || []) {
    assert.ok(link.href.startsWith("#/"));
  }
});
