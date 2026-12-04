/**
 * Federal tax credits for 2026: Child Tax Credit, EITC and the Saver's Credit.
 *
 * CTC and EITC amounts come from IRS Rev. Proc. 2025-32 and the IRS 2026 EITC
 * table. Saver's Credit thresholds come from IRS Notice 2025-67. The EITC
 * parameters are the statutory phase-in/phase-out values behind the IRS table.
 *
 * Refresh procedure:
 * 1. When Rev. Proc. 2026-35 and Notice 2026-xx are published, create
 *    credits-2027.js with the new amounts.
 * 2. Update the import in the tax-credits page and its tests.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "tax-credits-2026",
  label: "Federal tax credits",
  year: 2026,
  basis: "2026 tax year",
  unit: "USD",
  source: "IRS Rev. Proc. 2025-32, 2026 EITC table and Notice 2025-67",
  sourceUrl: "https://www.irs.gov/credits-deductions/individuals/earned-income-tax-credit/earned-income-and-earned-income-tax-credit-eitc-tables",
  reportUrl: "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf",
  extractUrl: "https://www.irs.gov/credits-deductions/individuals/child-tax-credit-and-credit-for-other-dependents",
  released: "2025-10-09",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2026-10",
  method:
    "CTC: $2,200 per child, $1,700 refundable, $500 other dependent, phase-out $50 per $1,000 over $200,000/$400,000. EITC parameters from the IRS 2026 table. Saver's Credit tiers from Notice 2025-67.",
};

export const CTC_2026 = {
  perChild: 2200,
  refundablePerChild: 1700,
  otherDependent: 500,
  phaseoutThreshold: { single: 200000, married: 400000, hoh: 200000 },
  phaseoutPerThousand: 50,
  earnedIncomeFloor: 2500,
  refundableRate: 0.15,
};

export const EITC_INVESTMENT_LIMIT_2026 = 12200;

export const EITC_2026 = [
  {
    children: 0,
    maxCredit: 664,
    earnedIncomeAmount: 8680,
    phaseoutThreshold: { single: 10860, hoh: 10860, married: 18140 },
    phaseoutRate: 0.0765,
    completedPhaseout: { single: 19540, hoh: 19540, married: 26820 },
  },
  {
    children: 1,
    maxCredit: 4427,
    earnedIncomeAmount: 13020,
    phaseoutThreshold: { single: 23890, hoh: 23890, married: 31160 },
    phaseoutRate: 0.1598,
    completedPhaseout: { single: 51593, hoh: 51593, married: 58863 },
  },
  {
    children: 2,
    maxCredit: 7316,
    earnedIncomeAmount: 18290,
    phaseoutThreshold: { single: 23890, hoh: 23890, married: 31160 },
    phaseoutRate: 0.2106,
    completedPhaseout: { single: 58629, hoh: 58629, married: 65899 },
  },
  {
    children: 3,
    maxCredit: 8231,
    earnedIncomeAmount: 18290,
    phaseoutThreshold: { single: 23890, hoh: 23890, married: 31160 },
    phaseoutRate: 0.2106,
    completedPhaseout: { single: 62974, hoh: 62974, married: 70244 },
  },
];

export const SAVERS_2026 = {
  maxContribution: 2000,
  maxContributionMarried: 4000,
  tiers: [
    { rate: 0.5, singleMax: 24250, hohMax: 36375, marriedMax: 48500 },
    { rate: 0.2, singleMax: 26250, hohMax: 39375, marriedMax: 52500 },
    { rate: 0.1, singleMax: 40250, hohMax: 60375, marriedMax: 80500 },
  ],
};

export const data = { childTaxCredit: CTC_2026, eitc: EITC_2026, savers: SAVERS_2026 };

export default { meta, data };
