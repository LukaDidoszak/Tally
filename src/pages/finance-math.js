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
} from "../lib/irr.js";
import { money, num, pct } from "../lib/format.js";

function parseNumbers(text) {
  const values = [];
  const invalid = [];
  for (const raw of String(text ?? "").split(/[\s,;]+/)) {
    const token = raw.trim();
    if (!token) continue;
    const value = Number(token.replace(/%$/, "").replace(/^\$/, ""));
    if (Number.isFinite(value)) values.push(value);
    else invalid.push(token);
  }
  return { values, invalid };
}

function parseDated(text) {
  const flows = [];
  const invalid = [];
  for (const line of String(text ?? "").split(/\n+/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/[,;\t]+/).map((part) => part.trim());
    const date = new Date(parts[0]);
    const amount = Number(String(parts[1] ?? "").replace(/^\$/, ""));
    if (Number.isFinite(date.getTime()) && Number.isFinite(amount)) {
      flows.push({ date, amount });
    } else {
      invalid.push(trimmed);
    }
  }
  return { flows, invalid };
}

function npvProfile(flows, fromPct, toPct, steps = 20) {
  const labels = [];
  const values = [];
  for (let index = 0; index <= steps; index += 1) {
    const rate = fromPct + ((toPct - fromPct) * index) / steps;
    labels.push(`${num(rate, 0)}%`);
    values.push(npv(rate, flows));
  }
  return { labels, values };
}

export default {
  id: "finance-math",
  navTitle: "NPV, IRR & WACC",
  title: "Finance Math: NPV, IRR, XIRR and WACC",
  category: "investing",
  icon: "percent",
  blurb: "The discount-rate toolkit behind project and valuation decisions.",
  lede: "Net present value asks whether a project beats a required return. IRR finds the return itself, XIRR handles cash flows on real dates, and WACC builds the discount rate from a company's debt and equity. This workbench shows the formulas and the sensitivity behind them.",

  fields: [
    {
      key: "mode",
      label: "What are you solving?",
      type: "select",
      value: "cashflow",
      cast: "string",
      options: [
        { value: "cashflow", label: "NPV, IRR and payback" },
        { value: "annuity", label: "Annuity and perpetuity" },
        { value: "wacc", label: "WACC" },
      ],
      group: "Mode",
    },
    {
      key: "initial",
      label: "Initial investment",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      group: "Cash flows",
      showWhen: (v) => v.mode === "cashflow",
    },
    {
      key: "cashflows",
      label: "Cash flows, one per year",
      type: "textarea",
      value: "3000, 4000, 5000, 4000",
      rows: 3,
      hint: "The first cash flow is one year from now. Use negative numbers for later costs.",
      group: "Cash flows",
      showWhen: (v) => v.mode === "cashflow",
    },
    {
      key: "discountRate",
      label: "Discount rate",
      type: "percent",
      value: 8,
      min: 0,
      max: 60,
      step: 0.5,
      hint: "The return the project must beat — often the WACC or a hurdle rate.",
      group: "Cash flows",
      showWhen: (v) => v.mode === "cashflow",
      slider: { min: 0, max: 30, step: 0.5 },
    },
    {
      key: "datedFlows",
      label: "Dated cash flows (optional)",
      type: "textarea",
      value: "",
      rows: 4,
      placeholder: "2026-01-01, -10000\n2026-09-01, 6000\n2027-06-01, 7000",
      hint: "One per line: date, amount. Used for XIRR.",
      group: "Cash flows",
      showWhen: (v) => v.mode === "cashflow",
    },
    {
      key: "payment",
      label: "Monthly payment",
      type: "money",
      value: 1000,
      min: 0,
      step: 50,
      group: "Annuity",
      showWhen: (v) => v.mode === "annuity",
    },
    {
      key: "annuityRate",
      label: "Annual rate",
      type: "percent",
      value: 6,
      min: 0,
      max: 30,
      step: 0.1,
      group: "Annuity",
      showWhen: (v) => v.mode === "annuity",
    },
    {
      key: "annuityYears",
      label: "Years",
      type: "number",
      value: 20,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Annuity",
      showWhen: (v) => v.mode === "annuity",
    },
    {
      key: "growth",
      label: "Annual payment growth",
      type: "percent",
      value: 0,
      min: 0,
      max: 15,
      step: 0.25,
      group: "Annuity",
      showWhen: (v) => v.mode === "annuity",
    },
    {
      key: "annuityType",
      label: "Solve for",
      type: "select",
      value: "pv",
      cast: "string",
      options: [
        { value: "pv", label: "Present value" },
        { value: "fv", label: "Future value" },
      ],
      group: "Annuity",
      showWhen: (v) => v.mode === "annuity",
    },
    {
      key: "timing",
      label: "Payment timing",
      type: "select",
      value: "end",
      cast: "string",
      options: [
        { value: "end", label: "End of each month" },
        { value: "begin", label: "Beginning of each month" },
      ],
      group: "Annuity",
      showWhen: (v) => v.mode === "annuity",
    },
    {
      key: "equityValue",
      label: "Market value of equity",
      type: "money",
      value: 600000,
      min: 0,
      step: 10000,
      group: "WACC",
      showWhen: (v) => v.mode === "wacc",
    },
    {
      key: "debtValue",
      label: "Market value of debt",
      type: "money",
      value: 400000,
      min: 0,
      step: 10000,
      group: "WACC",
      showWhen: (v) => v.mode === "wacc",
    },
    {
      key: "costEquity",
      label: "Cost of equity",
      type: "percent",
      value: 10,
      min: 0,
      max: 40,
      step: 0.25,
      group: "WACC",
      showWhen: (v) => v.mode === "wacc",
    },
    {
      key: "costDebt",
      label: "Pre-tax cost of debt",
      type: "percent",
      value: 5,
      min: 0,
      max: 30,
      step: 0.25,
      group: "WACC",
      showWhen: (v) => v.mode === "wacc",
    },
    {
      key: "taxRate",
      label: "Corporate tax rate",
      type: "percent",
      value: 25,
      min: 0,
      max: 50,
      step: 1,
      group: "WACC",
      showWhen: (v) => v.mode === "wacc",
    },
  ],

  compute(v) {
    if (v.mode === "annuity") return annuityResult(v);
    if (v.mode === "wacc") return waccResult(v);
    return cashflowResult(v);
  },
};

