/**
 * Cross-check of the 2026 tax figures used by the calculators against the
 * official IRS, SSA and HHS sources recorded in each data module.
 *
 * Authorities:
 * - IRS Rev. Proc. 2025-32 (brackets, standard deduction, capital gains,
 *   credits, FSA carryover)
 * - IRS Notice 2025-67 (retirement limits, Saver's Credit, QCD limit)
 * - IRS Rev. Proc. 2025-19 (HSA and HDHP limits)
 * - IRS Notice 2026-10 and Announcement 2026-11 (standard mileage)
 * - IRS 2026 EITC table
 * - IRS Publication 505 / 2026 Form 1040-ES correction (SALT)
 * - IRS estate and gift tax guidance; P.L. 119-21
 * - SSA 2026 COLA fact sheet and POMs RS 00605.910
 * - CMS 2026 Parts A and B premiums fact sheet
 * - HHS 2026 poverty guidelines (Federal Register, January 15, 2026)
 *
 * If an official figure changes, update the data module and this file
 * together so the correction is deliberate rather than a silent drift.
 */
import test from "node:test";
import assert from "node:assert/strict";

import federal2026, {
  BRACKETS,
  LTCG_2026,
  NIIT_2026,
  STD_DEDUCTION,
} from "../src/data/tax/federal-2026.js";
import credits2026, {
  CTC_2026,
  EITC_2026,
  EITC_INVESTMENT_LIMIT_2026,
  SAVERS_2026,
} from "../src/data/tax/credits-2026.js";
import salt2026, { SALT_2026 } from "../src/data/tax/salt-2026.js";
import estate2026, { ESTATE_2026 } from "../src/data/tax/estate-2026.js";
import education2026, {
  EDUCATION_CREDITS_2026,
} from "../src/data/tax/education-credits-2026.js";
import temporary2026, {
  TEMPORARY_DEDUCTIONS_2026,
} from "../src/data/tax/temporary-deductions-2026.js";
import irs2026, { IRS_2026 } from "../src/data/limits/irs-2026.js";
import retirementPlans2026, {
  RETIREMENT_PLANS_2026,
} from "../src/data/limits/retirement-plans-2026.js";
import mileage2026, { MILEAGE_2026 } from "../src/data/limits/mileage-2026.js";
import socialSecurity2026, { data as SS } from "../src/data/benefits/social-security-2026.js";
import socialSecurityFamily2026, {
  SOCIAL_SECURITY_FAMILY_2026,
} from "../src/data/benefits/social-security-family-2026.js";
import poverty2026, {
  POVERTY_2026,
  povertyGuideline,
} from "../src/data/benefits/poverty-2026.js";
import charitableGiving, { QCD_LIMIT_2026 } from "../src/pages/charitable-giving.js";
import pslfTracker from "../src/pages/pslf-tracker.js";
import studentLoanRepayment from "../src/pages/student-loan-repayment.js";
import { FICA_2026 } from "../src/lib/finance.js";

const breakpoints = (brackets) => brackets.map(([upTo]) => upTo);
const rates = (brackets) => brackets.map(([, rate]) => rate);

test("2026 ordinary brackets match Rev. Proc. 2025-32 for every filing status", () => {
  assert.deepEqual(breakpoints(BRACKETS.single), [
    12400, 50400, 105700, 201775, 256225, 640600, Infinity,
  ]);
  assert.deepEqual(breakpoints(BRACKETS.married), [
    24800, 100800, 211400, 403550, 512450, 768700, Infinity,
  ]);
  // Head of household has its own 24% and 32% ceilings: $201,750 and $256,200.
  assert.deepEqual(breakpoints(BRACKETS.hoh), [
    17700, 67450, 105700, 201750, 256200, 640600, Infinity,
  ]);
  assert.deepEqual(breakpoints(BRACKETS.mfs), [
    12400, 50400, 105700, 201775, 256225, 384350, Infinity,
  ]);

  assert.deepEqual(rates(BRACKETS.single), [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37]);
  assert.deepEqual(rates(BRACKETS.married), [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37]);
  assert.deepEqual(rates(BRACKETS.hoh), [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37]);
  assert.deepEqual(rates(BRACKETS.mfs), [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37]);
});

