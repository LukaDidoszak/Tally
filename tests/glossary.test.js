import test from "node:test";
import assert from "node:assert/strict";

import { GLOSSARY, decorateLabel, glossaryFor } from "../src/lib/glossary.js";
import { fieldsHTML, tableHTML } from "../src/lib/engine.js";

test("every glossary entry is a usable, plain-language definition", () => {
  const terms = Object.keys(GLOSSARY);
  assert.ok(terms.length >= 40, "the glossary should cover the common abbreviations");
  for (const term of terms) {
    assert.ok(term.trim().length > 0, "a glossary term is empty");
    assert.ok(
      GLOSSARY[term].length >= 40,
      `${term} needs a definition long enough to explain the term`
    );
    assert.match(GLOSSARY[term], /[a-z] [a-z]/i, `${term}'s definition should read as prose`);
    assert.ok(
      !/\.\.\.|TODO|lorem/i.test(GLOSSARY[term]),
      `${term}'s definition looks unfinished`
    );
  }
});

test("the decorator wraps a matching term and leaves ordinary labels alone", () => {
  const apy = decorateLabel("Account APY");
  assert.match(apy, /class="term"/);
  assert.match(apy, /data-tip="/);
  assert.match(apy, /Annual percentage yield/);
  assert.match(apy, /^Account <span/);
  assert.equal(decorateLabel("Monthly deposit"), "Monthly deposit");
  assert.equal(decorateLabel("APRIL budget"), "APRIL budget");
  assert.equal(decorateLabel("<strong>APY</strong>"), "<strong>APY</strong>");
  assert.equal(glossaryFor("APR")?.term, "APR");
  assert.equal(glossaryFor("Monthly deposit"), null);
  assert.match(decorateLabel("Beta vs. benchmark"), /Beta — how much/);
  assert.match(decorateLabel("Adjusted basis"), /improvements and certain costs/);
});

test("the engine emits tooltip markup for field labels and table headers", () => {
  const fields = fieldsHTML([
    { key: "apy", label: "Account APY", type: "percent", value: 4 },
  ]);
  assert.match(fields, /class="term"/);
  assert.match(fields, /Annual percentage yield/);

  const table = tableHTML({
    title: "Rates",
    columns: ["APY", "Balance"],
    rows: [["4.0%", "$1,000"]],
  });
  assert.match(table, /class="term"/);
  assert.match(table, /Annual percentage yield/);
});
