import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/business-valuation.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default range reconciles EBITDA, enterprise value and equity value", () => {
  const output = compute();

  assert.equal(output.hero.value, "$1,200,000 – $2,400,000");
  assert.equal(row(output, "Midpoint enterprise value"), "$1,800,000");
  assert.equal(row(output, "Midpoint equity value"), "$1,400,000");
  assert.equal(row(output, "Low equity value"), "$800,000");
  assert.equal(row(output, "High equity value"), "$2,000,000");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Implied EBITDA multiple").value,
    "6.0×"
  );
  assert.equal(output.table.rows.length, 3);
  assert.equal(output.table.rows[0].length, 5);
  assert.ok(output.charts[0].series.every((series) => series.values.every(Number.isFinite)));
});

test("zero EBITDA produces a zero range and an explicit warning", () => {
  const output = compute({ ebitda: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Midpoint enterprise value"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("EBITDA is zero")));
  assert.ok(output.charts[0].series.every((series) => series.values.every(Number.isFinite)));
});

test("revenue multiples still work when EBITDA is zero", () => {
  const output = compute({
    basis: "revenue",
    ebitda: 0,
    lowMultiple: 1,
    midMultiple: 2,
    highMultiple: 3,
  });

  assert.equal(output.hero.value, "$2,000,000 – $6,000,000");
  assert.equal(row(output, "Midpoint enterprise value"), "$4,000,000");
  assert.equal(row(output, "Midpoint equity value"), "$3,600,000");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Implied EBITDA multiple").value,
    "—"
  );
});

test("debt above the enterprise value produces negative equity and a warning", () => {
  const output = compute({ debt: 3000000 });

  assert.equal(row(output, "Midpoint equity value"), "-$1,100,000");
  assert.equal(row(output, "Low equity value"), "-$1,700,000");
  assert.equal(row(output, "High equity value"), "-$500,000");
  assert.ok(output.warnings.some((warning) => warning.includes("Debt exceeds")));
  assert.ok(output.warnings.some((warning) => warning.includes("negative")));
});

test("an unsorted multiple range is sorted and surfaced", () => {
  const output = compute({ lowMultiple: 9, midMultiple: 6, highMultiple: 4 });

  assert.equal(row(output, "Low multiple"), "4.0×");
  assert.equal(row(output, "High multiple"), "9.0×");
  assert.ok(output.warnings.some((warning) => warning.includes("sorted")));
});

test("the page framing is a range, not an appraisal", () => {
  assert.equal(page.id, "business-valuation");
  assert.equal(page.category, "planning");
  assert.ok(page.fields.some((field) => field.key === "basis"));
  const output = compute();
  assert.ok(output.notes.some((note) => note.includes("not an appraisal")));
  assert.ok(output.notes.some((note) => note.includes("not live market data")));
});
