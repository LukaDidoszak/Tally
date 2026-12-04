import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/sinking-fund.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function kpi(output, label) {
  return output.kpis.find((entry) => entry.label === label)?.value;
}

test("the default sinking fund solves the monthly deposit", () => {
  // 12,000 target, 1,000 saved, 24 months at 4% APY monthly compounding.
  const output = compute();

  assert.equal(output.hero.label, "Monthly deposit");
  assert.equal(output.hero.value, "$438");
  assert.equal(output.rows.find((entry) => entry.label === "Balance at the goal date").value, "$12,000");
  assert.equal(kpi(output, "Goal"), "$12,000");
  assert.equal(kpi(output, "Ladder interest"), "$4,301");
});

test("the default five-rung ladder splits evenly and compounds annually", () => {
  const output = compute();
  const ladder = output.tables[1];

  assert.equal(ladder.title, "CD ladder — 5 rungs");
  assert.equal(ladder.rows.length, 5);
  assert.deepEqual(ladder.rows[0].slice(0, 5), [
    "Rung 1",
    "1 year",
    "$6,000",
    "4.50%",
    "$6,270",
  ]);
  assert.deepEqual(ladder.rows[4].slice(0, 5), [
    "Rung 5",
    "5 years",
    "$6,000",
    "4.50%",
    "$7,477",
  ]);
  assert.equal(output.tables[0].rows.at(-1)[0], "Year 2");
  assert.equal(output.tables[0].rows.at(-1)[2], "$12,000");
});

test("a three-rung ladder resizes each deposit and maturity", () => {
  const output = compute({ rungs: 3 });
  const ladder = output.tables[1];

  assert.equal(ladder.rows.length, 3);
  assert.equal(ladder.rows[0][2], "$10,000");
  // 10,000 x 1.045^3 = 11,411.66
  assert.equal(ladder.rows[2][4], "$11,412");
});

test("an already-funded goal asks for no monthly deposit", () => {
  const output = compute({ saved: 12000 });

  assert.equal(output.hero.label, "Already funded");
  assert.equal(output.hero.value, "$0");
  assert.equal(kpi(output, "Interest earned"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("already funded")));
});

test("a goal date in the past cannot be solved month by month", () => {
  const output = compute({ months: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(kpi(output, "Finish by"), "—");
  assert.ok(output.warnings.some((warning) => warning.includes("no time to build")));
});

test("the page is a saving calculator with aligned charts and tables", () => {
  const output = compute();

  assert.equal(page.id, "sinking-fund");
  assert.equal(page.category, "saving");
  assert.equal(output.charts[0].labels.length, output.charts[0].series[0].values.length);
  assert.equal(output.charts[1].labels.length, output.charts[1].series[0].values.length);
  assert.ok(output.notes.length >= 6);
});
