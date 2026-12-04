import test from "node:test";
import assert from "node:assert/strict";

import page from "../src/pages/custom-calculator.js";
import { evaluateFormula, parseVariables } from "../src/lib/formula.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

test("operator precedence and parentheses follow ordinary arithmetic", () => {
  assert.equal(evaluateFormula("2 + 3 * 4").value, 14);
  assert.equal(evaluateFormula("(2 + 3) * 4").value, 20);
  assert.equal(evaluateFormula("-2^2").value, -4);
  assert.equal(evaluateFormula("2^3^2").value, 512);
  assert.equal(evaluateFormula("2 * -3").value, -6);
});

test("variables are substituted and evaluated", () => {
  const result = evaluateFormula("principal * (1 + rate / 100) ^ years", {
    principal: 1000,
    rate: 5,
    years: 10,
  });
  assert.equal(result.error, null);
  assert.ok(Math.abs(result.value - 1628.894626777442) < 0.0001);
  assert.match(result.substituted, /principal|1000/);
});

test("the function allowlist works and rejects unknown functions", () => {
  assert.equal(evaluateFormula("min(3, 1 + 1)").value, 2);
  assert.equal(evaluateFormula("max(2, 9, 4)").value, 9);
  assert.equal(evaluateFormula("round(2.345, 2)").value, 2.35);
  assert.equal(evaluateFormula("abs(-7)").value, 7);
  assert.match(evaluateFormula("sqrt(9)").error, /Unknown function/);
});

test("invalid syntax, unknown names and division by zero return errors", () => {
  assert.match(evaluateFormula("2 +").error, /ends unexpectedly/);
  assert.match(evaluateFormula("2 + nope").error, /Unknown name/);
  assert.match(evaluateFormula("1 / 0").error, /Division by zero/);
  assert.match(evaluateFormula("1; 2").error, /Unsupported character/);
  assert.match(evaluateFormula("").error, /Enter a formula/);
});

test("JavaScript-looking input is not executed", () => {
  const result = evaluateFormula("globalThis.alert(1)");
  assert.ok(result.error);
  assert.equal(result.value, null);

  const constructor = evaluateFormula("constructor.constructor('return 1')()");
  assert.ok(constructor.error);
  assert.equal(constructor.value, null);
});

test("variable lines support comments, whitespace and invalid-line warnings", () => {
  const parsed = parseVariables("a = 2\n# comment\nb=3.5 // note\nbad line\nc = 1e2");
  assert.deepEqual(parsed.values, { a: 2, b: 3.5, c: 100 });
  assert.equal(parsed.warnings.length, 1);
  assert.match(parsed.warnings[0], /Line 4/);
});

test("the default page result is formatted as dollars", () => {
  const output = compute();
  assert.equal(output.hero.label, "Future value");
  assert.equal(output.hero.value, "$1,628.89");
  assert.equal(output.rows.at(-1).value, "$1,628.89");
  assert.equal(output.table.rows.length, 3);
});

test("an invalid formula produces a warning and no fabricated result", () => {
  const output = compute({ formula: "principal +" });
  assert.equal(output.hero.value, "—");
  assert.ok(output.warnings.some((warning) => warning.includes("ends unexpectedly")));
});

test("percent and years display units format the same number differently", () => {
  assert.equal(compute({ formula: "5", unit: "percent" }).hero.value, "5.00%");
  assert.equal(compute({ formula: "5", unit: "years" }).hero.value, "5.00 yrs");
});