function cashflowResult(v) {
  const initial = Math.max(0, Number(v.initial) || 0);
  const { values, invalid } = parseNumbers(v.cashflows);
  const discountRate = Math.max(0, Number(v.discountRate) || 0);
  const flows = [-initial, ...values];
  const pvInflows = values.reduce(
    (sum, flow, index) => sum + flow / Math.pow(1 + discountRate / 100, index + 1),
    0
  );
  const npvValue = pvInflows - initial;
  const irrValue = irr(flows);
  const payback = paybackYears(flows);
  const discountedPayback = discountedPaybackYears(flows, discountRate);
  const profitability = initial > 0 ? pvInflows / initial : null;
  const dated = parseDated(v.datedFlows);
  const xirrValue = dated.flows.length >= 2 ? xirr(dated.flows) : null;
  const profile = npvProfile(flows, 0, 30, 30);

  const warnings = [];
  if (invalid.length) {
    warnings.push(`These cash-flow entries were ignored: ${invalid.slice(0, 5).join(", ")}.`);
  }
  if (initial === 0) {
    warnings.push("With no initial investment, NPV is just the present value of the inflows and IRR is not meaningful.");
  }
  if (irrValue === null) {
    warnings.push("No IRR could be bracketed. IRR needs at least one negative and one positive cash flow, and some patterns have no real solution or several.");
  } else if (irrValue > 100) {
    warnings.push(`The IRR is ${pct(irrValue, 1)}, which usually means a very small initial investment or a short, steep cash-flow pattern. Treat it as a sketch.`);
  }
  if (dated.invalid.length) {
    warnings.push(`These dated lines were ignored: ${dated.invalid.slice(0, 3).join("; ")}.`);
  }
  if (dated.flows.length > 1 && xirrValue === null) {
    warnings.push("XIRR could not be solved from those dated cash flows. Include at least one negative and one positive amount.");
  }
  if (npvValue < 0) {
    warnings.push(
      `At a ${pct(discountRate, 1)} discount rate the project destroys ${money(Math.abs(npvValue))} of value. It only clears the hurdle if the discount rate is lower than the IRR.`
    );
  }

  const tableRows = values.map((flow, index) => {
    const pv = flow / Math.pow(1 + discountRate / 100, index + 1);
    const cumulative = values
      .slice(0, index + 1)
      .reduce(
        (sum, item, inner) => sum + item / Math.pow(1 + discountRate / 100, inner + 1),
        0
      );
    return [
      `Year ${index + 1}`,
      money(flow),
      money(pv),
      money(cumulative - initial),
    ];
  });

  return {
    hero: {
      label: "Net present value",
      value: money(npvValue),
      note: `At a ${pct(discountRate, 1)} discount rate. IRR is ${
        irrValue === null ? "not solvable" : pct(irrValue, 2)
      }.`,
    },
    kpis: [
      {
        label: "IRR",
        value: irrValue === null ? "—" : pct(irrValue, 2),
        note: "Rate where NPV is zero",
      },
      {
        label: "Payback",
        value: payback === null ? "Never" : `${payback.toFixed(1)} yrs`,
        note: "Undiscounted cash flows",
      },
      {
        label: "Profitability index",
        value: profitability === null ? "—" : num(profitability, 2),
        note: "PV of inflows ÷ initial cost",
      },
      {
        label: "XIRR",
        value: xirrValue === null ? "—" : pct(xirrValue, 2),
        note: "From optional dated flows",
      },
    ],
    rows: [
      { label: "Initial investment", value: money(initial) },
      { label: "Years of cash flow", value: num(values.length) },
      { label: "Undiscounted inflows", value: money(values.reduce((sum, flow) => sum + flow, 0)) },
      { label: "Present value of inflows", value: money(pvInflows) },
      { label: "Net present value", value: money(npvValue), total: true },
      { label: "Internal rate of return", value: irrValue === null ? "—" : pct(irrValue, 2) },
      {
        label: "Payback period",
        value: payback === null ? "Never" : `${payback.toFixed(2)} years`,
      },
      {
        label: "Discounted payback",
        value: discountedPayback === null ? "Never" : `${discountedPayback.toFixed(2)} years`,
      },
      {
        label: "Profitability index",
        value: profitability === null ? "—" : num(profitability, 2),
      },
      {
        label: "NPV at a 0% discount rate",
        value: money(values.reduce((sum, flow) => sum + flow, 0) - initial),
      },
      { label: "Dated cash flows read", value: num(dated.flows.length) },
      { label: "XIRR", value: xirrValue === null ? "—" : pct(xirrValue, 2), total: true },
    ],
    breakdownTitle: "Project return",
    warnings,
    charts: [
      {
        type: "line",
        title: "NPV profile",
        subtitle: "Where the curve crosses zero is the IRR. To the left of it, NPV is positive.",
        labels: profile.labels,
        fmt: "money",
        reference: { value: 0, label: "Break-even" },
        series: [{ name: "NPV", values: profile.values, fill: true }],
      },
    ],
    table: {
      title: "Discounted cash flows",
      columns: ["Year", "Cash flow", "Present value", "Cumulative NPV"],
      rows: tableRows,
    },
    notes: [
      "NPV discounts every cash flow at the required return and subtracts the upfront cost. A positive NPV means the project earns more than the discount rate; a negative NPV means it falls short. The discount rate should reflect the risk of the cash flows.",
      "IRR is the discount rate that makes NPV zero. It is useful for comparing projects of similar size and timing, but it can mislead when cash flows change sign more than once, when projects differ in scale, or when the IRR is far above any realistic reinvestment rate.",
      "XIRR uses the actual dates you enter and an actual/365 day count. It is the right tool when contributions or distributions are not evenly spaced, such as a rental property, a private investment or a portfolio with irregular deposits.",
      "Payback ignores everything after the break-even point and ignores the time value of money. Discounted payback fixes the second problem but still ignores cash flows after the cutoff. Use them as screening tools alongside NPV.",
      "The page assumes end-of-year cash flows for NPV and IRR. If the first flow arrives immediately, include it in the initial investment instead, or use the dated XIRR field.",
      "Nothing here is tax-adjusted. Use after-tax cash flows and an after-tax discount rate if you are comparing taxable investments or projects.",
    ],
    links: [
      {
        label: "Business valuation",
        description: "Apply a discount rate to a full DCF or multiple valuation.",
        href: "#/valuation",
      },
      {
        label: "CAGR",
        description: "A simpler growth rate for a single starting and ending value.",
        href: "#/cagr",
      },
      {
        label: "Bond yield",
        description: "YTM is an IRR on a bond's coupon and principal cash flows.",
        href: "#/bond",
      },
    ],
  };
}

