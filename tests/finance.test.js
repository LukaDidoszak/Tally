import test from "node:test";
import assert from "node:assert/strict";

import { STATES, getState, stateStandardDeduction, stateTax } from "../src/lib/state-tax.js";
import {
  STD_DEDUCTION,
  amortize,
  balanceAt,
  debtToIncome,
  leaseQuote,
  payoffSchedule,
  paydayApr,
  remainingPayPeriods,
  compoundBalance,
  effectiveApy,
  federalTax,
  grow,
  loanPayment,
  loanPrincipal,
  monthsToTarget,
  requiredMinimumDistribution,
  rmdDivisor,
  rmdStartAge,
  simulateDebts,
} from "../src/lib/finance.js";

test("monthly mortgage payment matches a standard amortization", () => {
  const payment = loanPayment(300000, 6, 30);
  assert.ok(Math.abs(payment - 1798.65) < 0.02, `expected ~1798.65, got ${payment}`);
});

test("a zero-rate loan divides principal evenly", () => {
  assert.equal(loanPayment(12000, 0, 1), 1000);
  const result = amortize({ principal: 12000, annualRate: 0, years: 1 });
  assert.equal(result.months, 12);
  assert.equal(result.totalInterest, 0);
});

test("loanPrincipal inverts the monthly payment", () => {
  const payment = loanPayment(25000, 8, 5);
  assert.ok(Math.abs(loanPrincipal(payment, 8, 5) - 25000) < 1);
  assert.equal(loanPrincipal(0, 8, 5), 0);
  assert.equal(loanPrincipal(500, 0, 2), 12000);
});

test("amortization pays off exactly and reconciles totals", () => {
  const result = amortize({ principal: 300000, annualRate: 6, years: 30 });
  assert.equal(result.months, 360);
  assert.equal(result.yearly.length, 30);
  assert.ok(Math.abs(result.totalPaid - (300000 + result.totalInterest)) < 0.01);
  assert.ok(result.schedule[359].balance < 0.01);
});

test("extra principal shortens the term and cuts interest", () => {
  const base = amortize({ principal: 300000, annualRate: 6, years: 30 });
  const extra = amortize({ principal: 300000, annualRate: 6, years: 30, extra: 200 });
  assert.ok(extra.months < base.months);
  assert.ok(extra.totalInterest < base.totalInterest);
  assert.ok(extra.months > 0);
});

test("2026 single federal tax on $100,000 taxable income", () => {
  const result = federalTax(100000, "single");
  assert.equal(Math.round(result.tax), 16712);
  assert.equal(result.marginal, 0.22);
  assert.ok(Math.abs(result.effective - 0.16712) < 1e-9);
  assert.equal(result.rows.length, 3);
  assert.equal(STD_DEDUCTION.single, 16100);
  assert.equal(STD_DEDUCTION.married, 32200);
});

test("2026 married tax uses joint brackets", () => {
  const result = federalTax(100000, "married");
  assert.equal(Math.round(result.tax), 11504);
  assert.equal(result.marginal, 0.12);
});

test("2026 married-filing-separately uses the MFS top bracket", () => {
  const result = federalTax(300000, "mfs");
  assert.equal(result.marginal, 0.35);
  assert.equal(result.rows.length, 6);
});

test("progressive tax starts from zero taxable income", () => {
  assert.equal(federalTax(0, "single").tax, 0);
  // $16,100 of taxable income: 10% of 12,400 plus 12% of 3,700.
  assert.ok(Math.abs(federalTax(16100, "single").tax - 1684) < 0.01);
});

test("compound growth at 7% for ten years", () => {
  const result = grow({ initial: 10000, annualReturn: 7, years: 10 });
  assert.ok(Math.abs(result.balance - 20096.6) < 1);
  assert.equal(result.contributed, 10000);
  assert.ok(Math.abs(result.growth - (result.balance - 10000)) < 1e-9);
});

