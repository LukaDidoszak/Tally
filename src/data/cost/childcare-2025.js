/**
 * Average annual price of full-time, center-based child care, 2025 price year.
 *
 * National figures and the state infant/4-year-old prices are Child Care
 * Aware of America's Child Care in America: 2025 Price & Supply report,
 * Table 1. The report covers 47 states; Colorado, New Mexico, South Carolina
 * and the District of Columbia did not report price data and are not included.
 * The national average is $13,184 across settings; the unweighted average of
 * the 47 state infant center prices is about $15,629. These are averages, not
 * quotes, and local prices vary by provider, quality and age.
 *
 * Refresh procedure:
 * 1. Child Care Aware publishes Price & Supply each spring. Create
 *    childcare-2026.js with the new state table and national averages.
 * 2. Update the import in the childcare page and its tests.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "childcare-2025",
  label: "Child care prices",
  year: 2025,
  basis: "2025 annual prices",
  unit: "USD",
  source: "Child Care Aware of America, Child Care in America: 2025 Price & Supply, Table 1",
  sourceUrl: "https://info.childcareaware.org/price-and-supply-2025",
  reportUrl: "https://info.childcareaware.org/child-care-affordability-analysis-2025",
  extractUrl: "https://flo.uri.sh/visualisation/28687963/embed",
  released: "2026-05-13",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2027-05",
  method:
    "Average annual full-time center-based prices by state. National average blends center and family child care across 47 reporting states; state infant and 4-year-old values are 2025 price-year averages and are not quotes. Colorado, New Mexico, South Carolina and DC did not report.",
};

export const CHILDCARE_STATES = [
  { code: "AL", name: "Alabama", infant: 8859, preschool: 8219 },
  { code: "AK", name: "Alaska", infant: 12425, preschool: 10143 },
  { code: "AZ", name: "Arizona", infant: 16384, preschool: 11987 },
  { code: "AR", name: "Arkansas", infant: 9727, preschool: 8530 },
  { code: "CA", name: "California", infant: 23071, preschool: 13689 },
  { code: "CT", name: "Connecticut", infant: 18616, preschool: 15496 },
  { code: "DE", name: "Delaware", infant: 17252, preschool: 13584 },
  { code: "FL", name: "Florida", infant: 14230, preschool: 10052 },
  { code: "GA", name: "Georgia", infant: 11066, preschool: 9574 },
  { code: "HI", name: "Hawaii", infant: 25096, preschool: 14868 },
  { code: "ID", name: "Idaho", infant: 10887, preschool: 9443 },
  { code: "IL", name: "Illinois", infant: 19601, preschool: 14739 },
  { code: "IN", name: "Indiana", infant: 17461, preschool: 12854 },
  { code: "IA", name: "Iowa", infant: 13253, preschool: 10438 },
  { code: "KS", name: "Kansas", infant: 12741, preschool: 10692 },
  { code: "KY", name: "Kentucky", infant: 13075, preschool: 10993 },
  { code: "LA", name: "Louisiana", infant: 11133, preschool: 9418 },
  { code: "ME", name: "Maine", infant: 16144, preschool: 14516 },
  { code: "MD", name: "Maryland", infant: 20124, preschool: 14612 },
  { code: "MA", name: "Massachusetts", infant: 27067, preschool: 21364 },
  { code: "MI", name: "Michigan", infant: 14064, preschool: 13342 },
  { code: "MN", name: "Minnesota", infant: 20592, preschool: 15912 },
  { code: "MS", name: "Mississippi", infant: 6492, preschool: 6240 },
  { code: "MO", name: "Missouri", infant: 15080, preschool: 11440 },
  { code: "MT", name: "Montana", infant: 15476, preschool: 14676 },
  { code: "NE", name: "Nebraska", infant: 15080, preschool: 12480 },
  { code: "NV", name: "Nevada", infant: 15633, preschool: 13219 },
  { code: "NH", name: "New Hampshire", infant: 16462, preschool: 13385 },
  { code: "NJ", name: "New Jersey", infant: 17977, preschool: 14551 },
  { code: "NY", name: "New York", infant: 20978, preschool: 17800 },
  { code: "NC", name: "North Carolina", infant: 13916, preschool: 11530 },
  { code: "ND", name: "North Dakota", infant: 12281, preschool: 10855 },
  { code: "OH", name: "Ohio", infant: 13936, preschool: 10552 },
  { code: "OK", name: "Oklahoma", infant: 11012, preschool: 8425 },
  { code: "OR", name: "Oregon", infant: 21774, preschool: 15284 },
  { code: "PA", name: "Pennsylvania", infant: 15302, preschool: 13114 },
  { code: "RI", name: "Rhode Island", infant: 18972, preschool: 16639 },
  { code: "SD", name: "South Dakota", infant: 8859, preschool: 8282 },
  { code: "TN", name: "Tennessee", infant: 13926, preschool: 11565 },
  { code: "TX", name: "Texas", infant: 10894, preschool: 9863 },
  { code: "UT", name: "Utah", infant: 14533, preschool: 10136 },
  { code: "VT", name: "Vermont", infant: 21670, preschool: 17759 },
  { code: "VA", name: "Virginia", infant: 17264, preschool: 14404 },
  { code: "WA", name: "Washington", infant: 23136, preschool: 17760 },
  { code: "WV", name: "West Virginia", infant: 9339, preschool: 8272 },
  { code: "WI", name: "Wisconsin", infant: 18604, preschool: 15636 },
  { code: "WY", name: "Wyoming", infant: 13120, preschool: 11525 },
];

export const NATIONAL_CHILDCARE = {
  averageAnnual: 13184,
  infantCenterAverage: 15629,
};

export const data = { states: CHILDCARE_STATES, national: NATIONAL_CHILDCARE };
export default { meta, data };
