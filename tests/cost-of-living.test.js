import test from "node:test";
import assert from "node:assert/strict";

import page, { cityPresentation } from "../src/pages/cost-of-living.js";

const BASE = {
  currentCity: "austin",
  newCity: "new-york",
  income: 72000,
  householdSize: 1,
  currentCityName: "",
  currentCityIndex: 100,
  newCityName: "",
  newCityIndex: 100,
};

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

test("built-in city comparison remains unchanged", () => {
  const output = compute();
  assert.equal(output.hero.label, "Monthly cost in New York, NY");
  assert.equal(output.table.columns[1], "Austin, TX");
  assert.equal(output.charts[0].labels[0], "Austin, TX");
});

test("missing moving costs fall back to zero instead of NaN", () => {
  const output = compute();
  const row = output.rows.find((entry) => entry.label === "First-year net after moving");
  assert.ok(row);
  assert.ok(!row.value.includes("NaN"));
  assert.equal(row.value, "-$9,158");
});

test("a custom city at index 100 matches the US average", () => {
  const output = compute({
    currentCity: "custom",
    currentCityName: "Testville",
    currentCityIndex: 100,
    newCity: "us-average",
  });

  assert.match(output.hero.note, /modeled annual cost is the same/);
  assert.equal(output.rows.find((row) => row.label === "Annual cost change").value, "No change");
  assert.equal(output.kpis[0].value, "$0");
});

test("a custom index scales the modeled budget", () => {
  const output = compute({
    currentCity: "custom",
    currentCityName: "Expensive",
    currentCityIndex: 150,
    newCity: "us-average",
  });

  const total = output.rows.find((row) => row.label === "Total monthly cost").value;
  assert.match(total, /^\$5,055 → \$3,370$/);
});

test("custom indices are clamped to the supported range", () => {
  const low = compute({
    currentCity: "custom",
    currentCityName: "Low",
    currentCityIndex: 0,
    newCity: "us-average",
  });
  assert.equal(low.rows.find((row) => row.label === "Overall cost index").value, "1 → 100");

  const high = compute({
    currentCity: "us-average",
    newCity: "custom",
    newCityName: "High",
    newCityIndex: 9999,
  });
  assert.equal(high.kpis.find((kpi) => kpi.label === "Cost index").value, "500");
  assert.equal(high.rows.find((row) => row.label === "Overall cost index").value, "100 → 500");
});

test("custom names are escaped and blank names use a clear fallback", () => {
  const output = compute({
    currentCity: "custom",
    currentCityName: '<img src=x onerror="x">',
    currentCityIndex: 100,
    newCity: "custom",
    newCityName: "",
    newCityIndex: 90,
  });

  assert.ok(output.hero.note.includes("&lt;img"));
  assert.equal(output.table.columns[1], "&lt;img src=x onerror=&quot;x&quot;&gt;");
  assert.equal(output.hero.label, "Monthly cost in Your new city");
  assert.equal(output.charts[0].labels[1], "Your new city");
});

test("custom presentation drives the field, select and hint text", () => {
  const state = {
    currentCity: "custom",
    currentCityName: "Lisbon, Portugal",
    currentCityIndex: 85,
    newCity: "austin",
  };

  const custom = cityPresentation("currentCity", state, 2);
  assert.equal(custom.visible, true);
  assert.equal(custom.optionText, "Lisbon, Portugal — $47,415/yr");
  assert.equal(custom.title, custom.optionText);
  assert.match(custom.hintText, /At index 85/);

  const builtIn = cityPresentation("currentCity", { ...state, currentCity: "austin" }, 2);
  assert.equal(builtIn.visible, false);
  assert.equal(builtIn.optionText, "Custom city…");
});

test("two identical custom cities trigger the same-city warning", () => {
  const output = compute({
    currentCity: "custom",
    currentCityName: "Twin",
    currentCityIndex: 80,
    newCity: "custom",
    newCityName: "Twin",
    newCityIndex: 80,
  });

  assert.ok(output.warnings.some((warning) => warning.includes("same city")));
  assert.match(output.hero.note, /Pick two different cities/);
});
