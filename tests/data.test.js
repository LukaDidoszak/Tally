import test from "node:test";
import assert from "node:assert/strict";

import netWorth2025 from "../src/data/percentiles/net-worth-2025.js";
import {
  DATASETS,
  LATEST_NET_WORTH_DATASET,
  NET_WORTH_DATASET_ID,
  datasetBadge,
  getDataset,
  validateDataset,
} from "../src/data/index.js";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

const EXPECTED_ANCHORS = {
  "under-35": {
    p10: -11700,
    p25: 3100,
    p50: 33000,
    p75: 145090,
    p90: 351200,
    p95: 476501,
    p99: 1591230,
  },
  "35-44": {
    p10: -840,
    p25: 18000,
    p50: 155600,
    p75: 467520,
    p90: 1233620,
    p95: 2382520,
    p99: 8346100,
  },
  "45-54": {
    p10: 2081,
    p25: 54730,
    p50: 253700,
    p75: 941970,
    p90: 2557390,
    p95: 5219000,
    p99: 14050600,
  },
  "55-64": {
    p10: 1700,
    p25: 71790,
    p50: 411900,
    p75: 1416200,
    p90: 3457640,
    p95: 7545000,
    p99: 20072200,
  },
  "65-74": {
    p10: 6530,
    p25: 118105,
    p50: 431300,
    p75: 1312100,
    p90: 3656000,
    p95: 7301050,
    p99: 20499000,
  },
  "75-plus": {
    p10: 9380,
    p25: 144060,
    p50: 504900,
    p75: 1417000,
    p90: 4188260,
    p95: 6849500,
    p99: 20337060,
  },
  "all-families": {
    p10: 210,
    p25: 27900,
    p50: 215900,
    p75: 813000,
    p90: 2538520,
    p95: 4937390,
    p99: 16269700,
  },
};

test("the 2025 SCF net worth dataset passes the data spine validator", () => {
  assert.deepEqual(validateDataset(netWorth2025), []);
});

test("the registry exposes the dataset and returns null for unknown ids", () => {
  assert.equal(getDataset("net-worth-percentiles-2025"), netWorth2025);
  assert.equal(getDataset("missing"), null);
  assert.ok(DATASETS.includes(netWorth2025));
  assert.equal(LATEST_NET_WORTH_DATASET.meta.id, NET_WORTH_DATASET_ID);
});

test("registry ids are unique and every registered module validates", () => {
  const ids = DATASETS.map((dataset) => dataset.meta.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const dataset of DATASETS) {
    assert.deepEqual(validateDataset(dataset), [], dataset.meta.id);
  }
});

test("metadata carries the 2025 SCF vintage and the next release date", () => {
  const { meta } = netWorth2025;
  assert.equal(meta.year, 2025);
  assert.equal(meta.nextSurveyYear, 2028);
  assert.equal(meta.basis, "2025 dollars");
  assert.equal(meta.cadence, "triennial");
  assert.equal(meta.nextExpected, "2029-10");
  assert.match(meta.released, /^2026-10/);
  assert.match(meta.source, /Survey of Consumer Finances/);
  assert.match(meta.sourceUrl, /federalreserve\.gov/);
  assert.match(meta.reportUrl, /scf26\.pdf/);
});

test("published medians and means match Fed Table 2", () => {
  const medians = Object.fromEntries(
    netWorth2025.data.ageBands.map((band) => [band.id, band.median])
  );
  const means = Object.fromEntries(
    netWorth2025.data.ageBands.map((band) => [band.id, band.mean])
  );

  assert.deepEqual(medians, {
    "under-35": 33000,
    "35-44": 155600,
    "45-54": 253700,
    "55-64": 411900,
    "65-74": 431300,
    "75-plus": 504900,
  });
  assert.deepEqual(means, {
    "under-35": 135400,
    "35-44": 681900,
    "45-54": 1244500,
    "55-64": 1878000,
    "65-74": 1897600,
    "75-plus": 1962200,
  });
  assert.equal(netWorth2025.data.overall.median, 215900);
  assert.equal(netWorth2025.data.overall.mean, 1241500);
});

