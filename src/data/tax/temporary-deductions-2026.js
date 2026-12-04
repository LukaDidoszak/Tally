/**
 * Temporary individual deductions created by the One Big Beautiful Bill Act
 * (P.L. 119-21) for tax years 2025 through 2028.
 *
 * The amounts and phase-out thresholds are from IRS Schedule 1-A and the IRS
 * "Working Families Tax Cuts" guidance. The tips, overtime and senior
 * deductions require a joint return for married taxpayers; the car-loan
 * interest deduction does not. Eligibility is fact-specific and this module
 * stores only the parameters needed for a planning estimate.
 *
 * Refresh procedure:
 * 1. Check whether Congress extends the provisions beyond 2028 or changes a
 *    threshold. If so, create temporary-deductions-YYYY.js rather than
 *    overwriting this file.
 * 2. Update the page import and its tests.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "temporary-deductions-2026",
  label: "Temporary OBBBA deductions",
  year: 2026,
  basis: "2026 tax year",
  unit: "USD",
  source: "IRS Schedule 1-A and Working Families Tax Cuts guidance",
  sourceUrl:
    "https://www.irs.gov/newsroom/working-families-tax-cuts-individuals-and-workers",
  reportUrl:
    "https://www.irs.gov/newsroom/schedule-1-a-additional-deductions-what-to-know-about-the-new-form",
  extractUrl: "https://www.irs.gov/publications/p505",
  released: "2026-03-02",
  retrieved: "2026-12-04",
  cadence: "annual",
  nextExpected: "2027-01",
  method:
    "Statutory maximum deductions and modified-AGI phase-outs for the temporary senior, qualified-tips, qualified-overtime and passenger-vehicle-loan-interest deductions. Thresholds are split by filing status; the tips, overtime and senior deductions require a joint return for married taxpayers.",
};

export const TEMPORARY_DEDUCTIONS_2026 = {
  effectiveThrough: 2028,
  senior: {
    maxPerPerson: 6000,
    maxJoint: 12000,
    phaseout: { single: 75000, married: 150000, hoh: 75000 },
    reductionRate: 0.06,
    minimumAge: 65,
    marriedJointOnly: true,
  },
  tips: {
    max: 25000,
    phaseout: { single: 150000, married: 300000, hoh: 150000 },
    step: 1000,
    reductionPerStep: 100,
    marriedJointOnly: true,
  },
  overtime: {
    maxSingle: 12500,
    maxMarried: 25000,
    phaseout: { single: 150000, married: 300000, hoh: 150000 },
    step: 1000,
    reductionPerStep: 100,
    marriedJointOnly: true,
  },
  carLoanInterest: {
    max: 10000,
    phaseout: { single: 100000, married: 200000, hoh: 100000 },
    step: 1000,
    reductionPerStep: 200,
    roundUp: true,
    marriedJointOnly: false,
  },
};

export const data = { deductions: TEMPORARY_DEDUCTIONS_2026 };

export default { meta, data };
