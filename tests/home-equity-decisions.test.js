import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/home-equity-decisions.js";
import { futureValueOfMonthly, loanPayment } from "../src/lib/finance.js";
import { money } from "../src/lib/format.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default sale pays costs and the mortgage and uses the exclusion", () => {
  const output = compute({ mode: "sell" });

  assert.equal(output.hero.value, "$197,000");
  assert.equal(row(output, "Selling costs"), "-$33,000");
  assert.equal(row(output, "Realized gain"), "$97,000");
  assert.equal(row(output, "Exclusion used"), "$97,000");
  assert.equal(row(output, "Taxable gain"), "$0");
  assert.equal(row(output, "Cash proceeds"), "$197,000");
  assert.ok(!output.warnings.some((warning) => warning.includes("short")));
});

test("a gain above the exclusion creates a tax and reduces the proceeds", () => {
  const output = compute({
    mode: "sell",
    homeValue: 900000,
    mortgage: 200000,
    purchasePrice: 300000,
    exclusion: 250000,
  });

  // Realized gain 546,000 - 250,000 exclusion = 296,000; 15% = 44,400.
  assert.equal(row(output, "Taxable gain"), "$296,000");
  assert.equal(row(output, "Estimated capital-gains tax"), "$44,400");
  assert.equal(output.hero.value, "$601,600");
  assert.ok(output.warnings.some((warning) => warning.includes("Ownership-and-use")));
});

test("cash-out refinance shows the larger loan, cash received and payment change", () => {
  const output = compute({ mode: "cashout" });

  assert.equal(output.hero.value, "$44,000");
  assert.equal(row(output, "New loan balance"), "$370,000");
  assert.equal(row(output, "Cash received"), "$44,000");
  assert.equal(row(output, "Current payment"), "$2,062");
  assert.equal(row(output, "New payment"), "$2,339");
  assert.equal(row(output, "Monthly change"), "+$277");
  assert.equal(output.kpis.find((entry) => entry.label === "Loan-to-value").value, "67.3%");
});

test("financing closing costs increases the loan and preserves the cash-out", () => {
  const output = compute({ mode: "cashout", financeCosts: true });

  assert.equal(row(output, "New loan balance"), "$376,000");
  assert.equal(row(output, "Cash received"), "$50,000");
  assert.ok(Number(row(output, "New payment").replace(/[$,]/g, "")) > 2339);
});

test("payoff versus invest reconciles the two net-worth paths", () => {
  const output = compute({ mode: "payoff" });

  assert.equal(row(output, "Amount applied to the mortgage"), "$320,000");
  assert.equal(row(output, "Remaining mortgage"), "$0");
  assert.equal(row(output, "Monthly payment after"), "$0");
  assert.equal(row(output, "Payoff path net worth"), "$328,159");
  assert.equal(row(output, "Invest path net worth"), "$300,211");
  assert.equal(row(output, "Payoff advantage"), "$27,948");
  assert.equal(output.hero.label, "Paying down the mortgage comes out ahead");
  assert.equal(output.table.rows.length, 10);
  assert.equal(output.charts[0].labels.length, 11);
  assert.equal(output.charts[0].series[0].values[0], 0);
  assert.equal(output.charts[0].series[1].values[0], 0);
});

test("freed mortgage cash is invested only through the remaining loan term", () => {
  const output = compute({ mode: "payoff", years: 30, remainingYears: 5 });
  const payment = loanPayment(BASE.mortgage, BASE.currentRate, 5);
  const afterTax = BASE.investmentReturn * (1 - BASE.investmentTaxRate / 100);
  const expected =
    futureValueOfMonthly(payment, afterTax, 5) * Math.pow(1 + afterTax / 100, 25);

  assert.equal(row(output, "Payoff path net worth"), money(expected));
  assert.ok(output.table.rows.at(-1)[1] === money(expected));
});

test("a partial paydown keeps a remaining mortgage and does not pretend it is paid off", () => {
  const output = compute({ mode: "payoff", payoffAmount: 100000 });

  assert.equal(row(output, "Remaining mortgage"), "$220,000");
  assert.equal(output.charts[0].series[0].values[0], -220000);
  assert.equal(output.charts[0].series[1].values[0], -220000);
  assert.notEqual(row(output, "Monthly payment after"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("partial paydown")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
});

test("zero property values and zero borrowing still return finite outputs", () => {
  const sale = compute({
    mode: "sell",
    homeValue: 0,
    mortgage: 0,
    purchasePrice: 0,
    exclusion: 0,
  });
  const cashout = compute({ mode: "cashout", homeValue: 0, mortgage: 0, cashOut: 0, closingCosts: 0 });
  const payoff = compute({ mode: "payoff", mortgage: 0, payoffAmount: 0, years: 1 });

  for (const output of [sale, cashout, payoff]) {
    assert.ok(output.hero.value.includes("$"));
    assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
    assert.ok(output.charts.every((chart) =>
      chart.series.every((series) => series.values.every(Number.isFinite))
    ));
  }
  assert.ok(payoff.warnings.some((warning) => warning.includes("above $0")));
});

test("the page is a home calculator with all three decision modes", () => {
  assert.equal(page.id, "home-equity-decisions");
  assert.equal(page.category, "home");
  assert.equal(page.icon, "home");
  assert.equal(page.fields.find((field) => field.key === "mode").options.length, 3);
  assert.ok(page.sources.length >= 2);
});
