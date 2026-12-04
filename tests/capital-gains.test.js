import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/capital-gains.js";
import { longTermGainTax, netInvestmentIncomeTax } from "../src/lib/capital-gains.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default sale pays 15% on the long-term gain and no NIIT", () => {
  const output = compute();

  assert.equal(output.hero.value, "$4,500");
  assert.equal(row(output, "Ordinary taxable income"), "$83,900");
  assert.equal(row(output, "Federal tax on ordinary income"), "$13,170");
  assert.equal(row(output, "Tax on long-term gain"), "$4,500");
  assert.equal(row(output, "Net investment income tax"), "$0");
  assert.equal(row(output, "Total federal tax"), "$17,670");
  assert.equal(row(output, "Effective rate on total income"), "13.6%");
  assert.equal(row(output, "Tax if both gains were short-term"), "$6,764");
  assert.equal(row(output, "Long-term holding saves"), "$2,264");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Long-term tax").note,
    "15% on $30,000"
  );
});

test("the long-term 0% band ends exactly at the published threshold", () => {
  const atEdge = longTermGainTax({
    ordinaryTaxable: 49450,
    longTermGain: 10000,
    status: "single",
  });
  const belowEdge = longTermGainTax({
    ordinaryTaxable: 49449,
    longTermGain: 10000,
    status: "single",
  });

  assert.equal(atEdge.zeroAmount, 0);
  assert.equal(atEdge.fifteenAmount, 10000);
  assert.equal(atEdge.tax, 1500);
  assert.equal(belowEdge.zeroAmount, 1);
  assert.equal(belowEdge.fifteenAmount, 9999);
  assert.ok(Math.abs(belowEdge.tax - 1499.85) < 1e-9);
});

test("the 20% band and the 3.8% NIIT both apply to a high-income sale", () => {
  const ltcg = longTermGainTax({
    ordinaryTaxable: 483900,
    longTermGain: 100000,
    status: "single",
  });
  assert.equal(ltcg.fifteenAmount, 61600);
  assert.equal(ltcg.twentyAmount, 38400);
  assert.ok(Math.abs(ltcg.tax - 16920) < 1e-9);

  const niit = netInvestmentIncomeTax({
    magi: 600000,
    netInvestmentIncome: 100000,
    status: "single",
  });
  assert.equal(niit.base, 100000);
  assert.ok(Math.abs(niit.tax - 3800) < 1e-9);

  const output = compute({ ordinaryIncome: 500000, longTermGain: 100000 });
  assert.equal(row(output, "Net investment income tax"), "$3,800");
  assert.ok(output.warnings.some((warning) => warning.includes("20% long-term")));
});

test("a smaller gain above the NIIT threshold uses only the excess MAGI", () => {
  const output = compute({ ordinaryIncome: 180000, longTermGain: 30000 });

  assert.equal(row(output, "Net investment income tax"), "$380");
  assert.ok(output.warnings.some((warning) => warning.includes("3.8% NIIT")));
});

test("short-term gains are taxed as ordinary income and can raise the long-term rate", () => {
  const output = compute({ shortTermGain: 30000 });

  assert.equal(row(output, "Short-term gain"), "$30,000");
  assert.equal(row(output, "Tax on short-term gain"), "$6,764");
  assert.equal(row(output, "Tax on long-term gain"), "$4,500");
  assert.ok(output.warnings.some((warning) => warning.includes("Short-term gains are added")));
});

test("the standard deduction shelters gains when ordinary income is low", () => {
  const longTerm = compute({ ordinaryIncome: 0, longTermGain: 60000, shortTermGain: 0 });
  assert.equal(longTerm.hero.value, "$0");
  assert.equal(row(longTerm, "Taxable long-term gain"), "$43,900");

  const shortTerm = compute({ ordinaryIncome: 0, longTermGain: 0, shortTermGain: 60000 });
  assert.equal(shortTerm.hero.value, "$5,020");
  assert.equal(row(shortTerm, "Taxable short-term gain"), "$43,900");
});

test("zero gains produce a coherent page without NaN", () => {
  const output = compute({ longTermGain: 0, shortTermGain: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Tax on long-term gain"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("Enter a long-term")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
  assert.equal(output.charts[0].series[0].values.length, 11);
  assert.equal(output.charts[1].series[0].values.length, 1);
});

test("charts and table line up with their labels", () => {
  const output = compute();

  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every(Number.isFinite));
    }
  }
  assert.deepEqual(output.table.columns, ["Rate", "Amount in band", "Tax"]);
  assert.equal(output.table.rows[0][0], "15%");
  assert.equal(output.table.rows[0][1], "$30,000");
  assert.equal(output.table.rows[0][2], "$4,500");
});

test("the page is a planning calculator with the expected metadata", () => {
  const output = compute();
  assert.equal(page.id, "capital-gains");
  assert.equal(page.category, "planning");
  assert.equal(page.icon, "chart");
  assert.ok(page.fields.some((field) => field.key === "longTermGain"));
  assert.ok(page.fields.some((field) => field.key === "shortTermGain"));
  assert.ok(output.notes.some((note) => note.includes("State income tax")));
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});
