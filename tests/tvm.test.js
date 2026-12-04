import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/tvm.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function dollars(value) {
  return Number(String(value).replace(/[$,+]/g, ""));
}

test("the default plan reconciles contributions, growth and the ending balance", () => {
  const output = compute();

  assert.equal(output.hero.value, "$462,290");
  assert.equal(row(output, "Total contributed"), "$160,000");
  assert.equal(row(output, "Investment growth"), "$302,290");
  assert.equal(
    dollars(row(output, "Total contributed")) + dollars(row(output, "Investment growth")),
    dollars(output.hero.value)
  );
  assert.equal(
    output.kpis.find((kpi) => kpi.label === "Effective APY").value,
    "7.23%"
  );
  assert.equal(output.kpis.find((kpi) => kpi.label === "Rule of 72").value, "10.3 yrs");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Monthly needed").value, "$547");
  assert.equal(output.kpis.find((kpi) => kpi.label === "Rate needed").value, "7.46%");
  assert.equal(row(output, "Years to target"), "26.0 yrs");
});

test("a 0% rate grows the balance only by contributions", () => {
  const output = compute({ rate: 0 });

  assert.equal(output.hero.value, "$160,000");
  assert.equal(row(output, "Investment growth"), "$0");
  assert.equal(
    output.kpis.find((kpi) => kpi.label === "Effective APY").value,
    "0.00%"
  );
  assert.equal(output.kpis.find((kpi) => kpi.label === "Rule of 72").value, "—");
});

test("simple interest pays the lump sum but not the contributions", () => {
  const output = compute({ compounding: "simple" });

  // $10,000 x (1 + 7% x 25 years) = $27,500, plus 300 months x $500 = $150,000.
  assert.equal(output.hero.value, "$177,500");
  assert.equal(row(output, "Investment growth"), "$17,500");
  assert.equal(row(output, "Annual rate for target"), "Not reachable");
  // $500,000 / (1 + 7% x 25) = $181,818.
  assert.equal(row(output, "Present value of target"), "$181,818");
  assert.ok(output.warnings.some((warning) => warning.includes("Simple-interest mode")));
});

test("beginning-of-month contributions earn an extra month", () => {
  const end = compute({ timing: "end" });
  const beginning = compute({ timing: "beginning" });

  assert.ok(dollars(beginning.hero.value) > dollars(end.hero.value));
  assert.ok(dollars(beginning.hero.value) - dollars(end.hero.value) > 1000);
  assert.equal(row(beginning, "Contributions timed"), "Start of month");
});

test("quarterly compounding produces a different effective yield from monthly", () => {
  const quarterly = compute({ compounding: "quarterly" });
  const monthly = compute({ compounding: "monthly" });

  assert.equal(
    quarterly.kpis.find((kpi) => kpi.label === "Effective APY").value,
    "7.19%"
  );
  assert.notEqual(quarterly.hero.value, monthly.hero.value);
});

test("zero inputs still return a coherent, empty plan", () => {
  const output = compute({ present: 0, monthly: 0, target: 0, rate: 0 });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Total contributed"), "$0");
  assert.equal(row(output, "Monthly contribution for target"), "—");
  assert.equal(output.warnings.length, 0);
});

test("every chart series matches its labels and holds finite numbers", () => {
  for (const output of [compute(), compute({ compounding: "simple" }), compute({ rate: 0 })]) {
    for (const chart of output.charts) {
      assert.ok(chart.labels.length > 0, chart.title);
      for (const series of chart.series) {
        assert.equal(series.values.length, chart.labels.length, chart.title);
        assert.ok(series.values.every((value) => Number.isFinite(value)), chart.title);
      }
    }
  }
});

test("the page is an investing calculator with the expected modes", () => {
  assert.equal(page.id, "tvm");
  assert.equal(page.category, "investing");
  assert.deepEqual(
    page.fields.find((field) => field.key === "compounding").options.map((option) => option.value),
    ["monthly", "quarterly", "annual", "continuous", "simple"]
  );
  assert.ok(page.fields.every((field) => field.group));
});
