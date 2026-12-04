/**
 * Federal education tax credits for 2026.
 *
 * The American Opportunity Tax Credit and Lifetime Learning Credit amounts are
 * statutory. The MAGI phase-out ranges are also statutory and have not been
 * indexed, so they remain $80,000–$90,000 for single filers and
 * $160,000–$180,000 for married filing jointly.
 *
 * Refresh procedure:
 * 1. Confirm the amounts and phase-outs in the current IRS Publication 970.
 *    If Congress changes them, create education-credits-2027.js.
 * 2. Update the import in src/data/index.js and the education-credit page.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "education-credits-2026",
  label: "Federal education tax credits",
  year: 2026,
  basis: "2026 tax year",
  unit: "USD",
  source: "IRS Publication 970 and IRC §§25A and 25D",
  sourceUrl: "https://www.irs.gov/publications/p970",
  reportUrl: "https://www.irs.gov/credits-deductions/individuals/education-credits-aotc-llc",
  extractUrl: "https://www.irs.gov/credits-deductions/individuals/education-credits-aotc-llc",
  released: "2025-10-09",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2026-10",
  method:
    "AOTC: 100% of the first $2,000 of qualified expenses plus 25% of the next $2,000, for a $2,500 maximum; 40% (up to $1,000) is refundable. LLC: 20% of up to $10,000 of expenses, for a $2,000 maximum. Both phase out over $80,000–$90,000 single and $160,000–$180,000 joint MAGI.",
};

export const EDUCATION_CREDITS_2026 = {
  aotc: {
    max: 2500,
    firstTier: 2000,
    firstRate: 1,
    secondTier: 2000,
    secondRate: 0.25,
    refundableRate: 0.4,
    refundableMax: 1000,
    years: 4,
    phaseout: {
      single: { start: 80000, end: 90000 },
      hoh: { start: 80000, end: 90000 },
      married: { start: 160000, end: 180000 },
      mfs: { start: 80000, end: 90000 },
    },
  },
  llc: {
    max: 2000,
    expenseCap: 10000,
    rate: 0.2,
    phaseout: {
      single: { start: 80000, end: 90000 },
      hoh: { start: 80000, end: 90000 },
      married: { start: 160000, end: 180000 },
      mfs: { start: 80000, end: 90000 },
    },
  },
};

export const data = { credits: EDUCATION_CREDITS_2026 };

export default { meta, data };
