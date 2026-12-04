import test from "node:test";
import assert from "node:assert/strict";

import income2025 from "../src/data/percentiles/income-2025.js";
import {
  DATASETS,
  INCOME_DATASET_ID,
  LATEST_INCOME_DATASET,
  datasetBadge,
  getDataset,
  validateDataset,
} from "../src/data/index.js";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

const EXPECTED_ANCHORS = {
  "under-35": {
    p10: 21568,
    p25: 39027,
    p50: 67800,
    p75: 114000,
    p90: 174595,
    p95: 206432,
    p99: 353297,
  },
  "35-44": {
    p10: 29784,
    p25: 50324,
    p50: 97000,
    p75: 155081,
    p90: 240324,
    p95: 355351,
    p99: 882216,
  },
  "45-54": {
    p10: 26703,
    p25: 54432,
    p50: 108900,
    p75: 195135,
    p90: 336865,
    p95: 612108,
    p99: 1591892,
  },
  "55-64": {
    p10: 24649,
    p25: 48270,
    p50: 92400,
    p75: 179730,
    p90: 349189,
    p95: 604919,
    p99: 1982162,
  },
  "65-74": {
    p10: 20541,
    p25: 39027,
    p50: 69400,
    p75: 121189,
    p90: 236216,
    p95: 356378,
    p99: 1314595,
  },
  "75-plus": {
    p10: 18486,
    p25: 33892,
    p50: 66800,
    p75: 133514,
    p90: 247514,
    p95: 372811,
    p99: 914978,
  },
  "all-families": {
    p10: 22595,
    p25: 42108,
    p50: 82200,
    p75: 148919,
    p90: 252649,
    p95: 400541,
    p99: 1150270,
  },
};

test("the 2025 SCF income dataset passes the data spine validator", () => {
  assert.deepEqual(validateDataset(income2025), []);
});

test("the registry exposes income and points at the latest income module", () => {
  assert.equal(getDataset(INCOME_DATASET_ID), income2025);
  assert.ok(DATASETS.includes(income2025));
  assert.equal(LATEST_INCOME_DATASET.meta.id, INCOME_DATASET_ID);
});

test("income metadata carries the 2025 SCF vintage and Table 1 provenance", () => {
  const { meta } = income2025;
  assert.equal(meta.year, 2025);
  assert.equal(meta.nextSurveyYear, 2028);
  assert.equal(meta.basis, "2025 dollars");
  assert.equal(meta.cadence, "triennial");
  assert.equal(meta.nextExpected, "2029-10");
  assert.match(meta.released, /^2026-10/);
  assert.match(meta.source, /Survey of Consumer Finances/);
  assert.match(meta.reportUrl, /scf26\.pdf/);
  assert.match(meta.method, /Table 1/);
});

test("published medians and means match Fed Table 1", () => {
  const medians = Object.fromEntries(
    income2025.data.ageBands.map((band) => [band.id, band.median])
  );
  const means = Object.fromEntries(
    income2025.data.ageBands.map((band) => [band.id, band.mean])
  );

  assert.deepEqual(medians, {
    "under-35": 67800,
    "35-44": 97000,
    "45-54": 108900,
    "55-64": 92400,
    "65-74": 69400,
    "75-plus": 66800,
  });
  assert.deepEqual(means, {
    "under-35": 89000,
    "35-44": 139800,
    "45-54": 187100,
    "55-64": 197600,
    "65-74": 138400,
    "75-plus": 125100,
  });
  assert.equal(income2025.data.overall.median, 82200);
  assert.equal(income2025.data.overall.mean, 145200);
});

test("income age bands cover 18 through 100 and sum to the sample", () => {
  const bands = income2025.data.ageBands;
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
    income2025.data.families
  );
  assert.equal(income2025.data.families, 4360);
  assert.equal(income2025.data.surveyFamilies, 4367);
  assert.equal(income2025.data.overall.families, 4360);
});

test("every income percentile anchor matches the weighted 2025 SCF fixture", () => {
  const bands = [...income2025.data.ageBands, income2025.data.overall];
  for (const band of bands) {
    assert.deepEqual(band.percentiles, EXPECTED_ANCHORS[band.id], band.id);
    assert.equal(band.percentiles.p50, band.median);
    assert.ok(
      Math.abs(band.weightedMedian - band.median) < 1000,
      `${band.id} weighted median should be within $1,000 of the published median`
    );
  }
});

test("the validator catches income anchors and dollar-basis drift", () => {
  const badMedian = clone(income2025);
  badMedian.data.ageBands[0].median = 1;
  assert.ok(
    validateDataset(badMedian).some((error) => error.includes("p50 must equal median"))
  );

  const badBasis = clone(income2025);
  badBasis.meta.basis = "2028 dollars";
  assert.ok(validateDataset(badBasis).some((error) => error.includes("meta.basis")));

  const badOrder = clone(income2025);
  badOrder.data.ageBands[0].percentiles.p75 = -1;
  assert.ok(validateDataset(badOrder).some((error) => error.includes("non-decreasing")));
});

test("the income badge states the year, basis and release month", () => {
  assert.equal(
    datasetBadge(income2025),
    "Income percentiles · 2025 · 2025 dollars · Federal Reserve Survey of Consumer Finances · released Oct 2026"
  );
});
