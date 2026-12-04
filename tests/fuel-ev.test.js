import test from "node:test";
import assert from "node:assert/strict";

import fuelEv from "../src/pages/fuel-ev.js";

function defaults(page) {
  return Object.fromEntries(page.fields.map((field) => [field.key, field.value]));
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default EV saves 765 a year in fuel and breaks even in 4.7 years", () => {
  const output = fuelEv.compute(defaults(fuelEv));

  assert.equal(output.hero.label, "5-year net savings with the EV");
  assert.equal(output.hero.value, "$327");
  assert.equal(row(output, "Gas cost per year"), "$1,548");
  assert.equal(row(output, "EV charging total per year"), "$783");
  assert.equal(row(output, "Annual fuel savings"), "$765");
  assert.equal(row(output, "Break-even"), "4.7 years");
  assert.equal(row(output, "5-year net savings"), "$327");
});

test("the annual energy math separates home and public charging", () => {
  const output = fuelEv.compute(defaults(fuelEv));

  assert.equal(row(output, "EV home charging per year"), "$614");
  assert.equal(row(output, "EV public charging per year"), "$169");
  assert.equal(row(output, "EV premium + home charger"), "$6,000");
});

test("all-public charging raises the EV cost and can erase the fuel savings", () => {
  const output = fuelEv.compute({
    ...defaults(fuelEv),
    publicChargingShare: 100,
  });

  assert.equal(row(output, "EV home charging per year"), "$0");
  assert.ok(
    Number(row(output, "EV charging total per year").replace(/[$,]/g, "")) > 1600,
    "public charging should be more expensive than home charging"
  );
  assert.ok(
    output.warnings.some((warning) => warning.includes("EV costs more to fuel")),
    "the page should flag a negative fuel saving"
  );
});

test("zero mpg and zero miles are handled without NaN or fake costs", () => {
  const noMpg = fuelEv.compute({ ...defaults(fuelEv), mpg: 0 });
  assert.equal(row(noMpg, "Gas cost per year"), "$0");
  assert.ok(noMpg.warnings.some((warning) => warning.includes("fuel economy")));
  assert.ok(noMpg.rows.every((entry) => !/NaN|Infinity/.test(String(entry.value))));

  const noMiles = fuelEv.compute({ ...defaults(fuelEv), milesPerYear: 0 });
  assert.equal(row(noMiles, "Gas cost per year"), "$0");
  assert.equal(row(noMiles, "EV charging total per year"), "$0");
  assert.ok(noMiles.warnings.some((warning) => warning.includes("no miles driven")));
  assert.ok(noMiles.charts.every((chart) => chart.series.every((series) => series.values.every(Number.isFinite))));
});

test("a longer ownership window increases the five-year and ten-year savings", () => {
  const five = fuelEv.compute(defaults(fuelEv));
  const ten = fuelEv.compute({ ...defaults(fuelEv), years: 10 });

  assert.equal(row(ten, "10-year net savings"), "$6,653");
  const fiveValue = Number(row(five, "5-year net savings").replace(/[$,]/g, ""));
  const tenValue = Number(row(ten, "10-year net savings").replace(/[$,]/g, ""));
  assert.ok(tenValue > fiveValue);
});

test("the cumulative chart and table cover every year and stay aligned", () => {
  const output = fuelEv.compute(defaults(fuelEv));

  assert.equal(output.charts.length, 2);
  const cumulative = output.charts[0];
  assert.equal(cumulative.labels.length, 6);
  assert.equal(cumulative.title, "Cumulative cost over 5 years: gas vs. EV");
  for (const series of cumulative.series) {
    assert.equal(series.values.length, cumulative.labels.length);
    assert.ok(series.values.every(Number.isFinite));
  }

  assert.equal(output.table.rows.length, 6);
  const longer = fuelEv.compute({ ...defaults(fuelEv), years: 10 });
  assert.equal(longer.charts[0].labels.length, 11);
  assert.equal(longer.table.rows.length, 11);
  for (const tableRow of output.table.rows) {
    assert.equal(tableRow.length, output.table.columns.length);
  }
  assert.equal(output.table.rows[0][0], "Yr 0");
  assert.equal(output.table.rows[0][2], "$6,000");
});

test("the page reports its metadata, EIA provenance and ownership limits", () => {
  const output = fuelEv.compute(defaults(fuelEv));

  assert.equal(fuelEv.id, "fuel-ev");
  assert.equal(fuelEv.category, "home");
  assert.equal(fuelEv.icon, "car");
  assert.ok(output.notes.some((note) => note.includes("EIA")));
  assert.ok(output.notes.some((note) => note.includes("Public fast charging")));
  assert.ok(output.notes.some((note) => note.includes("resale")));
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});

test("a zero EV premium and charger have an immediate break-even", () => {
  const output = fuelEv.compute({
    ...defaults(fuelEv),
    evPremium: 0,
    homeCharger: 0,
  });

  assert.equal(row(output, "EV premium + home charger"), "$0");
  assert.equal(row(output, "Break-even"), "0.0 years");
  assert.ok(output.hero.value.length > 0);
});
