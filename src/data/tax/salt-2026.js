/**
 * State and local tax (SALT) deduction limitation for 2026.
 *
 * The cap is $40,400 for most filers and $20,200 for married filing
 * separately. Above $505,000 of MAGI ($252,500 MFS), the cap falls by 30% of
 * the excess but never below $10,000 ($5,000 MFS). The 2026 figures come from
 * the IRS correction to the 2026 Form 1040-ES and Publication 505.
 *
 * Refresh: tax years 2027-2029 increase the cap and threshold by 1% per year;
 * create salt-2027.js rather than editing this file in place.
 */
export const meta = {
  id: "salt-deduction-2026",
  label: "State and local tax deduction limitation",
  year: 2026,
  basis: "2026 tax year",
  unit: "USD",
  source: "IRS Publication 505 (2026) and the 2026 Form 1040-ES correction",
  sourceUrl: "https://www.irs.gov/publications/p505",
  reportUrl:
    "https://www.irs.gov/forms-pubs/correction-to-state-and-local-income-tax-deduction-amount-in-the-2026-form-1040-es",
  extractUrl:
    "https://www.irs.gov/forms-pubs/correction-to-state-and-local-income-tax-deduction-amount-in-the-2026-form-1040-es",
  released: "2026-03-16",
  retrieved: "2026-12-04",
  cadence: "annual",
  nextExpected: "2027-01",
  method:
    "The overall SALT limitation is reduced by 30% of MAGI above the threshold and floors at $10,000 ($5,000 MFS). The deduction is the lesser of taxes paid and the applicable limitation.",
};

export const SALT_2026 = {
  cap: {
    single: 40400,
    married: 40400,
    hoh: 40400,
    mfs: 20200,
  },
  threshold: {
    single: 505000,
    married: 505000,
    hoh: 505000,
    mfs: 252500,
  },
  reductionRate: 0.3,
  floor: {
    single: 10000,
    married: 10000,
    hoh: 10000,
    mfs: 5000,
  },
};

export const data = { salt: SALT_2026 };

export default { meta, data };