function annuityResult(v) {
  const payment = Math.max(0, Number(v.payment) || 0);
  const rate = Math.max(0, Number(v.annuityRate) || 0);
  const years = Math.max(1, Math.min(60, Number(v.annuityYears) || 1));
  const growth = Math.max(0, Number(v.growth) || 0);
  const due = v.timing === "begin";
  const isPv = v.annuityType !== "fv";
  const value = isPv
    ? annuityPV({ payment, ratePct: rate, years, growthPct: growth, due })
    : annuityFV({ payment, ratePct: rate, years, growthPct: growth, due });
  const totalPayments = payment * years * 12;
  const discount = isPv ? Math.max(0, totalPayments - value) : Math.max(0, value - totalPayments);
  const perpetual = perpetuityPV({
    payment: payment * 12,
    ratePct: rate,
    growthPct: growth,
  });
  const monthlyRate = rate / 100 / 12;
  const effective = (Math.pow(1 + monthlyRate, 12) - 1) * 100;

  const labels = [];
  const values = [];
  const step = Math.max(1, Math.ceil(years / 20));
  for (let year = 0; year <= years; year += step) {
    labels.push(year === 0 ? "Now" : `Yr ${year}`);
    values.push(
      isPv
        ? annuityPV({ payment, ratePct: rate, years: year, growthPct: growth, due })
        : annuityFV({ payment, ratePct: rate, years: year, growthPct: growth, due })
    );
  }

  const warnings = [];
  if (rate === 0 && growth === 0) {
    warnings.push("With a 0% rate and no growth, the annuity is just the payment multiplied by the number of months.");
  }
  if (growth >= rate && growth > 0) {
    warnings.push("Payment growth at or above the discount rate makes a perpetuity undefined: the present value would be infinite.");
  }
  if (due) {
    warnings.push("Beginning-of-month payments are worth one extra month of interest, so the value is slightly higher than the end-of-month result.");
  }

  return {
    hero: {
      label: isPv ? "Present value of the annuity" : "Future value of the annuity",
      value: money(value),
      note: `${money(payment)} a month for ${num(years)} years at ${pct(rate, 2)}, with ${pct(
        growth,
        2
      )} annual payment growth.`,
    },
    kpis: [
      { label: "Total payments", value: money(totalPayments), note: `${num(years * 12)} months` },
      {
        label: isPv ? "Interest implied" : "Interest earned",
        value: money(discount),
        note: isPv ? "Payments minus present value" : "Future value minus payments",
      },
      {
        label: "Effective annual rate",
        value: pct(effective, 2),
        note: "Monthly compounding",
      },
      {
        label: "Perpetuity value",
        value: perpetual === null ? "Undefined" : money(perpetual),
        note: `${money(payment * 12)} a year in perpetuity`,
      },
    ],
    rows: [
      { label: "Monthly payment", value: money(payment) },
      { label: "Annual payment", value: money(payment * 12) },
      { label: "Annual rate", value: pct(rate, 2) },
      { label: "Monthly rate", value: pct(monthlyRate * 100, 4) },
      { label: "Years", value: num(years) },
      { label: "Payment growth", value: pct(growth, 2) },
      { label: "Timing", value: due ? "Beginning of month" : "End of month" },
      { label: isPv ? "Present value" : "Future value", value: money(value), total: true },
      { label: "Total payments", value: money(totalPayments) },
      {
        label: isPv ? "Discount from payments" : "Interest earned",
        value: money(discount),
      },
      {
        label: "Growing perpetuity value",
        value: perpetual === null ? "Undefined" : money(perpetual),
      },
      { label: "Effective annual rate", value: pct(effective, 2) },
    ],
    breakdownTitle: "Annuity value",
    warnings,
    charts: [
      {
        type: "line",
        title: isPv ? "Present value as the term lengthens" : "Balance as the annuity builds",
        subtitle: "Each point values the remaining payment stream at the same rate.",
        labels,
        fmt: "money",
        series: [{ name: isPv ? "Present value" : "Future value", values, fill: true }],
      },
    ],
    table: {
      title: "Value at selected terms",
      columns: ["Years", "Months", "Value"],
      rows: [1, 5, 10, 20, 30, years]
        .filter((year, index, list) => year <= years && list.indexOf(year) === index)
        .sort((a, b) => a - b)
        .map((year) => [
          num(year),
          num(year * 12),
          money(
            isPv
              ? annuityPV({ payment, ratePct: rate, years: year, growthPct: growth, due })
              : annuityFV({ payment, ratePct: rate, years: year, growthPct: growth, due })
          ),
        ]),
    },
    notes: [
      "An annuity is a level stream of payments. The present value is what that stream is worth today at the discount rate; the future value is what it grows to by the end of the term. The two are linked by compounding over the same number of periods.",
      "The monthly rate is the annual rate divided by 12, following the convention used by most loans and savings calculators. The effective annual rate shows what that monthly compounding adds up to over a year.",
      "Beginning-of-month payments (an annuity due) are worth more than end-of-month payments because each payment has one extra month to compound or one less month to be discounted.",
      "A growing annuity raises the payment once a year. If the growth rate is at or above the discount rate, a perpetuity has no finite present value; the page flags that case rather than returning a misleading number.",
      "Taxes, fees and inflation are not included. A nominal annuity at 6% may have a much lower real value if inflation runs at 3%.",
      "For a loan, the payment stream is fixed and the present value at the loan rate equals the amount borrowed. The same formula is used to calculate a mortgage payment.",
    ],
    links: [
      { label: "Time value of money", description: "Lump sums, rates and the Rule of 72.", href: "#/tvm" },
      { label: "Retirement withdrawal", description: "Turn a portfolio into a stream of payments.", href: "#/retirement-withdrawal" },
      { label: "Bond price & YTM", description: "A bond is an annuity plus a final principal payment.", href: "#/bond" },
    ],
  };
}

