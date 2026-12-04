# Tally

A finance calculator suite: 129 calculators covering home, investing,
saving, debt, budgeting and taxes, with live charts, 2026 US federal tax rules,
fuzzy search, hover definitions for the jargon, and no accounts or backend.
Built with plain HTML, CSS and JavaScript on Vite, and ready to publish as a
static site on Freebuff Sites.

## Run locally

```sh
bun install
bun run dev
```

Open the URL printed by Vite (http://127.0.0.1:5173 by default).

## What is inside

- `src/pages/` — one file per calculator. Pages with a `fields` array use the
  shared schema engine in `src/lib/engine.js`; pages with a `render` function
  (home and debt payoff) manage their own markup.
- `src/data/` — versioned public datasets. `percentiles/net-worth-2025.js`
  and `percentiles/income-2025.js` hold the 2025 SCF age-band medians, means
  and percentile anchors; `tax/`, `benefits/`, `limits/`, `cost/`, `cpi/` and
  `energy/` hold the 2026 tax, benefit and cost inputs. `index.js` is the
  registry and shape validator, and `docs/WAVE2_DATA.md` records the sources,
  licensing, refresh dates and definition of done for each page.
- `src/lib/finance.js` — amortization, compound growth, 2026 brackets,
  savings targets and debt payoff simulation.
- `src/lib/city-costs.js` — metro cost indices, household factors and budget
  scaling used by the cost-of-living and where-to-live calculators.
- `src/lib/take-home.js` — gross-to-net estimates and the inverse gross-up
  used by offer comparisons.
- `src/lib/scenario.js` — URL/localStorage scenario encoding and restore.
- `src/lib/chart.js` — dependency-free SVG line, area, bar and stacked charts
  with hover tooltips.
- `src/lib/glossary.js` — plain-language definitions for APY, APR, CAGR, YTM,
  RMD, QBI, WACC and the rest of the jargon, attached to labels on hover or
  keyboard focus. No network request.
- `src/lib/irr.js` — NPV, IRR, XIRR, annuity, perpetuity, WACC and payback
  helpers used by the finance-math, valuation and business pages.
- `src/lib/search.js` — local fuzzy search over titles, blurbs, categories and
  plain-language aliases; no network request or search index build step.
- `src/pages/index.js` — the page registry used by the router and navigation.
- `docs/WAVE3_DATA.md` — Wave 3 sources, assumptions and caveats.
- `docs/WAVE4_DATA.md` — Wave 4 coverage map, new data modules and tooltip
  glossary notes.

Adding a calculator means adding a page module with `id`, `title`, `category`,
`fields` and a `compute` function, then registering it in
`src/pages/index.js`.

## Checks

```sh
bun run test
bun run build
```

## Publish

```sh
bun run build
```

When publishing on Freebuff Sites, use `sites_deploy` with `deploy.json`. The
tiny `worker/index.js` serves the built assets through the `ASSETS` binding.
No secrets or integrations are required.

## Notes

Defaults are illustrative, not live quotes. Tax figures use 2026 federal
brackets and IRS contribution limits, including the temporary OBBBA deductions
and the 2026 SALT cap. The net worth and income percentile
comparisons use the Federal Reserve's 2025 Survey of Consumer Finances,
released October 2026, in 2025 dollars. The calculators are estimates for
planning, not financial, tax or investment advice.
