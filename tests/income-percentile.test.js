import test from "node:test";
import assert from "node:assert/strict";

import page, { computeComparison } from "../src/pages/income-percentile.js";
import income2025 from "../src/data/percentiles/income-2025.js";
import {
  ageBandFor,
  ordinal,
  percentileFor,
  topPercent,
} from "../src/data/percentiles/scf.js";
import { chartHTML } from "../src/lib/chart.js";
import { pages } from "../src/pages/index.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

test("the default input follows the dataset's 35–44 median", () => {
  const age = page.fields.find((field) => field.key === "age");
  const income = page.fields.find((field) => field.key === "income");
  const band = income2025.data.ageBands.find((entry) => entry.id === "35-44");

  assert.equal(age.value, 40);
  assert.equal(income.value, 97000);
  assert.equal(income.value, band.median);
});

test("age bands follow the Fed's six published groups", () => {
  assert.equal(ageBandFor(18, income2025).id, "under-35");
  assert.equal(ageBandFor(34, income2025).id, "under-35");
  assert.equal(ageBandFor(35, income2025).id, "35-44");
  assert.equal(ageBandFor(44, income2025).id, "35-44");
  assert.equal(ageBandFor(45, income2025).id, "45-54");
  assert.equal(ageBandFor(54, income2025).id, "45-54");
  assert.equal(ageBandFor(55, income2025).id, "55-64");
  assert.equal(ageBandFor(64, income2025).id, "55-64");
  assert.equal(ageBandFor(65, income2025).id, "65-74");
  assert.equal(ageBandFor(74, income2025).id, "65-74");
  assert.equal(ageBandFor(75, income2025).id, "75-plus");
  assert.equal(ageBandFor(100, income2025).id, "75-plus");
  assert.equal(ageBandFor(17, income2025), null);
  assert.equal(ageBandFor(121, income2025), null);
});

test("income percentile estimates interpolate between the anchors", () => {
  const band = ageBandFor(40, income2025);
  assert.equal(percentileFor(97000, band).percentile, 50);
  assert.equal(percentileFor(155081, band).percentile, 75);

  const midpoint = (97000 + 155081) / 2;
  const rank = percentileFor(midpoint, band);
  assert.ok(Math.abs(rank.percentile - 62.5) < 0.01);
  assert.equal(rank.label, "63rd percentile");
  assert.equal(rank.capped, null);
  assert.equal(ordinal(62.5), "63rd");
});

test("below-p10 and at-p99 income results are capped ranges", () => {
  const band = ageBandFor(30, income2025);

  const atP10 = percentileFor(21568, band);
  assert.equal(atP10.percentile, 10);
  assert.equal(atP10.capped, null);
  assert.equal(atP10.label, "10th percentile");

  const below = percentileFor(21567, band);
  assert.equal(below.percentile, 10);
  assert.equal(below.capped, "below");
  assert.equal(below.label, "10th percentile or below");
  assert.equal(topPercent(below), 90);

  const atP99 = percentileFor(353297, band);
  assert.equal(atP99.percentile, 99);
  assert.equal(atP99.capped, "above");
  assert.equal(atP99.label, "99th percentile or above");
  assert.equal(topPercent(atP99), 1);
});