function waccResult(v) {
  const equity = Math.max(0, Number(v.equityValue) || 0);
  const debt = Math.max(0, Number(v.debtValue) || 0);
  const costEquity = Math.max(0, Number(v.costEquity) || 0);
  const costDebt = Math.max(0, Number(v.costDebt) || 0);
  const taxRate = Math.max(0, Math.min(60, Number(v.taxRate) || 0));
  const total = equity + debt;
  const equityWeight = total > 0 ? equity / total : 0;
  const debtWeight = total > 0 ? debt / total : 0;
  const afterTaxDebt = costDebt * (1 - taxRate / 100);
  const rate = wacc({
    equityValue: equity,
    debtValue: debt,
    costOfEquityPct: costEquity,
    costOfDebtPct: costDebt,
    taxRatePct: taxRate,
  });

  const labels = [];
  const values = [];
  for (let weight = 0; weight <= 100; weight += 5) {
    const w = weight / 100;
    labels.push(`${weight}% debt`);
    values.push((1 - w) * costEquity + w * afterTaxDebt);
  }

  const warnings = [];
  if (total === 0) warnings.push("Enter a positive equity or debt value to calculate WACC.");
  if (debtWeight > 0.7) {
    warnings.push("Debt is more than 70% of capital. That can raise the cost of both debt and equity as leverage risk rises.");
  }
  if (costDebt > costEquity) {
    warnings.push("The cost of debt is above the cost of equity, which is unusual and may mean one of the inputs is wrong.");
  }

  return {
    hero: {
      label: "Weighted average cost of capital",
      value: rate === null ? "—" : pct(rate, 2),
      note: `${pct(equityWeight * 100, 1)} equity at ${pct(costEquity, 2)} and ${pct(
        debtWeight * 100,
        1
      )} debt at ${pct(afterTaxDebt, 2)} after tax.`,
    },
    kpis: [
      { label: "Equity weight", value: pct(equityWeight * 100, 1), note: money(equity) },
      { label: "Debt weight", value: pct(debtWeight * 100, 1), note: money(debt) },
      {
        label: "After-tax cost of debt",
        value: pct(afterTaxDebt, 2),
        note: `${pct(costDebt, 2)} × (1 − ${pct(taxRate, 0)})`,
      },
      { label: "WACC", value: rate === null ? "—" : pct(rate, 2), note: "Use as a discount rate" },
    ],
    rows: [
      { label: "Equity value", value: money(equity) },
      { label: "Debt value", value: money(debt) },
      { label: "Total capital", value: money(total) },
      { label: "Equity weight", value: pct(equityWeight * 100, 2) },
      { label: "Debt weight", value: pct(debtWeight * 100, 2) },
      { label: "Cost of equity", value: pct(costEquity, 2) },
      { label: "Pre-tax cost of debt", value: pct(costDebt, 2) },
      { label: "Tax rate", value: pct(taxRate, 2) },
      { label: "After-tax cost of debt", value: pct(afterTaxDebt, 2) },
      { label: "Equity contribution", value: pct(equityWeight * costEquity, 2) },
      { label: "Debt contribution", value: pct(debtWeight * afterTaxDebt, 2) },
      { label: "WACC", value: rate === null ? "—" : pct(rate, 2), total: true },
    ],
    breakdownTitle: "Capital structure",
    warnings,
    charts: [
      {
        type: "line",
        title: "WACC as the debt share changes",
        subtitle: "Holding the cost of equity and the after-tax cost of debt constant.",
        labels,
        fmt: "percent",
        series: [{ name: "WACC", values, fill: true }],
      },
    ],
    table: {
      title: "Component costs",
      columns: ["Component", "Weight", "Cost", "After tax", "Contribution"],
      rows: [
        ["Equity", pct(equityWeight * 100, 1), pct(costEquity, 2), pct(costEquity, 2), pct(equityWeight * costEquity, 2)],
        ["Debt", pct(debtWeight * 100, 1), pct(costDebt, 2), pct(afterTaxDebt, 2), pct(debtWeight * afterTaxDebt, 2)],
        ["Total", "100.0%", "—", "—", pct(rate ?? 0, 2)],
      ],
    },
    notes: [
      "WACC is the blended after-tax return a company must earn on its assets to satisfy both lenders and shareholders. It is the discount rate most often used for a company's free cash flow in a DCF.",
      "The cost of debt is reduced by the tax deduction on interest, so the after-tax cost is the pre-tax rate times one minus the tax rate. The cost of equity is not tax-deductible.",
      "Market values, not book values, belong in the weights. For a public company, equity value is the share price times shares outstanding; debt value is the market value of the bonds, or book value as an approximation.",
      "The cost of equity is usually estimated with CAPM: risk-free rate plus beta times the equity risk premium. A small company, a cyclical business or a concentrated customer base may deserve an additional premium.",
      "As debt rises, the cost of both debt and equity usually rises. This page holds those costs constant for the sensitivity chart, so the straight line is a simplification, not a financing recommendation.",
      "WACC is a nominal, after-tax rate. Use nominal after-tax cash flows with it; mixing real cash flows with a nominal WACC understates or overstates value.",
    ],
    links: [
      { label: "Business valuation", description: "Use WACC as the discount rate in a DCF.", href: "#/valuation" },
      { label: "NPV and IRR", description: "Compare a project's return with the WACC hurdle.", href: "#/finance-math" },
      { label: "ROI and CAGR", description: "Measure the return after the fact.", href: "#/cagr" },
    ],
  };
}
