import test from "node:test";
import assert from "node:assert/strict";

import { estimateTakeHome } from "../src/lib/take-home.js";
import { ficaTax } from "../src/lib/finance.js";

test("FICA caps Social Security and adds the additional Medicare tax", () => {
  const low = estimateTakeHome({
    gross: 100000,
    state: "TX",
    status: "single",
    includeFica: true,
  });
  assert.equal(low.fica, 7650);

  const high = estimateTakeHome({
    gross: 250000,
    state: "TX",
    status: "single",
    includeFica: true,
  });
  // $184,500 x 6.2% + $250,000 x 1.45% + $50,000 x 0.9%.
  assert.equal(Math.round(high.fica), 15514);
  assert.equal(Math.round(high.ficaDetail.socialSecurity), 11439);
  assert.equal(Math.round(high.ficaDetail.medicare), 3625);
  assert.equal(Math.round(high.ficaDetail.additional), 450);

  const married = estimateTakeHome({
    gross: 250000,
    state: "TX",
    status: "married",
    includeFica: true,
  });
  // The additional 0.9% starts at $250,000 for a married couple filing jointly.
  assert.equal(Math.round(married.fica), 15064);
});

test("FICA can be excluded and the take-home still reconciles to gross", () => {
  const without = estimateTakeHome({
    gross: 250000,
    state: "TX",
    status: "single",
    includeFica: false,
  });
  assert.equal(without.fica, 0);

  const withFica = estimateTakeHome({
    gross: 250000,
    state: "CA",
    status: "single",
    includeFica: true,
  });
  assert.ok(Math.abs(withFica.takeHome + withFica.totalTax - 250000) < 0.01);
  assert.equal(withFica.fica, ficaTax(250000, "single").total);
});
