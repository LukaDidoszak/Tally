import test from "node:test";
import assert from "node:assert/strict";

import socialSecurity, { parseEarningsHistory } from "../src/pages/social-security.js";
import {
  benefitProfile,
  fullRetirementAge,
  primaryInsuranceAmount,
} from "../src/lib/social-security.js";

function defaults(page) {
  return Object.fromEntries(page.fields.map((field) => [field.key, field.value]));
}

test("the default benefit follows the 2026 bend points and rounds down to the dollar", () => {
  const out = socialSecurity.compute(defaults(socialSecurity));
  assert.equal(out.hero.value, "$3,012");
  assert.equal(
    out.rows.find((row) => row.label === "Average indexed monthly earnings (AIME)").value,
    "$7,083.33"
  );
  assert.equal(
    out.rows.find((row) => row.label === "Primary insurance amount (PIA)").value,
    "$3,012.50"
  );
  assert.equal(out.rows.find((row) => row.label === "Monthly benefit").value, "$3,012");
  assert.equal(out.rows.find((row) => row.label === "Annual benefit").value, "$36,144");
});

test("claiming at 62 cuts the benefit by 30% at a full retirement age of 67", () => {
  const out = socialSecurity.compute({ ...defaults(socialSecurity), claimAge: 62 });
  assert.equal(out.hero.value, "$2,108");
  assert.match(out.rows.find((row) => row.label === "Claiming adjustment").value, /30\.0%/);
  assert.equal(out.rows.find((row) => row.label === "Annual benefit").value, "$25,296");
  assert.ok(out.warnings.some((warning) => warning.includes("permanently reduces")));
});

test("claiming at 70 adds 24% and stops there", () => {
  const out = socialSecurity.compute({ ...defaults(socialSecurity), claimAge: 70 });
  assert.equal(out.hero.value, "$3,735");
  assert.equal(out.rows.find((row) => row.label === "Claiming adjustment").value, "+24.0%");
  assert.equal(out.rows.find((row) => row.label === "Annual benefit").value, "$44,820");
});

test("full retirement age follows the statutory birth-year table", () => {
  assert.deepEqual(fullRetirementAge(1954), { years: 66, months: 0, monthsTotal: 792 });
  assert.deepEqual(fullRetirementAge(1959), { years: 66, months: 10, monthsTotal: 802 });
  assert.deepEqual(fullRetirementAge(1965), { years: 67, months: 0, monthsTotal: 804 });
  assert.deepEqual(fullRetirementAge(1937), { years: 65, months: 0, monthsTotal: 780 });
});

test("the PIA is capped at the 2026 maximum for very high earnings", () => {
  const pia = primaryInsuranceAmount(250000);
  assert.equal(pia.capped, true);
  assert.equal(pia.pia, 4152);
  const out = socialSecurity.compute({
    ...defaults(socialSecurity),
    currentSalary: 250000,
  });
  assert.equal(out.hero.value, "$4,152");
  assert.ok(out.warnings.some((warning) => warning.includes("maximum")));
});

test("zero earnings produce a clean zero, not NaN or an invented benefit", () => {
  const out = socialSecurity.compute({
    ...defaults(socialSecurity),
    currentSalary: 0,
  });
  assert.equal(out.hero.value, "$0");
  assert.ok(out.warnings.some((warning) => warning.includes("above $0")));
  for (const row of out.rows) {
    assert.ok(!/NaN|Infinity/.test(String(row.value)), row.label);
  }
});

test("the chart and tables cover the selected life expectancy and align their series", () => {
  const out = socialSecurity.compute({ ...defaults(socialSecurity), lifeExpectancy: 70 });
  const chart = out.charts[0];
  assert.equal(chart.labels.length, 9);
  for (const series of chart.series) {
    assert.equal(series.values.length, chart.labels.length);
    assert.ok(series.values.every(Number.isFinite));
  }
  assert.equal(out.tables[0].rows.length, 4);
  assert.equal(out.tables[0].columns.length, 5);
  assert.equal(out.tables[1].rows.length, 9);
  assert.equal(out.tables[1].columns.length, 4);
  for (const table of out.tables) {
    for (const row of table.rows) assert.equal(row.length, table.columns.length);
  }
});

test("quick mode turns a current salary and years worked into an average", () => {
  const out = socialSecurity.compute({
    ...defaults(socialSecurity),
    currentSalary: 100000,
    yearsWorked: 20,
  });
  assert.equal(
    out.rows.find((row) => row.label === "Average annual covered earnings").value,
    "$57,143"
  );
  assert.ok(out.warnings.some((warning) => warning.includes("15 years with no covered earnings")));
});

 test("the break-even ages are ordered and the page reports its metadata", () => {
  const out = socialSecurity.compute(defaults(socialSecurity));
  assert.equal(out.rows.find((row) => row.label === "Break-even: age 62 vs. FRA").value, "Age 78 yr 8 mo");
  assert.equal(out.rows.find((row) => row.label === "Break-even: FRA vs. age 70").value, "Age 82 yr 6 mo");
  assert.equal(socialSecurity.id, "social-security");
  assert.equal(socialSecurity.title, "Social Security Benefit & Claiming Calculator");
  assert.equal(socialSecurity.category, "planning");
  assert.equal(socialSecurity.icon, "withdraw");
  assert.equal(socialSecurity.fields.find((field) => field.key === "estimateMode").cast, "string");
  assert.ok(out.notes.length >= 5);
});

test("earnings-history mode parses labelled amounts and uses the highest 35 years", () => {
  assert.deepEqual(parseEarningsHistory("2014: $42,000\n2015 44,500\nno entry\n2016: 47,000"), [
    42000, 44500, 47000,
  ]);
  assert.deepEqual(parseEarningsHistory("Year 2020 earnings $60,000\n$30,000"), [60000, 30000]);

  const out = socialSecurity.compute({
    ...defaults(socialSecurity),
    estimateMode: "history",
    earningsHistory: "2014: 42000\n2015: 44500\n2016: 47000",
  });
  const average = out.rows.find((row) => row.label === "Average annual covered earnings").value;
  assert.equal(average, "$3,814");
  assert.ok(out.warnings.some((warning) => warning.includes("divides by 35")));
  assert.ok(out.warnings.some((warning) => warning.includes("3 years")));
});

test("earnings-history mode caps each year at the 2026 wage base", () => {
  const out = socialSecurity.compute({
    ...defaults(socialSecurity),
    estimateMode: "history",
    earningsHistory: "250000\n250000\n250000",
  });
  assert.equal(
    out.rows.find((row) => row.label === "Average annual covered earnings").value,
    "$15,814"
  );
  assert.ok(out.warnings.some((warning) => warning.includes("wage base")));
});

test("a benefit profile keeps the annual amount tied to the rounded monthly benefit", () => {
  const profile = benefitProfile({
    birthYear: 1965,
    averageAnnualEarnings: 85000,
    claimAge: 67,
  });
  assert.equal(profile.pia, 3012.5);
  assert.equal(profile.factor, 1);
  assert.equal(profile.monthly, 3012.5);
  assert.equal(profile.displayMonthly, 3012);
  assert.equal(profile.annual, 36144);
});
