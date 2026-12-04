import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/vehicle-cost.js";
import { loanPayment } from "../src/lib/finance.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function parseMoney(text) {
  return Number(String(text).replace(/[^0-9.-]/g, ""));
}

test("the default car costs price minus resale plus interest and running costs", () => {
  const output = compute();

  assert.equal(row(output, "Loan amount"), "$30,000");
  assert.equal(
    row(output, "Monthly payment"),
    `$${loanPayment(30000, 6.5, 5).toFixed(0)}`
  );
  assert.equal(row(output, "Depreciation (price - resale)"), "$17,000");
  assert.equal(row(output, "Fuel (gas)"), "$7,000");
  assert.equal(row(output, "Insurance"), "$9,000");
  assert.equal(row(output, "Maintenance"), "$4,500");
  assert.equal(row(output, "5-year cost of ownership"), "$42,719");
  assert.equal(row(output, "Cost per mile"), "$0.71");
  assert.equal(row(output, "Average cost per month"), "$712");
});

test("gas and EV fuel use the same miles but different energy math", () => {
  const output = compute();

  // 12,000 miles / 30 mpg x $3.50 = $1,400 a year, $7,000 over five years.
  assert.equal(row(output, "Fuel (gas)"), "$7,000");
  // 12,000 / 3.2 mi/kWh x $0.17 = $637.50 a year, $3,187.50 over five years.
  assert.equal(row(output, "Fuel (equivalent EV)"), "$3,188");

  const cheaper = compute({ gasPrice: 6 });
  assert.ok(
    parseMoney(row(cheaper, "Fuel (gas)")) > parseMoney(row(cheaper, "Fuel (equivalent EV)"))
  );
});

test("resale and gas ranges show a planning band around the point estimate", () => {
  const output = compute();

  assert.equal(row(output, "Depreciation range (±15% resale)"), "$14,300 – $19,700");
  assert.equal(row(output, "Gas cost range (±20% price)"), "$5,600 – $8,400");
  assert.equal(row(output, "EV energy range (±20% electricity)"), "$2,550 – $3,825");
  assert.ok(output.notes.some((note) => note.includes("range row varies resale")));
});

test("the yearly table reconciles to the headline total", () => {
  const output = compute();
  const [depreciation, interest, fuel, insurance, maintenance, total] = [1, 2, 3, 4, 5, 6].map(
    (index) => output.table.rows.reduce((sum, tableRow) => sum + parseMoney(tableRow[index]), 0)
  );

  assert.equal(output.table.rows.length, 5);
  assert.ok(Math.abs(depreciation - 17000) < 1);
  assert.ok(Math.abs(fuel - 7000) < 1);
  assert.ok(Math.abs(insurance - 9000) < 1);
  assert.ok(Math.abs(maintenance - 4500) < 1);
  assert.ok(Math.abs(parseMoney(row(output, "Loan interest paid")) - interest) < 1);
  assert.ok(Math.abs(total - parseMoney(output.hero.value)) < 1);
});

test("the lease comparison adds payments, due at signing, fuel, insurance and maintenance", () => {
  const output = compute();
  const expected = 450 * 60 + 3000 + 7000 + 9000 + 4500;

  assert.equal(row(output, "Lease total over the same period"), `$${expected.toLocaleString("en-US")}`);
  assert.equal(row(output, "Extra cost to lease"), "$7,781");
  assert.equal(output.charts[1].series[1].values.at(-1), expected);
});

test("a loan longer than the ownership window leaves a balance at sale", () => {
  const output = compute({ term: 84, years: 5 });

  assert.ok(row(output, "Loan balance at sale"));
  assert.notEqual(row(output, "Loan balance at sale"), "$0");
  assert.ok(output.warnings.some((warning) => warning.includes("left when you plan to sell")));
  // The final cash point pays off the remaining balance, so it agrees with the headline total.
  assert.ok(Math.abs(output.charts[1].series[0].values.at(-1) - parseMoney(output.hero.value)) < 1);
});

test("a zero-price, zero-mile car does not produce NaN or a fake payment", () => {
  const output = compute({
    price: 0,
    down: 0,
    resale: 0,
    miles: 0,
    insurance: 0,
    maintenance: 0,
    leaseMonthly: 0,
    leaseDue: 0,
    rate: 0,
  });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Monthly payment"), "$0");
  assert.equal(row(output, "Cost per mile"), "—");
  assert.ok(output.warnings.some((warning) => warning.includes("purchase price")));

  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
      assert.ok(series.values.every((value) => Number.isFinite(value)));
    }
  }
});

test("the page reports its metadata and a full set of notes", () => {
  const output = compute();

  assert.equal(page.id, "vehicle-cost");
  assert.equal(page.category, "home");
  assert.equal(page.icon, "car");
  assert.ok(page.fields.some((field) => field.key === "resale"));
  assert.ok(output.notes.length >= 6);
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});
