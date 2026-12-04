/**
 * Average published prices for full-time undergraduates, 2026-27.
 *
 * Tuition and fees, housing and food, and other budget components are from
 * College Board's Trends in College Pricing and Student Aid 2026 (Table CP-1
 * and Figure CP-1). These are sticker prices, not net prices after grants.
 * The 529 gift-tax and K-12 figures reflect the 2026 federal rules.
 *
 * Refresh procedure:
 * 1. College Board usually publishes in October. Create college-2027.js with
 *    the next academic year's table and update the import in the college-cost
 *    page and tests. Keep this file for prior-year comparisons.
 * 2. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "college-prices-2026",
  label: "College published prices",
  year: 2026,
  basis: "2026–27 academic year",
  unit: "USD",
  source: "College Board Trends in College Pricing and Student Aid 2026",
  sourceUrl: "https://research.collegeboard.org/trends/college-pricing",
  reportUrl: "https://research.collegeboard.org/media/pdf/trends-in-college-pricing-and-student-aid-2026.pdf",
  extractUrl: "https://research.collegeboard.org/trends/college-pricing/highlights",
  released: "2026-10-19",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2027-10",
  method:
    "Enrollment-weighted average published tuition and fees plus average housing and food and other budget components. Sticker prices, not net price.",
};

export const COLLEGE_SECTORS = [
  {
    id: "public-two",
    label: "Public two-year, in-district",
    tuition: 4210,
    housing: 11260,
    other: 6530,
    total: 22000,
  },
  {
    id: "public-four-in",
    label: "Public four-year, in-state",
    tuition: 12290,
    housing: 14430,
    other: 5310,
    total: 32030,
  },
  {
    id: "public-four-out",
    label: "Public four-year, out-of-state",
    tuition: 32730,
    housing: 14430,
    other: 5310,
    total: 52470,
  },
  {
    id: "private-four",
    label: "Private nonprofit four-year",
    tuition: 46350,
    housing: 16570,
    other: 4690,
    total: 67610,
  },
];

export const COLLEGE_529_RULES = {
  annualGiftExclusion: 19000,
  fiveYearElection: 95000,
  k12AnnualLimit: 20000,
  qualifiedExpenses: [
    "tuition, fees, books, supplies and required equipment",
    "room and board for at least half-time students, up to the school's cost of attendance allowance",
    "computer and internet access used primarily by the beneficiary",
    "up to $20,000 per beneficiary per year for K–12 tuition and other qualified K–12 expenses",
  ],
  nonQualifiedPenalty: 0.1,
};

export const data = { sectors: COLLEGE_SECTORS, rules: COLLEGE_529_RULES };


export default { meta, data };
