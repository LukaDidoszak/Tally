import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/dividend.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default position yields 4% and 5% on cost", () => {
  const output = compute();

  assert.equal(output.hero.value, "$400");
  assert.match(output.hero.note, /4\.00% yield on a \$50\.00 share price/);
  assert.match(output.hero.note, /5\.00% on your \$40\.00 cost basis/);
  assert.equal(row(output, "Position value"), "$10,000");
  assert.equal(row(output, "Annual dividend per share"), "$2.00");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Current yield").value, "4.00%");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Yield on cost").value, "5.00%");
});

test("the default DRIP projection compounds shares and income", () => {
  const output = compute();

  assert.equal(output.kpis.find((kpi) => kpi.label === "Income in year 10").value, "$733");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Total dividends").value, "$5,529");
  assert.equal(row(output, "Projected shares"), "291.3");
  assert.equal(row(output, "Projected value in year 10"), "$21,558");
  assert.equal(row(output, "Projected total return"), "$11,558");

  const first = output.table.rows[0];
  // Year 1: $400 of dividends buys 8 shares at $50, so 208 shares and a $2.06 payout.
  assert.equal(first[0], "Year 1");
  assert.equal(first[1], "208");
  assert.equal(first[2], "$2.06");
  assert.equal(first[3], "$400");
  assert.equal(first[4], "$10,816");
});

test("without growth or reinvestment the income is flat", () => {
  const output = compute({ dividendGrowth: 0, priceGrowth: 0, reinvest: false });

  assert.equal(output.hero.value, "$400");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Income in year 10").value, "$400");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Total dividends").value, "$4,000");
  assert.equal(row(output, "Projected shares"), "200");
  assert.equal(row(output, "Projected value in year 10"), "$10,000");
  assert.equal(output.table.rows.at(-1)[4], "$10,000");
  assert.equal(output.charts[0].series.length, 1);
});

test("without growth, reinvestment still grows the share count", () => {
  const output = compute({ dividendGrowth: 0, priceGrowth: 0 });

  // Year 1 buys 8 shares; year 2 pays 208 x $2 = $416.
  assert.equal(output.table.rows[1][3], "$416");
  assert.equal(output.table.rows[1][1], "216.3");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Total dividends").value, "$4,802");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Income in year 10").value, "$569");
});

test("a zero dividend does not invent income or reinvestment", () => {
  const output = compute({ dps: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Total dividends").value, "$0");
  assert.equal(row(output, "Projected shares"), "200");
  assert.ok(output.warnings.some((warning) => warning.includes("No dividend")));
  const incomeChart = output.charts.find((chart) => chart.title === "Annual dividend income");
  assert.ok(incomeChart.series.every((series) => series.values.every((value) => value === 0)));
});

test("a missing cost basis shows no yield on cost instead of dividing by zero", () => {
  const output = compute({ costBasis: 0 });

  assert.equal(row(output, "Yield on cost"), "—");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Yield on cost").value, "—");
  assert.ok(!JSON.stringify(output).includes("NaN"));
});

test("an unusually high yield and a falling price both warn", () => {
  const high = compute({ dps: 10 });
  assert.ok(high.warnings.some((warning) => warning.includes("far above the market average")));

  const falling = compute({ priceGrowth: -10 });
  assert.ok(falling.warnings.some((warning) => warning.includes("falling share price")));
});

test("charts align with labels and the table covers every projected year", () => {
  for (const output of [compute(), compute({ reinvest: false })]) {
    for (const chart of output.charts) {
      for (const series of chart.series) {
        assert.equal(series.values.length, chart.labels.length, chart.title);
        assert.ok(series.values.every((value) => Number.isFinite(value)), chart.title);
      }
    }
    assert.equal(output.table.rows.length, 10);
  }
});

test("the page is an investing calculator", () => {
  assert.equal(page.id, "dividend");
  assert.equal(page.category, "investing");
  assert.ok(page.fields.some((field) => field.key === "reinvest"));
  assert.equal(page.fields.find((field) => field.key === "reinvest").type, "toggle");
});
