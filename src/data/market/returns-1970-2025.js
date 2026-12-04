/**
 * Annual U.S. stock and bond returns for the historical backtest.
 *
 * Source: Aswath Damodaran, NYU Stern, "Historical Returns on Stocks, Bonds
 * and Bills: 1928-2024" (updated January 5, 2026). The page includes the 2025
 * row published in that update. S&P 500 returns include dividends; the bond
 * return is the 10-year U.S. Treasury bond return. Values are nominal annual
 * percentages, not decimals.
 *
 * Refresh procedure:
 * 1. Pull the updated annual table from the source URL.
 * 2. Add the new year without changing prior rows; update `retrieved`,
 *    `nextExpected` and the range in `basis` if the start changes.
 * 3. Run the historical-backtest test and the data-module tests.
 *
 * Licensing: a small derived table of public historical return figures, used
 * with attribution to the author and source. Do not redistribute the source
 * spreadsheet or imply endorsement.
 */
export const meta = {
  id: "market-returns-1970-2025",
  label: "U.S. stock and bond annual returns",
  year: 2025,
  basis: "Annual nominal total returns, 1970–2025",
  unit: "percent",
  source:
    "Aswath Damodaran, NYU Stern, Historical Returns on Stocks, Bonds and Bills: 1928–2024",
  sourceUrl:
    "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html",
  reportUrl:
    "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html",
  extractUrl: "https://www.stern.nyu.edu/~adamodar/pc/datasets/histretSP.xls",
  released: "2026-01-05",
  retrieved: "2026-12-04",
  cadence: "annual",
  nextExpected: "2027-01",
  method:
    "Annual S&P 500 total returns (including dividends) and 10-year U.S. Treasury bond returns, expressed as nominal percentages. The small derived table is bundled at build time; no runtime fetch.",
  notes:
    "The source page was updated January 5, 2026 and includes a 2025 row. Returns are historical observations, not a forecast or an investable index return after fees and taxes.",
};

export const RETURNS = [
  { year: 1970, stock: 3.56, bond: 16.75 },
  { year: 1971, stock: 14.22, bond: 9.79 },
  { year: 1972, stock: 18.76, bond: 2.82 },
  { year: 1973, stock: -14.31, bond: 3.66 },
  { year: 1974, stock: -25.9, bond: 1.99 },
  { year: 1975, stock: 37, bond: 3.61 },
  { year: 1976, stock: 23.83, bond: 15.98 },
  { year: 1977, stock: -6.98, bond: 1.29 },
  { year: 1978, stock: 6.51, bond: -0.78 },
  { year: 1979, stock: 18.52, bond: 0.67 },
  { year: 1980, stock: 31.74, bond: -2.99 },
  { year: 1981, stock: -4.7, bond: 8.2 },
  { year: 1982, stock: 20.42, bond: 32.81 },
  { year: 1983, stock: 22.34, bond: 3.2 },
  { year: 1984, stock: 6.15, bond: 13.73 },
  { year: 1985, stock: 31.24, bond: 25.71 },
  { year: 1986, stock: 18.49, bond: 24.28 },
  { year: 1987, stock: 5.81, bond: -4.96 },
  { year: 1988, stock: 16.54, bond: 8.22 },
  { year: 1989, stock: 31.48, bond: 17.69 },
  { year: 1990, stock: -3.06, bond: 6.24 },
  { year: 1991, stock: 30.23, bond: 15 },
  { year: 1992, stock: 7.49, bond: 9.36 },
  { year: 1993, stock: 9.97, bond: 14.21 },
  { year: 1994, stock: 1.33, bond: -8.04 },
  { year: 1995, stock: 37.2, bond: 23.48 },
  { year: 1996, stock: 22.68, bond: 1.43 },
  { year: 1997, stock: 33.1, bond: 9.94 },
  { year: 1998, stock: 28.34, bond: 14.92 },
  { year: 1999, stock: 20.89, bond: -8.25 },
  { year: 2000, stock: -9.03, bond: 16.66 },
  { year: 2001, stock: -11.85, bond: 5.57 },
  { year: 2002, stock: -21.97, bond: 15.12 },
  { year: 2003, stock: 28.36, bond: 0.38 },
  { year: 2004, stock: 10.74, bond: 4.49 },
  { year: 2005, stock: 4.83, bond: 2.87 },
  { year: 2006, stock: 15.61, bond: 1.96 },
  { year: 2007, stock: 5.48, bond: 10.21 },
  { year: 2008, stock: -36.55, bond: 20.1 },
  { year: 2009, stock: 25.94, bond: -11.12 },
  { year: 2010, stock: 14.82, bond: 8.46 },
  { year: 2011, stock: 2.1, bond: 16.04 },
  { year: 2012, stock: 15.89, bond: 2.97 },
  { year: 2013, stock: 32.15, bond: -9.1 },
  { year: 2014, stock: 13.52, bond: 10.75 },
  { year: 2015, stock: 1.38, bond: 1.28 },
  { year: 2016, stock: 11.77, bond: 0.69 },
  { year: 2017, stock: 21.61, bond: 2.8 },
  { year: 2018, stock: -4.23, bond: -0.02 },
  { year: 2019, stock: 31.21, bond: 9.64 },
  { year: 2020, stock: 18.02, bond: 11.33 },
  { year: 2021, stock: 28.47, bond: -4.42 },
  { year: 2022, stock: -18.04, bond: -17.83 },
  { year: 2023, stock: 26.06, bond: 3.88 },
  { year: 2024, stock: 24.88, bond: -1.64 },
  { year: 2025, stock: 17.78, bond: 7.8 },
];

export const data = { returns: RETURNS };

export default { meta, data };
