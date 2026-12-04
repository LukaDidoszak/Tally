import test from "node:test";
import assert from "node:assert/strict";

import page, { EVENT_PRESETS } from "../src/pages/life-event-budget.js";

const BASE = Object.fromEntries(page.fields.map((field) => [field.key, field.value]));

function compute(overrides = {}) {
  return page.compute({ ...BASE, ...overrides });
}

function row(output, label) {
  return output.rows.find((entry) => entry.label === label)?.value;
}

function presetValues(event) {
  const preset = EVENT_PRESETS[event];
  return Object.fromEntries([
    ["event", event],
    ...preset.defaults.map((value, index) => [`line${index + 1}`, value]),
  ]);
}

test("the default wedding worksheet totals lines, contingency and a planning range", () => {
  const output = compute();

  assert.equal(output.hero.value, "$34,100");
  assert.equal(row(output, "Line-item subtotal"), "$31,000");
  assert.equal(row(output, "Contingency (10%)"), "$3,100");
  assert.equal(row(output, "Planning estimate"), "$34,100");
  assert.equal(row(output, "Low end (-15%)"), "$28,985");
  assert.equal(row(output, "High end (+15%)"), "$39,215");
  assert.equal(row(output, "Per guest"), "$341");
  assert.match(output.hero.note, /estimate, not a quote/);
});

test("every event preset uses the same eight editable lines and a coherent total", () => {
  for (const [event, preset] of Object.entries(EVENT_PRESETS)) {
    assert.equal(preset.lines.length, 8, event);
    assert.equal(preset.defaults.length, 8, event);

    const output = page.compute({
      ...BASE,
      ...presetValues(event),
      guestCount: 50,
      contingencyPct: 10,
    });
    const subtotal = preset.defaults.reduce((sum, value) => sum + value, 0);
    assert.equal(row(output, "Line-item subtotal"), `$${subtotal.toLocaleString("en-US")}`);
    assert.equal(row(output, "Planning estimate"), `$${Math.round(subtotal * 1.1).toLocaleString("en-US")}`);
    assert.equal(output.table.rows.length, 8);
    assert.equal(output.charts[0].labels.length, 3);
  }
});

test("the through-age-17 child preset covers every band and reconciles", () => {
  const output = compute({ ...presetValues("child18"), contingencyPct: 10, guestCount: 50 });

  assert.equal(EVENT_PRESETS.child18.defaults.reduce((sum, value) => sum + value, 0), 357000);
  assert.equal(row(output, "Line-item subtotal"), "$357,000");
  assert.equal(row(output, "Planning estimate"), "$392,700");
  assert.ok(output.rows[0].label.includes("0–2"));
  assert.ok(output.rows[4].label.includes("15–17"));
  assert.equal(row(output, "Per guest"), undefined);
  assert.equal(output.kpis.find((kpi) => kpi.label === "Per guest").note, "Not used for this event");
  assert.match(output.charts[0].subtitle, /College costs are separate/);
});

test("switching event labels does not rename the persisted line keys", () => {
  const output = compute({ event: "vacation" });

  assert.equal(output.rows[0].label, "Flights & transport");
  assert.equal(output.rows[7].label, "Buffer");
  assert.equal(output.rows[0].key, "line1");
  assert.equal(output.table.rows[0][0], "Flights & transport");
});

test("a zero worksheet reports zero and warns instead of inventing a number", () => {
  const output = compute({
    line1: 0,
    line2: 0,
    line3: 0,
    line4: 0,
    line5: 0,
    line6: 0,
    line7: 0,
    line8: 0,
    guestCount: 0,
    contingencyPct: 0,
  });

  assert.equal(output.hero.value, "$0");
  assert.equal(row(output, "Planning estimate"), "$0");
  assert.equal(row(output, "Per guest"), undefined);
  assert.ok(output.warnings.some((warning) => warning.includes("at least one line item")));
  assert.ok(output.rows.every((entry) => !String(entry.value).includes("NaN")));
});

test("a renovation with too little contingency gets a specific warning", () => {
  const output = page.compute({
    ...BASE,
    ...presetValues("renovation"),
    contingencyPct: 5,
  });

  assert.ok(output.warnings.some((warning) => warning.includes("construction contingency")));
});

test("the page is a budgeting worksheet with visible caveats and working links", () => {
  assert.equal(page.id, "life-event-budget");
  assert.equal(page.category, "budgeting");
  assert.equal(page.icon, "wallet");
  assert.equal(page.fields.filter((field) => field.group === "Line items").length, 8);
  assert.ok(outputNotes().some((note) => note.includes("not a quote")));
  assert.ok(page.links === undefined || page.links.every((link) => link.href.startsWith("#/")));
  assert.ok(page.sources.length >= 1);
});

function outputNotes() {
  return compute().notes;
}
