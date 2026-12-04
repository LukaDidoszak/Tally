/**
 * Federal individual income tax parameters for 2026.
 *
 * Brackets and standard deductions are from IRS Rev. Proc. 2025-32. Capital
 * gains thresholds are section 4.03 of the same procedure. The 3.8% net
 * investment income tax thresholds are statutory (IRC §1411) and are not
 * indexed.
 *
 * Refresh procedure:
 * 1. When Rev. Proc. 2026-35 (tax year 2027) is published, create
 *    federal-2027.js with the new brackets, standard deductions, LTCG
 *    thresholds and the same NIIT thresholds.
 * 2. Point the default import in src/lib/finance.js at the new module only
 *    after the page copy and tests say 2027. Keep 2026 available for prior-year
 *    comparisons.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "federal-income-tax-2026",
  label: "Federal income tax parameters",
  year: 2026,
  basis: "2026 tax year",
  unit: "USD",
  source: "IRS Rev. Proc. 2025-32",
  sourceUrl: "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf",
  reportUrl: "https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026",
  extractUrl: "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf",
  released: "2025-10-09",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2026-10",
  method:
    "Progressive ordinary brackets, standard deductions, long-term capital gain breakpoints and statutory NIIT thresholds. Filing statuses: single, married filing jointly, married filing separately, head of household.",
};

export const BRACKETS = {
  single: [
    [12400, 0.1],
    [50400, 0.12],
    [105700, 0.22],
    [201775, 0.24],
    [256225, 0.32],
    [640600, 0.35],
    [Infinity, 0.37],
  ],
  married: [
    [24800, 0.1],
    [100800, 0.12],
    [211400, 0.22],
    [403550, 0.24],
    [512450, 0.32],
    [768700, 0.35],
    [Infinity, 0.37],
  ],
  hoh: [
    [17700, 0.1],
    [67450, 0.12],
    [105700, 0.22],
    [201750, 0.24],
    [256200, 0.32],
    [640600, 0.35],
    [Infinity, 0.37],
  ],
  mfs: [
    [12400, 0.1],
    [50400, 0.12],
    [105700, 0.22],
    [201775, 0.24],
    [256225, 0.32],
    [384350, 0.35],
    [Infinity, 0.37],
  ],
};

export const STD_DEDUCTION = {
  single: 16100,
  married: 32200,
  hoh: 24150,
  mfs: 16100,
};

/**
 * Long-term capital gain and qualified dividend rate breakpoints. Taxable
 * income up to zeroUpTo is taxed at 0%; up to fifteenUpTo at 15%; above that
 * at 20%. Values are Rev. Proc. 2025-32 §4.03.
 */
export const LTCG_2026 = {
  single: { zeroUpTo: 49450, fifteenUpTo: 545500 },
  married: { zeroUpTo: 98900, fifteenUpTo: 613700 },
  hoh: { zeroUpTo: 66200, fifteenUpTo: 579600 },
  mfs: { zeroUpTo: 49450, fifteenUpTo: 306850 },
};

/** 3.8% NIIT on the lesser of net investment income or MAGI over these thresholds. */
export const NIIT_2026 = {
  rate: 0.038,
  threshold: { single: 200000, married: 250000, hoh: 200000, mfs: 125000 },
};

export const data = {
  brackets: BRACKETS,
  standardDeduction: STD_DEDUCTION,
  longTermCapitalGains: LTCG_2026,
  netInvestmentIncomeTax: NIIT_2026,
};

export default { meta, data };