test("age bands cover 18 through 100 and sum to the sample", () => {
  const bands = netWorth2025.data.ageBands;
  assert.deepEqual(
    bands.map((band) => [band.minAge, band.maxAge]),
    [
      [18, 34],
      [35, 44],
      [45, 54],
      [55, 64],
      [65, 74],
      [75, 120],
    ]
  );
  assert.equal(
    bands.reduce((sum, band) => sum + band.families, 0),
    netWorth2025.data.families
  );
  assert.equal(netWorth2025.data.families, 4360);
  assert.equal(netWorth2025.data.surveyFamilies, 4367);
  assert.equal(netWorth2025.data.overall.families, 4360);
});

test("every percentile anchor matches the weighted 2025 SCF fixture", () => {
  const bands = [...netWorth2025.data.ageBands, netWorth2025.data.overall];
  for (const band of bands) {
    assert.deepEqual(band.percentiles, EXPECTED_ANCHORS[band.id], band.id);
    assert.equal(band.percentiles.p50, band.median);
    assert.ok(
      Math.abs(band.weightedMedian - band.median) < 1000,
      `${band.id} weighted median should be within $1,000 of the published median`
    );
  }
});

test("the validator rejects broken metadata, dates and sample sizes", () => {
  const badMeta = clone(netWorth2025);
  badMeta.meta.source = "";
  assert.ok(validateDataset(badMeta).some((error) => error.includes("meta.source")));

  const badOverallLabel = clone(netWorth2025);
  delete badOverallLabel.data.overall.label;
  assert.ok(
    validateDataset(badOverallLabel).some((error) => error.includes("data.overall.label"))
  );

  const badRelease = clone(netWorth2025);
  badRelease.meta.released = "October 2026";
  assert.ok(validateDataset(badRelease).some((error) => error.includes("YYYY-MM-DD")));

  const impossibleRelease = clone(netWorth2025);
  impossibleRelease.meta.released = "2026-99-99";
  assert.ok(
    validateDataset(impossibleRelease).some((error) => error.includes("YYYY-MM-DD"))
  );

  const impossibleMonth = clone(netWorth2025);
  impossibleMonth.meta.nextExpected = "2029-99";
  assert.ok(validateDataset(impossibleMonth).some((error) => error.includes("YYYY-MM")));

  const badNext = clone(netWorth2025);
  badNext.meta.nextExpected = "2029";
  assert.ok(validateDataset(badNext).some((error) => error.includes("YYYY-MM")));

  const staleNext = clone(netWorth2025);
  staleNext.meta.nextExpected = "2026-10";
  assert.ok(validateDataset(staleNext).some((error) => error.includes("after meta.released")));

  const badSurveyYear = clone(netWorth2025);
  badSurveyYear.meta.nextSurveyYear = 2024;
  assert.ok(
    validateDataset(badSurveyYear).some((error) => error.includes("nextSurveyYear"))
  );

  const badSample = clone(netWorth2025);
  badSample.data.surveyFamilies = 1;
  assert.ok(validateDataset(badSample).some((error) => error.includes("surveyFamilies")));

  const badYear = clone(netWorth2025);
  badYear.data.surveyYear = 2024;
  assert.ok(validateDataset(badYear).some((error) => error.includes("surveyYear")));

  const badDollarYear = clone(netWorth2025);
  badDollarYear.data.dollarYear = 2024;
  assert.ok(validateDataset(badDollarYear).some((error) => error.includes("dollarYear")));

  const badBasis = clone(netWorth2025);
  badBasis.meta.basis = "2028 dollars";
  assert.ok(validateDataset(badBasis).some((error) => error.includes("meta.basis")));

  const badMedian = clone(netWorth2025);
  badMedian.data.ageBands[0].median = 1;
  assert.ok(
    validateDataset(badMedian).some((error) => error.includes("p50 must equal median"))
  );

  const badOrder = clone(netWorth2025);
  badOrder.data.ageBands[0].percentiles.p75 = -1;
  assert.ok(
    validateDataset(badOrder).some((error) => error.includes("non-decreasing"))
  );

  const badCoverage = clone(netWorth2025);
  badCoverage.data.ageBands.at(-1).maxAge = 90;
  assert.ok(
    validateDataset(badCoverage).some((error) => error.includes("cover age 100"))
  );

  const badFamilies = clone(netWorth2025);
  badFamilies.data.families = 1;
  assert.ok(
    validateDataset(badFamilies).some((error) => error.includes("sum of age-band families"))
  );
});

test("the dataset badge states the year, basis and release month", () => {
  assert.equal(
    datasetBadge(netWorth2025),
    "Net worth percentiles · 2025 · 2025 dollars · Federal Reserve Survey of Consumer Finances · released Oct 2026"
  );
});
