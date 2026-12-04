import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/bond.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default discount bond yields more than its coupon", () => {
  const output = compute();

  assert.equal(output.hero.value, "5.15%");
  assert.equal(row(output, "Current yield"), "4.74%");
  assert.equal(row(output, "Total coupons"), "$450");
  assert.equal(row(output, "Capital gain at maturity"), "$50");
  assert.equal(row(output, "Macaulay duration"), "8.10 years");
  assert.equal(row(output, "Modified duration"), "7.90 years");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Current yield").value, "4.74%");
  assert.ok(output.warnings.some((warning) => warning.includes("discount")));
});

test("a bond priced at par yields exactly its coupon", () => {
  const output = compute({ price: 1000 });

  assert.equal(output.hero.value, "4.50%");
  assert.equal(row(output, "Current yield"), "4.50%");
  assert.equal(row(output, "Capital gain at maturity"), "$0");
  assert.equal(row(output, "Effective annual yield"), "4.55%");
  assert.equal(output.warnings.length, 0);
});

test("a zero-coupon bond pays no coupons and has a duration equal to its maturity", () => {
  const output = compute({ coupon: 0, price: 500 });

  // 2^((1/20) per half-year) x 2 - 1 = 7.053% nominal.
  assert.equal(output.hero.value, "7.05%");
  assert.equal(row(output, "Total coupons"), "$0");
  assert.equal(row(output, "Macaulay duration"), "10.00 years");
  assert.equal(row(output, "Modified duration"), "9.66 years");
  assert.equal(row(output, "Capital gain at maturity"), "$500");
  assert.ok(output.warnings.some((warning) => warning.includes("zero-coupon")));
});

test("a premium bond yields less than its coupon and loses the premium at maturity", () => {
  const output = compute({ price: 1200 });

  assert.equal(output.hero.value, "2.25%");
  assert.equal(row(output, "Capital loss at maturity"), "$200");
  assert.ok(output.warnings.some((warning) => warning.includes("premium")));
});

test("a very high price can imply a negative yield", () => {
  const output = compute({ price: 2000 });

  assert.equal(output.hero.value, "-3.68%");
  assert.ok(output.warnings.some((warning) => warning.includes("negative yield")));
});

test("the price shift from a one-point yield move respects duration", () => {
  const output = compute();

  const up = Number(row(output, "Price if yield rises 1 point").replace(/[$,]/g, ""));
  const down = Number(row(output, "Price if yield falls 1 point").replace(/[$,]/g, ""));

  assert.ok(up < 950);
  assert.ok(down > 950);
  assert.ok(down - 950 > 950 - up, "convexity makes the gain from a yield fall larger");
});

test("charts align with labels and the cash-flow table covers each year", () => {
  const output = compute();

  assert.equal(output.charts[0].labels.length, 20);
  for (const series of output.charts[0].series) {
    assert.equal(series.values.length, output.charts[0].labels.length);
    assert.ok(series.values.every((value) => Number.isFinite(value)));
  }
  assert.equal(output.table.rows.length, 10);
  assert.equal(output.table.rows[0].length, 4);
  assert.equal(output.table.rows.at(-1)[0], "Year 10");
});

test("the page is an investing calculator with annual and semiannual options", () => {
  assert.equal(page.id, "bond");
  assert.equal(page.category, "investing");
  assert.deepEqual(
    page.fields.find((field) => field.key === "frequency").options.map((option) => option.value),
    [2, 1]
  );
});
