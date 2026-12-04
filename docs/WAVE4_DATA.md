# Wave 4 coverage, data and caveats

Wave 4 closes the remaining feasibility gaps: 40 new calculators, a shared
plain-language glossary with hover/focus definitions, and four new versioned
data modules. The app is still static. Every number is checked into `src/data/`
or entered by the reader; no page fetches a source at runtime and no API key is
required.

There are now 129 calculators in the registry (130 page entries including the
home page).

## Coverage map

| Area | Calculator | File | Main assumptions |
| --- | --- | --- | --- |
| Social Security | Spousal, survivor, child and family-maximum benefits | `src/pages/social-security-family.js` | 2026 family-maximum bend points ($1,643/$2,371/$3,093); earnings test $24,480/$65,160; deemed filing and divorced-spouse rules simplified |
| Retirement | Household retirement readiness | `src/pages/household-retirement.js` | Real-dollar projection; 4% sustainable income; Social Security and pension entered in today's dollars |
| Retirement | Pension lump sum vs. annuity and guardrail withdrawals | `src/pages/retirement-advanced.js` | User-entered discount rate and COLA; guardrails cut/raise withdrawals by 10% outside the band |
| Retirement | SEP, SIMPLE and solo 401(k) comparison | `src/pages/self-employed-retirement.js` | 2026 limits; eligible compensation approximated as 92.935% of net profit after the half-SE-tax deduction |
| Retirement | Backdoor Roth and pro-rata rule | `src/pages/backdoor-roth.js` | All traditional/SEP/SIMPLE IRA balances aggregated; tax paid from savings; five-year rules noted |
| Retirement | Partial / phased retirement | `src/pages/partial-retirement.js` | Annual simulation with inflation, part-time income and Social Security at 67 |
| Retirement | PSLF tracker | `src/pages/pslf-tracker.js` | 2026 poverty guideline approximation; 120 qualifying payments; tax-free PSLF vs taxable IDR forgiveness |
| Retirement | Retirement healthcare bridge | `src/pages/retirement-healthcare.js` | ACA premiums before 65; 2026 Medicare Part B/D and IRMAA bands; optional long-term care |
| Estate | Inherited IRA, step-up and estate liquidity | `src/pages/estate-transfer.js` | 10-year inherited IRA window; equal withdrawals; capital gains and estate liquidity only |
| Portfolio | Rebalancing | `src/pages/portfolio-rebalance.js` | Three sleeves; contribution-first allocation; optional tax on sales |
| Portfolio | Dividend tax | `src/pages/dividend-tax.js` | Qualified share, 2026 LTCG rates, NIIT thresholds, flat state rate |
| Portfolio | Beta, alpha, VaR and stress | `src/pages/portfolio-risk.js` | Pasted return series; parametric 95% VaR/CVaR; beta-based market shock |
| Fixed income | Treasury bills, notes, bonds and TIPS | `src/pages/bond-treasury.js` | T-bill discount vs. investment yield; YTM by bisection; TIPS real/nominal approximation |
| Valuation | DCF, DDM and multiples | `src/pages/valuation.js` | User-entered growth, margin, discount rate and terminal growth; net debt bridge |
| Charitable | Cash, stock, DAF and QCD | `src/pages/charitable-giving.js` | 2026 standard deduction; 60%/30% AGI limits; QCD from age 70½ |
| College | College ROI and payback | `src/pages/college-roi.js` | Net cost plus forgone baseline earnings; user-entered salary paths |
| College | AOTC vs. Lifetime Learning | `src/pages/education-credits.js` | 2026 statutory amounts and MAGI phase-outs |
| College | Financial aid gap | `src/pages/education-aid.js` | COA minus grants, loans, work-study, SAI and savings; 4% cost inflation |
| Housing | Rental sale and recapture | `src/pages/rental-exit.js` | Depreciation recapture, LTCG, NIIT, state tax, IRR |
| Housing | HELOC vs. home equity loan vs. cash-out refi | `src/pages/heloc-vs-loan.js` | Interest-only draw then amortization; closing costs; combined LTV |
| Housing | Maintenance, solar, commute and relocation | `src/pages/home-costs.js` | Four modes; maintenance benchmark, solar payback/NPV, commute cost, move break-even |
| Housing | ARM vs. fixed | `src/pages/arm-vs-fixed.js` | Scheduled resets from expected rate and caps; fully amortizing payment at each reset |
| Housing | Car affordability | `src/pages/car-affordability.js` | 20/4/10 rule; sales tax after trade-in; insurance, fuel and maintenance |
| Housing | EV vs. hybrid vs. gas | `src/pages/vehicle-powertrain.js` | TCO over the ownership window; depreciation, fuel/charging, maintenance, resale |
| Taxes | Quarterly estimates and safe harbor | `src/pages/tax-payments.js` | 90% current-year vs. 100%/110% prior-year; withholding treated as even |
| Taxes | Marriage penalty / bonus | `src/pages/marriage-tax.js` | 2026 federal brackets; flat state rate; no credits or phase-outs |
| Taxes | Wash sale | `src/pages/wash-sale.js` | 61-day window; substantially identical replacement; basis adjustment |
| Taxes | Business deductions | `src/pages/business-deductions.js` | 2026 mileage split; simplified vs. actual home office; Section 179 assumption |
| Taxes | Education credits | `src/pages/education-credits.js` | AOTC/LLC phase-outs; 40% refundable AOTC |
| Tax tools | NPV, IRR, XIRR, annuity, WACC | `src/pages/finance-math.js` | End-of-period cash flows; dated XIRR on actual/365 |
| Tax tools | APR/APY, real return and loan APR | `src/pages/rate-tools.js` | Nominal/effective conversion; Fisher equation; APR with fees by bisection |
| Insurance | Term vs. permanent life | `src/pages/term-vs-permanent.js` | Cash value as a % of premiums by year 20; invest-the-difference comparison |
| Insurance | Coverage checkup | `src/pages/insurance-checkup.js` | DIME life need, umbrella target, emergency fund, disability, COBRA vs. ACA, LTC reserve |
| Debt | Consolidation | `src/pages/debt-consolidation.js` | Line-based debt list; fixed-rate consolidation loan with origination fee |
| Budgeting | Multiple savings goals | `src/pages/multi-goal-savings.js` | Priority allocation; monthly rate = return/12 |
| Budgeting | Zero-based budget | `src/pages/zero-based-budget.js` | Take-home income; needs/wants/savings vs. 50/30/20 |
| Budgeting | Lifetime timeline | `src/pages/lifetime-timeline.js` | Nominal dollars; income growth, savings rate, retirement withdrawals, Social Security at 67 |
| Life events | Parental leave, career change, single income | `src/pages/life-transitions.js` | Gross income and expenses; no benefit continuation or tax detail |
| Investing | Stock cost basis and lot selection | `src/pages/stock-cost-basis.js` | FIFO/LIFO/HIFO; one holding period for the whole sale |
| Business | Cash flow and runway | `src/pages/business-cash-flow.js` | Monthly revenue/expenses; cash conversion cycle; 12-month projection |
| Business | Unit economics and break-even | `src/pages/business-economics.js` | Contribution margin, fixed costs, LTV/CAC, margin of safety |

