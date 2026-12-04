import test from "node:test";
import assert from "node:assert/strict";

import { pages } from "../src/pages/index.js";
import carAffordability from "../src/pages/car-affordability.js";
import taxPayments from "../src/pages/tax-payments.js";
import armVsFixed from "../src/pages/arm-vs-fixed.js";
import financeMath from "../src/pages/finance-math.js";
import termVsPermanent from "../src/pages/term-vs-permanent.js";
import rateTools from "../src/pages/rate-tools.js";
import stockCostBasis from "../src/pages/stock-cost-basis.js";
import educationCredits from "../src/pages/education-credits.js";
import businessDeductions from "../src/pages/business-deductions.js";
import portfolioRisk from "../src/pages/portfolio-risk.js";
import debtConsolidation from "../src/pages/debt-consolidation.js";
import socialSecurityFamily from "../src/pages/social-security-family.js";
import autoLoan from "../src/pages/auto-loan.js";
import selfEmployedRetirement from "../src/pages/self-employed-retirement.js";
import businessEconomics from "../src/pages/business-economics.js";
import washSale from "../src/pages/wash-sale.js";
import vehiclePowertrain from "../src/pages/vehicle-powertrain.js";
import homeCosts from "../src/pages/home-costs.js";
import pslfTracker from "../src/pages/pslf-tracker.js";
import charitableGiving from "../src/pages/charitable-giving.js";
import helocVsLoan from "../src/pages/heloc-vs-loan.js";
import rentalExit from "../src/pages/rental-exit.js";

const WAVE4_IDS = [
  "social-security-family",
  "household-retirement",
  "car-affordability",
  "college-roi",
  "rental-exit",
  "stock-cost-basis",
  "multi-goal-savings",
  "portfolio-rebalance",
  "tax-payments",
  "term-vs-permanent",
  "self-employed-retirement",
  "dividend-tax",
  "marriage-tax",
  "finance-math",
  "bond-treasury",
  "business-deductions",
  "heloc-vs-loan",
  "education-credits",
  "life-transitions",
  "zero-based-budget",
  "backdoor-roth",
  "retirement-advanced",
  "retirement-healthcare",
  "estate-transfer",
  "charitable-giving",
  "business-cash-flow",
  "business-economics",
  "valuation",
  "wash-sale",
  "portfolio-risk",
  "pslf-tracker",
  "home-costs",
  "vehicle-powertrain",
  "insurance-checkup",
  "arm-vs-fixed",
  "education-aid",
  "debt-consolidation",
  "partial-retirement",
  "rate-tools",
  "lifetime-timeline",
];

function defaults(page) {
  return Object.fromEntries(page.fields.map((field) => [field.key, field.value]));
}

