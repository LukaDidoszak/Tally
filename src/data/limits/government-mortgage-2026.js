/**
 * Editable default fee presets for the government-mortgage calculator.
 *
 * These are planning illustrations, not quotes or eligibility decisions.
 * Program rules, loan limits and premiums change; the page lets the reader
 * replace every preset with a current Loan Estimate figure. Keeping the
 * defaults in a dated module makes the version visible and gives the next
 * program year a clean migration point.
 */
export const meta = {
  id: "government-mortgage-2026",
  label: "FHA, VA, USDA and HECM fee presets",
  year: 2026,
  basis: "2026 program-year planning defaults",
  unit: "percent",
  source: "HUD, VA, USDA and HUD HECM program guidance",
  sourceUrl: "https://www.hud.gov/program_offices/housing/sfh/handbook_4000-1",
  reportUrl: "https://www.va.gov/housing-assistance/home-loans/funding-fee-and-closing-costs/",
  extractUrl: "https://www.rd.usda.gov/programs-services/single-family-housing-programs/single-family-housing-guaranteed-loan-program",
  released: "2026-01-01",
  retrieved: "2026-12-04",
  cadence: "annual",
  nextExpected: "2027-01",
  method:
    "Editable default upfront and annual fee percentages for FHA, VA, USDA and HECM-style reverse mortgages. The defaults are planning illustrations, not lender quotes; verify current program rules before relying on them.",
};

export const GOVERNMENT_MORTGAGE_2026 = {
  fha: {
    label: "FHA",
    downPct: 3.5,
    upfrontPct: 1.75,
    annualPct: 0.55,
    note: "FHA loans allow 3.5% down with mortgage insurance. The upfront premium is usually financed; annual MIP depends on term and loan-to-value.",
  },
  va: {
    label: "VA",
    downPct: 0,
    upfrontPct: 2.15,
    annualPct: 0,
    note: "VA loans often allow 0% down for eligible veterans, but the funding fee varies by first/subsequent use, down payment and disability status.",
  },
  usda: {
    label: "USDA",
    downPct: 0,
    upfrontPct: 1,
    annualPct: 0.35,
    note: "USDA guaranteed loans are for eligible rural properties and buyers. The upfront guarantee fee is usually financed and an annual fee applies.",
  },
  reverse: {
    label: "Reverse",
    downPct: 0,
    upfrontPct: 2,
    annualPct: 0.5,
    note: "A reverse mortgage is a loan against home equity for eligible homeowners 62+, not a monthly mortgage payment. The balance grows and reduces remaining equity.",
  },
};

export const data = GOVERNMENT_MORTGAGE_2026;

export default { meta, data };