test("monthly contributions are added to growth", () => {
  const result = grow({ monthly: 500, annualReturn: 0, years: 2 });
  assert.equal(result.balance, 12000);
  assert.equal(result.contributed, 12000);
});

test("CD compounding and effective APY", () => {
  assert.ok(Math.abs(compoundBalance(10000, 5, 1, 1) - 10500) < 0.01);
  assert.ok(effectiveApy(5, 12) > 5);
  assert.ok(Math.abs(effectiveApy(5, 1) - 5) < 1e-9);
  const monthly = compoundBalance(10000, 5, 1, 12);
  assert.ok(monthly > 10500);
});

test("savings target timing", () => {
  const plain = monthsToTarget({ current: 0, target: 1200, monthly: 100, apy: 0 });
  assert.equal(plain.months, 12);
  assert.equal(plain.interest, 0);

  const withInterest = monthsToTarget({ current: 0, target: 1200, monthly: 100, apy: 5 });
  assert.ok(withInterest.months <= 12);

  const stuck = monthsToTarget({ current: 100, target: 1000, monthly: 0, apy: 0 });
  assert.equal(stuck.months, Infinity);
});

test("debt simulation: zero-interest single debt", () => {
  const result = simulateDebts({
    debts: [{ name: "Card", balance: 1000, apr: 0, min: 100 }],
    extra: 0,
  });
  assert.equal(result.months, 10);
  assert.equal(result.totalInterest, 0);
  assert.deepEqual(result.order.map((item) => item.name), ["Card"]);
});

test("avalanche pays less interest than snowball on the same debts", () => {
  const debts = [
    { name: "Small low rate", balance: 1000, apr: 5, min: 50 },
    { name: "Big high rate", balance: 8000, apr: 25, min: 200 },
  ];
  const avalanche = simulateDebts({ debts, extra: 300, strategy: "avalanche" });
  const snowball = simulateDebts({ debts, extra: 300, strategy: "snowball" });
  assert.ok(avalanche.totalInterest <= snowball.totalInterest);
  assert.equal(avalanche.order.length, 2);
  assert.equal(snowball.order.length, 2);
  assert.equal(snowball.order[0].name, "Small low rate");
});

test("state tax: no-income-tax states collect nothing", () => {
  assert.equal(stateTax(100000, "TX").tax, 0);
  assert.equal(stateStandardDeduction("TX", "single"), 0);
  assert.equal(stateStandardDeduction("FL", "married"), 0);
  assert.equal(getState("TX").name, "Texas");
  assert.equal(STATES.length, 51); // 50 states plus DC
});

test("state tax: California progressive brackets", () => {
  const result = stateTax(100000, "CA");
  // 1% to 10,412; 2% to 24,684; 4% to 38,959; 6% to 54,081; 8% to 68,350; 9.3% above.
  assert.ok(Math.abs(result.tax - 5952.84) < 1, `expected ~5952.84, got ${result.tax}`);
  assert.ok(Math.abs(result.marginal - 0.093) < 1e-9);
  assert.equal(result.rows.length, 6);
  assert.equal(stateStandardDeduction("CA", "single"), 5540);
  assert.equal(stateStandardDeduction("CA", "married"), 11080);
});

test("state tax: flat states and joint schedules", () => {
  assert.ok(Math.abs(stateTax(100000, "IL").tax - 4950) < 0.01);
  assert.ok(Math.abs(stateTax(100000, "PA").tax - 3070) < 0.01);

  const single = stateTax(60000, "CA", "single");
  const married = stateTax(60000, "CA", "married");
  assert.ok(married.tax < single.tax, "joint brackets should tax the same income less");

  // Minnesota publishes its own joint schedule instead of doubling the single one.
  assert.ok(stateTax(60000, "MN", "married").tax < stateTax(60000, "MN", "single").tax);
});

test("RMD start age follows SECURE 2.0", () => {
  assert.equal(rmdStartAge(1950), 72);
  assert.equal(rmdStartAge(1951), 73);
  assert.equal(rmdStartAge(1959), 73);
  assert.equal(rmdStartAge(1960), 75);
  assert.equal(rmdStartAge(1990), 75);
});

