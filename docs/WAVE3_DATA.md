# Wave 3 data, sources and caveats

This document records the Wave 3 additions: 18 new calculators, the
plain-language search layer, and the "5. Feasible with caveats" items from the
feasibility plan that were not already covered by Waves 1–2. The app remains
static: every number is checked into `src/data/` or entered by the reader, no
page fetches a source at runtime, and no API key is required.

There were 89 calculators in the registry (90 page entries including the home
page) when this document was written. Wave 4 adds 40 more; see
`docs/WAVE4_DATA.md` for the current count and coverage.

## Wave 3 delivery map

| Area | Calculator | Where it lives | Main assumptions |
| --- | --- | --- | --- |
| Retirement | Retirement income and withdrawal sequencing | `src/pages/retirement-income.js` | Portfolio drawdown plus Social Security; RMD age is used only as the end of the Roth conversion window, not to force distributions; user-entered returns and spending |
| Retirement | Roth vs. traditional 401(k) | `src/pages/roth-401k.js` | 2026 deferral/catch-up limits; user-entered tax rates; no state tax |
| Taxes | Multi-year tax projection | `src/pages/multi-year-tax.js` | 2026 federal brackets held flat in nominal terms; no future law changes |
| Taxes | W-2 vs. contractor and quarterly tax | `src/pages/self-employment.js` | 2026 self-employment tax and simplified QBI; one resident state |
| Taxes | Tax-loss harvesting and carryforward | `src/pages/tax-loss-harvesting.js` | Loss × marginal rate estimate; no lot-level basis or wash-sale transaction dates |
| Taxes | Temporary OBBBA deductions | `src/pages/temporary-tax-deductions.js` | Senior, tips, overtime and car-loan interest; 2025–2028 rules |
| Taxes | Itemized vs. standard deduction | `src/pages/itemized-deductions.js` | 2026 standard deduction and SALT limitation, including MFS brackets and the $20,200 MFS cap |
| Decisions | Compare two financial scenarios | `src/pages/compare-scenarios.js` | 19 preset comparisons; each side uses an existing calculator's math |
| Tools | Custom formula calculator | `src/pages/custom-calculator.js` | Arithmetic-only parser; no JavaScript execution |
| Housing | Home sale, cash-out and payoff decisions | `src/pages/home-equity-decisions.js` | Proceeds, mortgage payoff, cash-out loan and opportunity-cost comparison |
| Education | Student loan repayment and forgiveness | `src/pages/student-loan-repayment.js` | Standard, income-driven, PSLF and refinance side by side; eligibility not guaranteed |
| Budgeting | Life-event budget worksheet | `src/pages/life-event-budget.js` | Eight editable line items per event with a planning range, including first-year and through-age-17 child presets |
| Simulation | Seeded Monte Carlo retirement projection | `src/pages/monte-carlo.js` | Deterministic seeded paths; user-entered return/volatility assumptions |
| Analytics | Portfolio analytics from pasted returns | `src/pages/portfolio-analytics.js` | Pasted return series; volatility, Sharpe, Sortino and drawdown |
| Backtest | Historical stock and bond backtest | `src/pages/historical-backtest.js` | Damodaran 1970–2025 annual returns; path-dependent results |
| Net worth | Lifetime net worth projection | `src/pages/lifetime-net-worth.js` | User-entered income, savings, returns and life events |
| Housing | FHA, VA, USDA and reverse mortgage | `src/pages/government-mortgage.js` | Simplified editable program fees; not an eligibility decision or quote |
| Business | Small business valuation range | `src/pages/business-valuation.js` | Revenue/EBITDA multiple range; not an appraisal |

The existing Wave 2 Social Security page was extended rather than duplicated:
it now offers a quick current-salary estimate and an optional earnings-history
mode, with a visible link to the reader's SSA statement. The existing estate,
property-tax, closing-cost, vehicle-cost, college, insurance, government-loan,
multi-year and retirement pages were kept as the single source for their
respective calculations.

## Data inventory

| Module | Vintage / basis | Source | Cadence | Next expected |
| --- | --- | --- | --- | --- |
| `salt-deduction-2026` | 2026 tax year | IRS Publication 505 and the 2026 Form 1040-ES correction | annual | 2027-01 |
| `temporary-deductions-2026` | 2026 tax year; provisions effective through 2028 | IRS Schedule 1-A and Working Families Tax Cuts guidance | annual | 2027-01 |
| `market-returns-1970-2025` | Annual nominal returns, 1970–2025 | Aswath Damodaran, NYU Stern, *Historical Returns on Stocks, Bonds and Bills* | annual | 2027-01 |
| `federal-income-tax-2026` | 2026 tax year, including MFS brackets | IRS Rev. Proc. 2025-32 | annual | 2026-10 |
| `government-mortgage-2026` | 2026 program-year planning defaults | HUD, VA, USDA and HUD HECM guidance | annual | 2027-01 |
| `irs-limits-2026` | 2026 plan year | IRS Notice 2025-67 and Rev. Proc. 2025-32 | annual | 2026-10 |
| `state-income-tax-2026` | 2026 state schedules | State revenue departments | annual | 2027-01 |
| `social-security-2026` | 2026 benefit rules | SSA 2026 COLA fact sheet; CMS 2026 Medicare table | annual | 2026-10 |

