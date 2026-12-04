import { amortize, loanPayment } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";
import { GOVERNMENT_MORTGAGE_2026 as MODES } from "../data/limits/government-mortgage-2026.js";

const MODE_OPTIONS = [
  { value: "fha", label: "FHA purchase" },
  { value: "va", label: "VA purchase" },
  { value: "usda", label: "USDA purchase" },
  { value: "reverse", label: "Reverse mortgage (HECM-style)" },
];

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function setField(form, key, value) {
  const input = form.querySelector(`[data-key="${key}"]`);
  if (!input || Number(input.value) === Number(value)) return;
  input.value = String(value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export default {
  id: "government-mortgage",
  navTitle: "FHA, VA & reverse",
  title: "FHA, VA, USDA & Reverse Mortgage Calculator",
  category: "home",
  icon: "home",
  blurb: "Government-backed mortgage payments, fees and reverse-mortgage equity.",
  lede: "Compare the monthly cost and upfront fees of FHA, VA and USDA purchase loans, or see how a reverse mortgage would draw down home equity. Program rules are simplified and every fee is editable; this is not an eligibility decision or a loan quote.",

  sources: [
    {
      label: "HUD FHA mortgage insurance",
      url: "https://www.hud.gov/program_offices/housing/sfh/handbook_4000-1",
    },
    {
      label: "VA loan funding fee",
      url: "https://www.va.gov/housing-assistance/home-loans/funding-fee-and-closing-costs/",
    },
    {
      label: "USDA guaranteed loan fees",
      url: "https://www.rd.usda.gov/programs-services/single-family-housing-programs/single-family-housing-guaranteed-loan-program",
    },
    {
      label: "HUD reverse mortgage",
      url: "https://www.hud.gov/program_offices/housing/sfh/hecm",
    },
  ],

  fields: [
    {
      key: "mode",
      label: "Loan program",
      type: "select",
      value: "fha",
      cast: "string",
      options: MODE_OPTIONS,
      hint: "Switching programs loads editable default fees; check current program rules before relying on them.",
      group: "The loan",
    },
    {
      key: "homePrice",
      label: "Home price",
      type: "money",
      value: 400000,
      min: 0,
      step: 5000,
      group: "The loan",
      slider: { min: 50000, max: 1500000, step: 5000 },
    },
    {
      key: "downPct",
      label: "Down payment",
      type: "percent",
      value: 3.5,
      min: 0,
      max: 100,
      step: 0.5,
      hint: "FHA typically requires 3.5%; VA and USDA often allow 0%.",
      group: "The loan",
    },
    {
      key: "rate",
      label: "Interest rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 20,
      step: 0.05,
      group: "The loan",
    },
    {
      key: "term",
      label: "Loan term",
      type: "select",
      value: 30,
      options: [
        { value: 30, label: "30 years" },
        { value: 25, label: "25 years" },
        { value: 20, label: "20 years" },
        { value: 15, label: "15 years" },
      ],
      group: "The loan",
    },
    {
      key: "upfrontFeePct",
      label: "Upfront fee",
      type: "percent",
      value: 1.75,
      min: 0,
      max: 10,
      step: 0.05,
      hint: "FHA upfront MIP, VA funding fee or USDA guarantee fee. The default is usually financed.",
      group: "Fees",
    },
    {
      key: "annualFeePct",
      label: "Annual insurance or guarantee fee",
      type: "percent",
      value: 0.55,
      min: 0,
      max: 5,
      step: 0.05,
      hint: "FHA annual MIP or USDA annual fee; VA purchase loans have no annual fee.",
      group: "Fees",
    },
    {
      key: "taxes",
      label: "Property taxes per year",
      type: "money",
      value: 4800,
      min: 0,
      step: 100,
      group: "Monthly housing costs",
    },
    {
      key: "insurance",
      label: "Homeowners insurance per year",
      type: "money",
      value: 1800,
      min: 0,
      step: 100,
      group: "Monthly housing costs",
    },
    {
      key: "hoa",
      label: "HOA per month",
      type: "money",
      value: 0,
      min: 0,
      step: 10,
      group: "Monthly housing costs",
    },
    {
      key: "reverseAge",
      label: "Youngest borrower's age",
      type: "number",
      value: 70,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "Reverse mortgages generally require all borrowers to be 62 or older.",
      group: "Reverse mortgage",
    },
    {
      key: "reverseLimitPct",
      label: "Principal limit",
      type: "percent",
      value: 50,
      min: 10,
      max: 80,
      step: 1,
      hint: "The share of home value available as a principal limit, before fees and existing liens.",
      group: "Reverse mortgage",
    },
    {
      key: "existingMortgage",
      label: "Existing mortgage to pay off",
      type: "money",
      value: 0,
      min: 0,
      step: 5000,
      group: "Reverse mortgage",
    },
    {
      key: "reverseYears",
      label: "Years to project",
      type: "number",
      value: 10,
      min: 1,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Reverse mortgage",
    },
  ],

  syncFields({ form, state }) {
    const mode = String(state.mode || "fha");
    const previous = form.dataset.lastMortgageMode;
    form.dataset.lastMortgageMode = mode;
    if (previous === mode) return;
    const config = MODES[mode];
    if (!config) return;

    queueMicrotask(() => {
      if (form.querySelector("#f-mode")?.value !== mode) return;
      setField(form, "downPct", config.downPct);
      setField(form, "upfrontFeePct", config.upfrontPct);
      setField(form, "annualFeePct", config.annualPct);
    });
  },

  compute(v) {
    const mode = MODES[v.mode] ? String(v.mode) : "fha";
    const config = MODES[mode];
    const price = Math.max(0, toNumber(v.homePrice));
    const downPct = clamp(toNumber(v.downPct), 0, 100);
    const rate = Math.max(0, toNumber(v.rate));
    const years = Math.max(1, toNumber(v.term));
    const downPayment = price * (downPct / 100);
    const baseLoan = Math.max(0, price - downPayment);
    const upfrontPct = Math.max(0, toNumber(v.upfrontFeePct));
    const annualPct = Math.max(0, toNumber(v.annualFeePct));
    const taxes = Math.max(0, toNumber(v.taxes));
    const insurance = Math.max(0, toNumber(v.insurance));
    const hoa = Math.max(0, toNumber(v.hoa));
    const reverseAge = Math.round(clamp(toNumber(v.reverseAge), 18, 100));
    const reverseLimitPct = clamp(toNumber(v.reverseLimitPct), 10, 80);
    const existingMortgage = Math.max(0, toNumber(v.existingMortgage));
    const reverseYears = Math.round(clamp(toNumber(v.reverseYears), 1, 40));

    const isReverse = mode === "reverse";
    const warnings = [];

    if (!isReverse) {
      if (mode === "fha" && downPct < 3.5) {
        warnings.push("FHA usually requires at least 3.5% down. The estimate still uses the down payment you entered.");
      }
      if ((mode === "va" || mode === "usda") && downPct > 0) {
        warnings.push(`${config.label} loans can allow 0% down; the estimate uses the ${pct(downPct, 1)} you entered.`);
      }
      if (price <= 0) warnings.push("Enter a home price to calculate a payment.");
      if (baseLoan <= 0) warnings.push("The down payment covers the full home price, so there is no loan payment.");

      const upfrontFee = baseLoan * (upfrontPct / 100);
      const totalLoan = baseLoan + upfrontFee;
      const schedule = amortize({
        principal: totalLoan,
        annualRate: rate,
        years,
      });
      const monthlyPI = schedule.payment;
      const monthlyEscrow = taxes / 12 + insurance / 12 + hoa;
      const monthlyFee = (totalLoan * annualPct) / 100 / 12;
      const monthlyPayment = monthlyPI + monthlyEscrow + monthlyFee;
      const months = Math.max(1, Math.round(years * 12));
      const totalInterest = schedule.totalInterest;
      const totalFees = monthlyFee * months;
      const totalEscrow = monthlyEscrow * months;
      const totalCost = downPayment + totalLoan + totalInterest + totalFees + totalEscrow;
      const ltv = price > 0 ? (baseLoan / price) * 100 : 0;

      if (rate === 0) warnings.push("A 0% rate is used as entered; check whether the program allows it.");
      if (ltv > 100) warnings.push("The base loan is larger than the home price. Check the down payment and loan amount.");

      return {
        hero: {
          label: "Estimated monthly payment",
          value: money(monthlyPayment),
          note: `${money(monthlyPI)} principal and interest, ${money(monthlyEscrow)} taxes/insurance/HOA and ${money(
            monthlyFee
          )} annual ${mode === "fha" ? "MIP" : mode === "usda" ? "guarantee fee" : "fee"}.`,
        },
        kpis: [
          { label: "Base loan", value: money(baseLoan), note: `${pct(ltv, 1)} LTV` },
          { label: "Upfront fee", value: money(upfrontFee), note: "Usually financed" },
          { label: "Total interest", value: money(totalInterest), note: `${years} years` },
          { label: "Cash at closing", value: money(downPayment), note: "Down payment only" },
        ],
        rows: [
          { label: "Home price", value: money(price) },
          { label: "Down payment", value: `${money(downPayment)} (${pct(downPct, 1)})` },
          { label: "Base loan", value: money(baseLoan) },
          { label: "Upfront fee", value: money(upfrontFee) },
          { label: "Loan after financed fee", value: money(totalLoan) },
          { label: "Principal and interest", value: money(monthlyPI) },
          { label: "Taxes, insurance and HOA", value: money(monthlyEscrow) },
          { label: "Annual fee per month", value: money(monthlyFee) },
          { label: "Total monthly payment", value: money(monthlyPayment), total: true },
          { label: "Total interest", value: money(totalInterest) },
          { label: "Annual fees over the term", value: money(totalFees) },
          {
            label: "Total cost over the term",
            value: money(totalCost),
            total: true,
            note: "Down payment, principal, interest, fees and escrow",
          },
        ],
        breakdownTitle: `${config.label} payment and cost`,
        warnings,
        charts: [
          {
            type: "bar",
            title: "Where the monthly payment goes",
            subtitle: "Principal and interest, taxes and insurance, HOA and the annual program fee.",
            labels: ["Principal & interest", "Taxes & insurance", "HOA", "Annual fee"],
            fmt: "money",
            series: [
              {
                name: "Monthly",
                values: [monthlyPI, taxes / 12 + insurance / 12, hoa, monthlyFee],
              },
            ],
          },
          {
            type: "line",
            title: "Loan balance over time",
            subtitle: "The financed upfront fee is included in the starting balance.",
            labels: ["Start", ...schedule.yearly.map((row) => `Yr ${row.year}`)],
            fmt: "money",
            series: [
              {
                name: "Balance",
                values: [totalLoan, ...schedule.yearly.map((row) => row.balance)],
                fill: true,
              },
            ],
          },
        ],
        table: {
          title: "Annual amortization",
          columns: ["Year", "Principal", "Interest", "Ending balance"],
          rows: schedule.yearly.map((row) => [
            `${row.year}`,
            money(row.principal),
            money(row.interest),
            money(row.balance),
          ]),
        },
        notes: [
          `${config.note}`,
          "The upfront fee is financed into the loan balance, which is common but not universal. Closing costs, prepaid taxes, appraisal fees, title insurance and seller credits are not included.",
          "Annual MIP or guarantee fees are calculated on the original loan balance in this simplified model. FHA annual MIP can change after the loan balance falls below 90% of the original value or at other milestones, depending on the term and program.",
          "Property taxes and homeowners insurance are entered as annual amounts and split evenly across 12 months. Actual escrow payments can change when taxes or insurance change.",
          "FHA, VA and USDA eligibility, loan limits, property standards, occupancy rules, funding-fee exemptions and seller concessions are not modeled. A lender's Loan Estimate is the reliable source for a specific loan.",
          "The fee presets are the 2026 planning defaults from `government-mortgage-2026`; they are versioned illustrations, not a lender quote. Program rules and fees change, so verify them with HUD, VA, USDA and your lender.",
        "This is a planning estimate, not a quote, approval, eligibility decision or advice.",
        ],
      };
    }

    // Reverse mortgage: a principal limit is available against home value.
    const principalLimit = Math.max(0, price * (reverseLimitPct / 100) - existingMortgage);
    const upfrontFee = Math.max(0, price * (upfrontPct / 100));
    const netAvailable = Math.max(0, principalLimit - upfrontFee);
    const balance = principalLimit * Math.pow(1 + rate / 100, reverseYears);
    const equity = Math.max(0, price - balance);
    const interest = Math.max(0, balance - principalLimit);
    const monthly = 0;

    if (reverseAge < 62) {
      warnings.push("Reverse mortgages generally require all borrowers to be 62 or older. This estimate is still shown for planning.");
    }
    if (price <= 0) warnings.push("Enter a home value to estimate a principal limit.");
    if (principalLimit <= 0) {
      warnings.push("The existing mortgage and principal-limit percentage leave no available principal limit.");
    }
    if (netAvailable <= 0 && principalLimit > 0) {
      warnings.push("The upfront fee consumes the entire principal limit in this estimate.");
    }
    if (balance > price) {
      warnings.push("The projected loan balance exceeds the home value. The non-recourse feature generally limits what is owed to the home's value, but the remaining equity is zero.");
    }

    const rows = [];
    const reverseSeries = [];
    for (let year = 1; year <= Math.min(40, reverseYears); year += 1) {
      const projected = principalLimit * Math.pow(1 + rate / 100, year);
      reverseSeries.push(projected);
      rows.push([
        `Year ${year}`,
        money(projected),
        money(Math.max(0, price - projected)),
        money(Math.max(0, projected - principalLimit)),
      ]);
    }

    return {
      hero: {
        label: "Net principal available",
        value: money(netAvailable),
        note: `${money(principalLimit)} principal limit less ${money(
          upfrontFee
        )} upfront MIP, before servicing and closing costs. Monthly mortgage payment: ${money(monthly)}.`,
      },
      kpis: [
        { label: "Principal limit", value: money(principalLimit), note: `${pct(reverseLimitPct, 0)} of home value less liens` },
        { label: "Upfront MIP", value: money(upfrontFee), note: "Deducted or financed" },
        { label: `Balance after ${reverseYears} years`, value: money(balance), note: "No payments made" },
        { label: "Remaining equity", value: money(equity), note: "If the home is worth the entered value" },
      ],
      rows: [
        { label: "Home value", value: money(price) },
        { label: "Principal-limit percentage", value: pct(reverseLimitPct, 0) },
        { label: "Principal limit before liens", value: money(price * (reverseLimitPct / 100)) },
        { label: "Existing mortgage paid off", value: money(existingMortgage) },
        { label: "Net principal limit", value: money(principalLimit) },
        { label: "Upfront MIP", value: money(upfrontFee) },
        { label: "Net available to borrower", value: money(netAvailable), total: true },
        { label: `Loan balance after ${reverseYears} years`, value: money(balance) },
        { label: "Interest accrued", value: money(interest) },
        { label: "Remaining home equity", value: money(equity), total: true },
      ],
      breakdownTitle: "Reverse mortgage estimate",
      warnings,
      charts: [
        {
          type: "line",
          title: "Loan balance vs. home value",
          subtitle: "The balance grows at the expected rate with no payments; equity is the gap.",
          labels: ["Start", ...rows.map((row) => row[0])],
          fmt: "money",
          series: [
            {
              name: "Loan balance",
              values: [principalLimit, ...reverseSeries],
              fill: true,
            },
            {
              name: "Home value",
              values: [price, ...rows.map(() => price)],
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
      ],
      table: {
        title: "Projected balance and equity",
        columns: ["Year", "Loan balance", "Home equity", "Accrued interest"],
        rows,
      },
      notes: [
        "A reverse mortgage does not require monthly mortgage payments, but the borrower must keep paying property taxes, homeowners insurance, HOA dues and maintenance. Failing to do so can lead to foreclosure.",
        "The principal limit depends on the youngest borrower's age, the expected rate, home value, existing liens and program rules. This page uses an editable principal-limit percentage, not a lender's calculation.",
        "The upfront MIP is 2% of the maximum claim amount in this default; the annual MIP is 0.5% of the outstanding balance. Actual amounts and the maximum claim amount can differ.",
        "The loan balance grows with accrued interest and fees. The home is not required to be sold until the last borrower moves out, dies or fails to meet the loan obligations. The non-recourse rule generally limits repayment to the home's value, but heirs may choose to repay the loan and keep the home.",
        "Reverse mortgage counseling, eligibility, occupancy, condominium approval, repairs and servicing fees are not modeled. This is not a quote, approval, eligibility decision, legal or tax advice.",
      ],
    };
  },
};
