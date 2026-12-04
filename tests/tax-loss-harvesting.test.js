import test from "node:test";
import assert from "node:assert/strict";

import page, { lossOffset } from "../src/pages/tax-loss-harvesting.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default loss first offsets the gain, then $3,000 of ordinary income", () => {
  const output = compute();

  assert.equal(output.hero.value, "$1,350");
  assert.equal(row(output, "Short-term loss used against gains"), "$3,000");
  assert.equal(row(output, "Ordinary-income offset"), "$3,000");
  assert.equal(row(output, "Capital loss carryforward"), "$2,000");
  assert.equal(row(output, "Tax savings from gain offsets"), "$630");
  assert.equal(row(output, "Tax savings from ordinary offset"), "$720");
  assert.equal(row(output, "Estimated tax savings"), "$1,350");
});

test("a loss with no gains is capped at $3,000 and carries the rest forward", () => {
  const result = lossOffset({
    shortTermLoss: 10000,
    shortTermGain: 0,
    longTermLoss: 0,
    longTermGain: 0,
    ordinaryRate: 24,
  });

  assert.equal(result.ordinaryOffset, 3000);
  assert.equal(result.carryforward, 7000);
  assert.equal(result.taxSavings, 720);
  assert.equal(result.totalGainsOffset, 0);
});

test("married filing separately uses the $1,500 ordinary-loss limit", () => {
  const result = lossOffset({
    shortTermLoss: 10000,
    shortTermGain: 0,
    status: "mfs",
    ordinaryRate: 24,
  });

  assert.equal(result.cap, 1500);
  assert.equal(result.ordinaryOffset, 1500);
  assert.equal(result.carryforward, 8500);
  assert.equal(result.taxSavings, 360);
});

test("same-character losses offset gains before the ordinary-income allowance", () => {
  const result = lossOffset({
    shortTermLoss: 5000,
    shortTermGain: 3000,
    longTermLoss: 5000,
    longTermGain: 3000,
    shortTermRate: 24,
    longTermRate: 15,
    ordinaryRate: 24,
  });

  assert.equal(result.shortSameUsed, 3000);
  assert.equal(result.longSameUsed, 3000);
  assert.equal(result.totalGainsOffset, 6000);
  assert.equal(result.gainOffsetSavings, 1170);
  assert.equal(result.ordinaryOffset, 3000);
  assert.equal(result.carryforward, 1000);
  assert.equal(result.taxSavings, 1890);
});

test("a long-term loss offsetting a short-term gain uses the short-term rate", () => {
  const result = lossOffset({
    shortTermGain: 2000,
    longTermLoss: 5000,
    shortTermRate: 24,
    longTermRate: 15,
    ordinaryRate: 24,
  });

  assert.equal(result.longLossUsed, 2000);
  assert.equal(result.gainOffsetSavings, 480);
  assert.equal(result.ordinaryOffset, 3000);
  assert.equal(result.carryforward, 0);
  assert.equal(result.taxSavings, 1200);
});

test("no losses produce no savings and a warning", () => {
  const output = compute({ shortTermLoss: 0, longTermLoss: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Estimated tax savings"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("No capital losses")));
});

test("the page always warns about wash sales when a loss is entered", () => {
  const output = compute();
  assert.ok(output.warnings.some((warning) => warning.toLowerCase().includes("wash-sale")));
  assert.ok(output.warnings.some((warning) => warning.includes("carries forward")));
});

test("the page is a planning calculator with a loss chart", () => {
  assert.equal(page.id, "tax-loss-harvesting");
  assert.equal(page.category, "planning");
  assert.ok(page.sources.length >= 2);
  assert.equal(outputChartSeriesCount(compute()), 4);
});

function outputChartSeriesCount(output) {
  return output.charts[0].labels.length;
}