Percentile, CPI, energy, childcare and college modules from Wave 2 remain in
use and are documented in `docs/WAVE2_DATA.md`.

### 2026 values used by the new pages

**SALT limitation** (`src/data/tax/salt-2026.js`):

- Cap: $40,400; married filing separately $20,200.
- Phase-down begins at $505,000 MAGI; married filing separately $252,500.
- The cap falls by 30% of MAGI above the threshold, floored at $10,000
  ($5,000 married filing separately).

**Temporary OBBBA deductions** (`src/data/tax/temporary-deductions-2026.js`):

- Senior deduction: $6,000 per person, $12,000 joint; 6% reduction above
  $75,000 single/$150,000 joint; age 65+.
- Qualified tips: up to $25,000; $100 reduction per $1,000 above
  $150,000 single/$300,000 joint.
- Qualified overtime: up to $12,500 single/$25,000 joint; same phase-out
  thresholds as tips.
- Passenger-vehicle loan interest: up to $10,000; $200 reduction per $1,000
  above $100,000 single/$200,000 joint, rounded up.
- The page labels the result as temporary and its apply switch starts off; the
  inputs are not silently applied to other tax pages.

**Historical returns**: 56 annual observations from 1970 through 2025. Stock
returns are S&P 500 total returns including dividends; bond returns are
10-year U.S. Treasury bond returns. The backtest reports the ending balance,
best and worst years, maximum drawdown and the year-by-year path rather than
only an average.

## Section 5: feasible-with-caveats coverage

| Caveat item | How this build keeps it honest |
| --- | --- |
| Wedding, vacation, renovation, pet and child budgets | `life-event-budget` is an editable eight-line worksheet with low/base/high planning ranges and both a first-year and an age-band through-17 child preset; it is not a single authoritative total. |
| Social Security estimator | Quick salary mode and optional earnings-history mode; both disclose what they do not index, and the page links to the SSA statement. |
| Income-driven repayment, forgiveness and PSLF | `student-loan-repayment` shows eligibility caveats and says the result is not an application decision. |
| Estate and gift tax | The federal exemption and annual exclusion are versioned in `estate-gift-2026`; the page says it is not legal or tax advice and does not generate documents. |
| Insurance needs and plan comparison | `life-insurance` and `health-plan` use needs-based math and reader-entered premiums/deductibles, never an estimated carrier quote. |
| Property tax and closing costs | State averages are visible defaults with overrides and source/year labels. |
| Vehicle total cost of ownership | `vehicle-cost` exposes depreciation, insurance, maintenance and energy assumptions, a multi-year table, and ±15% resale / ±20% gas / ±20% EV electricity ranges. |
| College costs | `college-cost` shows published sticker prices and a separate net-price/aid input; the source year is visible. |
| Roth conversion and multi-year tax | `multi-year-tax` shows a year-by-year table with the assumptions exposed and avoids a single "optimal" number. |
| Tax-loss harvesting | `tax-loss-harvesting` is a simplified loss × tax-rate estimate and explicitly does not claim wash-sale compliance. |
| Multi-state tax | The tax pages estimate one resident state at a time and state that local city taxes are excluded. |
| FHA, VA, USDA and reverse mortgages | `government-mortgage` versions editable program fees, labels the result a simplified estimate, and says it is not an eligibility decision or quote. |
| Business valuation | `business-valuation` returns a revenue/EBITDA multiple range with a net-debt bridge, not an appraisal opinion. |
| Self-employment tax and QBI | `self-employment` separates the 2026 SE-tax pieces and a simplified QBI estimate. |
| Historical backtesting | `historical-backtest` reports best/worst years, maximum drawdown and the ending balance, and discloses the Damodaran source and 1970–2025 period rather than presenting an average as a forecast. |
| OBBBA temporary provisions | Parameters live in `temporary-deductions-2026`; the dedicated page labels them temporary, shows every phase-out and starts with an off apply switch. They are not folded into the general tax calculators. |
| SALT cap and itemized deductions | `salt-2026` stores the cap, threshold, 30% reduction and floor; `itemized-deductions` uses it and keeps the standard-deduction comparison visible. |
| Local income taxes | The state-only limitation remains visible; no city tax is silently estimated. |

