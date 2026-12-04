# Wave 2 data, sources and annual refresh

This document records the Wave 2 source and licensing decisions (step 0c) and
the annual refresh runbook (step 14). It covers the twelve calculators added
after the original 59: Social Security, Social Security taxation and IRMAA,
capital gains, bonus withholding, tax credits, HSA/FSA, estate and gift tax,
property tax and closing costs, the CPI explorer, childcare, college cost and
gas vs. EV.

The app remains static. Every value is checked into `src/data/`, no page fetches
a source at runtime, and no API key is required.

## Wave 2 delivery map

| Step | Work | Where it lives |
| --- | --- | --- |
| 0a | Move federal, IRS-limit, RMD, state and city data into versioned modules | `src/data/tax/`, `src/data/limits/`, `src/data/cost/` |
| 0b | Add `{ meta, data }` provenance to every reference module | `src/data/index.js`, each module's `meta` |
| 0c | Record source and licensing decisions | this document |
| 1 | Social Security benefit and claiming | `src/pages/social-security.js` |
| 2 | Social Security taxation and IRMAA | `src/pages/social-security-tax.js` |
| 3 | Capital gains and NIIT | `src/pages/capital-gains.js` |
| 4 | Bonus withholding | `src/pages/bonus-tax.js` |
| 5 | Child Tax Credit, EITC and Saver's Credit | `src/pages/tax-credits.js` |
| 6 | HSA and FSA limits and tax savings | `src/pages/hsa-fsa.js` |
| 7 | Estate and gift tax | `src/pages/estate-tax.js` |
| 8 | Property tax and closing costs | `src/pages/property-tax.js` |
| 9 | CPI explorer | `src/pages/cpi-explorer.js` |
| 10 | Child care costs | `src/pages/childcare.js` |
| 11 | College cost and 529 rules | `src/pages/college-cost.js` |
| 12 | Gas vs. EV fuel cost | `src/pages/fuel-ev.js` |
| 13 | Cost-of-living review and caveat | `src/pages/cost-of-living.js` |
| 14 | Annual refresh runbook and definition of done | this document |

## Data inventory

| Module | Vintage / basis | Source | Cadence | Next expected |
| --- | --- | --- | --- | --- |
| `federal-income-tax-2026` | 2026 tax year | IRS Rev. Proc. 2025-32 | annual | 2026-10 |
| `irs-limits-2026` | 2026 plan year | IRS Notice 2025-67 and Rev. Proc. 2025-32 | annual | 2026-10 |
| `uniform-lifetime-table-2022` | 2022 table, current RMD rules | IRS Publication 590-B | occasional | 2027-01 |
| `state-income-tax-2026` | 2026 state schedules | State revenue departments | annual | 2027-01 |
| `metro-cost-indices-2026` | 2025–26 planning indices | Curated for this calculator | annual | 2027-01 |
| `social-security-2026` | 2026 benefit and premium rules | SSA 2026 COLA fact sheet; CMS 2026 premium table; IRS Pub. 915 | annual | 2026-10 |
| `tax-credits-2026` | 2026 tax year | IRS Rev. Proc. 2025-32; IRS 2026 EITC table; Notice 2025-67 | annual | 2026-10 |
| `estate-gift-2026` | 2026 tax year | IRS estate and gift guidance; P.L. 119-21 | annual | 2027-01 |
| `property-closing-2026` | 2024 tax rates; 2025 closing costs | Tax Foundation; LodeStar via The Mortgage Reports | annual | 2027-03 |
| `cpi-u-2026` | CPI-U, 1982–84 = 100; 2026 Jan–Oct YTD | BLS series CUUR0000SA0 | monthly | 2026-12 |
| `childcare-2025` | 2025 price year | Child Care Aware of America 2025 Price & Supply, Table 1 (47 reporting states) | annual | 2027-05 |
| `college-prices-2025` | 2025–26 academic year | College Board Trends in College Pricing and Student Aid 2025 | annual | retained prior year |
| `college-prices-2026` | 2026–27 academic year | College Board Trends in College Pricing and Student Aid 2026 | annual | 2027-10 |
| `energy-prices-2026` | 2026 national averages | EIA weekly retail gasoline; Electric Power Monthly | monthly | 2026-12 |

