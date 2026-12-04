import test from "node:test";
import assert from "node:assert/strict";

import {
  DATA_MODULES,
  getDataModule,
  getDataset,
  validateDataModule,
} from "../src/data/index.js";
import federal2026, { LTCG_2026, NIIT_2026, STD_DEDUCTION } from "../src/data/tax/federal-2026.js";
import irs2026, { IRS_2026 } from "../src/data/limits/irs-2026.js";
import rmd2022 from "../src/data/limits/rmd-2022.js";
import state2026, { STATES } from "../src/data/tax/state-2026.js";
import cities2026, { CITIES } from "../src/data/cost/cities-2026.js";
import { rmdDivisor, rmdStartAge } from "../src/lib/finance.js";
import retirementPlans2026, {
  RETIREMENT_PLANS_2026,
} from "../src/data/limits/retirement-plans-2026.js";
import mileage2026, { MILEAGE_2026 } from "../src/data/limits/mileage-2026.js";
import educationCredits2026, {
  EDUCATION_CREDITS_2026,
} from "../src/data/tax/education-credits-2026.js";
import socialSecurityFamily2026, {
  SOCIAL_SECURITY_FAMILY_2026,
} from "../src/data/benefits/social-security-family-2026.js";

test("every versioned data module passes the generic contract", () => {
  const ids = new Set(DATA_MODULES.map((module) => module.meta.id));
  assert.equal(ids.size, DATA_MODULES.length);
  assert.ok(DATA_MODULES.length >= 5);

  for (const module of DATA_MODULES) {
    assert.deepEqual(validateDataModule(module), [], module.meta.id);
    assert.ok(module.meta.year >= 2022);
    assert.match(module.meta.released, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(module.meta.nextExpected, /^\d{4}-\d{2}$/);
  }
});

test("the 2026 federal module carries the published brackets and thresholds", () => {
  assert.equal(federal2026.meta.id, "federal-income-tax-2026");
  assert.equal(STD_DEDUCTION.single, 16100);
  assert.equal(STD_DEDUCTION.married, 32200);
  assert.equal(STD_DEDUCTION.hoh, 24150);
  assert.equal(STD_DEDUCTION.mfs, 16100);
  assert.deepEqual(LTCG_2026.single, { zeroUpTo: 49450, fifteenUpTo: 545500 });
  assert.deepEqual(LTCG_2026.married, { zeroUpTo: 98900, fifteenUpTo: 613700 });
  assert.deepEqual(LTCG_2026.hoh, { zeroUpTo: 66200, fifteenUpTo: 579600 });
  assert.deepEqual(LTCG_2026.mfs, { zeroUpTo: 49450, fifteenUpTo: 306850 });
  assert.equal(NIIT_2026.rate, 0.038);
  assert.equal(NIIT_2026.threshold.single, 200000);
  assert.equal(NIIT_2026.threshold.married, 250000);
  assert.equal(NIIT_2026.threshold.mfs, 125000);
});

test("the 2026 IRS limits include HSA catch-up and both FSA caps", () => {
  assert.equal(irs2026.meta.id, "irs-limits-2026");
  assert.equal(IRS_2026.deferral401k, 24500);
  assert.equal(IRS_2026.ira, 7500);
  assert.equal(IRS_2026.hsaSelf, 4400);
  assert.equal(IRS_2026.hsaFamily, 8750);
  assert.equal(IRS_2026.hsaCatchUp, 1000);
  assert.equal(IRS_2026.fsaHealth, 3400);
  assert.equal(IRS_2026.fsaDependentCare, 7500);
});

test("the RMD module is versioned and still drives the finance helpers", () => {
  assert.equal(rmd2022.meta.id, "uniform-lifetime-table-2022");
  assert.equal(rmdDivisor(72), 27.4);
  assert.equal(rmdDivisor(75), 24.6);
  assert.equal(rmdStartAge(1950), 72);
  assert.equal(rmdStartAge(1959), 73);
  assert.equal(rmdStartAge(1960), 75);
});

test("state and city data are reachable through the module registry", () => {
  assert.equal(getDataModule("state-income-tax-2026"), state2026);
  assert.equal(getDataModule("metro-cost-indices-2026"), cities2026);
  assert.equal(getDataset("state-income-tax-2026"), state2026);
  assert.equal(getDataset("missing"), null);
  assert.ok(STATES.length >= 50);
  assert.ok(CITIES.length >= 40);
});

test("the 2026 retirement plan limits and mileage rates match the published figures", () => {
  assert.equal(retirementPlans2026.meta.id, "retirement-plans-2026");
  assert.equal(RETIREMENT_PLANS_2026.deferral401k, 24500);
  assert.equal(RETIREMENT_PLANS_2026.catchUp401k, 8000);
  assert.equal(RETIREMENT_PLANS_2026.superCatchUp401k, 11250);
  assert.equal(RETIREMENT_PLANS_2026.ira, 7500);
  assert.equal(RETIREMENT_PLANS_2026.sepMax, 72000);
  assert.equal(RETIREMENT_PLANS_2026.simpleDeferral, 17000);
  assert.equal(RETIREMENT_PLANS_2026.totalAnnualAdditions, 72000);

  assert.equal(mileage2026.meta.id, "standard-mileage-2026");
  assert.equal(MILEAGE_2026.business.firstHalf, 72.5);
  assert.equal(MILEAGE_2026.business.secondHalf, 76);
  assert.deepEqual(MILEAGE_2026.medical, { firstHalf: 20.5, secondHalf: 23.5 });
  assert.deepEqual(MILEAGE_2026.moving, { firstHalf: 20.5, secondHalf: 23.5 });
  assert.equal(MILEAGE_2026.charitable, 14);
  assert.match(mileage2026.meta.source, /Announcement 2026-11/);
});

test("the education credit and Social Security family modules carry their thresholds", () => {
  assert.equal(educationCredits2026.meta.id, "education-credits-2026");
  assert.equal(EDUCATION_CREDITS_2026.aotc.max, 2500);
  assert.equal(EDUCATION_CREDITS_2026.aotc.refundableMax, 1000);
  assert.equal(EDUCATION_CREDITS_2026.llc.max, 2000);
  assert.deepEqual(EDUCATION_CREDITS_2026.aotc.phaseout.married, {
    start: 160000,
    end: 180000,
  });

  assert.equal(socialSecurityFamily2026.meta.id, "social-security-family-2026");
  assert.deepEqual(SOCIAL_SECURITY_FAMILY_2026.familyMax.bendPoints, [1643, 2371, 3093]);
  assert.equal(SOCIAL_SECURITY_FAMILY_2026.earningsTest.underFra.annual, 24480);
  assert.equal(SOCIAL_SECURITY_FAMILY_2026.earningsTest.yearOfFra.annual, 65160);
  assert.equal(SOCIAL_SECURITY_FAMILY_2026.divorced.minMarriageYears, 10);
});

test("the generic validator rejects broken provenance instead of accepting it", () => {
  const bad = {
    meta: { ...federal2026.meta, released: "2026-05-01", nextExpected: "2026-01" },
    data: {},
  };
  const errors = validateDataModule(bad);
  assert.ok(errors.some((error) => error.includes("after meta.released")));

  const badDate = { ...bad, meta: { ...bad.meta, released: "2026-13-01" } };
  assert.ok(
    validateDataModule(badDate).some((error) => error.includes("YYYY-MM-DD")),
    "an impossible release date should fail"
  );
});
