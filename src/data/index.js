import poverty2026 from "./benefits/poverty-2026.js";
import socialSecurity2026 from "./benefits/social-security-2026.js";
import socialSecurityFamily2026 from "./benefits/social-security-family-2026.js";
import childcare2025 from "./cost/childcare-2025.js";
import cities2026 from "./cost/cities-2026.js";
import college2025 from "./cost/college-2025.js";
import college2026 from "./cost/college-2026.js";
import property2026 from "./cost/property-2026.js";
import cpi2026 from "./cpi/cpi-u.js";
import energy2026 from "./energy/energy-2026.js";
import governmentMortgage2026 from "./limits/government-mortgage-2026.js";
import irs2026 from "./limits/irs-2026.js";
import mileage2026 from "./limits/mileage-2026.js";
import retirementPlans2026 from "./limits/retirement-plans-2026.js";
import marketReturns1970 from "./market/returns-1970-2025.js";
import rmd2022 from "./limits/rmd-2022.js";
import income2025 from "./percentiles/income-2025.js";
import netWorth2025 from "./percentiles/net-worth-2025.js";
import credits2026 from "./tax/credits-2026.js";
import educationCredits2026 from "./tax/education-credits-2026.js";
import salt2026 from "./tax/salt-2026.js";
import temporaryDeductions2026 from "./tax/temporary-deductions-2026.js";
import estate2026 from "./tax/estate-2026.js";
import federal2026 from "./tax/federal-2026.js";
import state2026 from "./tax/state-2026.js";

export const DATASETS = [netWorth2025, income2025];

/** Versioned reference modules that are not percentile tables. */
export const DATA_MODULES = [
  federal2026,
  governmentMortgage2026,
  irs2026,
  rmd2022,
  state2026,
  cities2026,
  poverty2026,
  socialSecurity2026,
  socialSecurityFamily2026,
  retirementPlans2026,
  mileage2026,
  credits2026,
  educationCredits2026,
  estate2026,
  property2026,
  childcare2025,
  college2025,
  college2026,
  cpi2026,
  energy2026,
  salt2026,
  temporaryDeductions2026,
  marketReturns1970,
];

export const ALL_DATASETS = [...DATASETS, ...DATA_MODULES];

const DATASET_INDEX = new Map(DATASETS.map((dataset) => [dataset.meta.id, dataset]));
const MODULE_INDEX = new Map(DATA_MODULES.map((module) => [module.meta.id, module]));

export const NET_WORTH_DATASET_ID = "net-worth-percentiles-2025";
export const LATEST_NET_WORTH_DATASET = DATASET_INDEX.get(NET_WORTH_DATASET_ID);

export const INCOME_DATASET_ID = "income-percentiles-2025";
export const LATEST_INCOME_DATASET = DATASET_INDEX.get(INCOME_DATASET_ID);

export function getDataset(id) {
  return DATASET_INDEX.get(id) || MODULE_INDEX.get(id) || null;
}

export function getDataModule(id) {
  return MODULE_INDEX.get(id) || null;
}