test("2026 standard deduction and capital-gain breakpoints match the IRS tables", () => {
  assert.deepEqual(STD_DEDUCTION, {
    single: 16100,
    married: 32200,
    hoh: 24150,
    mfs: 16100,
  });
  assert.deepEqual(LTCG_2026, {
    single: { zeroUpTo: 49450, fifteenUpTo: 545500 },
    married: { zeroUpTo: 98900, fifteenUpTo: 613700 },
    hoh: { zeroUpTo: 66200, fifteenUpTo: 579600 },
    mfs: { zeroUpTo: 49450, fifteenUpTo: 306850 },
  });
  assert.deepEqual(NIIT_2026, {
    rate: 0.038,
    threshold: { single: 200000, married: 250000, hoh: 200000, mfs: 125000 },
  });
});

test("2026 credits match Rev. Proc. 2025-32, the EITC table and Notice 2025-67", () => {
  assert.deepEqual(CTC_2026, {
    perChild: 2200,
    refundablePerChild: 1700,
    otherDependent: 500,
    phaseoutThreshold: { single: 200000, married: 400000, hoh: 200000 },
    phaseoutPerThousand: 50,
    earnedIncomeFloor: 2500,
    refundableRate: 0.15,
  });
  assert.equal(EITC_INVESTMENT_LIMIT_2026, 12200);

  const expectedEitc = [
    {
      maxCredit: 664,
      earnedIncomeAmount: 8680,
      threshold: { single: 10860, hoh: 10860, married: 18140 },
      phaseoutRate: 0.0765,
      completed: { single: 19540, hoh: 19540, married: 26820 },
    },
    {
      maxCredit: 4427,
      earnedIncomeAmount: 13020,
      threshold: { single: 23890, hoh: 23890, married: 31160 },
      phaseoutRate: 0.1598,
      completed: { single: 51593, hoh: 51593, married: 58863 },
    },
    {
      maxCredit: 7316,
      earnedIncomeAmount: 18290,
      threshold: { single: 23890, hoh: 23890, married: 31160 },
      phaseoutRate: 0.2106,
      completed: { single: 58629, hoh: 58629, married: 65899 },
    },
    {
      maxCredit: 8231,
      earnedIncomeAmount: 18290,
      threshold: { single: 23890, hoh: 23890, married: 31160 },
      phaseoutRate: 0.2106,
      completed: { single: 62974, hoh: 62974, married: 70244 },
    },
  ];

  expectedEitc.forEach((expected, index) => {
    const row = EITC_2026[index];
    assert.equal(row.children, index);
    assert.equal(row.maxCredit, expected.maxCredit);
    assert.equal(row.earnedIncomeAmount, expected.earnedIncomeAmount);
    assert.equal(row.phaseoutRate, expected.phaseoutRate);
    assert.deepEqual(row.phaseoutThreshold, expected.threshold);
    assert.deepEqual(row.completedPhaseout, expected.completed);
  });

  assert.deepEqual(SAVERS_2026, {
    maxContribution: 2000,
    maxContributionMarried: 4000,
    tiers: [
      { rate: 0.5, singleMax: 24250, hohMax: 36375, marriedMax: 48500 },
      { rate: 0.2, singleMax: 26250, hohMax: 39375, marriedMax: 52500 },
      { rate: 0.1, singleMax: 40250, hohMax: 60375, marriedMax: 80500 },
    ],
  });
});

test("2026 SALT limitation matches the 2026 Form 1040-ES correction", () => {
  assert.deepEqual(SALT_2026, {
    cap: { single: 40400, married: 40400, hoh: 40400, mfs: 20200 },
    threshold: { single: 505000, married: 505000, hoh: 505000, mfs: 252500 },
    reductionRate: 0.3,
    floor: { single: 10000, married: 10000, hoh: 10000, mfs: 5000 },
  });
});