function numberFrom(value) {
  const match = String(value).replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function rowValue(output, label) {
  const row = [...output.rows, ...(output.kpis || [])].find((entry) => entry.label === label);
  assert.ok(row, `missing row: ${label}`);
  return row.value;
}

function assertFiniteOutput(page, values, label) {
  const output = page.compute(values);
  assert.ok(output.hero && String(output.hero.value).length > 0, `${label}: hero`);
  assert.ok(Array.isArray(output.rows) && output.rows.length > 0, `${label}: rows`);
  for (const row of [...output.rows, ...(output.kpis || [])]) {
    assert.ok(
      !/NaN|Infinity|\[object /.test(String(row.value)),
      `${label}: ${row.label} = ${row.value}`
    );
  }
  for (const chart of output.charts || []) {
    for (const series of chart.series) {
      assert.equal(
        series.values.length,
        chart.labels.length,
        `${label}: chart ${chart.title}`
      );
      assert.ok(series.values.every(Number.isFinite), `${label}: chart values`);
    }
  }
  for (const table of [output.table, ...(output.tables || [])].filter(Boolean)) {
    for (const row of table.rows) {
      assert.equal(row.length, table.columns.length, `${label}: table ${table.title}`);
    }
  }
}

test("all 40 Wave 4 pages are registered with complete metadata", () => {
  const byId = new Map(pages.map((page) => [page.id, page]));
  assert.equal(pages.length, 130);
  for (const id of WAVE4_IDS) {
    const page = byId.get(id);
    assert.ok(page, `${id} is missing`);
    assert.ok(page.navTitle && page.title && page.blurb && page.lede, `${id} metadata`);
    assert.ok(page.category && page.icon, `${id} category or icon`);
    assert.ok(typeof page.compute === "function", `${id} compute`);
  }
});

test("every select whose values are strings declares cast: string", () => {
  for (const page of pages) {
    if (!Array.isArray(page.fields)) continue;
    for (const field of page.fields) {
      if (field.type !== "select") continue;
      if (typeof field.value !== "string") continue;
      assert.equal(
        field.cast,
        "string",
        `${page.id}.${field.key} has a string value but no cast: "string"`
      );
    }
  }
});

test("every select option produces a complete result (all mode branches)", () => {
  for (const id of WAVE4_IDS) {
    const page = pages.find((entry) => entry.id === id);
    const base = defaults(page);
    assertFiniteOutput(page, base, `${id} default`);
    for (const field of page.fields.filter((entry) => entry.type === "select")) {
      for (const option of field.options || []) {
        assertFiniteOutput(
          page,
          { ...base, [field.key]: option.value },
          `${id} ${field.key}=${option.value}`
        );
      }
    }
  }
});

test("car affordability applies the 20/4/10 rule exactly", () => {
  const output = carAffordability.compute({
    ...defaults(carAffordability),
    income: 120000,
    debts: 0,
    down: 6000,
    tradeIn: 0,
    price: 40000,
    salesTax: 0,
    apr: 0,
    termYears: 4,
    fees: 0,
    insurance: 100,
    fuel: 100,
    maintenance: 0,
    targetShare: 10,
  });
  assert.equal(numberFrom(output.hero.value), 44400);
  assert.equal(numberFrom(output.kpis[0].value), 708);
  assert.equal(numberFrom(output.kpis[1].value), 908);
  assert.equal(numberFrom(output.kpis[3].value), 48000);

  const noDown = carAffordability.compute({
    ...defaults(carAffordability),
    income: 120000,
    debts: 0,
    down: 0,
    tradeIn: 0,
    price: 40000,
    salesTax: 0,
    apr: 0,
    termYears: 4,
    fees: 0,
    insurance: 100,
    fuel: 100,
    maintenance: 0,
    targetShare: 10,
  });
  assert.equal(
    numberFrom(noDown.kpis[3].value),
    48000,
    "the 20/4/10 guideline must assume 20% down, not the entered down payment"
  );
});

test("estimated tax uses the smaller safe harbor and spreads the shortfall", () => {
  const output = taxPayments.compute(defaults(taxPayments));
  assert.equal(numberFrom(output.kpis[0].value), 14000);
  assert.equal(numberFrom(output.kpis[3].value), 250);
  assert.match(output.hero.label, /Still needed/);
  const twoQuarters = taxPayments.compute({
    ...defaults(taxPayments),
    quartersLeft: 2,
  });
  assert.equal(numberFrom(twoQuarters.kpis[3].value), 500);
});

test("an ARM with no caps and the same rate matches the fixed loan", () => {
  const output = armVsFixed.compute({
    ...defaults(armVsFixed),
    fixedRate: 5.5,
    introRate: 5.5,
    expectedRate: 5.5,
    capInitial: 0,
    capPeriodic: 0,
    capLifetime: 0,
  });
  const fixed = numberFrom(
    output.rows.find((row) => row.label === "Fixed total interest").value
  );
  const arm = numberFrom(
    output.rows.find((row) => row.label === "ARM total interest").value
  );
  assert.ok(Math.abs(fixed - arm) <= 1, `fixed ${fixed} vs ARM ${arm}`);
  assert.match(output.hero.label, /stays ahead/);
});

test("finance math solves NPV, WACC and annuity modes", () => {
  const wacc = financeMath.compute({
    ...defaults(financeMath),
    mode: "wacc",
  });
  assert.equal(numberFrom(wacc.hero.value), 7.5);
  const annuity = financeMath.compute({
    ...defaults(financeMath),
    mode: "annuity",
    payment: 100,
    annuityRate: 6,
    annuityYears: 10,
    growth: 0,
    annuityType: "pv",
  });
  assert.ok(Math.abs(numberFrom(annuity.hero.value) - 9007) < 3);
  const cashflow = financeMath.compute(defaults(financeMath));
  assert.ok(numberFrom(cashflow.hero.value) > 0);
});

test("rate tools converts APR to APY and adds fees to the loan APR", () => {
  const apy = rateTools.compute({
    ...defaults(rateTools),
    mode: "apr-apy",
    nominalRate: 5,
    compounds: 12,
  });
  assert.ok(Math.abs(numberFrom(apy.hero.value) - 5.116) < 0.01);
  const loan = rateTools.compute({
    ...defaults(rateTools),
    mode: "loan",
    loanAmount: 25000,
    loanApr: 8,
    fees: 500,
    loanYears: 5,
  });
  assert.ok(numberFrom(loan.hero.value) > 8.5, "fees must raise the true APR");
});

test("HIFO never produces a worse after-tax gain than FIFO on a profitable sale", () => {
  const base = defaults(stockCostBasis);
  const hifo = stockCostBasis.compute({ ...base, method: "hifo" });
  const fifo = stockCostBasis.compute({ ...base, method: "fifo" });
  assert.ok(
    numberFrom(rowValue(hifo, "After-tax gain")) <= numberFrom(rowValue(fifo, "After-tax gain")),
    "HIFO should leave more after tax"
  );
});

test("education credits phase out linearly and stop at the top", () => {
  const base = defaults(educationCredits);
  const half = educationCredits.compute({ ...base, magi: 85000, filingStatus: "single" });
  const none = educationCredits.compute({ ...base, magi: 90000, filingStatus: "single" });
  assert.equal(numberFrom(half.hero.value), 1250);
  assert.equal(numberFrom(none.hero.value), 0);
});

test("business mileage uses both 2026 rates", () => {
  const output = businessDeductions.compute(defaults(businessDeductions));
  assert.equal(numberFrom(output.kpis[1].value), 11138);
});

test("portfolio risk returns beta 1 and alpha 0 for an identical benchmark", () => {
  const base = defaults(portfolioRisk);
  const output = portfolioRisk.compute({ ...base, benchmark: base.returns });
  assert.equal(numberFrom(output.hero.value), 1);
  assert.equal(Math.abs(numberFrom(output.kpis[2].value)), 0);
});

test("debt consolidation handles an empty list without NaN", () => {
  const output = debtConsolidation.compute({
    ...defaults(debtConsolidation),
    debts: "",
  });
  assert.match(output.hero.label, /Add at least one debt/i);
  for (const row of output.rows) {
    assert.ok(!/NaN|Infinity/.test(String(row.value)), `${row.label} = ${row.value}`);
  }
});

test("Social Security family benefits stay under the family maximum", () => {
  const base = defaults(socialSecurityFamily);
  const fourChildren = socialSecurityFamily.compute({ ...base, children: 4 });
  const total = numberFrom(
    fourChildren.rows.find((row) => row.label === "Family total after the cap").value
  );
  const cap = numberFrom(
    fourChildren.rows.find((row) => row.label === "Family maximum").value
  );
  assert.ok(total <= cap + 0.02, `${total} should not exceed ${cap}`);
  assert.ok(cap > 0);
});

test("negative equity on a trade-in increases the auto loan balance", () => {
  const base = defaults(autoLoan);
  const clean = autoLoan.compute({ ...base, tradeInOwed: 0 });
  const underwater = autoLoan.compute({ ...base, tradeIn: 5000, tradeInOwed: 7000 });
  const cleanFinanced = numberFrom(
    clean.rows.find((row) => row.label === "Amount financed").value
  );
  const underwaterFinanced = numberFrom(
    underwater.rows.find((row) => row.label === "Amount financed").value
  );
  assert.equal(underwaterFinanced - cleanFinanced, 2000);
});

test("term vs permanent collapses to zero advantage when the premiums are equal", () => {
  const output = termVsPermanent.compute({
    ...defaults(termVsPermanent),
    permMonthly: 55,
    cashValuePct: 0,
    investReturn: 0,
  });
  assert.equal(numberFrom(output.hero.value), 0);
});

test("self-employed plans use 20% of net earnings, not 25% of compensation", () => {
  const output = selfEmployedRetirement.compute(defaults(selfEmployedRetirement));
  assert.equal(numberFrom(rowValue(output, "SEP IRA contribution")), 22304);
  assert.equal(numberFrom(rowValue(output, "Solo 401(k) employer contribution")), 22304);
  assert.equal(numberFrom(rowValue(output, "Solo 401(k) total")), 46804);
  assert.equal(output.hero.value, "$46,804");
});

test("the estimated-tax safe harbor uses the $75,000 MFS threshold", () => {
  const output = taxPayments.compute({
    ...defaults(taxPayments),
    status: "mfs",
    priorAgi: 100000,
    priorTax: 14000,
    projectedTax: 18000,
  });
  assert.equal(numberFrom(rowValue(output, "Prior-year target (110%)")), 15400);
  assert.equal(numberFrom(rowValue(output, "Required annual payment")), 15400);
  assert.match(output.warnings.join(" "), /\$75,000/);
});

test("break-even and target units round up to whole units", () => {
  const output = businessEconomics.compute(defaults(businessEconomics));
  assert.match(output.hero.value, /^388 units/);
  assert.equal(numberFrom(rowValue(output, "Break-even units")), 388);
  assert.equal(numberFrom(rowValue(output, "Units for target profit")), 549);
});

test("an IRA wash sale does not add the disallowed loss to IRA basis", () => {
  const output = washSale.compute({ ...defaults(washSale), iraPurchase: true });
  assert.equal(numberFrom(rowValue(output, "Replacement basis")), 19000);
  assert.equal(numberFrom(rowValue(output, "Basis lost in the IRA")), 10000);
  assert.match(
    output.kpis.find((kpi) => kpi.label === "Disallowed").note,
    /Lost/
  );
});

test("the EV comparison starts with 2026 incentives and never breaks even at year 0", () => {
  const incentive = vehiclePowertrain.fields.find((field) => field.key === "evIncentive");
  assert.equal(incentive.value, 0);
  assert.match(incentive.hint, /September 30, 2025/);
  const output = vehiclePowertrain.compute(defaults(vehiclePowertrain));
  assert.equal(output.hero.value, "Hybrid");
  assert.notEqual(rowValue(output, "EV break-even year"), "Year 0");
  const withCredit = vehiclePowertrain.compute({
    ...defaults(vehiclePowertrain),
    evIncentive: 7500,
  });
  assert.notEqual(rowValue(withCredit, "EV break-even year"), "Year 0");
});

test("cash-out refinance cost counts extra interest, not principal", () => {
  const output = helocVsLoan.compute(defaults(helocVsLoan));
  const refi = output.table.rows.find((row) => row[0] === "Cash-out refinance");
  assert.ok(refi, "missing cash-out refinance row");
  assert.equal(numberFrom(refi[3]), 179289);
  assert.equal(numberFrom(refi[5]), 183289);
  assert.equal(numberFrom(rowValue(output, "Cash-out refinance interest")), 179289);
  assert.equal(
    numberFrom(rowValue(output, "Refinance extra interest plus closing costs")),
    183289
  );
  assert.match(output.charts[0].subtitle, /extra interest/);
});

test("the rental sale year uses the entered mortgage payoff in equity and proceeds", () => {
  const output = rentalExit.compute(defaults(rentalExit));
  const last = output.table.rows.at(-1);
  assert.equal(numberFrom(last[2]), 280000);
  assert.equal(numberFrom(output.rows.find((row) => row.label === "Mortgage payoff").value), 280000);
  const chartEquity = output.charts[0].series[1].values.at(-1);
  assert.ok(Math.abs(numberFrom(last[3]) - chartEquity) < 1);
  assert.match(output.hero.note, /\$280,000 payoff/);
});

test("the ARM worst case uses the lifetime cap, not the modeled path", () => {
  const output = armVsFixed.compute(defaults(armVsFixed));
  const modeled = numberFrom(rowValue(output, "Highest modeled ARM payment"));
  const worstCase = numberFrom(rowValue(output, "Worst-case payment at the lifetime cap"));
  assert.ok(worstCase > 3400, `worst case was ${worstCase}`);
  assert.ok(worstCase > modeled * 1.2);
  assert.match(output.warnings.join(" "), /lifetime cap/);
});

test("PSLF uses the 2026 poverty guideline and payment math", () => {
  const output = pslfTracker.compute(defaults(pslfTracker));
  assert.equal(rowValue(output, "Poverty guideline used"), "$15,960");
  assert.equal(rowValue(output, "Protected income (150%)"), "$23,940");
  assert.equal(rowValue(output, "Income-driven monthly payment"), "$342");
});

test("a QCD is not reported as a charitable deduction after the AGI floor", () => {
  const output = charitableGiving.compute(defaults(charitableGiving));
  const deduction = output.kpis.find((kpi) => kpi.label === "Charitable deduction");
  assert.equal(deduction.value, "Not a deduction");
  assert.match(deduction.note, /excluded from income/);
});

test("solar defaults to no expired federal credit", () => {
  const incentive = homeCosts.fields.find((field) => field.key === "incentivePct");
  assert.equal(incentive.value, 0);
  const output = homeCosts.compute({ ...defaults(homeCosts), mode: "solar" });
  assert.equal(numberFrom(rowValue(output, "Net cost")), 25000);
  assert.equal(output.hero.value, "15.2 years");
});
