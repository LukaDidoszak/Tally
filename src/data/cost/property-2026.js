/**
 * State effective property-tax rates and average closing costs.
 *
 * Property-tax rates are Tax Foundation's 2024 effective rates on
 * owner-occupied housing, calculated from Census ACS data and published in
 * March 2026. Closing costs are LodeStar's 2025 state averages as reported by
 * The Mortgage Reports in November 2026; they exclude lender fees and
 * commissions. Both are state averages, not parcel-level quotes.
 *
 * Refresh procedure:
 * 1. In March, Tax Foundation publishes the next property-tax table; in
 *    November, LodeStar/Bankrate publish the next closing-cost table.
 * 2. Create property-2027.js with the new rates and costs, update the import
 *    in the property-tax page and its tests.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "property-closing-2026",
  label: "Property tax and closing costs",
  year: 2026,
  basis: "2024 property tax rates; 2025 closing costs",
  unit: "USD / percent",
  source: "Tax Foundation 2026 property-tax table; LodeStar 2025 closing-cost report",
  sourceUrl: "https://taxfoundation.org/data/all/state/property-taxes-by-state-county",
  reportUrl: "https://themortgagereports.com/137639/closing-costs-by-state",
  extractUrl: "https://www.lodestarss.com/2026/04/27/data-reports-2025-purchase-mortgage-closing-cost-data-report/",
  released: "2026-03-16",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2027-03",
  method:
    "Effective property tax = median property taxes paid / median owner-occupied home value (Census ACS 2024). Closing costs are state averages excluding lender fees and commissions. Local rates and transfer taxes vary.",
};

export const PROPERTY_STATES = [
  { code: "AL", name: "Alabama", rate: 0.0037, closing: 2867, closingPct: 0.009, avgSalePrice: 319589 },
  { code: "AK", name: "Alaska", rate: 0.0094, closing: 2946, closingPct: 0.0072, avgSalePrice: 406786 },
  { code: "AZ", name: "Arizona", rate: 0.0048, closing: 3507, closingPct: 0.0073, avgSalePrice: 480399 },
  { code: "AR", name: "Arkansas", rate: 0.0056, closing: 2666, closingPct: 0.0087, avgSalePrice: 305565 },
  { code: "CA", name: "California", rate: 0.007, closing: 5577, closingPct: 0.0075, avgSalePrice: 747854 },
  { code: "CO", name: "Colorado", rate: 0.005, closing: 2737, closingPct: 0.005, avgSalePrice: 546627 },
  { code: "CT", name: "Connecticut", rate: 0.0154, closing: 4222, closingPct: 0.0087, avgSalePrice: 487089 },
  { code: "DE", name: "Delaware", rate: 0.0054, closing: 12707, closingPct: 0.0306, avgSalePrice: 415814 },
  { code: "DC", name: "District of Columbia", rate: 0.006, closing: 13836, closingPct: 0.0224, avgSalePrice: 616476 },
  { code: "FL", name: "Florida", rate: 0.0078, closing: 8128, closingPct: 0.0176, avgSalePrice: 462390 },
  { code: "GA", name: "Georgia", rate: 0.0079, closing: 4944, closingPct: 0.0125, avgSalePrice: 395899 },
  { code: "HI", name: "Hawaii", rate: 0.0029, closing: 5977, closingPct: 0.0065, avgSalePrice: 913449 },
  { code: "ID", name: "Idaho", rate: 0.005, closing: 3351, closingPct: 0.0064, avgSalePrice: 524073 },
  { code: "IL", name: "Illinois", rate: 0.0188, closing: 4974, closingPct: 0.0141, avgSalePrice: 353221 },
  { code: "IN", name: "Indiana", rate: 0.0076, closing: 1980, closingPct: 0.0069, avgSalePrice: 287866 },
  { code: "IA", name: "Iowa", rate: 0.0133, closing: 1541, closingPct: 0.0056, avgSalePrice: 276382 },
  { code: "KS", name: "Kansas", rate: 0.0121, closing: 2435, closingPct: 0.0081, avgSalePrice: 301116 },
  { code: "KY", name: "Kentucky", rate: 0.0074, closing: 2608, closingPct: 0.009, avgSalePrice: 288452 },
  { code: "LA", name: "Louisiana", rate: 0.0055, closing: 3492, closingPct: 0.0117, avgSalePrice: 298903 },
  { code: "ME", name: "Maine", rate: 0.0098, closing: 3662, closingPct: 0.0086, avgSalePrice: 424302 },
  { code: "MD", name: "Maryland", rate: 0.0092, closing: 9486, closingPct: 0.0202, avgSalePrice: 469782 },
  { code: "MA", name: "Massachusetts", rate: 0.01, closing: 4759, closingPct: 0.0078, avgSalePrice: 612580 },
  { code: "MI", name: "Michigan", rate: 0.0119, closing: 3907, closingPct: 0.0109, avgSalePrice: 359012 },
  { code: "MN", name: "Minnesota", rate: 0.01, closing: 3282, closingPct: 0.0083, avgSalePrice: 395314 },
  { code: "MS", name: "Mississippi", rate: 0.0058, closing: 2366, closingPct: 0.0096, avgSalePrice: 246219 },
  { code: "MO", name: "Missouri", rate: 0.0089, closing: 1748, closingPct: 0.0058, avgSalePrice: 301167 },
  { code: "MT", name: "Montana", rate: 0.0061, closing: 3173, closingPct: 0.0067, avgSalePrice: 470721 },
  { code: "NE", name: "Nebraska", rate: 0.0144, closing: 2299, closingPct: 0.0071, avgSalePrice: 325800 },
  { code: "NV", name: "Nevada", rate: 0.005, closing: 4159, closingPct: 0.0081, avgSalePrice: 511891 },
  { code: "NH", name: "New Hampshire", rate: 0.015, closing: 6445, closingPct: 0.0129, avgSalePrice: 501296 },
  { code: "NJ", name: "New Jersey", rate: 0.0188, closing: 5382, closingPct: 0.0087, avgSalePrice: 615580 },
  { code: "NM", name: "New Mexico", rate: 0.0063, closing: 2980, closingPct: 0.0082, avgSalePrice: 363174 },
  { code: "NY", name: "New York", rate: 0.013, closing: 12418, closingPct: 0.0232, avgSalePrice: 534697 },
  { code: "NC", name: "North Carolina", rate: 0.0066, closing: 2462, closingPct: 0.0058, avgSalePrice: 422364 },
  { code: "ND", name: "North Dakota", rate: 0.0092, closing: 2228, closingPct: 0.0068, avgSalePrice: 327746 },
  { code: "OH", name: "Ohio", rate: 0.0136, closing: 3187, closingPct: 0.0106, avgSalePrice: 301017 },
  { code: "OK", name: "Oklahoma", rate: 0.0079, closing: 2979, closingPct: 0.0109, avgSalePrice: 274110 },
  { code: "OR", name: "Oregon", rate: 0.0081, closing: 3398, closingPct: 0.0066, avgSalePrice: 517921 },
  { code: "PA", name: "Pennsylvania", rate: 0.0126, closing: 8366, closingPct: 0.0233, avgSalePrice: 359521 },
  { code: "RI", name: "Rhode Island", rate: 0.0112, closing: 3719, closingPct: 0.0067, avgSalePrice: 551287 },
  { code: "SC", name: "South Carolina", rate: 0.0049, closing: 2753, closingPct: 0.0068, avgSalePrice: 403313 },
  { code: "SD", name: "South Dakota", rate: 0.01, closing: 1386, closingPct: 0.0039, avgSalePrice: 354327 },
  { code: "TN", name: "Tennessee", rate: 0.0052, closing: 5184, closingPct: 0.012, avgSalePrice: 433721 },
  { code: "TX", name: "Texas", rate: 0.014, closing: 3754, closingPct: 0.0093, avgSalePrice: 402804 },
  { code: "UT", name: "Utah", rate: 0.0048, closing: 4143, closingPct: 0.0072, avgSalePrice: 578787 },
  { code: "VT", name: "Vermont", rate: 0.0151, closing: 9164, closingPct: 0.0234, avgSalePrice: 390822 },
  { code: "VA", name: "Virginia", rate: 0.0078, closing: 7294, closingPct: 0.0139, avgSalePrice: 523332 },
  { code: "WA", name: "Washington", rate: 0.0075, closing: 5261, closingPct: 0.0086, avgSalePrice: 609890 },
  { code: "WV", name: "West Virginia", rate: 0.0051, closing: 3238, closingPct: 0.0116, avgSalePrice: 278279 },
  { code: "WI", name: "Wisconsin", rate: 0.0132, closing: 2789, closingPct: 0.0078, avgSalePrice: 357202 },
  { code: "WY", name: "Wyoming", rate: 0.0053, closing: 3046, closingPct: 0.0065, avgSalePrice: 469306 },
];

export const data = { states: PROPERTY_STATES };

export default { meta, data };
