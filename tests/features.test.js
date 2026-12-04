import test from "node:test";
import assert from "node:assert/strict";

import page, { buildHandoffLinks } from "../src/pages/cost-of-living.js";
import affordability from "../src/pages/affordability.js";
import federalTax from "../src/pages/federal-tax.js";
import { money } from "../src/lib/format.js";
import {
  CITIES,
  REGIONS,
  budgetTotal,
  findCity,
  monthlyBreakdown,
  scaleBudget,
} from "../src/lib/city-costs.js";
import { estimateTakeHome, grossForTakeHome } from "../src/lib/take-home.js";
import { decodeState, encodeState } from "../src/lib/scenario.js";
import { fieldsHTML } from "../src/lib/engine.js";

const BASE = {
  currentCity: "austin",
  newCity: "new-york",
  income: 72000,
  householdSize: 1,
  currentCityName: "",
  currentCityIndex: 100,
  currentCityState: "",
  newCityName: "",
  newCityIndex: 100,
  newCityState: "",
  incomeMode: "same",
  budgetMode: "modeled",
  movingCosts: 3000,
  filingStatus: "single",
  includeFica: true,
  currentGross: 95000,
  newGross: 110000,
  newIncome: 72000,
  currentHousing: 1600,
  currentGroceries: 500,
  currentTransportation: 450,
  currentUtilities: 220,
  currentHealthcare: 250,
  currentOther: 350,
  currentChildcare: 0,
  newHousingOverride: false,
  newHousing: 0,
};

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

test("gross-to-net uses state tax and reconciles to gross", () => {
  const texas = estimateTakeHome({ gross: 100000, state: "TX", status: "single" });
  const california = estimateTakeHome({ gross: 100000, state: "CA", status: "single" });

  assert.ok(texas.takeHome > california.takeHome);
  assert.ok(texas.totalTax < california.totalTax);
  assert.ok(Math.abs(texas.takeHome + texas.totalTax - 100000) < 0.01);
  assert.equal(texas.state.tax, 0);
  assert.ok(california.state.tax > 0);
});

test("gross-up finds the salary that produces a target take-home", () => {
  const target = estimateTakeHome({ gross: 100000, state: "TX", status: "single" }).takeHome;
  const gross = grossForTakeHome(target, { state: "TX", status: "single" });
  const result = estimateTakeHome({ gross, state: "TX", status: "single" });

  assert.ok(Math.abs(result.takeHome - target) < 1);
  assert.ok(gross > target, "gross salary should be above take-home");
});

test("gross-up reaches a seven-figure high-income target", () => {
  const target = 714442;
  const options = { state: "CA", status: "single", includeFica: true };
  const gross = grossForTakeHome(target, options);
  const result = estimateTakeHome({ ...options, gross });

  assert.ok(gross > 1300000, `expected a seven-figure gross, got ${gross}`);
  assert.ok(Math.abs(result.takeHome - target) < 1);
});

test("scenario state round-trips and ignores invalid values", () => {
  const fields = [
    {
      key: "city",
      type: "select",
      value: "austin",
      cast: "string",
      options: [
        { value: "austin", label: "Austin" },
        { value: "custom", label: "Custom" },
      ],
    },
    { key: "income", type: "money", value: 72000, min: 0 },
    { key: "custom", type: "toggle", value: false },
    { key: "name", type: "text", value: "", maxlength: 10 },
  ];

  const encoded = encodeState(fields, {
    city: "custom",
    income: 90000,
    custom: true,
    name: "Lisbon",
  });
  const decoded = decodeState(fields, encoded);

  assert.deepEqual(decoded, {
    city: "custom",
    income: 90000,
    custom: true,
    name: "Lisbon",
  });
  assert.equal(encodeState(fields, { city: "austin", income: 72000, custom: false, name: "" }), "");

  const malformed = decodeState(fields, "city=nope&income=abc&custom=1&name=abcdefghijklm");
  assert.equal(malformed.city, undefined);
  assert.equal(malformed.income, undefined);
  assert.equal(malformed.custom, true);
  assert.equal(malformed.name, "abcdefghij");

  const malformedToggle = decodeState(fields, "custom=maybe");
  assert.equal(malformedToggle.custom, undefined);
});