export function monthLabel(value) {
  const match = /^(\d{4})-(\d{2})/.exec(String(value || ""));
  if (!match) return "";
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${months[Number(match[2]) - 1] || ""} ${match[1]}`.trim();
}

/** A compact provenance line for a page header, note or test. */
export function datasetBadge(dataset) {
  const meta = dataset?.meta;
  if (!meta) return "";
  return [
    meta.label,
    String(meta.year),
    meta.basis,
    meta.source,
    `released ${monthLabel(meta.released)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

const REQUIRED_META = [
  "id",
  "label",
  "basis",
  "unit",
  "source",
  "sourceUrl",
  "reportUrl",
  "extractUrl",
  "released",
  "retrieved",
  "cadence",
  "nextExpected",
  "method",
];

const REQUIRED_PERCENTILES = ["p10", "p25", "p50", "p75", "p90", "p95", "p99"];

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function isMonth(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value || ""));
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

function isDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validatePercentiles(percentiles, prefix, errors) {
  if (!percentiles || typeof percentiles !== "object") {
    errors.push(`${prefix}.percentiles is required.`);
    return;
  }
  let previous = -Infinity;
  for (const key of REQUIRED_PERCENTILES) {
    const value = percentiles[key];
    if (!isFiniteNumber(value)) {
      errors.push(`${prefix}.percentiles.${key} must be a finite number.`);
      continue;
    }
    if (value < previous) {
      errors.push(`${prefix}.percentiles must be non-decreasing at ${key}.`);
    }
    previous = value;
  }
}

/**
 * Validate the common { meta, data } contract for a reference module. This is
 * deliberately less specific than the percentile validator: it checks the
 * provenance fields and the year/date arithmetic every module must satisfy.
 */
export function validateDataModule(module) {
  const errors = [];
  if (!module || typeof module !== "object") return ["Dataset must be an object."];

  const { meta, data } = module;
  if (!meta || typeof meta !== "object") {
    errors.push("meta is required.");
  } else {
    for (const key of REQUIRED_META) {
      if (typeof meta[key] !== "string" || !meta[key].trim()) {
        errors.push(`meta.${key} is required.`);
      }
    }
    if (!Number.isInteger(meta.year)) errors.push("meta.year must be an integer.");
    if (meta.released && !isDate(meta.released)) {
      errors.push("meta.released must use YYYY-MM-DD.");
    }
    if (meta.retrieved && !isDate(meta.retrieved)) {
      errors.push("meta.retrieved must use YYYY-MM-DD.");
    }
    if (meta.nextExpected && !isMonth(meta.nextExpected)) {
      errors.push("meta.nextExpected must use YYYY-MM.");
    }
    if (
      isDate(meta.released) &&
      isMonth(meta.nextExpected) &&
      meta.nextExpected <= meta.released.slice(0, 7)
    ) {
      errors.push("meta.nextExpected must be after meta.released.");
    }
  }

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    Object.keys(data).length === 0
  ) {
    errors.push("data is required and must contain at least one key.");
  }

  return errors;
}

/**
 * Validate the common { meta, data } contract. Returns an array of messages;
 * an empty array means the module is structurally safe to ship.
 */
