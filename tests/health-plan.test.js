import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/health-plan.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

test("the default plans total premiums plus member cost at the expected spend", () => {
  const output = compute();

  // Plan A: $5,400 premiums + $2,000 deductible + 20% of the next $2,000 = $7,800.
  assert.equal(row(output, "Plan A premiums (year)"), "$5,400");
  assert.equal(row(output, "Plan A care at $4,000"), "$2,400");
  assert.equal(row(output, "Plan A total"), "$7,800");

  // Plan B: $3,600 premiums + the full $4,000 deductible = $7,600.
  assert.equal(row(output, "Plan B premiums (year)"), "$3,600");
  assert.equal(row(output, "Plan B care at $4,000"), "$4,000");
  assert.equal(row(output, "Plan B total"), "$7,600");

  assert.equal(output.hero.label, "Lower-cost plan: Plan B");
  assert.equal(output.hero.value, "$7,600");
  assert.equal(row(output, "Annual difference"), "$200");
});

test("the break-even spending level is where the two totals cross", () => {
  const output = compute();

  // $5,400 + $2,000 + 20% x (S - $2,000) = $3,600 + S  =>  S = $4,250.
  assert.equal(row(output, "Break-even medical spending"), "$4,250");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Break-even spending").value,
    "$4,250"
  );

  for (const spend of [0, 2500, 10000]) {
    assert.equal(row(compute({ spend }), "Break-even medical spending"), "$4,250");
  }
});

test("the cheaper plan flips above the break-even point", () => {
  const below = compute({ spend: 2500 });
  assert.equal(below.hero.label, "Lower-cost plan: Plan B");

  const above = compute({ spend: 10000 });
  assert.equal(above.hero.label, "Lower-cost plan: Plan A");
  assert.equal(row(above, "Plan A total"), "$9,000");
  assert.equal(row(above, "Plan B total"), "$10,100");
});

test("the out-of-pocket maximum caps member costs at catastrophic spending", () => {
  const output = compute({ spend: 100000 });

  // Plan A caps care at $7,000; Plan B caps at $9,000.
  assert.equal(row(output, "Plan A care at $100,000"), "$7,000");
  assert.equal(row(output, "Plan B care at $100,000"), "$9,000");
  assert.equal(row(output, "Plan A total"), "$12,400");
  assert.equal(row(output, "Plan B total"), "$12,600");
  assert.equal(output.hero.label, "Lower-cost plan: Plan A");
});

test("HSA and FSA tax savings use the marginal rate", () => {
  const output = compute();

  assert.equal(row(output, "HSA tax savings"), "$720");
  assert.equal(row(output, "FSA tax savings"), "$240");
  assert.equal(row(output, "Cost after tax savings"), "$6,640");
  // Premiums + the larger of contributions or care: $3,600 + max($4,000, $4,000).
  assert.equal(row(output, "Cash outlay (premiums + contributions or care)"), "$7,600");
  assert.equal(
    output.kpis.find((entry) => entry.label === "Cost after tax savings").value,
    "$6,640"
  );

  const noAccounts = compute({ hsa: 0, fsa: 0 });
  assert.equal(row(noAccounts, "Cost after tax savings"), "$7,600");
  assert.equal(row(noAccounts, "Cash outlay (premiums + contributions or care)"), "$7,600");

  const huge = compute({ hsa: 100000, fsa: 0 });
  assert.equal(row(huge, "Cost after tax savings"), "$0");
  assert.equal(row(huge, "Cash outlay (premiums + contributions or care)"), "$103,600");
  assert.ok(huge.warnings.some((warning) => warning.includes("larger than the expected care cost")));
  assert.ok(!noAccounts.warnings.some((warning) => warning.includes("usually makes you ineligible")));
});

test("contributions above the 2026 HSA limit and odd plan data are flagged", () => {
  const output = compute({ hsa: 5000, oopA: 1000 });

  assert.ok(output.warnings.some((warning) => warning.includes("2026 self-only HSA")));
  assert.ok(output.warnings.some((warning) => warning.includes("out-of-pocket maximum is below its deductible")));
  assert.equal(row(output, "Plan A care at $4,000"), "$1,000");
});

test("zero spending still charges both premiums", () => {
  const output = compute({ spend: 0, hsa: 0, fsa: 0 });

  assert.equal(row(output, "Plan A total"), "$5,400");
  assert.equal(row(output, "Plan B total"), "$3,600");
  assert.equal(output.hero.label, "Lower-cost plan: Plan B");
  assert.ok(output.warnings.some((warning) => warning.includes("full annual premium")));
});

test("a plan that starts cheaper but is overtaken still reports the crossing", () => {
  // Plan A starts $1,800 cheaper at $0 but has a $8,000 deductible and 40% coinsurance.
  // Plan B costs more in premiums but covers care fully, so it wins at high spending.
  const crossed = compute({
    premiumA: 300,
    premiumB: 450,
    deductibleA: 8000,
    coinsA: 40,
    oopA: 12000,
    deductibleB: 0,
    coinsB: 0,
    oopB: 0,
    spend: 10000,
  });

  assert.equal(row(crossed, "Break-even medical spending"), "$1,800");
  assert.equal(crossed.hero.label, "Lower-cost plan: Plan B");

  // A plan that is cheaper at every level is labeled that way, not as a crossing.
  const always = compute({ premiumA: 100, premiumB: 500 });
  assert.equal(row(always, "Break-even medical spending"), "Plan A always");
  assert.ok(always.warnings.some((warning) => warning.includes("Plan A is cheaper at every spending level")));

  // Equal premiums but a much lower deductible for Plan A: equal at $0, then A wins.
  const equalPremium = compute({ premiumA: 300, premiumB: 300, spend: 4000 });
  assert.equal(row(equalPremium, "Break-even medical spending"), "Same at $0");
  assert.equal(equalPremium.hero.label, "Lower-cost plan: Plan A");
  assert.equal(row(equalPremium, "Plan A total"), "$6,000");

  // Identical plans stay tied at every level.
  const identical = compute({
    premiumA: 300,
    premiumB: 300,
    deductibleB: 2000,
    coinsB: 20,
    oopB: 7000,
  });
  assert.equal(row(identical, "Break-even medical spending"), "Tie at every level");
  assert.equal(identical.hero.label, "Both plans cost the same");
  assert.equal(row(identical, "Cash outlay (Plan A)"), "$7,600");
  assert.equal(row(identical, "Cash outlay (Plan B)"), "$7,600");
  assert.ok(!identical.rows.some((entry) => entry.label === "Cash outlay (premiums + contributions or care)"));
});

test("the charts line up and the spending table covers six levels", () => {
  const output = compute();

  for (const chart of output.charts) {
    for (const series of chart.series) {
      assert.equal(series.values.length, chart.labels.length);
    }
  }

  assert.equal(output.table.rows.length, 6);
  assert.deepEqual(output.table.rows[0], ["$0", "$5,400", "$3,600", "Plan B"]);
  assert.deepEqual(output.table.rows.at(-1), ["$20,000", "$11,000", "$12,600", "Plan A"]);
});

test("the page reports its metadata and honest notes", () => {
  const output = compute();

  assert.equal(page.id, "health-plan");
  assert.equal(page.category, "budgeting");
  assert.equal(page.icon, "shield");
  assert.ok(page.fields.some((field) => field.key === "deductibleA"));
  assert.ok(output.notes.length >= 6);
  assert.ok(output.links.every((link) => link.href.startsWith("#/")));
});