test("city data is complete and the picker is searchable", () => {
  const ids = new Set(CITIES.map((city) => city.id));
  assert.equal(ids.size, CITIES.length);
  assert.ok(CITIES.length >= 60, "the expanded metro list should be broad");

  for (const city of CITIES) {
    assert.ok(city.name, city.id);
    assert.notEqual(city.state, undefined, city.id);
    assert.ok(REGIONS.some((region) => region.id === city.region), city.id);
    assert.ok(city.overall > 0, city.id);
    assert.ok(city.housing > 0, city.id);
  }

  const html = fieldsHTML([
    {
      key: "city",
      label: "City",
      type: "select",
      value: "austin",
      options: [{ value: "austin", label: "Austin" }],
      searchable: true,
      searchPlaceholder: "Search cities",
    },
  ]);
  assert.ok(html.includes('data-filter-for="f-city"'));
  assert.ok(html.includes('placeholder="Search cities"'));
});

test("household factors grow food faster than housing", () => {
  const one = monthlyBreakdown(findCity("us-average"), 1);
  const four = monthlyBreakdown(findCity("us-average"), 4);

  assert.ok(four.total > one.total);
  assert.ok(four.groceries / one.groceries > four.housing / one.housing);
  assert.ok(four.housing > one.housing);
});

test("a custom budget scales the new city and keeps childcare", () => {
  const amounts = {
    housing: 2000,
    groceries: 600,
    transportation: 400,
    utilities: 200,
    healthcare: 300,
    other: 400,
    childcare: 500,
  };
  const scaled = scaleBudget(amounts, findCity("austin"), findCity("new-york"));

  assert.ok(scaled.housing > amounts.housing);
  assert.ok(scaled.childcare > amounts.childcare);
  assert.ok(scaled.total > budgetTotal(amounts));
  assert.equal(budgetTotal(amounts), 4400);
});

test("childcare is available in modeled mode and scales to the new city", () => {
  const output = compute({
    currentCity: "us-average",
    newCity: "new-york",
    currentChildcare: 1200,
  });

  const row = output.rows.find((entry) => entry.label === "Childcare per month");
  assert.ok(row);
  assert.match(row.value, /\$1,200 → \$1,632/);
  assert.ok(output.charts[0].series.some((series) => series.name === "Childcare"));
});

test("custom budget mode includes childcare in the table, chart and payback", () => {
  const output = compute({
    budgetMode: "custom",
    currentHousing: 2000,
    currentChildcare: 1200,
    currentCity: "new-york",
    newCity: "austin",
    movingCosts: 5000,
  });

  assert.ok(output.rows.some((row) => row.label === "Childcare per month"));
  assert.ok(output.charts[0].series.some((series) => series.name === "Childcare"));
  assert.ok(output.rows.some((row) => row.label === "First-year net after moving"));
  assert.ok(output.charts.some((chart) => chart.title === "When the move pays back"));
});

test("the payback chart extends through a long payback", () => {
  const output = compute({
    currentCity: "new-york",
    newCity: "austin",
    movingCosts: 100000,
  });

  const chart = output.charts.find((entry) => entry.title === "When the move pays back");
  assert.ok(chart);
  const lastMonth = Number(chart.labels.at(-1).replace(" mo", ""));
  assert.ok(lastMonth >= 132);
});

test("gross mode warns when the US average has no state tax", () => {
  const output = compute({
    incomeMode: "gross",
    currentCity: "us-average",
    newCity: "austin",
  });

  assert.ok(output.warnings.some((warning) => warning.includes("US average")));
});

test("gross-offer mode shows taxes and a gross keep-pace target", () => {
  const output = compute({
    incomeMode: "gross",
    currentGross: 100000,
    newGross: 120000,
  });

  assert.ok(output.tables.some((table) => table.title === "Estimated taxes on the offers"));
  assert.ok(output.rows.some((row) => row.label === "Gross offer to keep pace"));
  assert.ok(output.rows.some((row) => row.label === "New take-home pay"));
  assert.notEqual(output.kpis.find((kpi) => kpi.label === "Left over each month").value, "—");
  assert.ok(output.hero.note.includes("gross"));
});

test("new-city leftover is shown when current take-home is zero", () => {
  const output = compute({
    incomeMode: "different",
    income: 0,
    newIncome: 90000,
    currentCity: "austin",
    newCity: "new-york",
  });

  const kpi = output.kpis.find((entry) => entry.label === "Left over each month");
  assert.equal(kpi.value, "$2,213");
  assert.ok(!output.warnings.some((warning) => warning.includes("new-city take-home")));
});

test("intentional $0 current housing is not warned about", () => {
  const output = compute({ budgetMode: "custom", currentHousing: 0 });
  assert.ok(!output.warnings.some((warning) => warning.includes("housing budget is $0")));
});