The Wave 1 code shipped only current-year federal, IRS, state and city tables,
so there was no earlier source file to preserve for those modules. College now
has both `college-2025.js` and `college-2026.js`, and CPI retains every annual
value back to 1990. Future refreshes should keep the superseded module rather
than overwrite it.

Every module's own header repeats the refresh procedure and exact source URLs.
The runtime validator in `src/data/index.js` checks the required provenance
fields, date formats and that `nextExpected` is after `released`. Each Wave 2
calculator also shows a visible source line above its inputs, built from the
module's `meta`; the full URLs stay available in the metadata.

## Source and licensing decisions (step 0c)

**U.S. government data.** IRS, SSA, CMS, BLS and EIA material is used as
government public-domain information. The app stores only the figures needed
for a calculation (brackets, limits, bend points, CPI values, fuel prices),
not bulk source files. Source and report links are recorded in each module and
shown in each page's source line. No government logo or endorsement is implied.

**Tax Foundation property-tax table.** Used as factual state effective rates,
with attribution to Tax Foundation and Census ACS in the module and page. The
table is not reproduced as a standalone dataset; the page shows calculations
and a ranked comparison. Keep the attribution if the table is reused.

**LodeStar / The Mortgage Reports closing costs.** Used as factual state
averages with attribution. Closing costs are presented as an estimate and the
page tells readers to use a Loan Estimate for a real quote. Do not present the
averages as a quote for a specific transaction.

**College Board.** Published prices are used as facts with attribution to
Trends in College Pricing and Student Aid 2025. The page presents derived
four-year estimates, not a copy of the report's tables. Do not redistribute the
PDF or imply College Board endorsement.

**Child Care Aware of America.** National and state price figures are used as
facts with attribution to the 2025 Price & Supply report, Table 1. The state
infant/preschool values are the 47 states that reported; Colorado, New Mexico,
South Carolina and DC are omitted rather than filled with stale or invented
numbers. The page calls the figures averages, not quotes.

**Metro cost indices.** The cost-of-living and where-to-live pages use a
curated 2025–26 index built for this calculator. It is deliberately **not**
labeled as official BLS or ACCRA data, and the page notes say so. Do not attach
a BLS or ACCRA logo or describe the index as their product. If a licensed
dataset is adopted later, replace the curated module rather than mixing the two
without a visible basis change.

**No new dependency or runtime source.** Wave 2 adds no package and no network
request. All calculations run from checked-in data, so the app keeps working
offline and has no key-management surface.

These are engineering reuse decisions, not legal advice. Revisit them if the
project starts redistributing source files, selling the data, or using a
provider's marks.

## Annual refresh runbook (step 14)

### Calendar

| When | What to refresh |
| --- | --- |
| January | Federal brackets and standard deduction; IRS limits; estate exclusion; state income-tax schedules; prior-year CPI annual average |
| March | Tax Foundation property-tax rates |
| May | Child Care Aware prices |
| October | Social Security COLA, wage base and bend points; College Board prices; next-year tax-credit parameters when published |
| November | CMS Part B and IRMAA; LodeStar closing costs |
| Monthly | CPI (mid-month release), EIA gasoline and electricity averages |

`nextExpected` in each module is the trigger, not a guarantee that the source
will publish on that date.

### Procedure

1. **Capture the source.** Open the module's `sourceUrl`, `reportUrl` and
   `extractUrl`. Record the release date and the retrieval date. Save any raw
   extract outside `src/` (for example a temporary CSV in `/tmp`); do not commit
   a bulk source file unless the licence explicitly allows redistribution.
2. **Create a new version.** Copy the current module to `<name>-<newyear>.js`
   (or extend a rolling series such as CPI). Never overwrite an older year's
   values. Update `meta.id`, `meta.year`, `meta.basis`, `meta.released`,
   `meta.retrieved`, `meta.nextExpected` and `meta.method`. `college-2025.js`
   is kept alongside `college-2026.js` as the prior-year example.
3. **Update the import.** Point the page and its test at the new module. Leave
   the old module in the tree so prior-year calculations and tests remain
   reproducible. Add the new module to `DATA_MODULES` in `src/data/index.js`
   when it is a new dataset; do not remove the old one unless it is being
   retired deliberately.