test("RMD divisors match the Uniform Lifetime Table", () => {
  assert.equal(rmdDivisor(71), 0);
  assert.equal(rmdDivisor(72), 27.4);
  assert.equal(rmdDivisor(73), 26.5);
  assert.equal(rmdDivisor(90), 12.2);
  assert.equal(rmdDivisor(115), 2.9);
  assert.equal(rmdDivisor(120), 2.0);
  assert.equal(rmdDivisor(130), 2.0);
});

test("an RMD is the prior year-end balance divided by the table factor", () => {
  assert.ok(Math.abs(requiredMinimumDistribution(1000000, 73) - 37735.85) < 0.01);
  assert.ok(Math.abs(requiredMinimumDistribution(500000, 90) - 40983.61) < 0.01);
  assert.equal(requiredMinimumDistribution(1000000, 70), 0);
  assert.equal(requiredMinimumDistribution(0, 75), 0);
});

test("remaining pay periods count from the later of start and today", () => {
  const end = new Date(2026, 11, 31);
  assert.equal(remainingPayPeriods(new Date(2026, 0, 1), new Date(2026, 0, 1), end, 26), 26);
  assert.equal(remainingPayPeriods(new Date(2026, 11, 1), new Date(2026, 11, 1), end, 26), 2);
  assert.equal(remainingPayPeriods(new Date(2026, 11, 31), new Date(2026, 11, 31), end, 26), 1);
  assert.equal(remainingPayPeriods(new Date(2027, 0, 1), new Date(2026, 11, 1), end, 26), 0);
  assert.equal(remainingPayPeriods(new Date(2026, 6, 1), new Date(2026, 11, 1), end, 26), 2);
});

test("balanceAt matches the amortization schedule", () => {
  const schedule = amortize({ principal: 20000, annualRate: 8.5, years: 4 });
  assert.ok(Math.abs(balanceAt(20000, 8.5, 48, 12) - schedule.yearly[0].balance) < 0.01);
  assert.equal(balanceAt(20000, 8.5, 48, 48), 0);
});

test("debt-to-income ratios split housing from total debt", () => {
  const ratio = debtToIncome({ monthlyIncome: 8000, housing: 2000, debts: 800 });
  assert.equal(ratio.housing, 0.25);
  assert.equal(ratio.total, 0.35);
  assert.equal(debtToIncome({ monthlyIncome: 0, housing: 1500 }).total, 0);
});

test("lease quote adds depreciation and rent charge", () => {
  const quote = leaseQuote({ msrp: 40000, capCost: 38000, residualPct: 55, apr: 7.2, termMonths: 36 });
  assert.equal(quote.residual, 22000);
  assert.ok(Math.abs(quote.depreciation - 444.4444) < 0.01);
  assert.ok(Math.abs(quote.moneyFactor - 0.003) < 1e-9);
  assert.ok(Math.abs(quote.rent - 180) < 0.01);
  assert.ok(Math.abs(quote.monthly - 624.4444) < 0.01);
});

test("payday APR annualizes the fee per $100", () => {
  assert.ok(Math.abs(paydayApr(15, 14) - 391.0714) < 0.01);
  assert.ok(Math.abs(paydayApr(10, 30) - 121.6667) < 0.01);
  assert.equal(paydayApr(0, 14), 0);
});

test("payoff schedule handles promotional rates and stuck payments", () => {
  const promo = payoffSchedule({
    balance: 1000,
    apr: 30,
    payment: 100,
    promoApr: 0,
    promoMonths: 12,
    postApr: 30,
  });
  assert.equal(promo.months, 10);
  assert.equal(promo.interest, 0);

  const stuck = payoffSchedule({ balance: 1000, apr: 30, payment: 20 });
  assert.equal(stuck.months, Infinity);
  assert.equal(stuck.stuck, true);
});