## Search

`src/lib/search.js` is a dependency-free local search over page titles,
navigation labels, categories, blurbs, ledes and a curated alias map. It:

- normalizes case, accents and punctuation;
- removes common stopwords;
- expands plain-language terms through synonyms (`house payment` → mortgage,
  `paycheck` → take-home tax, `kid` → childcare/college);
- matches whole phrases at token boundaries;
- gives title hits more weight than body hits;
- tolerates small typos with a bounded edit distance (`morgage` → mortgage).

The sidebar search is available from every page (`/` focuses it), supports
arrow keys, Enter and Escape, and shows up to eight ranked results. The home
page has a second search box with popular-search chips. No search index is
built at deploy time and no query leaves the browser.

## Source and licensing decisions

**IRS, SSA, CMS and other U.S. government material** is public-domain
information. The app stores only the parameters needed for calculations, not
bulk source files. Source and report URLs stay in each module's metadata and
appear in the page source line.

**Damodaran returns.** The backtest uses a small derived table of annual
returns with attribution to Aswath Damodaran and NYU Stern. The source
spreadsheet is not redistributed and the author's endorsement is not implied.

**User-entered data.** Monte Carlo, portfolio analytics, custom formulas and
the earnings-history field process whatever the reader types in the browser.
Nothing is uploaded, stored on a server or added to `src/data/`.

## Annual refresh runbook

1. **Capture the source.** Open the module's `sourceUrl`, `reportUrl` and
   `extractUrl`; record the release and retrieval dates. Keep raw extracts
   outside `src/` and do not commit a bulk file unless its licence allows it.
2. **Create a new version.** Copy the module to `<name>-<newyear>.js`; do not
   overwrite prior-year values. Update `meta.id`, `year`, `basis`, `released`,
   `retrieved`, `nextExpected` and `method`.
3. **Update imports and tests.** Point the page and its test at the new module,
   add the module to `DATA_MODULES` in `src/data/index.js`, and leave the old
   module in the tree for reproducibility.
4. **Re-pin defaults.** If a rule changed, update the expected value in the
   test and record why. Do not change a formula merely to preserve an old
   output.
5. **Check the copy.** Search for the old year in page titles, notes, chart
   subtitles, `README.md` and `index.html`.
6. **Verify.** Run `bun test tests/` and `bun run build`. Load the page at
   320 px wide and check for overflow, `NaN`, `Infinity`, empty charts and
   broken links.
7. **Record the change.** Add a line to the module header or this document
   with the release date, retrieval date and what changed.

### Rollback

If a source is wrong or incomplete, restore the previous module import and the
previous test expectation. Do not edit historical module values in place; that
destroys the audit trail. If the error is in a derived formula, fix the helper
and add a regression test.

## Definition of done

- Registered in `src/pages/index.js` with a unique `id`, `navTitle`, `title`,
  `category`, `icon`, `blurb`, `lede`, `fields` and `compute` (or a deliberate
  `render` page).
- Default inputs produce a finite hero, KPIs and rows, with important outputs
  pinned by a test.
- Zero, blank and extreme inputs produce finite values; no `NaN`, `Infinity`
  or `[object Object]` reaches the DOM.
- Every chart series aligns with its labels and every table row matches its
  column count.
- Internal links resolve to registered page ids; external links are `https`.
- Notes state the year, basis, exclusions and that the result is an estimate,
  not advice.
- The page is readable at 320 px without horizontal scroll or clipped
  controls.
- `bun test tests/` and `bun run build` pass.

## Known limits worth keeping visible

- Social Security uses 2026 bend points and maximum for every birth year. Its
  quick mode treats the current salary as covered earnings, and its history
  mode does not wage-index older years. Neither is a benefit statement.
- Monte Carlo and portfolio analytics depend entirely on the reader's return
  assumptions or pasted series; a seeded simulation is not a forecast.
- Historical backtest results are path-dependent and exclude fees, taxes,
  rebalancing costs and the reader's actual sequence of contributions.
- The custom calculator evaluates arithmetic only and is not a programming
  language or a spreadsheet.
- Temporary OBBBA deductions live on their own page, phase out with income
  and expire after 2028 under current law; the general tax calculators do not
  assume them.
- The SALT cap is applied to the 2026 rules stored in `salt-2026.js`; later
  years must use a new module.
- Local city income taxes, state estate taxes and state taxation of Social
  Security benefits are outside the model.
- Business valuation is a multiple-based range, not an appraisal.
- Government mortgage fees are editable planning defaults, not current
  lender quotes or eligibility decisions.
