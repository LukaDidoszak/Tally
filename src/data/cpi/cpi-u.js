/**
 * Consumer Price Index for All Urban Consumers (CPI-U), U.S. city average.
 *
 * Series CUUR0000SA0, 1982-84 = 100, not seasonally adjusted. Annual averages
 * run through 2025; 2026 is a January–October year-to-date average because the
 * annual average is not published until January 2027. Monthly values for
 * 2024–2026 are included so the explorer can show recent price levels. October
 * 2025 is unavailable in the BLS series due to the 2025 lapse in
 * appropriations.
 *
 * Refresh procedure:
 * 1. In mid-January, BLS publishes the December CPI and the prior year's
 *    annual average. Add the completed year, update the provisional year.
 * 2. Create cpi-u-2027.js if the series is rebased; otherwise extend this file
 *    with a new meta.retrieved date.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "cpi-u-2026",
  label: "Consumer Price Index",
  year: 2026,
  basis: "1982–84 = 100",
  unit: "index",
  source: "BLS CPI-U, series CUUR0000SA0",
  sourceUrl: "https://data.bls.gov/timeseries/CUUR0000SA0",
  reportUrl: "https://www.bls.gov/news.release/cpi.nr0.htm",
  extractUrl: "https://download.bls.gov/pub/time.series/cu/cu.data.0.Current",
  released: "2026-11-13",
  retrieved: "2026-12-03",
  cadence: "monthly",
  nextExpected: "2026-12",
  method:
    "Annual averages through 2025 and a January–October 2026 year-to-date average. Monthly values are not seasonally adjusted; October 2025 is unavailable.",
};

export const ANNUAL_CPI = [
  { year: 1990, value: 130.658 },
  { year: 1991, value: 136.192 },
  { year: 1992, value: 140.317 },
  { year: 1993, value: 144.458 },
  { year: 1994, value: 148.225 },
  { year: 1995, value: 152.383 },
  { year: 1996, value: 156.85 },
  { year: 1997, value: 160.517 },
  { year: 1998, value: 163.008 },
  { year: 1999, value: 166.575 },
  { year: 2000, value: 172.2 },
  { year: 2001, value: 177.067 },
  { year: 2002, value: 179.875 },
  { year: 2003, value: 183.958 },
  { year: 2004, value: 188.883 },
  { year: 2005, value: 195.292 },
  { year: 2006, value: 201.592 },
  { year: 2007, value: 207.342 },
  { year: 2008, value: 215.303 },
  { year: 2009, value: 214.537 },
  { year: 2010, value: 218.056 },
  { year: 2011, value: 224.939 },
  { year: 2012, value: 229.594 },
  { year: 2013, value: 232.957 },
  { year: 2014, value: 236.736 },
  { year: 2015, value: 237.017 },
  { year: 2016, value: 240.007 },
  { year: 2017, value: 245.12 },
  { year: 2018, value: 251.107 },
  { year: 2019, value: 255.657 },
  { year: 2020, value: 258.811 },
  { year: 2021, value: 270.97 },
  { year: 2022, value: 292.655 },
  { year: 2023, value: 304.702 },
  { year: 2024, value: 313.689 },
  { year: 2025, value: 321.943 },
];

export const MONTHLY_CPI = {
  2024: [308.417, 310.326, 312.332, 313.548, 314.069, 314.175, 314.54, 314.796, 315.301, 315.664, 315.493, 315.605],
  2025: [317.671, 319.082, 319.799, 320.795, 321.465, 322.561, 323.048, 323.976, 324.8, null, 324.122, 324.054],
  2026: [325.252, 326.785, 330.213, 333.02, 335.123, 333.952, 333.918, 334.98, 336.94, 337.511, null, null],
};

export const PROVISIONAL_2026 = {
  months: 10,
  average: 332.769,
  note: "January–October 2026 average; the annual average is published in January 2027.",
};

export const data = { annual: ANNUAL_CPI, monthly: MONTHLY_CPI, provisional2026: PROVISIONAL_2026 };

export default { meta, data };
