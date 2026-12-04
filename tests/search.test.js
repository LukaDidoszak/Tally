import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { pages } from "../src/pages/index.js";
import { SEARCH_ALIASES, searchMatchCount, searchPages } from "../src/lib/search.js";

const calculators = pages.filter((page) => page.id !== "home");
const ids = (query, limit = 8) => searchPages(query, calculators, limit).map((page) => page.id);

describe("calculator search", () => {
  it("returns nothing for a blank or nonsense query", () => {
    assert.deepEqual(searchPages("", calculators), []);
    assert.deepEqual(searchPages("   ", calculators), []);
    assert.deepEqual(ids("zzzzqx"), []);
  });

  it("puts an exact calculator name first", () => {
    assert.equal(ids("mortgage")[0], "mortgage");
    assert.equal(ids("401k")[0], "401k");
    assert.equal(ids("monte carlo")[0], "monte-carlo");
  });

  it("finds pages from a plain-language problem instead of the page name", () => {
    assert.equal(ids("mortgage payment", 3)[0], "mortgage");
    assert.equal(ids("mortgage rate", 3)[0], "mortgage");
    assert.equal(ids("medical", 3)[0], "health-plan");
    assert.equal(ids("doctor", 3)[0], "health-plan");
    for (const query of ["medical", "doctor"]) {
      const results = ids(query, 8);
      assert.equal(results[0], "health-plan");
      assert.ok(results.slice(0, 4).includes("hsa-fsa"));
      assert.ok(results.slice(0, 4).includes("insurance-checkup"));
      assert.ok(!results.includes("social-security-tax"));
      assert.ok(!results.includes("net-worth-percentile"));
      assert.ok(!results.includes("total-compensation"));
    }
    assert.ok(ids("payment", 5).length >= 3);
    assert.ok(ids("house payment", 3).includes("mortgage"));
    assert.ok(ids("paycheck", 4).some((id) => id === "federal-tax" || id === "bonus-tax"));
    assert.ok(ids("kid", 5).some((id) => id === "childcare" || id === "college-cost"));
    assert.ok(ids("car", 5).some((id) => id === "auto-loan" || id === "auto-lease"));
    assert.ok(ids("retire", 8).some((id) => id === "retirement-income" || id === "fire"));
    assert.ok(ids("home loan", 3).includes("mortgage"));
    assert.ok(ids("business worth", 3).includes("business-valuation"));
  });

  it("tolerates common typos and partial words", () => {
    assert.equal(ids("morgage")[0], "mortgage");
    assert.ok(ids("refinanc", 3).includes("mortgage-refinance"));
    assert.ok(ids("retirment", 5).some((id) => id.startsWith("retirement")));
  });

  it("does not let a single vague body word swamp the named page", () => {
    const results = ids("loan", 8);
    assert.ok(results.length >= 3);
    assert.ok(results.includes("loan-comparison"));
    assert.ok(results.includes("personal-loan"));
  });

  it("keeps search aliases aligned with the calculator registry", () => {
    const idsInRegistry = new Set(calculators.map((page) => page.id));
    for (const id of Object.keys(SEARCH_ALIASES)) {
      assert.ok(idsInRegistry.has(id), `alias for unknown calculator: ${id}`);
    }
  });

  it("counts matches beyond the visible result limit", () => {
    assert.ok(searchMatchCount("tax", calculators) > 8);
    assert.equal(searchMatchCount("zzzzqx", calculators), 0);
  });

  it("never returns a page without the requested concept", () => {
    for (const id of ids("college", 5)) {
      const page = calculators.find((entry) => entry.id === id);
      const text = `${page.title} ${page.blurb} ${page.id}`.toLowerCase();
      assert.ok(
        ["college", "student", "529", "school", "education", "tuition"].some((term) =>
          text.includes(term)
        ),
        `${id} should be a college-related page`
      );
    }
  });
});
