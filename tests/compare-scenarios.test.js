import test from "node:test";
import assert from "node:assert/strict";

import page, {
  COMPARE_SCENARIOS,
  getScenario,
  scenarioPageIds,
} from "../src/pages/compare-scenarios.js";

const ALLOWED_PAGES = new Set([
  "mortgage",
  "rent-vs-buy",
  "mortgage-refinance",
  "major-purchase",
  "personal-loan",
  "auto-lease",
  "auto-loan",
  "auto-refinance",
  "roth-vs-traditional",
  "roth-401k",
  "tvm",
  "fuel-ev",
  "vehicle-cost",
  "health-plan",
  "college-savings",
  "investing",
  "social-security",
  "fire",
  "self-employment",
  "home-equity-decisions",
  "student-loan-repayment",
  "life-insurance",
]);

test("the comparison wrapper exposes exactly 19 unique presets", () => {
  assert.equal(COMPARE_SCENARIOS.length, 19);
  assert.equal(new Set(COMPARE_SCENARIOS.map((scenario) => scenario.id)).size, 19);
});

test("every preset has two populated sides and a page that will exist", () => {
  for (const scenario of COMPARE_SCENARIOS) {
    assert.ok(scenario.id, "preset without an id");
    assert.ok(scenario.label, `${scenario.id} has no label`);
    assert.ok(scenario.left?.pageId, `${scenario.id} has no left page`);
    assert.ok(scenario.right?.pageId, `${scenario.id} has no right page`);
    assert.ok(scenario.left?.label, `${scenario.id} has no left label`);
    assert.ok(scenario.right?.label, `${scenario.id} has no right label`);
    assert.ok(scenario.note, `${scenario.id} has no note`);
    for (const pageId of scenarioPageIds(scenario)) {
      assert.ok(ALLOWED_PAGES.has(pageId), `${scenario.id} points at unknown page ${pageId}`);
    }
  }
});

test("the fallback lookup returns the first preset for unknown ids", () => {
  assert.equal(getScenario("not-a-preset").id, COMPARE_SCENARIOS[0].id);
  assert.equal(getScenario("gas-vs-ev").id, "gas-vs-ev");
});

test("the page is registered metadata for the shell", () => {
  assert.equal(page.id, "compare-scenarios");
  assert.equal(page.category, "planning");
  assert.equal(typeof page.render, "function");
  assert.ok(page.title && page.navTitle && page.blurb && page.lede);
});
