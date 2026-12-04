/**
 * State wage income tax schedules for the 2026 tax year.
 *
 * Bracket thresholds and standard deductions are the latest published
 * single-filer schedules. Married thresholds are doubled unless the state
 * publishes a joint schedule (marriedBrackets) or applies the same schedule to
 * every filer (marriedSame). Local city and county taxes, credits and
 * subtractions are not included.
 *
 * Refresh procedure:
 * 1. Check each state revenue department's 2027 schedule and the Federation of
 *    Tax Administrators roundup. Update only the states that changed.
 * 2. Create state-2027.js; keep this file immutable. Set meta.year and
 *    meta.released, then update the import in src/lib/state-tax.js.
 * 3. Run `bun test tests/` and `bun run build`.
 */
export const meta = {
  id: "state-income-tax-2026",
  label: "State income tax schedules",
  year: 2026,
  basis: "2026 tax year",
  unit: "USD",
  source: "State revenue departments; Federation of Tax Administrators",
  sourceUrl: "https://www.taxadmin.org/state-tax-rates",
  reportUrl: "https://www.taxadmin.org/state-tax-rates",
  extractUrl: "https://www.taxadmin.org/state-tax-rates",
  released: "2026-01-01",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2027-01",
  method:
    "Latest published single-filer schedules. Married thresholds doubled unless a joint schedule is published; standard deductions as published by each state.",
};

