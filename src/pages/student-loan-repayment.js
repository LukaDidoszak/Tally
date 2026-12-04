import { loanPayment } from "../lib/finance.js";
import poverty2026, {
  POVERTY_2026,
  povertyGuideline,
} from "../data/benefits/poverty-2026.js";
import { money, monthsLabel, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Run a level monthly payment against a balance. Interest accrues before the
 * payment, so a payment below the interest charge produces negative
 * amortization instead of a fake payoff.
 */
function simulate({ balance, rate, payment, months }) {
  let current = Math.max(0, balance);
  let totalPaid = 0;
  let interest = 0;
  let month = 0;
  const monthlyRate = Math.max(0, rate) / 100 / 12;

  while (current > 0.005 && month < months) {
    month += 1;
    const charge = current * monthlyRate;
    current += charge;
    interest += charge;
    const paid = Math.min(Math.max(0, payment), current);
    current -= paid;
    totalPaid += paid;
  }

  return {
    months: current <= 0.005 ? month : months,
    balance: Math.max(0, current),
    totalPaid,
    interest,
    paidOff: current <= 0.005,
  };
}

export default {
  id: "student-loan-repayment",
  navTitle: "Student loan repayment",
  title: "Student Loan Repayment & Forgiveness",
  category: "saving",
  icon: "cap",
  blurb: "Standard, income-driven, PSLF and refinance side by side.",
  lede: "A lower monthly payment is not always the cheaper loan. Compare standard repayment, an income-driven plan, Public Service Loan Forgiveness and a refinance, including what happens to the unpaid balance.",

  sources: [
    {
      label: "Federal Student Aid: income-driven repayment",
      url: "https://studentaid.gov/manage-loans/repayment/plans/income-driven",
    },
    {
      label: "Federal Student Aid: Public Service Loan Forgiveness",
      url: "https://studentaid.gov/manage-loans/forgiveness-cancellation/public-service",
    },
    {
      label: "HHS 2026 poverty guidelines",
      url: poverty2026.meta.sourceUrl,
    },
  ],

  fields: [
    {
      key: "balance",
      label: "Federal loan balance",
      type: "money",
      value: 35000,
      min: 0,
      step: 500,
      group: "Your loan",
      slider: { min: 1000, max: 200000, step: 500 },
    },
    {
      key: "rate",
      label: "Loan interest rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 20,
      step: 0.05,
      group: "Your loan",
    },
    {
      key: "income",
      label: "Annual income used for the payment",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      hint: "A simplified AGI. Income-driven payments are usually based on adjusted gross income and family size.",
      group: "Income-driven plan",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "familySize",
      label: "Family size",
      type: "select",
      value: 1,
      options: [
        { value: 1, label: "1 person" },
        { value: 2, label: "2 people" },
        { value: 3, label: "3 people" },
        { value: 4, label: "4 people" },
        { value: 5, label: "5 people" },
        { value: 6, label: "6 people" },
        { value: 7, label: "7 people" },
        { value: 8, label: "8 people" },
      ],
      hint: `The 2026 HHS 48-state guideline is ${money(
        POVERTY_2026.base
      )} for one person and ${money(
        POVERTY_2026.additionalPerson
      )} for each additional person.`,
      group: "Income-driven plan",
    },
    {
      key: "idrPercent",
      label: "Share of discretionary income",
      type: "percent",
      value: 10,
      min: 0,
      max: 25,
      step: 0.5,
      hint: "A simplified plan parameter. Income-driven formulas use a percentage of income above a protected amount.",
      group: "Income-driven plan",
    },
    {
      key: "forgivenessYears",
      label: "Years before IDR forgiveness",
      type: "select",
      value: 20,
      options: [
        { value: 20, label: "20 years" },
        { value: 25, label: "25 years" },
      ],
      group: "Income-driven plan",
    },
    {
      key: "pslfEligible",
      label: "PSLF-eligible employment",
      type: "toggle",
      value: true,
      hint: "Qualifying full-time public-service employment and qualifying payments are required. Eligibility is not guaranteed.",
      group: "Public Service Loan Forgiveness",
    },
    {
      key: "refinanceRate",
      label: "Refinance rate",
      type: "percent",
      value: 5.25,
      min: 0,
      max: 20,
      step: 0.05,
      group: "Refinance",
    },
    {
      key: "refinanceTerm",
      label: "Refinance term",
      type: "select",
      value: 10,
      options: [
        { value: 5, label: "5 years" },
        { value: 10, label: "10 years" },
        { value: 15, label: "15 years" },
        { value: 20, label: "20 years" },
      ],
      group: "Refinance",
    },
    {
      key: "refinanceCosts",
      label: "Refinance costs",
      type: "money",
      value: 0,
      min: 0,
      step: 100,
      group: "Refinance",
    },
    {
      key: "taxRate",
      label: "Tax rate on forgiven IDR balance",
      type: "percent",
      value: 22,
      min: 0,
      max: 50,
      step: 1,
      hint: "PSLF forgiveness is modeled as tax-free. Other forgiveness may be taxable; the rule can change.",
      group: "Taxes",
    },
  ],

  compute(v) {
    const balance = nonNegative(v.balance);
    const rate = clamp(toNumber(v.rate), 0, 20);
    const income = nonNegative(v.income);
    const familySize = clamp(Math.round(toNumber(v.familySize) || 1), 1, 8);
    const poverty = povertyGuideline(familySize);
    const idrPercent = clamp(toNumber(v.idrPercent), 0, 25);
    const forgivenessYears = v.forgivenessYears === 25 ? 25 : 20;
    const pslfEligible = Boolean(v.pslfEligible);
    const refiRate = clamp(toNumber(v.refinanceRate), 0, 20);
    const refiTerm = clamp(toNumber(v.refinanceTerm), 1, 40);
    const refiCosts = nonNegative(v.refinanceCosts);
    const taxRate = clamp(toNumber(v.taxRate), 0, 50);

    const standardPayment = loanPayment(balance, rate, 10);
    const standard = simulate({ balance, rate, payment: standardPayment, months: 120 });

    // A common simplified IDR formula protects 150% of the poverty guideline.
    const protectedIncome = poverty * 1.5;
    const discretionary = Math.max(0, income - protectedIncome);
    const formulaPayment = (discretionary * (idrPercent / 100)) / 12;
    const idrPayment = Math.min(standardPayment, formulaPayment);
    const idrMonths = forgivenessYears * 12;
    const idr = simulate({ balance, rate, payment: idrPayment, months: idrMonths });
    const idrForgiven = idr.paidOff ? 0 : idr.balance;
    const idrTax = idrForgiven * (taxRate / 100);
    const idrNet = idr.totalPaid + idrTax;

    const pslfMonths = 120;
    const pslf = pslfEligible
      ? simulate({ balance, rate, payment: idrPayment, months: pslfMonths })
      : null;
    const pslfForgiven = pslf && !pslf.paidOff ? pslf.balance : 0;
    const pslfNet = pslf ? pslf.totalPaid : null;

    const refiPayment = loanPayment(balance, refiRate, refiTerm);
    const refi = simulate({ balance, rate: refiRate, payment: refiPayment, months: refiTerm * 12 });
    const refiNet = refi.totalPaid + refiCosts;
    const refiMonthlySavings = standardPayment - refiPayment;
    const refiBreakEven =
      refiMonthlySavings > 0 ? refiCosts / refiMonthlySavings : refiCosts === 0 ? 0 : Infinity;

    const plans = [
      {
        id: "standard",
        name: "Standard 10-year",
        monthly: standardPayment,
        months: standard.months,
        totalPaid: standard.totalPaid,
        forgiven: 0,
        tax: 0,
        net: standard.totalPaid,
        eligible: true,
      },
      {
        id: "idr",
        name: "Income-driven",
        monthly: idrPayment,
        months: idr.months,
        totalPaid: idr.totalPaid,
        forgiven: idrForgiven,
        tax: idrTax,
        net: idrNet,
        eligible: true,
      },
      {
        id: "pslf",
        name: "PSLF",
        monthly: pslfEligible ? idrPayment : null,
        months: pslf ? pslf.months : null,
        totalPaid: pslf ? pslf.totalPaid : null,
        forgiven: pslfForgiven,
        tax: 0,
        net: pslfNet,
        eligible: pslfEligible,
      },
      {
        id: "refinance",
        name: "Refinance",
        monthly: refiPayment,
        months: refi.months,
        totalPaid: refi.totalPaid,
        forgiven: 0,
        tax: 0,
        net: refiNet,
        eligible: true,
      },
    ];

    const eligiblePlans = plans.filter((plan) => plan.eligible);
    const best = eligiblePlans.reduce((winner, plan) =>
      plan.net < winner.net ? plan : winner
    );

    const warnings = [];
    if (income <= 0) {
      warnings.push(
        "Income is $0, so the income-driven payment is $0. The balance can grow with interest until forgiveness; the result is a planning illustration, not a payment quote."
      );
    }
    if (idrPayment < balance * (rate / 100 / 12)) {
      warnings.push(
        "The income-driven payment is below the monthly interest charge. The balance would grow, and the eventual forgiven amount would be larger."
      );
    }
    if (!pslfEligible) {
      warnings.push(
        "PSLF is off. Qualifying employment, qualifying loans, 120 qualifying payments and the program's certification rules all apply; eligibility is not guaranteed."
      );
    }
    if (idrForgiven > 0) {
      warnings.push(
        `The income-driven plan leaves ${money(idrForgiven)} to be forgiven after ${forgivenessYears} years. The estimate adds ${money(idrTax)} of tax at ${pct(taxRate, 0)}; the federal tax treatment of IDR forgiveness can change.`
      );
    }
    if (refiCosts > 0 && refiMonthlySavings <= 0) {
      warnings.push("The refinance does not lower the monthly payment, so its costs never break even in this comparison.");
    }
    if (refiTerm * 12 < 120 && refiNet < standard.totalPaid) {
      warnings.push(
        "The refinance pays the loan faster and may reduce total interest, but the required monthly payment is higher. Check that it fits your cash flow."
      );
    }

    const rows = [
      { label: "Loan balance", value: money(balance) },
      { label: "Standard payment", value: money(standardPayment) },
      { label: "Income-driven payment", value: money(idrPayment), note: `${pct(idrPercent, 1)} of discretionary income` },
      { label: "Poverty guideline used", value: money(poverty), note: `Family of ${familySize}` },
      { label: "Protected income", value: money(protectedIncome), note: "150% of the poverty guideline" },
      { label: "Discretionary income", value: money(discretionary) },
      { label: "IDR forgiveness", value: money(idrForgiven) },
      { label: "Tax on IDR forgiveness", value: money(idrTax) },
      { label: "PSLF forgiveness", value: pslfEligible ? money(pslfForgiven) : "Not eligible" },
      { label: "Refinance payment", value: money(refiPayment) },
      { label: "Refinance break-even", value: Number.isFinite(refiBreakEven) ? monthsLabel(refiBreakEven) : "Never" },
      { label: "Lowest estimated net cost", value: best.name, total: true },
    ];

    const chartPlans = eligiblePlans;
    return {
      hero: {
        label: `${best.name} has the lowest estimated net cost`,
        value: money(best.net),
        note: `Total paid plus estimated tax on forgiveness${
          best.forgiven > 0 ? `, after ${money(best.forgiven)} forgiven` : ""
        }. The standard plan costs ${money(standard.totalPaid)} in this comparison.`,
      },
      kpis: [
        { label: "Standard payment", value: money(standardPayment), note: "10-year fixed" },
        { label: "IDR payment", value: money(idrPayment), note: `${money(discretionary)} discretionary` },
        {
          label: "PSLF forgiven",
          value: pslfEligible ? money(pslfForgiven) : "Not eligible",
          note: pslfEligible ? "Tax-free in this model" : "Eligibility not guaranteed",
        },
        {
          label: "Refinance break-even",
          value: Number.isFinite(refiBreakEven) ? monthsLabel(refiBreakEven) : "Never",
          note: refiCosts > 0 ? `${money(refiCosts)} of costs` : "No costs entered",
        },
      ],
      rows,
      breakdownTitle: "Plan comparison",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Estimated net cost by plan",
          subtitle: "Total payments plus tax on forgiveness. Lower is better; PSLF forgiveness is modeled as tax-free.",
          labels: chartPlans.map((plan) => plan.name),
          fmt: "money",
          series: [{ name: "Net cost", values: chartPlans.map((plan) => plan.net) }],
        },
      ],
      table: {
        title: "Monthly payment, forgiveness and net cost",
        columns: ["Plan", "Monthly", "Total paid", "Forgiven", "Tax on forgiveness", "Net cost"],
        rows: plans.map((plan) => [
          plan.name,
          plan.eligible ? money(plan.monthly) : "Not eligible",
          plan.eligible ? money(plan.totalPaid) : "—",
          plan.eligible ? money(plan.forgiven) : "—",
          plan.eligible ? money(plan.tax) : "—",
          plan.eligible ? money(plan.net) : "—",
        ]),
      },
      notes: [
        "This is a simplified comparison, not an eligibility determination or a servicer payment quote. Federal repayment plans, forgiveness rules, poverty guidelines and tax treatment change, and loan types differ.",
        "The income-driven formula protects 150% of the poverty guideline and charges the entered percentage of income above that amount. Real plans use AGI, family size, loan type and annual income documentation; some plans have different formulas.",
        `The poverty guideline is the 2026 HHS 48-state table for a family of ${familySize} (${money(
          poverty
        )}): ${money(POVERTY_2026.base)} for one person plus ${money(
          POVERTY_2026.additionalPerson
        )} for each additional family member. Alaska and Hawaii are not modeled.`,
        "The standard plan is modeled as a 10-year fixed payment. Income-driven payments are held level here; in practice they are recalculated as income and family size change.",
        "The IDR balance is forgiven after the selected 20 or 25 years only if a balance remains. The estimate taxes that forgiveness at the entered rate. PSLF is modeled as tax-free after 120 qualifying payments, but eligibility is fact-specific and not guaranteed.",
        "The refinance is a new private loan. It may lose federal protections such as income-driven repayment, deferment, forbearance and forgiveness. Compare the full terms, not just the rate.",
        "Taxes, fees, capitalization, grace periods, deferment and the timing of forgiveness are simplified. Confirm the numbers with your loan servicer and a tax professional before changing plans.",
      ],
      links: [
        {
          label: "Compare a standard student loan",
          description: "See amortization and extra-payment savings without forgiveness.",
          href: "#/student-loan",
        },
        {
          label: "Check the income tax effect",
          description: "Estimate the federal bracket that would apply to taxable forgiveness.",
          href: "#/federal-tax",
        },
        {
          label: "Build the rest of the budget",
          description: "Make room for the required payment and a cash buffer.",
          href: "#/budget",
        },
      ],
    };
  },
};