test("2026 estate, gift and education credit amounts are current", () => {
  assert.deepEqual(ESTATE_2026, {
    exemption: 15000000,
    annualExclusion: 19000,
    fiveYearElection: 95000,
    topRate: 0.4,
    portability: true,
  });

  assert.equal(EDUCATION_CREDITS_2026.aotc.max, 2500);
  assert.equal(EDUCATION_CREDITS_2026.aotc.firstTier, 2000);
  assert.equal(EDUCATION_CREDITS_2026.aotc.firstRate, 1);
  assert.equal(EDUCATION_CREDITS_2026.aotc.secondTier, 2000);
  assert.equal(EDUCATION_CREDITS_2026.aotc.secondRate, 0.25);
  assert.equal(EDUCATION_CREDITS_2026.aotc.refundableRate, 0.4);
  assert.equal(EDUCATION_CREDITS_2026.aotc.refundableMax, 1000);
  assert.equal(EDUCATION_CREDITS_2026.aotc.years, 4);
  assert.deepEqual(EDUCATION_CREDITS_2026.aotc.phaseout.married, {
    start: 160000,
    end: 180000,
  });
  assert.deepEqual(EDUCATION_CREDITS_2026.llc, {
    max: 2000,
    expenseCap: 10000,
    rate: 0.2,
    phaseout: {
      single: { start: 80000, end: 90000 },
      hoh: { start: 80000, end: 90000 },
      married: { start: 160000, end: 180000 },
      mfs: { start: 80000, end: 90000 },
    },
  });
});

test("2026 temporary OBBBA deductions carry the statutory caps and phase-outs", () => {
  assert.equal(TEMPORARY_DEDUCTIONS_2026.effectiveThrough, 2028);
  assert.deepEqual(TEMPORARY_DEDUCTIONS_2026.senior, {
    maxPerPerson: 6000,
    maxJoint: 12000,
    phaseout: { single: 75000, married: 150000, hoh: 75000 },
    reductionRate: 0.06,
    minimumAge: 65,
    marriedJointOnly: true,
  });
  assert.deepEqual(TEMPORARY_DEDUCTIONS_2026.tips, {
    max: 25000,
    phaseout: { single: 150000, married: 300000, hoh: 150000 },
    step: 1000,
    reductionPerStep: 100,
    marriedJointOnly: true,
  });
  assert.deepEqual(TEMPORARY_DEDUCTIONS_2026.overtime, {
    maxSingle: 12500,
    maxMarried: 25000,
    phaseout: { single: 150000, married: 300000, hoh: 150000 },
    step: 1000,
    reductionPerStep: 100,
    marriedJointOnly: true,
  });
  assert.deepEqual(TEMPORARY_DEDUCTIONS_2026.carLoanInterest, {
    max: 10000,
    phaseout: { single: 100000, married: 200000, hoh: 100000 },
    step: 1000,
    reductionPerStep: 200,
    roundUp: true,
    marriedJointOnly: false,
  });
});

test("2026 HSA, FSA and HDHP limits match Rev. Proc. 2025-19 and 2025-32", () => {
  assert.deepEqual(IRS_2026, {
    deferral401k: 24500,
    catchUp401k: 8000,
    superCatchUp401k: 11250,
    ira: 7500,
    iraCatchUp: 1100,
    hsaSelf: 4400,
    hsaFamily: 8750,
    hsaCatchUp: 1000,
    fsaHealth: 3400,
    fsaDependentCare: 7500,
    fsaCarryover: 680,
    hdhpSelfMin: 1700,
    hdhpFamilyMin: 3400,
    hdhpSelfMax: 8500,
    hdhpFamilyMax: 17000,
  });
});

test("2026 retirement plan limits match Notice 2025-67", () => {
  assert.deepEqual(RETIREMENT_PLANS_2026, {
    deferral401k: 24500,
    catchUp401k: 8000,
    superCatchUp401k: 11250,
    superCatchUpAges: { min: 60, max: 63 },
    deferral457: 24500,
    ira: 7500,
    iraCatchUp: 1100,
    sepMax: 72000,
    sepEmployerPct: 25,
    sepCompensationCap: 360000,
    sepNetEarningsPct: 20,
    simpleDeferral: 17000,
    simpleCatchUp: 4000,
    simpleSuperCatchUp: 5250,
    simpleSuperCatchUpAges: { min: 60, max: 63 },
    simpleEmployerMatchPct: 3,
    totalAnnualAdditions: 72000,
    soloEmployerPct: 25,
    soloNetEarningsPct: 20,
    hceCompensation: 160000,
    keyEmployeeCompensation: 235000,
    definedBenefitLimit: 290000,
  });
});

