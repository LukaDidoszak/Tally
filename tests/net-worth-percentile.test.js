import test from "node:test";
import assert from "node:assert/strict";

import page, { computeComparison } from "../src/pages/net-worth-percentile.js";
import netWorth2025 from "../src/data/percentiles/net-worth-2025.js";
import {
  ageBandFor,
  ordinal,
  percentileFor,
  topPercent,
} from "../src/data/percentiles/net-worth.js";
import { chartHTML } from "../src/lib/chart.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

test("age bands follow the Fed's six published groups", () => {
  assert.equal(ageBandFor(18).id, "under-35");
  assert.equal(ageBandFor(34).id, "under-35");
  assert.equal(ageBandFor(35).id, "35-44");
  assert.equal(ageBandFor(44).id, "35-44");
  assert.equal(ageBandFor(45).id, "45-54");
  assert.equal(ageBandFor(54).id, "45-54");
  assert.equal(ageBandFor(55).id, "55-64");
  assert.equal(ageBandFor(64).id, "55-64");
  assert.equal(ageBandFor(65).id, "65-74");
  assert.equal(ageBandFor(74).id, "65-74");
  assert.equal(ageBandFor(75).id, "75-plus");
  assert.equal(ageBandFor(100).id, "75-plus");
  assert.equal(ageBandFor(17), null);
  assert.equal(ageBandFor(121), null);
});

test("percentile estimates interpolate between the anchors", () => {
  const band = ageBandFor(40);
  assert.equal(percentileFor(33000, ageBandFor(30)).percentile, 50);
  assert.equal(percentileFor(145090, ageBandFor(30)).percentile, 75);

  const midpoint = (33000 + 145090) / 2;
  const rank = percentileFor(midpoint, ageBandFor(30));
  assert.ok(Math.abs(rank.percentile - 62.5) < 0.01);
  assert.equal(rank.label, "63rd percentile");
  assert.equal(rank.capped, null);
  assert.equal(band.id, "35-44");
});

test("below-p10 and at-p99 results are capped ranges, not extrapolations", () => {
  const band = ageBandFor(30);

  const atP10 = percentileFor(-11700, band);
  assert.equal(atP10.percentile, 10);
  assert.equal(atP10.capped, null);
  assert.equal(atP10.label, "10th percentile");

  const below = percentileFor(-11701, band);
  assert.equal(below.percentile, 10);
  assert.equal(below.capped, "below");
  assert.equal(below.label, "10th percentile or below");
  assert.equal(topPercent(below), 90);

  const atP99 = percentileFor(1591230, band);
  assert.equal(atP99.percentile, 99);
  assert.equal(atP99.capped, "above");
  assert.equal(atP99.label, "99th percentile or above");
  assert.equal(topPercent(atP99), 1);
});

test("ordinal labels handle the teens and the default cases", () => {
  assert.equal(ordinal(1), "1st");
  assert.equal(ordinal(2), "2nd");
  assert.equal(ordinal(3), "3rd");
  assert.equal(ordinal(4), "4th");
  assert.equal(ordinal(11), "11th");
  assert.equal(ordinal(12), "12th");
  assert.equal(ordinal(13), "13th");
  assert.equal(ordinal(21), "21st");
  assert.equal(ordinal(22), "22nd");
  assert.equal(ordinal(23), "23rd");
  assert.equal(ordinal(62.5), "63rd");
  assert.equal(topPercent({ percentile: 50, capped: null }), 50);
  assert.equal(topPercent({ percentile: 62.5, capped: null }), 37);
  assert.equal(topPercent({ percentile: 90, capped: null }), 10);
});

