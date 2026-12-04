import test from "node:test";
import assert from "node:assert/strict";

import estateTax from "../src/pages/estate-tax.js";

function defaults() {
  return Object.fromEntries(estateTax.fields.map((field) => [field.key, field.value]));
}

test("the default estate is below the 2026 federal exemption", () => {
  const output = estateTax.compute(defaults());
  assert.equal(output.hero.label, "No federal estate tax");
  assert.equal(output.hero.value, "$0");
  assert.ok(output.hero.note.includes("$13,000,000"));
  assert.equal(output.rows.find((row) => row.label === "Federal taxable estate").value, "$0");
  assert.equal(output.rows.find((row) => row.label === "Heirs receive").value, "$2,000,000");
});

test("a $20 million estate pays 40% on the $5 million above the exemption", () => {
  const output = estateTax.compute({ ...defaults(), estateValue: 20000000 });
  assert.equal(output.hero.value, "$2,000,000");
  assert.equal(output.rows.find((row) => row.label === "Federal taxable estate").value, "$5,000,000");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Effective rate").value, "10.00%");
  assert.equal(output.rows.find((row) => row.label === "Heirs receive").value, "$18,000,000");
});

test("lifetime gifts already used reduce the exemption left for the estate", () => {
  const output = estateTax.compute({
    ...defaults(),
    estateValue: 12000000,
    lifetimeGiftsUsed: 5000000,
  });
  assert.equal(output.kpis.find((kpi) => kpi.label === "Exemption remaining").value, "$10,000,000");
  assert.equal(output.rows.find((row) => row.label === "Federal taxable estate").value, "$2,000,000");
  assert.equal(output.hero.value, "$800,000");
});

test("annual gifts above the exclusion use lifetime exemption and are flagged", () => {
  const output = estateTax.compute({
    ...defaults(),
    annualGiftPerRecipient: 25000,
    recipients: 2,
    giftYears: 10,
  });
  assert.equal(output.rows.find((row) => row.label === "Annual gifts").value, "$50,000");
  assert.equal(
    output.rows.find((row) => row.label === "Gifts above the annual exclusion").value,
    "$12,000"
  );
  assert.equal(
    output.rows.find((row) => row.label === "Maximum five-year 529 election").value,
    "$190,000"
  );
  assert.ok(output.warnings.some((warning) => warning.includes("Form 709")));
});

test("charitable and marital deductions reduce what heirs receive", () => {
  const output = estateTax.compute({
    ...defaults(),
    estateValue: 2000000,
    charitable: 500000,
    maritalDeduction: 500000,
  });

  assert.equal(output.hero.value, "$0");
  assert.equal(output.rows.find((row) => row.label === "Heirs receive").value, "$1,000,000");
  const stacked = output.charts[1];
  const total = stacked.series.reduce((sum, series) => sum + series.values[0], 0);
  assert.equal(total, 2000000);
});

test("a zero estate and zero gifts still produce a complete, finite result", () => {
  const output = estateTax.compute({
    ...defaults(),
    estateValue: 0,
    annualGiftPerRecipient: 0,
    recipients: 0,
  });
  assert.equal(output.hero.value, "$0");
  assert.ok(output.rows.length > 0);
  assert.ok(output.charts.every((chart) => chart.series.every((series) => series.values.every(Number.isFinite))));
  assert.ok(output.warnings.some((warning) => warning.includes("Enter an estate value")));
});

test("the estate chart and table line up with their labels", () => {
  const output = estateTax.compute(defaults());
  const [line, stacked] = output.charts;
  assert.equal(line.labels.length, 13);
  assert.equal(line.series[0].values.length, 13);
  assert.equal(stacked.labels.length, 1);
  assert.ok(stacked.series.every((series) => series.values.length === 1));
  assert.equal(output.table.columns.length, 4);
  assert.ok(output.table.rows.every((row) => row.length === 4));
});

test("the page reports its metadata", () => {
  assert.equal(estateTax.id, "estate-tax");
  assert.equal(estateTax.category, "planning");
  assert.equal(estateTax.icon, "doc");
  assert.ok(estateTax.title.includes("Estate"));
  assert.ok(estateTax.compute(defaults()).notes.some((note) => note.includes("$15,000,000")));
});