test("the default comparison sits at the 35–44 median", () => {
  const output = compute();

  assert.equal(output.hero.label, "Age 40 · 35–44");
  assert.equal(output.hero.value, "50th percentile");
  assert.match(output.hero.note, /\$97,000/);
  assert.match(output.hero.note, /exactly at the median/);
  assert.equal(
    output.kpis.find((entry) => entry.label === "Top share").value,
    "Top 50%"
  );
  assert.equal(
    output.rows.find((entry) => entry.label === "Difference from median").value,
    "$0"
  );
  assert.equal(
    output.rows.find((entry) => entry.label === "Next release expected").value,
    "Oct 2029"
  );
  assert.equal(output.table.title, "Income by age band, 2025");
  assert.equal(output.table.rows.length, 7);
  assert.deepEqual(output.table.rows[1], [
    "35–44",
    "$50,324",
    "$97,000",
    "$155,081",
    "$240,324",
  ]);
  assert.deepEqual(output.table.rows.at(-1), [
    "All families",
    "$42,108",
    "$82,200",
    "$148,919",
    "$252,649",
  ]);
  assert.deepEqual(output.charts[0].labels, [
    "10th",
    "25th",
    "50th",
    "75th",
    "90th",
    "95th",
    "99th",
  ]);
  assert.equal(output.charts[0].series[0].values[2], 97000);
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
  assert.ok(output.notes.join(" ").includes("Table 1"));
  assert.ok(output.notes.join(" ").includes("$82,200"));
  assert.equal(
    output.links.find((link) => link.href === "#/budget").label,
    "Open the monthly budget calculator"
  );
});

test("all seven percentile labels survive the compact chart", () => {
  const html = chartHTML(
    {
      labels: ["10th", "25th", "50th", "75th", "90th", "95th", "99th"],
      allLabels: true,
      series: [{ name: "Income", values: [1, 2, 3, 4, 5, 6, 7] }],
    },
    360
  );

  for (const label of ["10th", "25th", "50th", "75th", "90th", "95th", "99th"]) {
    assert.ok(html.includes(`>${label}</text>`), label);
  }
});

test("a negative income is below the bottom decile and carries a caution", () => {
  const output = compute({ age: 30, income: -5000 });

  assert.equal(output.hero.value, "10th percentile or below");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Top share").value,
    "Top 90%"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("below the 10th-percentile")));
  assert.ok(output.warnings.some((warning) => warning.includes("Negative income")));
  assert.match(output.charts[0].subtitle, /outside the charted range/);
});

test("a low income is reported as a range, with a bottom-decile warning", () => {
  const output = compute({ age: 40, income: 1000 });

  assert.equal(output.hero.value, "10th percentile or below");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Top share").value,
    "Top 90%"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("bottom decile")));
});

test("a top-tail income is capped at the top 1%", () => {
  const output = compute({ age: 80, income: 1000000 });

  assert.equal(output.hero.value, "99th percentile or above");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Top share").value,
    "Top 1%"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("top 1%")));
  assert.match(output.hero.note, /99th-percentile anchor/);
  assert.match(output.charts[0].subtitle, /outside the charted range/);
});

test("an age outside the selected income dataset fails clearly", () => {
  const partial = JSON.parse(JSON.stringify(income2025));
  partial.data.ageBands = partial.data.ageBands.filter((band) => band.id !== "under-35");

  const output = computeComparison({ age: 25, income: 0 }, partial);

  assert.equal(output.hero.value, "Not available");
  assert.ok(output.warnings[0].includes("does not cover"));
  assert.equal(output.charts.length, 0);
  assert.equal(output.table, null);
});

test("a selected income dataset drives the page end to end", () => {
  const alternate = JSON.parse(JSON.stringify(income2025));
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
  alternate.data.overall.median = 90000;
  alternate.data.overall.weightedMedian = 90000;
  alternate.data.overall.percentiles.p50 = 90000;

  const output = computeComparison({ age: 30, income: 40000 }, alternate);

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
  assert.equal(output.table.title, "Income by age band, 2028");
  assert.equal(output.table.rows[0][2], "$40,000");
  assert.ok(output.notes[0].includes("2028"));
  assert.ok(output.notes.join(" ").includes("2028 dollars"));
  assert.ok(output.notes.join(" ").includes("4,500 families"));
  assert.ok(output.notes.join(" ").includes("next survey is expected in 2031"));
  assert.ok(output.notes.join(" ").includes("$90,000"));
});

test("the income page is registered as a planning calculator", () => {
  assert.equal(page.id, "income-percentile");
  assert.equal(page.category, "planning");
  assert.ok(pages.includes(page));
});