test("2026 mileage uses the Notice 2026-10 rates and the Announcement 2026-11 mid-year change", () => {
  assert.deepEqual(MILEAGE_2026, {
    business: { firstHalf: 72.5, secondHalf: 76 },
    // Medical and moving fell to 20.5 cents for January–June 2026 and rose to
    // 23.5 cents from July 1; they are not the 2025 21-cent rate.
    medical: { firstHalf: 20.5, secondHalf: 23.5 },
    moving: { firstHalf: 20.5, secondHalf: 23.5 },
    charitable: 14,
  });
  assert.match(mileage2026.meta.source, /Notice 2026-10/);
  assert.match(mileage2026.meta.source, /Announcement 2026-11/);
});

test("2026 Social Security and Medicare parameters match SSA and CMS", () => {
  assert.equal(SS.wageBase, 184500);
  assert.equal(SS.cola, 2.8);
  assert.deepEqual(SS.bendPoints, { first: 1286, second: 7749 });
  assert.deepEqual(SS.piaRates, [0.9, 0.32, 0.15]);
  assert.equal(SS.maxBenefitAtFra, 4152);
  assert.deepEqual(SS.provisionalIncome, {
    single: { base1: 25000, base2: 34000 },
    married: { base1: 32000, base2: 44000 },
  });
  assert.equal(SS.medicare.standardPartB, 202.9);
  assert.equal(SS.medicare.deductible, 283);
  assert.deepEqual(SS.medicare.irmaa, [
    { singleMax: 109000, marriedMax: 218000, partB: 202.9, partD: 0 },
    { singleMax: 137000, marriedMax: 274000, partB: 284.1, partD: 14.5 },
    { singleMax: 171000, marriedMax: 342000, partB: 405.8, partD: 37.5 },
    { singleMax: 205000, marriedMax: 410000, partB: 527.5, partD: 60.4 },
    { singleMax: 500000, marriedMax: 750000, partB: 649.2, partD: 83.3 },
    { singleMax: null, marriedMax: null, partB: 689.9, partD: 91 },
  ]);
});

test("2026 Social Security family maximum and earnings test match SSA", () => {
  assert.deepEqual(SOCIAL_SECURITY_FAMILY_2026.familyMax, {
    rates: [1.5, 2.72, 1.34, 1.75],
    bendPoints: [1643, 2371, 3093],
  });
  assert.deepEqual(SOCIAL_SECURITY_FAMILY_2026.earningsTest, {
    underFra: { annual: 24480, monthly: 2040, withholdPer: 2 },
    yearOfFra: { annual: 65160, monthly: 5430, withholdPer: 3 },
  });
  assert.equal(SOCIAL_SECURITY_FAMILY_2026.spousal.maxPct, 50);
  assert.equal(SOCIAL_SECURITY_FAMILY_2026.survivor.maxPct, 100);
  assert.equal(SOCIAL_SECURITY_FAMILY_2026.child.maxAge, 18);
  assert.equal(SOCIAL_SECURITY_FAMILY_2026.divorced.minMarriageYears, 10);
});

test("the shared HHS poverty module carries the 2026 48-state table", () => {
  assert.equal(poverty2026.meta.id, "hhs-poverty-guidelines-2026");
  assert.deepEqual(POVERTY_2026, {
    base: 15960,
    additionalPerson: 5680,
    household: {
      1: 15960,
      2: 21640,
      3: 27320,
      4: 33000,
      5: 38680,
      6: 44360,
      7: 50040,
      8: 55720,
    },
  });
  for (const [size, expected] of Object.entries(POVERTY_2026.household)) {
    assert.equal(povertyGuideline(Number(size)), expected, `family of ${size}`);
  }
  assert.equal(povertyGuideline(0), 15960);
  assert.equal(povertyGuideline(Infinity), 15960);
  assert.equal(povertyGuideline(Number.NaN), 15960);
  // HHS adds $5,680 for each person over eight rather than clamping.
  assert.equal(povertyGuideline(9), 61400);
  assert.equal(povertyGuideline(12), 78440);

  for (const page of [studentLoanRepayment, pslfTracker]) {
    const sizes = page.fields
      .find((field) => field.key === "familySize")
      .options.map((option) => option.value);
    assert.deepEqual(sizes, [1, 2, 3, 4, 5, 6, 7, 8], page.id);
  }
});