test("custom budget can enter $0 housing with the override toggle", () => {
  const output = compute({
    budgetMode: "custom",
    currentCity: "new-york",
    newCity: "austin",
    currentHousing: 2400,
    newHousingOverride: true,
    newHousing: 0,
  });

  const housing = output.table.rows.find((row) => row[0] === "Housing");
  assert.equal(housing[2], "$0");
});

test("handoff links carry the new city numbers and tax assumptions", () => {
  const links = buildHandoffLinks({
    grossMode: true,
    newCity: findCity("new-york"),
    next: {
      housing: 2880,
      utilities: 299.2,
      groceries: 680,
      transportation: 612,
      total: 5287.2,
    },
    newTakeHome: 80000,
    newGross: 110000,
    filingStatus: "single",
    includeFica: false,
  });

  assert.ok(links.some((link) => link.href.startsWith("#/federal-tax?")));
  assert.ok(links.some((link) => link.href.startsWith("#/budget?")));
  assert.ok(links.some((link) => link.href.startsWith("#/emergency-fund?")));
  assert.ok(links.some((link) => link.href.startsWith("#/home-affordability?")));
  assert.ok(
    links.find((link) => link.href.startsWith("#/budget?")).href.includes("housing=2880")
  );

  const taxParams = new URLSearchParams(
    links.find((link) => link.href.startsWith("#/federal-tax?")).href.split("?")[1]
  );
  assert.equal(taxParams.get("grossIncome"), "110000");
  assert.equal(taxParams.get("state"), "NY");
  assert.equal(taxParams.get("k401"), "0");
  assert.equal(taxParams.get("ira"), "0");
  assert.equal(taxParams.get("hsa"), "0");
  assert.equal(taxParams.get("includeFica"), "0");
});

test("take-home handoffs derive gross from the entered new take-home", () => {
  const expected = Math.round(
    grossForTakeHome(80000, { state: "NY", status: "single", includeFica: true })
  );
  const links = buildHandoffLinks({
    grossMode: false,
    newCity: findCity("new-york"),
    next: {
      housing: 2880,
      utilities: 299.2,
      groceries: 680,
      transportation: 612,
      total: 5287.2,
    },
    newTakeHome: 80000,
    newGross: 110000,
    filingStatus: "single",
    includeFica: true,
  });

  const taxParams = new URLSearchParams(
    links.find((link) => link.href.startsWith("#/federal-tax?")).href.split("?")[1]
  );
  const homeParams = new URLSearchParams(
    links.find((link) => link.href.startsWith("#/home-affordability?")).href.split("?")[1]
  );

  assert.equal(taxParams.get("grossIncome"), String(expected));
  assert.notEqual(taxParams.get("grossIncome"), "110000");
  assert.equal(homeParams.get("income"), String(expected));
  const taxLink = links.find((link) => link.href.startsWith("#/federal-tax?"));
  const homeLink = links.find((link) => link.href.startsWith("#/home-affordability?"));
  assert.match(taxLink.description, /take-home/);
  assert.match(taxLink.description, /no pre-tax/);
  assert.match(homeLink.description, /gross equivalent/);
  assert.match(homeLink.description, /single/);
});

test("the take-home tax handoff reproduces the entered take-home on the target page", () => {
  for (const options of [
    { newTakeHome: 90000, filingStatus: "single", includeFica: true },
    { newTakeHome: 120000, filingStatus: "married", includeFica: false },
  ]) {
    const links = buildHandoffLinks({
      grossMode: false,
      newCity: findCity("new-york"),
      next: {
        housing: 2880,
        utilities: 299.2,
        groceries: 680,
        transportation: 612,
        total: 5287.2,
      },
      newGross: 110000,
      ...options,
    });
    const query = links.find((link) => link.href.startsWith("#/federal-tax?")).href.split("?")[1];
    const decoded = decodeState(federalTax.fields, query);
    const values = Object.fromEntries(federalTax.fields.map((field) => [field.key, field.value]));
    Object.assign(values, decoded);

    assert.equal(federalTax.compute(values).hero.value, money(options.newTakeHome));
  }
});