test("the default comparison sits at the 35–44 median", () => {
  const output = compute();

  assert.equal(output.hero.label, "Age 40 · 35–44");
  assert.equal(output.hero.value, "50th percentile");
  assert.match(output.hero.note, /\$155,600/);
  assert.equal(
    output.kpis.find((entry) => entry.label === "Top share").value,
    "Top 50%"
  );
  assert.equal(
    output.rows.find((entry) => entry.label === "Difference from median").value,
    "+$400"
  );
  assert.equal(
    output.rows.find((entry) => entry.label === "Next release expected").value,
    "Oct 2029"
  );
  assert.equal(output.table.title, "Net worth by age band, 2025");
  assert.equal(output.table.rows.length, 7);
  assert.deepEqual(output.table.rows[1], [
    "35–44",
    "$18,000",
    "$155,600",
    "$467,520",
    "$1,233,620",
  ]);
  assert.deepEqual(output.table.rows.at(-1), [
    "All families",
    "$27,900",
    "$215,900",
    "$813,000",
    "$2,538,520",
  ]);
  assert.equal(output.charts[0].series[0].values[2], 155600);
  assert.equal(output.charts[0].allLabels, true);
  assert.equal(output.charts[0].referenceOnTop, true);
  assert.equal(
    output.rows.find((entry) => entry.label === "Data vintage").value,
    "2025 SCF"
  );
  assert.ok(output.notes.join(" ").includes("2025 Survey of Consumer Finances"));
  assert.ok(output.notes.join(" ").includes("2025 dollars"));
  assert.ok(output.notes.join(" ").includes("triennial"));
  assert.ok(output.notes.join(" ").includes("next survey is expected in 2028"));
  assert.ok(output.notes.join(" ").includes("appears 5 times"));
  assert.ok(output.notes.join(" ").includes("Method:"));
});

test("allLabels keeps every percentile label in a compact chart", () => {
  const labels = ["10th", "25th", "50th", "75th", "90th", "95th", "99th"];
  const html = chartHTML(
    {
      labels,
      allLabels: true,
      series: [{ name: "Net worth", values: [1, 2, 3, 4, 5, 6, 7] }],
    },
    360
  );

  for (const label of labels) {
    assert.ok(html.includes(`>${label}</text>`), label);
  }
});

test("a negative net worth still produces an interpolated percentile", () => {
  const output = compute({ age: 30, netWorth: -5000 });

  assert.equal(output.hero.value, "17th percentile");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Top share").value,
    "Top 83%"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("Negative net worth")));
});

test("a value below p10 is reported as a range, with a caution", () => {
  const output = compute({ age: 40, netWorth: -5000 });

  assert.equal(output.hero.value, "10th percentile or below");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Top share").value,
    "Top 90%"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("bottom decile")));
});

test("a top-tail value is capped at the top 1%", () => {
  const output = compute({ age: 80, netWorth: 20500000 });

  assert.equal(output.hero.value, "99th percentile or above");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Top share").value,
    "Top 1%"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("top 1%")));
  assert.match(output.hero.note, /99th-percentile anchor/);
});

test("an age outside the selected dataset fails clearly, not with a thrown error", () => {
  const partial = JSON.parse(JSON.stringify(netWorth2025));
  partial.data.ageBands = partial.data.ageBands.filter((band) => band.id !== "under-35");

  const output = computeComparison({ age: 25, netWorth: 0 }, partial);

  assert.equal(output.hero.value, "Not available");
  assert.ok(output.warnings[0].includes("does not cover"));
  assert.equal(output.charts.length, 0);
  assert.equal(output.table, null);
});

test("a selected dataset drives the band, table, badge and notes end to end", () => {
  const alternate = JSON.parse(JSON.stringify(netWorth2025));
  alternate.meta.year = 2028;
  alternate.meta.basis = "2028 dollars";
  alternate.meta.released = "2029-10-09";
  alternate.meta.retrieved = "2029-12-01";
  alternate.meta.nextExpected = "2032-10";
  alternate.meta.nextSurveyYear = 2031;
  alternate.data.surveyYear = 2028;
  alternate.data.dollarYear = 2028;
  alternate.data.surveyFamilies = 4500;
  alternate.data.ageBands[0].median = 40000;
  alternate.data.ageBands[0].weightedMedian = 40000;
  alternate.data.ageBands[0].percentiles.p50 = 40000;

  const output = computeComparison({ age: 30, netWorth: 40000 }, alternate);

  assert.equal(output.hero.value, "50th percentile");
  assert.match(output.hero.note, /\$40,000/);
  assert.equal(
    output.rows.find((entry) => entry.label === "Data vintage").value,
    "2028 SCF"
  );
  assert.equal(
    output.rows.find((entry) => entry.label === "Next release expected").value,
    "Oct 2032"
  );
  assert.equal(output.table.title, "Net worth by age band, 2028");
  assert.equal(output.table.rows[0][2], "$40,000");
  assert.ok(output.notes[0].includes("2028"));
  assert.ok(output.notes.join(" ").includes("2028 dollars"));
  assert.ok(output.notes.join(" ").includes("4,500 families"));
  assert.ok(output.notes.join(" ").includes("next survey is expected in 2031"));
});
