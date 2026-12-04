/**
 * Average published prices for full-time undergraduates, 2025-26.
 *
 * Tuition and fees, housing and food, and other budget components are from
 * College Board's Trends in College Pricing and Student Aid 2025 (Table CP-1
 * and the published average budgets). These are sticker prices, not net
 * prices after grants. The 529 gift-tax figures are from the IRS 2025 annual
 * gift exclusion. This file is retained for prior-year comparisons only.
 *
 * Refresh procedure:
 * 1. College Board usually publishes in October. The current table is in
 *    college-2026.js; keep this file for prior-year comparisons.
 *    page and tests.
 * 2. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "college-prices-2025",
  label: "College published prices",
  year: 2025,
  basis: "2025–26 academic year",
  unit: "USD",
  source: "College Board Trends in College Pricing and Student Aid 2025",
  sourceUrl: "https://research.collegeboard.org/trends/college-pricing",
  reportUrl: "https://research.collegeboard.org/media/pdf/Trends-in-College-Pricing-and-Student-Aid-2025-final_1.pdf",
  extractUrl: "https://research.collegeboard.org/trends/college-pricing",
  released: "2025-11-06",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2026-11",
  method:
    "Enrollment-weighted average published tuition and fees plus average housing and food and other budget components. Sticker prices, not net price.",
};

export const COLLEGE_SECTORS = [
  {
    id: "public-two",
    label: "Public two-year, in-district",
    tuition: 4150,
    housing: 10850,
    other: 6320,
    total: 21320,
  },
  {
    id: "public-four-in",
    label: "Public four-year, in-state",
    tuition: 11950,
    housing: 13900,
    other: 5140,
    total: 30990,
  },
  {
    id: "public-four-out",
    label: "Public four-year, out-of-state",
    tuition: 31880,
    housing: 13900,
    other: 5140,
    total: 50920,
  },
  {
    id: "private-four",
    label: "Private nonprofit four-year",
    tuition: 45000,
    housing: 15920,
    other: 4550,
    total: 65470,
  },
];

export const COLLEGE_529_RULES = {
  annualGiftExclusion: 19000,
  fiveYearElection: 95000,
  qualifiedExpenses: [
    "tuition, fees, books, supplies and required equipment",
    "room and board for at least half-time students, up to the school's cost of attendance allowance",
    "computer and internet access used primarily by the beneficiary",
    "up to $10,000 per beneficiary per year for K–12 tuition (2025 rule)",
  ],
  nonQualifiedPenalty: 0.1,
};

export const data = { sectors: COLLEGE_SECTORS, rules: COLLEGE_529_RULES };

export default { meta, data };
