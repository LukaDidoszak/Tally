/**
 * Social Security and Medicare parameters for 2026.
 *
 * Bend points and the maximum benefit at full retirement age are from SSA's
 * 2026 COLA fact sheet. The full retirement age schedule is statutory. The
 * provisional-income thresholds and IRMAA bands are from IRS Publication 915
 * and CMS's 2026 Part B premium table.
 *
 * Refresh procedure:
 * 1. In October, SSA announces the next COLA, wage base and bend points; CMS
 *    announces Part B and IRMAA in November. Create social-security-2027.js.
 * 2. Update the import in the Social Security pages and their tests. Keep this
 *    file immutable.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "social-security-2026",
  label: "Social Security and Medicare",
  year: 2026,
  basis: "2026 benefit and premium rules",
  unit: "USD",
  source: "SSA 2026 COLA fact sheet and CMS 2026 Medicare premium table",
  sourceUrl: "https://www.ssa.gov/cola/factsheets/2026.html",
  reportUrl: "https://www.ssa.gov/oact/cola/bendpoints.html",
  extractUrl: "https://www.cms.gov/newsroom/fact-sheets/2026-medicare-parts-b-premiums-deductibles",
  released: "2025-11-14",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2026-10",
  method:
    "PIA bend points and wage base from SSA; FRA schedule from the Social Security Act; provisional-income thresholds from IRS Pub. 915; Part B and IRMAA from CMS. Amounts are per person.",
};

export const data = {
  wageBase: 184500,
  cola: 2.8,
  bendPoints: { first: 1286, second: 7749 },
  piaRates: [0.9, 0.32, 0.15],
  maxBenefitAtFra: 4152,
  fullRetirementAge: [
    { minBirthYear: 1900, maxBirthYear: 1937, years: 65, months: 0 },
    { minBirthYear: 1938, maxBirthYear: 1938, years: 65, months: 2 },
    { minBirthYear: 1939, maxBirthYear: 1939, years: 65, months: 4 },
    { minBirthYear: 1940, maxBirthYear: 1940, years: 65, months: 6 },
    { minBirthYear: 1941, maxBirthYear: 1941, years: 65, months: 8 },
    { minBirthYear: 1942, maxBirthYear: 1942, years: 65, months: 10 },
    { minBirthYear: 1943, maxBirthYear: 1954, years: 66, months: 0 },
    { minBirthYear: 1955, maxBirthYear: 1955, years: 66, months: 2 },
    { minBirthYear: 1956, maxBirthYear: 1956, years: 66, months: 4 },
    { minBirthYear: 1957, maxBirthYear: 1957, years: 66, months: 6 },
    { minBirthYear: 1958, maxBirthYear: 1958, years: 66, months: 8 },
    { minBirthYear: 1959, maxBirthYear: 1959, years: 66, months: 10 },
    { minBirthYear: 1960, maxBirthYear: 2100, years: 67, months: 0 },
  ],
  provisionalIncome: {
    single: { base1: 25000, base2: 34000 },
    married: { base1: 32000, base2: 44000 },
  },
  medicare: {
    standardPartB: 202.9,
    deductible: 283,
    irmaa: [
      { singleMax: 109000, marriedMax: 218000, partB: 202.9, partD: 0 },
      { singleMax: 137000, marriedMax: 274000, partB: 284.1, partD: 14.5 },
      { singleMax: 171000, marriedMax: 342000, partB: 405.8, partD: 37.5 },
      { singleMax: 205000, marriedMax: 410000, partB: 527.5, partD: 60.4 },
      { singleMax: 500000, marriedMax: 750000, partB: 649.2, partD: 83.3 },
      { singleMax: null, marriedMax: null, partB: 689.9, partD: 91 },
    ],
  },
};

export default { meta, data };
