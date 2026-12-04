import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/generic-loan.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default loan produces a $507 payment and $5,415 of interest", () => {
  const output = compute();

  assert.equal(output.hero.value, "$507");
  assert.equal(row(output, "Monthly payment"), "$507");
  assert.equal(row(output, "Total interest"), "$5,415");
  assert.equal(row(output, "Total paid"), "$30,415");
  assert.equal(row(output, "Payoff time"), "5 yrs");
  assert.equal(output.table.rows.length, 5);
  assert.deepEqual(output.table.rows[0], [
    "Year 1",
    "$6,083",
    "$4,236",
    "$1,847",
    "$20,764",
  ]);
  assert.equal(output.table.rows[4][4], "$0");
  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
    }
  }
});

test("extra principal shortens the loan and saves interest", () => {
  const output = compute({ extra: 200 });

  assert.equal(row(output, "Monthly payment"), "$507");
  assert.equal(row(output, "Payoff time"), "3 yrs 5 mo");
  assert.equal(row(output, "Total interest"), "$3,607");
  assert.equal(row(output, "Interest saved with extra"), "$1,808");
  assert.equal(output.kpis.find((entry) => entry.label === "Interest saved").value, "$1,808");
});

test("an interest-only period lowers the initial payment and raises the later one", () => {
  const output = compute({ interestOnlyMonths: 12 });

  assert.equal(output.hero.label, "Interest-only monthly payment");
  assert.equal(output.hero.value, "$167");
  assert.equal(row(output, "Interest-only payment"), "$167");
  assert.equal(row(output, "Payment after interest-only"), "$610");
  assert.equal(row(output, "Total interest"), "$6,296");
  assert.equal(output.table.rows[0][3], "$2,000");
});

test("a balloon leaves a balance due at the balloon date", () => {
  const output = compute({ balloonYears: 3 });

  assert.equal(row(output, "Balloon balance"), "$11,208");
  assert.equal(row(output, "Interest through balloon"), "$4,457");
  assert.equal(row(output, "Payments before balloon"), "$18,249");
  assert.equal(row(output, "Payoff time"), "3 yrs");
  assert.ok(output.warnings.some((warning) => warning.includes("balloon")));
  assert.match(output.hero.note, /balloon/);
  // The line stops falling at the balloon instead of pretending the balance is zero,
  // and the no-balloon biweekly line is hidden rather than running to zero.
  assert.ok(Math.abs(output.charts[0].series[0].values.at(-1) - 11208) < 1);
  assert.equal(output.charts[0].series.length, 1);
  assert.match(output.charts[0].subtitle, /still due/);
  assert.match(output.charts[0].subtitle, /biweekly comparison is hidden/);
});

test("extra principal is applied during an interest-only period", () => {
  const output = compute({ interestOnlyMonths: 12, extra: 200 });

  assert.equal(row(output, "Interest-only payment"), "$167");
  assert.equal(row(output, "Payment after interest-only"), "$552");
  assert.equal(row(output, "Total interest"), "$4,618");
  // $200 a month for 12 months comes off the balance before the recast.
  assert.equal(Math.round(output.charts[0].series[0].values[1]), 22600);
});

test("biweekly payments pay off sooner and save interest", () => {
  const output = compute({ biweekly: true });

  assert.equal(row(output, "Biweekly payment"), "$253");
  assert.equal(row(output, "Biweekly payoff"), "4 yrs 7 mo");
  assert.equal(row(output, "Interest saved with biweekly"), "$50");
  const kpi = output.kpis.find((entry) => entry.label === "Biweekly savings");
  assert.equal(kpi.value, "$50");
  assert.equal(kpi.note, "5 mo sooner");
});

test("a zero loan is reported without NaN or empty charts", () => {
  const output = compute({ amount: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(output.charts.length, 0);
  assert.equal(output.table, null);
  assert.ok(output.warnings.some((warning) => warning.includes("Enter a loan amount")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
});

test("an interest-only period that covers the term is flagged", () => {
  const output = compute({ interestOnlyMonths: 60 });

  assert.ok(output.warnings.some((warning) => warning.includes("entire term")));
});

test("the page is registered as a saving calculator", () => {
  assert.equal(page.id, "generic-loan");
  assert.equal(page.category, "saving");
  assert.ok(page.fields.some((field) => field.key === "balloonYears"));
});
