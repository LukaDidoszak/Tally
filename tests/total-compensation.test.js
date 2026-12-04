import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/total-compensation.js";
import { estimateTakeHome } from "../src/lib/take-home.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function tableRow(output, label) {
  return output.table.rows.find((entry) => entry[0] === label);
}

function parseMoney(text) {
  return Number(String(text).replace(/[^0-9.-]/g, ""));
}

test("default offers add base, bonus, equity, match and benefits", () => {
  const output = compute();

  assert.equal(row(output, "Current total compensation"), "$124,300");
  assert.equal(row(output, "New offer total compensation"), "$146,400");
  assert.equal(row(output, "Total compensation change"), "+$22,100 (17.8%)");
  assert.equal(output.hero.value, "$146,400");
  assert.match(output.hero.note, /\+\$22,100/);

  assert.equal(tableRow(output, "Base salary")[1], "$95,000");
  assert.equal(tableRow(output, "Base salary")[2], "$110,000");
  assert.equal(tableRow(output, "Base salary")[3], "+$15,000");
  assert.equal(tableRow(output, "Bonus")[3], "+$1,500");
  assert.equal(tableRow(output, "Equity per year")[3], "+$5,000");
  assert.equal(tableRow(output, "401(k) match")[3], "+$600");
  assert.deepEqual(tableRow(output, "Total compensation"), [
    "Total compensation",
    "$124,300",
    "$146,400",
    "+$22,100",
  ]);
});

test("the base-to-match figure holds the new offer's other items fixed", () => {
  const output = compute();

  // (124,300 current total - 15,000 new equity - 6,000 new benefits) / (1 + 10% bonus + 4% match)
  assert.equal(row(output, "Base the new offer needs to match current total comp"), "$90,614");
  assert.equal(row(output, "Gap between that base and your current base"), "-$4,386");
});

test("take-home is estimated from base plus bonus with the 2026 tax rules", () => {
  const output = compute();
  const expectedCurrent = estimateTakeHome({
    gross: 95000 + 9500,
    state: "CA",
    status: "single",
    includeFica: true,
  }).takeHome;
  const expectedNew = estimateTakeHome({
    gross: 110000 + 11000,
    state: "CA",
    status: "single",
    includeFica: true,
  }).takeHome;

  assert.equal(row(output, "Current estimated take-home"), `$${expectedCurrent.toLocaleString("en-US", { maximumFractionDigits: 0 })}`);
  assert.equal(row(output, "New estimated take-home"), `$${expectedNew.toLocaleString("en-US", { maximumFractionDigits: 0 })}`);
  assert.equal(
    tableRow(output, "Estimated take-home")[2],
    `$${expectedNew.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
  );
});

test("a no-tax state raises take-home and is named as an assumption", () => {
  const output = compute({ currentState: "none", newState: "none" });
  const expected = estimateTakeHome({
    gross: 104500,
    state: "none",
    status: "single",
    includeFica: true,
  }).takeHome;

  assert.equal(
    row(output, "Current estimated take-home"),
    `$${expected.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
  );
  assert.ok(output.warnings.some((warning) => warning.includes("No state income tax")));
});

test("each offer uses its own state and the move is called out", () => {
  const output = compute({ currentState: "CA", newState: "TX" });

  assert.equal(row(output, "Current job's state"), "California");
  assert.equal(row(output, "New job's state"), "Texas");
  assert.ok(
    parseMoney(row(output, "New estimated take-home")) >
      parseMoney(row(output, "Current estimated take-home"))
  );
  assert.ok(output.warnings.some((warning) => warning.includes("different states")));
  assert.ok(output.links.some((link) => link.href === "#/cost-of-living"));
});

test("local cost indices produce a location-adjusted comparison", () => {
  const output = compute({ currentCostIndex: 100, newCostIndex: 130 });

  assert.equal(row(output, "Current local cost index"), "100");
  assert.equal(row(output, "New local cost index"), "130");
  assert.equal(row(output, "Current location-adjusted total"), "$124,300");
  assert.equal(row(output, "New location-adjusted total"), "$112,615");
  assert.equal(row(output, "Location-adjusted change"), "-$11,685");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Location-adjusted change").value,
    "-$11,685"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("different cost indices")));

  const same = compute();
  assert.equal(row(same, "New location-adjusted total"), "$146,400");
});

test("zero base salaries still produce finite totals and a floor at $0", () => {
  const output = compute({
    currentBase: 0,
    newBase: 0,
    currentBonusPct: 0,
    newBonusPct: 0,
    currentMatchPct: 0,
    newMatchPct: 0,
  });

  assert.equal(output.hero.value, "$21,000");
  assert.equal(row(output, "Base the new offer needs to match current total comp"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("base salary")));
  assert.ok(output.rows.every((entry) => !entry.value.includes("NaN")));
});

test("the page is registered as a planning calculator", () => {
  assert.equal(page.id, "total-compensation");
  assert.equal(page.category, "planning");
  assert.ok(page.fields.some((field) => field.key === "newBase"));
  assert.ok(page.fields.some((field) => field.key === "currentEquity"));
});
