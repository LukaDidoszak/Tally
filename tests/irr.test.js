import test from "node:test";
import assert from "node:assert/strict";

import {
  annuityFV,
  annuityPV,
  discountedPaybackYears,
  irr,
  npv,
  paybackYears,
  perpetuityPV,
  wacc,
  xirr,
} from "../src/lib/irr.js";

test("npv discounts each cash flow and irr reverses it", () => {
  const flows = [-1000, 500, 500, 500];
  assert.ok(Math.abs(npv(10, flows) - 243.43) < 0.05);
  const rate = irr(flows);
  assert.ok(rate !== null && Math.abs(rate - 23.375) < 0.02);
  assert.ok(Math.abs(npv(rate, flows)) < 0.01);
});

test("irr returns null when the cash flows cannot have a solution", () => {
  assert.equal(irr([100, 200, 300]), null);
  assert.equal(irr([-100, -50]), null);
  assert.equal(irr([0]), null);
});

test("xirr annualizes dated cash flows on an actual/365 basis", () => {
  const rate = xirr([
    { date: "2026-01-01", amount: -10000 },
    { date: "2027-01-01", amount: 11000 },
  ]);
  assert.ok(rate !== null && Math.abs(rate - 10) < 0.05);

  const spread = xirr([
    { date: "2026-01-01", amount: -10000 },
    { date: "2026-07-01", amount: 4000 },
    { date: "2027-01-01", amount: 7000 },
  ]);
  assert.ok(spread !== null && spread > 0);
});

test("annuity and perpetuity values match the closed-form results", () => {
  const pv = annuityPV({ payment: 100, ratePct: 6, years: 10 });
  assert.ok(Math.abs(pv - 9007.35) < 5, `annuity PV was ${pv}`);
  const fv = annuityFV({ payment: 100, ratePct: 6, years: 10 });
  assert.ok(Math.abs(fv - 16387.93) < 10, `annuity FV was ${fv}`);
  assert.ok(Math.abs(perpetuityPV({ payment: 1000, ratePct: 5, growthPct: 2 }) - 33333.33) < 1);
  assert.equal(perpetuityPV({ payment: 1000, ratePct: 2, growthPct: 5 }), null);
});

test("wacc blends after-tax debt and equity costs", () => {
  const rate = wacc({
    equityValue: 600000,
    debtValue: 400000,
    costOfEquityPct: 10,
    costOfDebtPct: 5,
    taxRatePct: 25,
  });
  assert.ok(Math.abs(rate - 7.5) < 1e-9);
});

test("payback helpers report fractional years and missing recovery", () => {
  assert.equal(paybackYears([-1000, 400, 400, 400]), 2.5);
  assert.equal(paybackYears([-1000, 100, 100]), null);
  const discounted = discountedPaybackYears([-1000, 600, 600], 10);
  assert.ok(discounted !== null && discounted > 1 && discounted < 2);
});
