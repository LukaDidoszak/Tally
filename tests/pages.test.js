import test from "node:test";
import assert from "node:assert/strict";

import { pages } from "../src/pages/index.js";

const ids = new Set(pages.map((page) => page.id));

function defaults(page) {
  return Object.fromEntries(page.fields.map((field) => [field.key, field.value]));
}

test("the registry has unique ids and every page has the metadata the shell needs", () => {
  assert.equal(ids.size, pages.length);
  assert.equal(pages.length, 130);
  for (const id of [
    "social-security",
    "social-security-tax",
    "capital-gains",
    "bonus-tax",
    "tax-credits",
    "hsa-fsa",
    "estate-tax",
    "property-tax",
    "cpi-explorer",
    "childcare",
    "college-cost",
    "fuel-ev",
    "retirement-income",
    "roth-401k",
    "multi-year-tax",
    "self-employment",
    "tax-loss-harvesting",
    "temporary-tax-deductions",
    "itemized-deductions",
    "compare-scenarios",
    "custom-calculator",
    "home-equity-decisions",
    "student-loan-repayment",
    "life-event-budget",
    "monte-carlo",
    "portfolio-analytics",
    "historical-backtest",
    "lifetime-net-worth",
    "government-mortgage",
    "business-valuation",
    "arm-vs-fixed",
    "car-affordability",
    "stock-cost-basis",
    "tax-payments",
    "finance-math",
    "term-vs-permanent",
    "rate-tools",
    "social-security-family",
    "household-retirement",
    "retirement-advanced",
    "self-employed-retirement",
    "backdoor-roth",
    "partial-retirement",
    "retirement-healthcare",
    "pslf-tracker",
    "estate-transfer",
    "charitable-giving",
    "valuation",
    "college-roi",
    "education-credits",
    "education-aid",
    "life-transitions",
    "insurance-checkup",
    "marriage-tax",
    "wash-sale",
    "debt-consolidation",
    "multi-goal-savings",
    "zero-based-budget",
    "lifetime-timeline",
    "business-deductions",
    "business-cash-flow",
    "business-economics",
    "rental-exit",
    "heloc-vs-loan",
    "home-costs",
    "vehicle-powertrain",
    "portfolio-rebalance",
    "dividend-tax",
    "portfolio-risk",
    "bond-treasury",
  ]) {
    assert.ok(ids.has(id), `${id} is missing from the page registry`);
  }

  for (const page of pages) {
    assert.ok(page.id, "page without an id");
    if (page.id === "home") continue;
    assert.ok(page.title, `${page.id} has no title`);
    assert.ok(page.navTitle, `${page.id} has no navTitle`);
    assert.ok(page.category, `${page.id} has no category`);
    assert.ok(page.icon, `${page.id} has no icon`);
    assert.ok(page.blurb, `${page.id} has no blurb`);
    if (
      [
        "social-security",
        "social-security-tax",
        "capital-gains",
        "bonus-tax",
        "tax-credits",
        "hsa-fsa",
        "estate-tax",
        "property-tax",
        "cpi-explorer",
        "childcare",
        "college-cost",
        "fuel-ev",
      ].includes(page.id)
    ) {
      assert.ok(
        Array.isArray(page.sources) && page.sources.length > 0,
        `${page.id} has no visible source link`
      );
    }
    assert.ok(
      typeof page.compute === "function" || typeof page.render === "function",
      `${page.id} has neither compute nor render`
    );
  }
});

test("every registerable page computes a complete, finite default result", () => {
  for (const page of pages) {
    if (typeof page.compute !== "function") continue;
    assert.ok(Array.isArray(page.fields) && page.fields.length > 0, `${page.id} has no fields`);

    const output = page.compute(defaults(page));
    assert.ok(output.hero, `${page.id} has no hero`);
    assert.ok(String(output.hero.value).length > 0, `${page.id} has an empty hero`);
    assert.ok(Array.isArray(output.rows) && output.rows.length > 0, `${page.id} has no rows`);

    for (const item of [...output.rows, ...(output.kpis || [])]) {
      assert.ok(item.label, `${page.id} has an unlabeled row`);
      assert.ok(
        !/NaN|Infinity|\[object /.test(String(item.value)),
        `${page.id}: ${item.label} = ${item.value}`
      );
    }

    for (const chart of output.charts || []) {
      assert.ok(chart.labels.length > 0, `${page.id}/${chart.title} has no labels`);
      for (const series of chart.series) {
        assert.equal(
          series.values.length,
          chart.labels.length,
          `${page.id}/${chart.title}/${series.name} has ${series.values.length} values for ${chart.labels.length} labels`
        );
        assert.ok(
          series.values.every(Number.isFinite),
          `${page.id}/${chart.title}/${series.name} has a non-finite value`
        );
      }
    }

    for (const table of [output.table, ...(output.tables || [])].filter(Boolean)) {
      assert.ok(table.columns.length > 0, `${page.id}/${table.title} has no columns`);
      for (const row of table.rows) {
        assert.equal(
          row.length,
          table.columns.length,
          `${page.id}/${table.title} row has ${row.length} cells for ${table.columns.length} columns`
        );
      }
    }

    for (const link of output.links || []) {
      if (link.href.startsWith("#/")) {
        const target = link.href.slice(2).split("?")[0];
        assert.ok(ids.has(target), `${page.id} links to missing page "${target}"`);
      } else {
        assert.match(link.href, /^https:\/\//, `${page.id} has an invalid link "${link.href}"`);
      }
    }
  }
});