## New data modules

| Module | Vintage / basis | Source | Cadence | Next expected |
| --- | --- | --- | --- | --- |
| `retirement-plans-2026` | 2026 plan year | IRS Notice 2025-67 and Rev. Proc. 2025-19 | annual | 2026-10 |
| `standard-mileage-2026` | 2026 tax year | IRS Notice 2026-10 and Announcement 2026-11 | annual, possible mid-year rate change | 2026-12 |
| `education-credits-2026` | 2026 tax year | IRS Publication 970 and IRC §§25A/25D | annual | 2026-10 |
| `social-security-family-2026` | 2026 benefit rules | SSA 2026 COLA fact sheet and POMS RS 00605.910 | annual | 2026-10 |
| `hhs-poverty-guidelines-2026` | 2026 guidelines | HHS ASPE 2026 poverty guidelines (Federal Register, January 15, 2026) | annual | 2027-01 |

All five, including the HHS poverty module added in the 2026 tax cross-check, are registered in `src/data/index.js` and validated by
`tests/data-modules.test.js`.

## Glossary tooltips

`src/lib/glossary.js` holds about 55 short definitions (APY, APR, CAGR, YTM,
RMD, QBI, MAGI, NIIT, PSLF, WACC, ARM, HELOC and so on). `decorateLabel()`
wraps the first matching term in a field label, KPI, breakdown row or table
header with a dotted underline. A single delegated tooltip controller in
`initGlossaryTips()` shows the definition on hover and keyboard focus, clamps
the bubble to the viewport and hides it on scroll. There is no network request,
no dependency and no per-page markup.

## Verification

- `bun test tests/` — page registry, default-compute finiteness, chart/table
  shape, search aliases, data-module contracts, glossary, NPV/IRR/XIRR math.
- `bun run build` — static bundle.
- Default and edge-case checks were run for every new page (zero income,
  zero balances, empty text series, invalid debt lines, high/low rates) with no
  `NaN`, `Infinity` or `[object` values.

## Caveats

Every calculator is a planning estimate, not a quote or tax return. State
rules, local taxes, credits, underwriting, fees and future law changes are
simplified or omitted. The pages say so in their notes.
