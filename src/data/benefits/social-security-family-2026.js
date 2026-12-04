/**
 * Social Security family, spousal, survivor and earnings-test rules for 2026.
 *
 * Family maximum bend points are from SSA's 2026 formula ($1,643 / $2,371 /
 * $3,093), published in the Federal Register and reproduced in POMS RS
 * 00605.910. Earnings-test limits are from SSA's 2026 COLA fact sheet.
 *
 * Refresh procedure:
 * 1. In October, SSA publishes the next year's family-maximum bend points and
 *    earnings-test limits. Create social-security-family-2027.js.
 * 2. Update the import in src/data/index.js and the family page/tests.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "social-security-family-2026",
  label: "Social Security family benefits",
  year: 2026,
  basis: "2026 benefit rules",
  unit: "USD",
  source: "SSA 2026 COLA fact sheet and POMS RS 00605.910",
  sourceUrl: "https://www.ssa.gov/cola/factsheets/2026.html",
  reportUrl: "https://secure.ssa.gov/apps10/poms.nsf/lnx/0300605910",
  extractUrl: "https://www.ssa.gov/benefits/retirement/planner/applying7.html",
  released: "2025-11-03",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2026-10",
  method:
    "Family maximum: 150% of the first $1,643 of PIA, 272% of the next slice through $2,371, 134% through $3,093, and 175% above, rounded down to the next dime. Earnings test: $24,480 under FRA ($2,040/month) with $1 withheld per $2 earned; $65,160 in the year of FRA ($5,430/month) with $1 per $3. Spousal benefit up to 50% of the worker's PIA; survivor benefit up to 100%.",
};

export const SOCIAL_SECURITY_FAMILY_2026 = {
  familyMax: {
    rates: [1.5, 2.72, 1.34, 1.75],
    bendPoints: [1643, 2371, 3093],
  },
  earningsTest: {
    underFra: { annual: 24480, monthly: 2040, withholdPer: 2 },
    yearOfFra: { annual: 65160, monthly: 5430, withholdPer: 3 },
  },
  spousal: {
    maxPct: 50,
    earlyReductionFirst36: 25 / 36 / 100,
    earlyReductionAdditional: 5 / 12 / 100,
  },
  survivor: {
    maxPct: 100,
    earliestAge: 60,
    reductionAt60Pct: 28.5,
    reductionMonths: 60,
    disabledEarliestAge: 50,
  },
  child: {
    maxPct: 50,
    maxAge: 18,
    schoolMaxAge: 19,
  },
  divorced: {
    minMarriageYears: 10,
    minAge: 62,
  },
  disability: {
    aimePct: 85,
    minPiaPct: 100,
    maxPiaPct: 150,
  },
};

export const data = { rules: SOCIAL_SECURITY_FAMILY_2026 };

export default { meta, data };
