/**
 * IRS standard mileage rates for 2026.
 *
 * The rates changed at mid-year. From January 1 through June 30 the business
 * rate is 72.5 cents and medical and moving are 20.5 cents. From July 1
 * through December 31 the business rate is 76 cents and medical and moving
 * are 23.5 cents. The charitable rate is statutory at 14 cents all year.
 *
 * Sources: IRS Notice 2026-10 (initial 2026 rates) and Announcement 2026-11
 * (mid-year increase effective July 1, 2026).
 *
 * Refresh procedure:
 * 1. The IRS usually announces the next year's business rate in December and
 *    may change it mid-year. Create mileage-2027.js rather than editing this
 *    file once the year turns.
 * 2. Update the import in src/data/index.js and the business-deductions page.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "standard-mileage-2026",
  label: "IRS standard mileage rates",
  year: 2026,
  basis: "2026 tax year",
  unit: "cents per mile",
  source: "IRS Notice 2026-10 and Announcement 2026-11",
  sourceUrl: "https://www.irs.gov/tax-professionals/standard-mileage-rates",
  reportUrl: "https://www.irs.gov/pub/irs-drop/n-26-10.pdf",
  extractUrl: "https://www.irs.gov/irb/2026-29_irb",
  released: "2025-12-29",
  retrieved: "2026-12-04",
  cadence: "annual, with a possible mid-year rate change",
  nextExpected: "2026-12",
  method:
    "Business mileage is deductible at 72.5 cents for miles driven January–June 2026 and 76 cents for July–December 2026. Medical and military moving mileage are 20.5 cents for January–June and 23.5 cents for July–December. Charitable mileage is 14 cents.",
};

export const MILEAGE_2026 = {
  business: { firstHalf: 72.5, secondHalf: 76 },
  medical: { firstHalf: 20.5, secondHalf: 23.5 },
  moving: { firstHalf: 20.5, secondHalf: 23.5 },
  charitable: 14,
};

export const data = { rates: MILEAGE_2026 };

export default { meta, data };
