/**
 * Federal estate and gift tax parameters for 2026.
 *
 * The basic exclusion amount rose to $15,000,000 under P.L. 119-21 (OBBBA).
 * The annual gift exclusion is $19,000; a 529 or other gift can use five years
 * of exclusions at once ($95,000). The top estate and gift rate is 40%.
 *
 * Refresh procedure:
 * 1. Check the IRS "What's new — Estate and gift tax" page each January.
 *    Create estate-2027.js if the exclusion or annual amount changes.
 * 2. Update the import in the estate-tax page and its tests.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "estate-gift-2026",
  label: "Estate and gift tax",
  year: 2026,
  basis: "2026 tax year",
  unit: "USD",
  source: "IRS estate and gift tax guidance; P.L. 119-21",
  sourceUrl: "https://www.irs.gov/businesses/small-businesses-self-employed/whats-new-estate-and-gift-tax",
  reportUrl: "https://www.irs.gov/businesses/small-businesses-self-employed/estate-tax",
  extractUrl: "https://www.irs.gov/pub/irs-pdf/p559.pdf",
  released: "2026-01-01",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2027-01",
  method:
    "Basic exclusion amount, annual gift exclusion, five-year 529 election and 40% top rate. State estate or inheritance taxes are not included.",
};

export const ESTATE_2026 = {
  exemption: 15000000,
  annualExclusion: 19000,
  fiveYearElection: 95000,
  topRate: 0.4,
  portability: true,
};

export const data = { estate: ESTATE_2026 };

export default { meta, data };