export const STATES = [
  {
    code: "AL",
    name: "Alabama",
    std: 3000,
    stdMarried: 8500,
    stdHoh: 4700,
    brackets: [
      [500, 0.02],
      [3000, 0.04],
      [Infinity, 0.05],
    ],
  },
  { code: "AK", name: "Alaska", brackets: [] },
  { code: "AZ", name: "Arizona", std: 15000, brackets: [[Infinity, 0.025]] },
  {
    code: "AR",
    name: "Arkansas",
    std: 2410,
    brackets: [
      [4500, 0.02],
      [Infinity, 0.039],
    ],
  },
  {
    code: "CA",
    name: "California",
    std: 5540,
    brackets: [
      [10412, 0.01],
      [24684, 0.02],
      [38959, 0.04],
      [54081, 0.06],
      [68350, 0.08],
      [349137, 0.093],
      [418961, 0.103],
      [698271, 0.113],
      [Infinity, 0.123],
    ],
  },
  { code: "CO", name: "Colorado", std: 15000, brackets: [[Infinity, 0.044]] },
  {
    code: "CT",
    name: "Connecticut",
    std: 15000,
    brackets: [
      [10000, 0.02],
      [50000, 0.045],
      [100000, 0.055],
      [200000, 0.06],
      [250000, 0.065],
      [500000, 0.069],
      [Infinity, 0.0699],
    ],
  },
  {
    code: "DE",
    name: "Delaware",
    std: 3250,
    brackets: [
      [2000, 0],
      [5000, 0.022],
      [10000, 0.039],
      [20000, 0.048],
      [25000, 0.052],
      [60000, 0.0555],
      [Infinity, 0.066],
    ],
  },
  {
    code: "DC",
    name: "District of Columbia",
    std: 12950,
    brackets: [
      [10000, 0.04],
      [40000, 0.06],
      [60000, 0.065],
      [250000, 0.085],
      [500000, 0.0925],
      [Infinity, 0.1075],
    ],
  },
  { code: "FL", name: "Florida", brackets: [] },
  { code: "GA", name: "Georgia", std: 6000, brackets: [[Infinity, 0.0519]] },
  {
    code: "HI",
    name: "Hawaii",
    std: 2200,
    brackets: [
      [2400, 0.014],
      [4800, 0.032],
      [9600, 0.055],
      [14400, 0.064],
      [19200, 0.068],
      [24000, 0.072],
      [36000, 0.076],
      [48000, 0.079],
      [150000, 0.0825],
      [175000, 0.09],
      [Infinity, 0.11],
    ],
  },
  { code: "ID", name: "Idaho", std: 15000, brackets: [[Infinity, 0.053]] },
  { code: "IL", name: "Illinois", std: 0, brackets: [[Infinity, 0.0495]] },
  { code: "IN", name: "Indiana", std: 0, brackets: [[Infinity, 0.03]] },
  { code: "IA", name: "Iowa", std: 0, brackets: [[Infinity, 0.038]] },
  {
    code: "KS",
    name: "Kansas",
    std: 3500,
    stdMarried: 8000,
    brackets: [
      [23000, 0.031],
      [Infinity, 0.052],
    ],
  },
  { code: "KY", name: "Kentucky", std: 3160, brackets: [[Infinity, 0.04]] },
  { code: "LA", name: "Louisiana", std: 12500, brackets: [[Infinity, 0.03]] },
  {
    code: "ME",
    name: "Maine",
    std: 15000,
    brackets: [
      [26050, 0.058],
      [61600, 0.0675],
      [Infinity, 0.0715],
    ],
  },
  {
    code: "MD",
    name: "Maryland",
    std: 2550,
    brackets: [
      [1000, 0.02],
      [2000, 0.03],
      [3000, 0.04],
      [100000, 0.0475],
      [125000, 0.05],
      [150000, 0.0525],
      [250000, 0.055],
      [Infinity, 0.0575],
    ],
  },
  { code: "MA", name: "Massachusetts", std: 4400, brackets: [[Infinity, 0.05]] },
  { code: "MI", name: "Michigan", std: 0, brackets: [[Infinity, 0.0425]] },
  {
    code: "MN",
    name: "Minnesota",
    std: 14575,
    brackets: [
      [31690, 0.0535],
      [104090, 0.068],
      [193240, 0.0785],
      [Infinity, 0.0985],
    ],
    marriedBrackets: [
      [46330, 0.0535],
      [184040, 0.068],
      [307880, 0.0785],
      [Infinity, 0.0985],
    ],
  },
  {
    code: "MS",
    name: "Mississippi",
    marriedSame: true,
    brackets: [
      [10000, 0],
      [Infinity, 0.044],
    ],
  },
  {
    code: "MO",
    name: "Missouri",
    std: 15000,
    brackets: [
      [1300, 0.015],
      [3000, 0.02],
      [6000, 0.025],
      [9000, 0.03],
      [12000, 0.035],
      [15000, 0.04],
      [18000, 0.045],
      [Infinity, 0.047],
    ],
  },
  {
    code: "MT",
    name: "Montana",
    std: 15000,
    brackets: [
      [20500, 0.047],
      [Infinity, 0.0565],
    ],
  },
  {
    code: "NE",
    name: "Nebraska",
    std: 7900,
    brackets: [
      [3700, 0.0246],
      [22170, 0.0351],
      [35730, 0.0501],
      [Infinity, 0.052],
    ],
  },
  { code: "NV", name: "Nevada", brackets: [] },
  { code: "NH", name: "New Hampshire", brackets: [] },
  {
    code: "NJ",
    name: "New Jersey",
    std: 0,
    brackets: [
      [20000, 0.014],
      [35000, 0.0175],
      [40000, 0.035],
      [75000, 0.05525],
      [500000, 0.0637],
      [1000000, 0.0897],
      [Infinity, 0.1075],
    ],
  },
  {
    code: "NM",
    name: "New Mexico",
    std: 15000,
    brackets: [
      [5500, 0.017],
      [11000, 0.032],
      [16000, 0.047],
      [210000, 0.049],
      [Infinity, 0.059],
    ],
    marriedBrackets: [
      [8000, 0.017],
      [16000, 0.032],
      [24000, 0.047],
      [315000, 0.049],
      [Infinity, 0.059],
    ],
  },
  {
    code: "NY",
    name: "New York",
    std: 8000,
    stdMarried: 16050,
    brackets: [
      [8500, 0.04],
      [11700, 0.045],
      [13900, 0.0525],
      [80650, 0.0585],
      [215400, 0.0625],
      [1077550, 0.0685],
      [5000000, 0.0965],
      [Infinity, 0.109],
    ],
  },
  { code: "NC", name: "North Carolina", std: 15000, brackets: [[Infinity, 0.0425]] },
  { code: "ND", name: "North Dakota", std: 15000, brackets: [[Infinity, 0.0195]] },
  {
    code: "OH",
    name: "Ohio",
    marriedSame: true,
    brackets: [
      [26050, 0],
      [100000, 0.0275],
      [Infinity, 0.035],
    ],
  },
  {
    code: "OK",
    name: "Oklahoma",
    std: 6350,
    brackets: [
      [1000, 0.0025],
      [2500, 0.0075],
      [3750, 0.0175],
      [4900, 0.0275],
      [7200, 0.0375],
      [Infinity, 0.0475],
    ],
  },
  {
    code: "OR",
    name: "Oregon",
    std: 2745,
    brackets: [
      [4300, 0.0475],
      [10750, 0.0675],
      [125000, 0.0875],
      [Infinity, 0.099],
    ],
  },
  { code: "PA", name: "Pennsylvania", std: 0, brackets: [[Infinity, 0.0307]] },
  {
    code: "RI",
    name: "Rhode Island",
    std: 10400,
    brackets: [
      [79900, 0.0375],
      [181650, 0.0475],
      [Infinity, 0.0599],
    ],
  },
  {
    code: "SC",
    name: "South Carolina",
    marriedSame: true,
    std: 15000,
    brackets: [
      [3460, 0],
      [17330, 0.03],
      [34660, 0.0625],
      [Infinity, 0.065],
    ],
  },
  { code: "SD", name: "South Dakota", brackets: [] },
  { code: "TN", name: "Tennessee", brackets: [] },
  { code: "TX", name: "Texas", brackets: [] },
  { code: "UT", name: "Utah", std: 0, brackets: [[Infinity, 0.0455]] },
  {
    code: "VT",
    name: "Vermont",
    std: 7650,
    brackets: [
      [47900, 0.0335],
      [116000, 0.066],
      [Infinity, 0.0875],
    ],
  },
  {
    code: "VA",
    name: "Virginia",
    marriedSame: true,
    std: 8500,
    brackets: [
      [3000, 0.02],
      [5000, 0.03],
      [17000, 0.05],
      [Infinity, 0.0575],
    ],
  },
  { code: "WA", name: "Washington", brackets: [] },
  {
    code: "WV",
    name: "West Virginia",
    std: 0,
    brackets: [
      [10000, 0.0236],
      [25000, 0.0315],
      [40000, 0.0354],
      [60000, 0.0472],
      [Infinity, 0.0512],
    ],
  },
  {
    code: "WI",
    name: "Wisconsin",
    std: 13560,
    brackets: [
      [14680, 0.035],
      [29370, 0.044],
      [323290, 0.053],
      [Infinity, 0.0765],
    ],
  },
  { code: "WY", name: "Wyoming", brackets: [] },
];

export const data = { states: STATES };

export default { meta, data };