test("the student loan IDR default uses the 2026 HHS poverty guideline", () => {
  // The guideline is derived from family size; there is no second money input
  // that could be double-counted.
  assert.equal(
    studentLoanRepayment.fields.some((entry) => entry.key === "povertyGuideline"),
    false
  );
  const familyField = studentLoanRepayment.fields.find(
    (entry) => entry.key === "familySize"
  );
  assert.match(familyField.hint, /\$15,960/);
  assert.match(familyField.hint, /\$5,680/);
  assert.doesNotMatch(familyField.hint, /\$15,650/);

  const defaults = Object.fromEntries(
    studentLoanRepayment.fields.map((entry) => [entry.key, entry.value])
  );
  const output = studentLoanRepayment.compute(defaults);
  const guideline = output.rows.find((row) => row.label === "Poverty guideline used");
  assert.equal(guideline.value, "$15,960");
  assert.equal(guideline.note, "Family of 1");
  const protectedIncome = output.rows.find((row) => row.label === "Protected income");
  assert.equal(protectedIncome.value, "$23,940");

  // The family-size control must actually change the HHS guideline.
  const family = studentLoanRepayment.compute({ ...defaults, familySize: 4 });
  const familyGuideline = family.rows.find(
    (row) => row.label === "Poverty guideline used"
  );
  assert.equal(familyGuideline.value, "$33,000");
  assert.equal(familyGuideline.note, "Family of 4");
  const familyProtected = family.rows.find((row) => row.label === "Protected income");
  assert.equal(familyProtected.value, "$49,500");

  // The select reaches eight, so the compute clamp must not stop at six.
  const family8 = studentLoanRepayment.compute({ ...defaults, familySize: 8 });
  assert.equal(
    family8.rows.find((row) => row.label === "Poverty guideline used").value,
    "$55,720"
  );
  assert.equal(
    family8.rows.find((row) => row.label === "Protected income").value,
    "$83,580"
  );

  // Older saved scenarios stored a full guideline under this key. It must be
  // ignored now, not added on top of the family-size table.
  const legacy = studentLoanRepayment.compute({
    ...defaults,
    familySize: 4,
    povertyGuideline: 33000,
  });
  const legacyGuideline = legacy.rows.find(
    (row) => row.label === "Poverty guideline used"
  );
  assert.equal(legacyGuideline.value, "$33,000");
});

test("PSLF applies the same 2026 HHS guideline to larger families", () => {
  const defaults = Object.fromEntries(pslfTracker.fields.map((field) => [field.key, field.value]));
  const output = pslfTracker.compute({ ...defaults, familySize: 4 });
  const guideline = output.rows.find((row) => row.label === "Poverty guideline used");
  assert.equal(guideline.value, "$33,000");
  const protectedIncome = output.rows.find(
    (row) => row.label === "Protected income (150%)"
  );
  assert.equal(protectedIncome.value, "$49,500");
});

test("duplicated 2026 limits agree wherever they are published", () => {
  for (const key of [
    "deferral401k",
    "catchUp401k",
    "superCatchUp401k",
    "ira",
    "iraCatchUp",
  ]) {
    assert.equal(IRS_2026[key], RETIREMENT_PLANS_2026[key], key);
  }
  // FICA reads the wage base from the Social Security module, not a copy.
  assert.equal(FICA_2026.socialSecurityWageBase, SS.wageBase);
});

test("the 2026 QCD limit matches Notice 2025-67", () => {
  assert.equal(QCD_LIMIT_2026, 111000);
  const defaults = Object.fromEntries(
    charitableGiving.fields.map((field) => [field.key, field.value])
  );
  const output = charitableGiving.compute(defaults);
  assert.match(output.notes.join(" "), /\$111,000/);
});

test("every 2026 module is versioned, official and internally consistent", () => {
  const modules = [
    federal2026,
    credits2026,
    salt2026,
    estate2026,
    education2026,
    temporary2026,
    irs2026,
    retirementPlans2026,
    mileage2026,
    poverty2026,
    socialSecurity2026,
    socialSecurityFamily2026,
  ];

  for (const module of modules) {
    assert.equal(module.meta.year, 2026, module.meta.id);
    assert.match(
      module.meta.sourceUrl,
      /^https:\/\/(www\.)?(irs|ssa|cms|aspe\.hhs)\.gov\//,
      `${module.meta.id} should cite an IRS, SSA, CMS or HHS source`
    );
    assert.ok(module.meta.source.length > 0, `${module.meta.id} needs a source label`);
    assert.ok(
      module.meta.released <= module.meta.retrieved,
      `${module.meta.id} retrieved date should not precede its release`
    );
  }
});