test("take-home and different-income pages do not use the hidden gross default", () => {
  for (const incomeMode of ["same", "different"]) {
    const output = compute({
      incomeMode,
      income: 72000,
      newIncome: 80000,
      newGross: 110000,
    });
    const taxLink = output.links.find((link) => link.href.startsWith("#/federal-tax?"));
    const homeLink = output.links.find((link) => link.href.startsWith("#/home-affordability?"));
    assert.ok(taxLink, incomeMode);
    assert.ok(homeLink, incomeMode);
    const taxParams = new URLSearchParams(taxLink.href.split("?")[1]);
    const homeParams = new URLSearchParams(homeLink.href.split("?")[1]);
    assert.notEqual(taxParams.get("grossIncome"), "110000", incomeMode);
    assert.equal(taxParams.get("grossIncome"), homeParams.get("income"), incomeMode);
  }
});

test("handoffs hide gross-only links when take-home is zero", () => {
  const links = buildHandoffLinks({
    grossMode: false,
    newCity: findCity("new-york"),
    next: { housing: 1, utilities: 1, groceries: 1, transportation: 1, total: 4 },
    newTakeHome: 0,
    newGross: 110000,
    filingStatus: "single",
    includeFica: true,
  });

  assert.ok(!links.some((link) => link.href.startsWith("#/federal-tax?")));
  assert.ok(!links.some((link) => link.href.startsWith("#/home-affordability?")));
  assert.ok(links.some((link) => link.href.startsWith("#/emergency-fund?")));
});

test("the tax handoff reproduces the source take-home on the target page", () => {
  const links = buildHandoffLinks({
    grossMode: true,
    newCity: findCity("new-york"),
    next: {
      housing: 2880,
      utilities: 299.2,
      groceries: 680,
      transportation: 612,
      total: 5287.2,
    },
    newTakeHome: 80000,
    newGross: 120000,
    filingStatus: "single",
    includeFica: false,
  });
  const query = links.find((link) => link.href.startsWith("#/federal-tax?")).href.split("?")[1];
  const decoded = decodeState(federalTax.fields, query);
  const values = Object.fromEntries(federalTax.fields.map((field) => [field.key, field.value]));
  Object.assign(values, decoded);
  const expected = estimateTakeHome({
    gross: 120000,
    state: "NY",
    status: "single",
    includeFica: false,
  }).takeHome;

  assert.equal(federalTax.compute(values).hero.value, money(expected));
});

test("reverse mode ranks cities and respects the targets", () => {
  const output = affordability.compute({
    income: 120000,
    householdSize: 1,
    targetLeftover: 1000,
    targetSavings: 10,
    region: "all",
    limit: "5",
  });

  assert.match(output.hero.label, /cities fit/);
  assert.ok(output.table.rows.length <= 5);
  assert.ok(output.hero.note.includes("left over"));
  assert.ok(output.charts.length > 0);

  const compare = new URLSearchParams(output.links[0].href.split("?")[1]);
  assert.equal(compare.get("income"), "120000");
  assert.equal(compare.get("householdSize"), "1");
  assert.ok(compare.get("currentCity"));
  assert.ok(compare.get("newCity"));

  const decoded = decodeState(page.fields, output.links[0].href.split("?")[1]);
  assert.equal(decoded.income, 120000);
  assert.equal(decoded.householdSize, 1);
  assert.ok(decoded.currentCity);
  assert.ok(decoded.newCity);
});

test("reverse mode shows the closest cities when nothing fits", () => {
  const output = affordability.compute({
    income: 30000,
    householdSize: 4,
    targetLeftover: 5000,
    targetSavings: 50,
    region: "west",
    limit: "5",
  });

  assert.equal(output.hero.label, "No cities fit yet");
  assert.ok(output.warnings.some((warning) => warning.includes("No city")));
  assert.ok(output.table.title.includes("Closest"));
});

test("reverse mode reports both gaps and labels the no-fit city as closest", () => {
  const output = affordability.compute({
    income: 90000,
    householdSize: 1,
    targetLeftover: 500,
    targetSavings: 90,
    region: "all",
    limit: "5",
  });

  assert.equal(output.hero.label, "No cities fit yet");
  assert.equal(output.kpis[0].label, "Closest");
  assert.ok(output.hero.note.includes("savings"));
  assert.ok(!output.hero.note.includes("short by $0"));
  assert.ok(output.table.columns.includes("Savings gap"));
  assert.ok(output.table.rows.length > 0);
  assert.ok(output.table.rows.every((row) => row.length === 6));

  const compare = new URLSearchParams(output.links[0].href.split("?")[1]);
  assert.equal(compare.get("income"), "90000");
  assert.equal(compare.get("householdSize"), "1");
  assert.ok(compare.get("currentCity"));
  assert.ok(compare.get("newCity"));
});
