import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/monte-carlo.js";
import { mulberry32, normalDraw, percentile, simulateMonteCarlo } from "../src/lib/monte-carlo.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

test("mulberry32 is deterministic and stays inside [0, 1)", () => {
  const first = mulberry32(12345);
  const second = mulberry32(12345);
  const values = Array.from({ length: 20 }, () => first());

  assert.deepEqual(values, Array.from({ length: 20 }, () => second()));
  assert.ok(values.every((value) => value >= 0 && value < 1));
  assert.notDeepEqual(values, Array.from({ length: 20 }, () => mulberry32(54321)()));
});

test("normal draws are finite, centred and reproducible", () => {
  const a = mulberry32(7);
  const b = mulberry32(7);
  const draws = Array.from({ length: 5000 }, () => normalDraw(a));
  const mean = draws.reduce((sum, value) => sum + value, 0) / draws.length;

  assert.ok(draws.every(Number.isFinite));
  assert.ok(Math.abs(mean) < 0.08, `mean was ${mean}`);
  assert.deepEqual(draws.slice(0, 10), Array.from({ length: 10 }, () => normalDraw(b)));
});

test("percentile interpolates stored anchors and clamps beyond the ends", () => {
  assert.equal(percentile([10, 20, 30], 0), 10);
  assert.equal(percentile([10, 20, 30], 0.5), 20);
  assert.equal(percentile([10, 20, 30], 1), 30);
  assert.equal(percentile([10, 20, 30], 2), 30);
  assert.equal(percentile([], 0.5), 0);
  assert.equal(percentile([10, 20], 0.25), 12.5);
});

test("the default projection is stable, finite and sums the histogram", () => {
  const first = simulateMonteCarlo({ seed: 42 });
  const second = simulateMonteCarlo({ seed: 42 });

  assert.equal(first.trials, 2000);
  assert.equal(first.years, 30);
  assert.equal(first.successRate, second.successRate);
  assert.deepEqual(first.ending, second.ending);
  assert.ok(first.successRate >= 0 && first.successRate <= 100);
  assert.ok(first.median >= first.p10);
  assert.ok(first.p90 >= first.median);
  assert.equal(
    first.histogram.reduce((sum, bin) => sum + bin.count, 0),
    first.trials
  );
  assert.equal(first.bands.length, 31);
  assert.ok(first.bands.every((band) => band.p10 <= band.p50 && band.p50 <= band.p90));
  assert.ok(
    first.ending.every((value) => Number.isFinite(value) && value >= 0)
  );
});

test("changing the seed changes the sample, and trials are capped", () => {
  const a = simulateMonteCarlo({ seed: 1 });
  const b = simulateMonteCarlo({ seed: 2 });
  const capped = simulateMonteCarlo({ trials: 100000, seed: 1 });

  assert.notEqual(a.p90, b.p90);
  assert.equal(capped.trials, 5000);
});

test("contributions and withdrawals are both reflected in the ending balance", () => {
  const noFlows = simulateMonteCarlo({
    annualContribution: 0,
    annualWithdrawal: 0,
    trials: 100,
    volatility: 0,
    expectedReturn: 5,
  });
  const withContribution = simulateMonteCarlo({
    annualContribution: 10000,
    annualWithdrawal: 0,
    trials: 100,
    volatility: 0,
    expectedReturn: 5,
  });
  const withWithdrawal = simulateMonteCarlo({
    annualContribution: 0,
    annualWithdrawal: 20000,
    trials: 100,
    volatility: 0,
    expectedReturn: 5,
  });

  assert.ok(withContribution.median > noFlows.median);
  assert.ok(withWithdrawal.median < noFlows.median);
});

test("the page exposes the assumptions and aligns every chart series", () => {
  const output = compute();

  assert.equal(output.hero.label, "Paths with money left");
  assert.match(output.hero.value, /^\d+(\.\d)?%$/);
  assert.equal(output.rows.find((row) => row.label === "Trials").value, "2,000");
  assert.equal(output.rows.find((row) => row.label === "Seed").value, "42");
  assert.equal(output.table.rows.length, 31);

  for (const chart of output.charts) {
    assert.ok(chart.labels.length > 0);
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every(Number.isFinite));
    }
  }
  assert.ok(output.notes.some((note) => note.includes("not a forecast")));
  assert.ok(output.notes.some((note) => note.includes("same seed")));
});

test("a zero-volatility path with a huge withdrawal is depleted and warns", () => {
  const output = compute({
    startingPortfolio: 100000,
    annualWithdrawal: 50000,
    volatility: 0,
    expectedReturn: 4,
    trials: 100,
  });

  assert.equal(output.hero.value, "0.0%");
  assert.ok(output.warnings.some((warning) => warning.includes("Only 0.0%")));
});

test("a zero-withdrawal accumulation run warns that it is not a drawdown test", () => {
  const output = compute({ annualWithdrawal: 0 });

  assert.ok(output.warnings.some((warning) => warning.includes("accumulation projection")));
  assert.equal(output.hero.value, "100.0%");
});
