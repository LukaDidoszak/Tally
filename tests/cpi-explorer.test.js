import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/cpi-explorer.js";

function defaults(overrides = {}) {
  return {
    ...Object.fromEntries(page.fields.map((field) => [field.key, field.value])),
    ...overrides,
  };
}

test("the default $100 from 2000 to 2025 is $186.96", () => {
  const output = page.compute(defaults());
  assert.equal(output.hero.value, "$186.96");
  assert.equal(output.kpis[0].value, "87.0%");
  assert.equal(output.kpis[1].value, "2.53%");
  assert.equal(output.kpis[3].value, "$53.49");
  assert.match(output.hero.note, /87\.0%/);
});

test("purchasing-power mode reverses the headline comparison", () => {
  const output = page.compute(defaults({ mode: "purchasing" }));
  assert.equal(output.hero.value, "$53.49");
  assert.match(output.hero.label, /2000/);
  assert.match(output.hero.label, /2025/);
});

test("the same year is a flat comparison, not a divide-by-zero", () => {
  const output = page.compute(defaults({ fromYear: 2015, toYear: 2015 }));
  assert.equal(output.hero.value, "$100.00");
  assert.equal(output.kpis[0].value, "0.0%");
  assert.equal(output.kpis[1].value, "0.00%");
  assert.ok(output.warnings.some((warning) => warning.includes("same year")));
});

test("reversed years swap the comparison and say so", () => {
  const output = page.compute(defaults({ fromYear: 2025, toYear: 2000 }));
  assert.equal(output.hero.value, "$186.96");
  assert.ok(output.warnings.some((warning) => warning.includes("reverse")));
  assert.equal(output.rows[1].label, "2000 CPI-U");
  assert.equal(output.rows[2].label, "2025 CPI-U");
});

test("a zero amount stays finite and warns", () => {
  const output = page.compute(defaults({ amount: 0 }));
  assert.equal(output.hero.value, "$0.00");
  assert.equal(output.kpis[3].value, "$0.00");
  assert.ok(output.warnings.some((warning) => warning.includes("above $0")));
  assert.doesNotMatch(JSON.stringify(output), /NaN|Infinity/);
});

test("the CPI and inflation charts line up with their labels", () => {
  const output = page.compute(defaults({ fromYear: 1990, toYear: 2025 }));
  const [cpiChart, inflationChart] = output.charts;
  assert.equal(cpiChart.labels.length, 36);
  assert.equal(inflationChart.labels.length, 35);
  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every(Number.isFinite));
    }
  }
});

test("the checkpoint table carries the selected range and five-year anchors", () => {
  const output = page.compute(defaults());
  assert.equal(output.table.columns.length, 5);
  assert.equal(output.table.rows.length, 6);
  assert.deepEqual(
    output.table.rows.map((row) => row[0]),
    ["2000", "2005", "2010", "2015", "2020", "2025"]
  );
  for (const row of output.table.rows) assert.equal(row.length, 5);
});

test("the page is a planning calculator with honest provenance notes", () => {
  assert.equal(page.id, "cpi-explorer");
  assert.equal(page.category, "planning");
  assert.equal(page.icon, "inflation");
  assert.ok(page.title && page.navTitle && page.blurb && page.lede);
  const output = page.compute(defaults());
  assert.ok(output.notes.some((note) => note.includes("332.769")));
  assert.ok(output.notes.some((note) => note.includes("October 2025")));
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});
