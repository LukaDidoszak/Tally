import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/childcare.js";

function defaults(overrides = {}) {
  return {
    ...Object.fromEntries(page.fields.map((field) => [field.key, field.value])),
    ...overrides,
  };
}

test("the default California infant bill is $23,071 a year", () => {
  const output = page.compute(defaults());
  assert.equal(output.hero.value, "$23,071");
  assert.equal(output.kpis[0].value, "$1,923");
  assert.equal(output.kpis[1].value, "19.2%");
  assert.equal(output.kpis[2].value, "$126,162");
  assert.equal(output.kpis[3].value, "$8,400");
  assert.equal(output.rows[8].value, "$14,671");
  assert.match(output.hero.note, /1 child/);
});

test("preschool care is cheaper than infant care in the same state", () => {
  const infant = page.compute(defaults());
  const preschool = page.compute(defaults({ ageGroup: "preschool" }));
  assert.equal(preschool.hero.value, "$13,689");
  assert.equal(preschool.kpis[0].value, "$1,141");
  assert.ok(Number(preschool.hero.value.replace(/[^0-9]/g, "")) < Number(infant.hero.value.replace(/[^0-9]/g, "")));
  assert.equal(preschool.rows[1].value, "Preschool (4-year-old)");
});

test("two children double the annual bill", () => {
  const output = page.compute(defaults({ children: 2 }));
  assert.equal(output.hero.value, "$46,142");
  assert.equal(output.kpis[0].value, "$3,845");
  assert.equal(output.kpis[1].value, "38.5%");
  assert.ok(output.warnings.some((warning) => warning.includes("2 children")));
});

test("zero income does not divide by zero or invent a share", () => {
  const output = page.compute(defaults({ annualIncome: 0 }));
  assert.equal(output.kpis[1].value, "—");
  assert.equal(output.rows[6].value, "—");
  assert.equal(output.rows[7].value, "—");
  assert.equal(output.rows[8].value, "—");
  assert.equal(output.kpis[3].value, "—");
  assert.ok(output.warnings.some((warning) => warning.includes("income above $0")));
  assert.doesNotMatch(JSON.stringify(output), /NaN|Infinity/);
});

test("the state table is ranked for the selected age and starts with Massachusetts", () => {
  const output = page.compute(defaults());
  assert.equal(output.table.columns.length, 4);
  assert.equal(output.table.rows.length, 10);
  assert.equal(output.table.rows[0][0], "Massachusetts");
  assert.equal(output.table.rows[0][1], "$27,067");
  for (const row of output.table.rows) assert.equal(row.length, 4);
});

test("the projection chart covers now plus the selected years", () => {
  const output = page.compute(defaults({ years: 5 }));
  assert.equal(output.charts.length, 1);
  assert.deepEqual(output.charts[0].labels, ["Now", "Yr 1", "Yr 2", "Yr 3", "Yr 4", "Yr 5"]);
  assert.equal(output.charts[0].series[0].values.length, 6);
  assert.ok(output.charts[0].series[0].values.every(Number.isFinite));
  assert.equal(output.charts[0].series[0].values[0], 23071);
});

test("a cheaper state changes the headline but keeps the projection coherent", () => {
  const output = page.compute(defaults({ state: "MS" }));
  assert.equal(output.hero.value, "$6,492");
  assert.equal(output.kpis[1].value, "5.4%");
  assert.equal(output.rows[0].value, "Mississippi");
  assert.ok(output.charts[0].series[0].values.every(Number.isFinite));
});

test("the page is a budgeting calculator with source and limitation notes", () => {
  assert.equal(page.id, "childcare");
  assert.equal(page.category, "budgeting");
  assert.equal(page.icon, "cap");
  assert.ok(page.title && page.navTitle && page.blurb && page.lede);
  const output = page.compute(defaults());
  assert.ok(output.notes.some((note) => note.includes("13,184")));
  assert.ok(output.notes.some((note) => note.includes("7%")));
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});