4. **Re-pin the defaults.** Run the page's test. If a default output changes
   because the underlying rule changed, update the expected value in the test
   and note the reason in the test name or comment. Do not "fix" a changed
   output by changing the calculator unless the rule itself changed.
5. **Check the page copy.** Update any hard-coded year in the title, lede,
   notes, chart subtitle, badge or `README.md`. Search for the old year before
   committing. Keep the source link and the "estimates, not advice" caveat.
6. **Verify.** Run `bun test tests/` and `bun run build`. Then load the page at
   `127.0.0.1:5173/#/<page>` at 320 px wide and check for overflow, `NaN`,
   `Infinity`, empty charts and broken links.
7. **Record the change.** Add a line to the module header or this document with
   the release date, retrieval date and what changed. Keep the provenance
   visible to readers, not just to developers.

### Rollback

If a new source is wrong or incomplete, revert the page import to the previous
module and restore the previous test expectation. Do not edit the old module's
numbers in place; that destroys the audit trail. If the error is in a derived
formula rather than the data, fix the helper and add a regression test.

## Definition of done for each page

A Wave 2 page is complete only when all of these are true:

- [ ] Registered in `src/pages/index.js` with a unique `id`, `navTitle`,
  `title`, `category`, `icon`, `blurb`, `lede`, `fields` and `compute`.
- [ ] Data comes from a versioned module with `meta.source`, `meta.sourceUrl`,
  `meta.reportUrl`, `meta.released`, `meta.retrieved`, `meta.cadence` and
  `meta.nextExpected`.
- [ ] Default inputs produce a sensible hero, KPIs and rows, and a test pins the
  important default outputs.
- [ ] Zero, blank and extreme inputs produce finite values; no `NaN`,
  `Infinity` or `[object Object]` reaches the DOM.
- [ ] Every chart series has the same number of values as labels and every
  table row has the same number of cells as columns.
- [ ] Internal links resolve to registered page ids; external source links are
  present in the notes or metadata.
- [ ] Notes state the year, basis, what is excluded and that the result is an
  estimate, not advice.
- [ ] The page is readable at 320 px wide: no horizontal scroll, no clipped
  controls, no overlapping labels.
- [ ] `bun test tests/` and `bun run build` pass with the page included.
- [ ] Any source/licensing caveat from step 0c is visible on the page or in
  this document.

## Known limits worth keeping visible

- Social Security uses a simplified AIME from average annual earnings, not
  SSA's indexed 35-year earnings record. It ignores spouses, survivors, the
  earnings test and cost-of-living adjustments in the cumulative comparison.
- Social Security taxation uses provisional income and the federal brackets;
  state taxation of benefits is not modeled.
- Capital gains assumes the entered ordinary taxable income is already after
  deductions and does not model state tax, AMT or the interaction with the
  standard deduction beyond the input.
- Bonus withholding is the flat supplemental-wage method. Actual payroll
  withholding can differ, and the page separately estimates the incremental
  federal tax.
- Tax credits use the tax liability entered by the reader; the page does not
  prepare a return. The EITC curve assumes AGI equals earned income.
- HSA/FSA results depend on the marginal rate entered and do not model payroll
  FICA savings, state tax, carryover rules or dependent-care limits in detail.
- Estate tax covers the federal calculation only; state estate and inheritance
  taxes are excluded.
- Property tax applies a state average effective rate to the full home value;
  assessments, exemptions, caps and local rates are not parcel-specific.
- CPI annual values through 2025 are annual averages; 2026 is a January–October
  year-to-date average. October 2025 is missing from the BLS series because of
  the 2025 appropriations lapse.
- Childcare prices are 2025 state averages for the 47 states that reported to
  Child Care Aware, not quotes; the national figure blends center and family
  care. Colorado, New Mexico, South Carolina and DC are not in the menu.
- College prices are 2026–27 published sticker prices, not net prices after
  grants; the four-year projection inflates each year and does not model aid.
  The comparison stops contributions at enrollment and treats the full
  four-year bill as prepaid.
- Gas and EV costs use national averages and planning assumptions for
  efficiency, public charging and maintenance; the break-even ignores
  resale value, financing, insurance and incentives.
- The metro cost index is curated, not official BLS or ACCRA data.
