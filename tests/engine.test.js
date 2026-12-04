import test from "node:test";
import assert from "node:assert/strict";

import { fieldsHTML, normalizeNumberValue } from "../src/lib/engine.js";

test("normalizeNumberValue handles blank and out-of-range custom indices", () => {
  const field = { value: 100, min: 1, max: 500 };

  assert.equal(normalizeNumberValue(field, ""), 100);
  assert.equal(normalizeNumberValue(field, "0"), 1);
  assert.equal(normalizeNumberValue(field, "9999"), 500);
  assert.equal(normalizeNumberValue(field, "85"), 85);
  assert.equal(normalizeNumberValue(field, "not a number"), 100);
});

test("text field markup escapes values and placeholders", () => {
  const html = fieldsHTML([
    {
      key: "cityName",
      label: "City",
      type: "text",
      value: '"><script>alert(1)</script>',
      placeholder: '"City"',
    },
  ]);

  assert.ok(html.includes('value="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"'));
  assert.ok(html.includes('placeholder="&quot;City&quot;"'));
  assert.ok(!html.includes("<script>"));
});

test("conditional fields are marked for the engine to show and hide", () => {
  const html = fieldsHTML([
    {
      key: "quickSalary",
      label: "Salary",
      type: "money",
      value: 85000,
      showWhen: (state) => state.mode !== "history",
    },
  ]);

  assert.ok(html.includes('data-field-key="quickSalary"'));
  assert.ok(html.includes("hidden"));
});

test("conditional toggle fields use the same wrapper visibility contract", () => {
  const html = fieldsHTML([
    {
      key: "includeBonus",
      label: "Include bonus",
      type: "toggle",
      value: true,
      showWhen: (state) => state.mode === "bonus",
    },
  ]);

  assert.ok(html.includes('data-field-key="includeBonus"'));
  assert.ok(html.includes("hidden"));
});
