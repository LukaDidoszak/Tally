import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/government-mortgage.js";
import government, { GOVERNMENT_MORTGAGE_2026 } from "../src/data/limits/government-mortgage-2026.js";
import { validateDataModule } from "../src/data/index.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function assertFiniteOutput(output) {
  assert.ok(output.hero.value);
  assert.ok(!/NaN|Infinity/.test(String(output.hero.value)));
  for (const item of [...output.rows, ...(output.kpis || [])]) {
    assert.ok(!/NaN|Infinity/.test(String(item.value)), `${item.label} is not finite`);
  }
  for (const chart of output.charts || []) {
    assert.ok(chart.labels.length > 0);
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every(Number.isFinite), `${chart.title}/${series.name}`);
    }
  }
  if (output.table) {
    assert.ok(output.table.rows.every((entry) => entry.length === output.table.columns.length));
  }
}

test("the program fee presets live in a dated data module", () => {
  assert.deepEqual(validateDataModule(government), []);
  assert.equal(government.meta.year, 2026);
  assert.equal(GOVERNMENT_MORTGAGE_2026.fha.upfrontPct, 1.75);
  assert.equal(GOVERNMENT_MORTGAGE_2026.va.upfrontPct, 2.15);
  assert.equal(GOVERNMENT_MORTGAGE_2026.usda.annualPct, 0.35);
  assert.equal(GOVERNMENT_MORTGAGE_2026.reverse.upfrontPct, 2);
});

test("the FHA default produces the expected payment and financed premium", () => {
  const output = compute();

  assert.equal(output.hero.value, "$3,212");
  assert.equal(row(output, "Base loan"), "$386,000");
  assert.equal(row(output, "Upfront fee"), "$6,755");
  assert.equal(row(output, "Total monthly payment"), "$3,212");
  assert.equal(row(output, "Total cost over the term"), "$1,170,497");
  assert.equal(output.kpis.find((entry) => entry.label === "Cash at closing").value, "$14,000");
  assertFiniteOutput(output);
});

test("VA zero-down financing includes the funding fee and no annual MIP", () => {
  const output = compute({
    mode: "va",
    downPct: 0,
    upfrontFeePct: 2.15,
    annualFeePct: 0,
  });

  assert.equal(output.hero.value, "$3,133");
  assert.equal(row(output, "Base loan"), "$400,000");
  assert.equal(row(output, "Upfront fee"), "$8,600");
  assert.equal(output.kpis.find((entry) => entry.label === "Cash at closing").value, "$0");
  assert.equal(row(output, "Annual fee per month"), "$0");
  assert.ok(!output.warnings.some((warning) => warning.includes("usually requires")));
  assertFiniteOutput(output);
});

test("the reverse mode reports a principal limit and finite equity path", () => {
  const output = compute({
    mode: "reverse",
    reverseAge: 70,
    reverseLimitPct: 50,
    existingMortgage: 0,
    reverseYears: 10,
  });

  assert.equal(output.hero.value, "$193,000");
  assert.match(output.hero.note, /Monthly mortgage payment: \$0/);
  assert.equal(output.kpis.find((entry) => entry.label === "Principal limit").value, "$200,000");
  assert.equal(row(output, "Upfront MIP"), "$7,000");
  assert.equal(output.table.rows.length, 10);
  assert.equal(output.table.rows[0].length, 4);
  assertFiniteOutput(output);
});

test("a borrower under 62 gets a clear reverse-mortgage warning", () => {
  const output = compute({ mode: "reverse", reverseAge: 60 });

  assert.ok(output.warnings.some((warning) => warning.includes("62 or older")));
  assertFiniteOutput(output);
});

test("an unknown mode falls back to FHA instead of producing a broken page", () => {
  const output = compute({ mode: "not-a-program" });

  assert.equal(output.hero.value, "$3,212");
  assertFiniteOutput(output);
});

test("the page carries editable program metadata and caveats", () => {
  assert.equal(page.id, "government-mortgage");
  assert.equal(page.category, "home");
  assert.ok(page.fields.some((field) => field.key === "upfrontFeePct"));
  assert.ok(page.fields.some((field) => field.key === "reverseLimitPct"));
  assert.ok(page.sources.length >= 3);
  const output = compute();
  assert.ok(output.notes.some((note) => note.includes("not a quote")));
});