export function validateDataset(dataset) {
  const errors = [];
  if (!dataset || typeof dataset !== "object") return ["Dataset must be an object."];

  const { meta, data } = dataset;

  if (!meta || typeof meta !== "object") {
    errors.push("meta is required.");
  } else {
    for (const key of REQUIRED_META) {
      if (typeof meta[key] !== "string" || !meta[key].trim()) {
        errors.push(`meta.${key} is required.`);
      }
    }
    if (!Number.isInteger(meta.year)) errors.push("meta.year must be an integer.");
    if (meta.released && !isDate(meta.released)) {
      errors.push("meta.released must use YYYY-MM-DD.");
    }
    if (meta.retrieved && !isDate(meta.retrieved)) {
      errors.push("meta.retrieved must use YYYY-MM-DD.");
    }
    if (meta.nextExpected && !isMonth(meta.nextExpected)) {
      errors.push("meta.nextExpected must use YYYY-MM.");
    }
    if (
      isDate(meta.released) &&
      isMonth(meta.nextExpected) &&
      meta.nextExpected <= meta.released.slice(0, 7)
    ) {
      errors.push("meta.nextExpected must be after meta.released.");
    }
    if (
      meta.nextSurveyYear !== undefined &&
      (!Number.isInteger(meta.nextSurveyYear) || meta.nextSurveyYear <= meta.year)
    ) {
      errors.push("meta.nextSurveyYear must be an integer after meta.year.");
    }
  }

  if (!data || typeof data !== "object") {
    errors.push("data is required.");
    return errors;
  }

  if (!Number.isInteger(data.surveyYear)) errors.push("data.surveyYear must be an integer.");
  if (!Number.isInteger(data.dollarYear)) errors.push("data.dollarYear must be an integer.");
  if (Number.isInteger(meta?.year) && data.surveyYear !== meta.year) {
    errors.push("data.surveyYear must equal meta.year.");
  }
  if (Number.isInteger(meta?.year) && data.dollarYear !== meta.year) {
    errors.push("data.dollarYear must equal meta.year.");
  }
  if (
    Number.isInteger(data.dollarYear) &&
    typeof meta?.basis === "string" &&
    meta.basis !== `${data.dollarYear} dollars`
  ) {
    errors.push("meta.basis must match data.dollarYear.");
  }
  if (!Number.isInteger(data.families) || data.families <= 0) {
    errors.push("data.families must be a positive integer.");
  }
  if (!Number.isInteger(data.implicates) || data.implicates <= 0) {
    errors.push("data.implicates must be a positive integer.");
  }
  if (
    data.surveyFamilies !== undefined &&
    (!Number.isInteger(data.surveyFamilies) || data.surveyFamilies < data.families)
  ) {
    errors.push("data.surveyFamilies must be an integer at least as large as data.families.");
  }

  if (!Array.isArray(data.ageBands) || data.ageBands.length === 0) {
    errors.push("data.ageBands must be a non-empty array.");
  } else {
    const ids = new Set();
    let expectedMin = 18;

    for (const band of data.ageBands) {
      if (!band || typeof band !== "object") {
        errors.push("Each age band must be an object.");
        continue;
      }
      const prefix = `data.ageBands[${band.id || "?"}]`;

      if (typeof band.id !== "string" || !band.id) {
        errors.push(`${prefix}.id is required.`);
      } else if (ids.has(band.id)) {
        errors.push(`${prefix}.id is duplicated.`);
      } else {
        ids.add(band.id);
      }

      if (typeof band.label !== "string" || !band.label) {
        errors.push(`${prefix}.label is required.`);
      }

      if (
        !Number.isInteger(band.minAge) ||
        !Number.isInteger(band.maxAge) ||
        band.minAge > band.maxAge
      ) {
        errors.push(`${prefix} must have integer minAge <= maxAge.`);
      } else {
        if (band.minAge !== expectedMin) {
          errors.push(`${prefix}.minAge must be ${expectedMin} to keep the bands contiguous.`);
        }
        expectedMin = band.maxAge + 1;
      }

      if (!Number.isInteger(band.families) || band.families <= 0) {
        errors.push(`${prefix}.families must be a positive integer.`);
      }
      if (!isFiniteNumber(band.median)) errors.push(`${prefix}.median must be a finite number.`);
      if (!isFiniteNumber(band.mean)) errors.push(`${prefix}.mean must be a finite number.`);

      validatePercentiles(band.percentiles, prefix, errors);

      if (
        isFiniteNumber(band.median) &&
        band.percentiles &&
        band.percentiles.p50 !== band.median
      ) {
        errors.push(`${prefix}.percentiles.p50 must equal median.`);
      }
    }

    if (data.ageBands[0]?.minAge !== 18) {
      errors.push("data.ageBands must start at age 18.");
    }
    if (data.ageBands[data.ageBands.length - 1]?.maxAge < 100) {
      errors.push("data.ageBands must cover age 100.");
    }

    const totalFamilies = data.ageBands.reduce(
      (sum, band) => sum + (Number.isInteger(band.families) ? band.families : 0),
      0
    );
    if (totalFamilies !== data.families) {
      errors.push(
        `data.families must equal the sum of age-band families (${totalFamilies}).`
      );
    }
  }

  if (!data.overall || typeof data.overall !== "object") {
    errors.push("data.overall is required.");
  } else {
    if (typeof data.overall.label !== "string" || !data.overall.label) {
      errors.push("data.overall.label is required.");
    }
    if (!isFiniteNumber(data.overall.median)) {
      errors.push("data.overall.median must be a finite number.");
    }
    if (!isFiniteNumber(data.overall.mean)) {
      errors.push("data.overall.mean must be a finite number.");
    }
    validatePercentiles(data.overall.percentiles, "data.overall", errors);
    if (
      isFiniteNumber(data.overall.median) &&
      data.overall.percentiles &&
      data.overall.percentiles.p50 !== data.overall.median
    ) {
      errors.push("data.overall.percentiles.p50 must equal median.");
    }
  }

  return errors;
}
