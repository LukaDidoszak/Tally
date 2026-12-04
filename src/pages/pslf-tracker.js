import { loanPayment } from "../lib/finance.js";
import { POVERTY_2026, povertyGuideline } from "../data/benefits/poverty-2026.js";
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
 * payment, so a payment below the monthly interest charge produces negative
 * amortization instead of a fake payoff.
 */
function simulate({ balance, rate, payment, months }) {
  let current = Math.max(0, balance);
  let totalPaid = 0;
  let totalInterest = 0;
  let month = 0;
  const monthlyRate = Math.max(0, rate) / 100 / 12;

  while (current > 0.005 && month < months) {
    month += 1;
    const charge = current * monthlyRate;
    current += charge;
    totalInterest += charge;
    const paid = Math.min(Math.max(0, payment), current);
    current -= paid;
    totalPaid += paid;
  }

  return {
    months: month,
    balance: Math.max(0, current),
    totalPaid,
    totalInterest,
    paidOff: current <= 0.005,
  };
}

/** Year-end balance path with an optional forgiveness month. */
function balancePath({ balance, rate, payment, forgiveMonth = Infinity, years = 10 }) {
  let current = Math.max(0, balance);
  const path = [current];
  const monthlyRate = Math.max(0, rate) / 100 / 12;
  for (let month = 1; month <= years * 12; month += 1) {
    if (month > forgiveMonth) {
      current = 0;
    } else {
      current += current * monthlyRate;
      const paid = Math.min(Math.max(0, payment), current);
      current -= paid;
    }
    if (month % 12 === 0) path.push(Math.max(0, current));
  }
  return path;
}

export default {
  id: "pslf-tracker",
  navTitle: "PSLF tracker",
  title: "Public Service Loan Forgiveness Tracker",
  category: "saving",
  icon: "cap",
  blurb: "Qualifying payments, projected forgiveness and the tax if PSLF falls through.",
  lede: "Public Service Loan Forgiveness wipes out the remaining balance on qualifying federal loans after 120 qualifying payments — tax-free. This tracker estimates the income-driven payment, the balance left at forgiveness, and what the same balance would cost if you had to rely on taxable income-driven forgiveness instead.",

  fields: [
    {
      key: "balance",
      label: "Federal loan balance",
      type: "money",
      value: 80000,
      min: 0,
      step: 1000,
      group: "Your loan",
      slider: { min: 5000, max: 250000, step: 1000 },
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
      key: "standardTermYears",
      label: "Standard repayment term",
      type: "number",
      value: 10,
      min: 1,
      max: 30,
      step: 1,
      suffix: "yrs",
      hint: "Ten years is the standard Direct Loan term; consolidation loans can run longer.",
      group: "Your loan",
    },
    {
      key: "income",
      label: "Annual income used for the payment",
      type: "money",
      value: 65000,
      min: 0,
      step: 1000,
      hint: "A simplified AGI. Income-driven plans use adjusted gross income, family size and loan type.",
      group: "Income-driven payment",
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
      group: "Income-driven payment",
    },
    {
      key: "idrPercent",
      label: "Share of discretionary income",
      type: "percent",
      value: 10,
      min: 0,
      max: 25,
      step: 0.5,
      hint: "A simplified plan parameter. Some plans charge 5%, 10% or 15% of income above a protected amount.",
      group: "Income-driven payment",
      slider: { min: 0, max: 20, step: 0.5 },
    },
    {
      key: "paymentsMade",
      label: "Qualifying payments already made",
      type: "number",
      value: 24,
      min: 0,
      max: 180,
      step: 1,
      suffix: "payments",
      hint: "Only payments made on a qualifying plan, with a qualifying employer, count. Certify them.",
      group: "Qualifying progress",
      slider: { min: 0, max: 120, step: 1 },
    },
    {
      key: "qualifyingEmployer",
      label: "Qualifying public-service employer",
      type: "toggle",
      value: true,
      hint: "Government, 501(c)(3) nonprofit, or another qualifying employer. Full-time work is required.",
      group: "Qualifying progress",
    },
    {
      key: "directLoans",
      label: "All loans are Direct Loans",
      type: "toggle",
      value: true,
      hint: "PSLF covers Direct Loans. FFEL and Perkins loans need consolidation into a Direct Consolidation Loan first.",
      group: "Qualifying progress",
    },
    {
      key: "forgivenessYears",
      label: "IDR forgiveness horizon",
      type: "select",
      value: 20,
      options: [
        { value: 20, label: "20 years" },
        { value: 25, label: "25 years" },
      ],
      hint: "Used for the taxable income-driven alternative, not for PSLF's 120 payments.",
      group: "Fallback plan",
    },
    {
      key: "taxRate",
      label: "Tax rate on taxable forgiveness",
      type: "percent",
      value: 24,
      min: 0,
      max: 60,
      step: 1,
      hint: "PSLF forgiveness is modeled as tax-free. Income-driven forgiveness is modeled as ordinary income.",
      group: "Fallback plan",
    },
  ],

  compute(v) {
    const balance = nonNegative(v.balance);
    const rate = clamp(toNumber(v.rate), 0, 25);
    const standardTerm = clamp(Math.round(toNumber(v.standardTermYears) || 10), 1, 30);
    const income = nonNegative(v.income);
    const familySize = clamp(Math.round(toNumber(v.familySize) || 1), 1, 8);
    const idrPercent = clamp(toNumber(v.idrPercent), 0, 25);
    const paymentsMade = clamp(Math.round(toNumber(v.paymentsMade)), 0, 300);
    const qualifyingEmployer = Boolean(v.qualifyingEmployer);
    const directLoans = Boolean(v.directLoans);
    const forgivenessYears = Number(v.forgivenessYears) === 25 ? 25 : 20;
    const taxRate = clamp(toNumber(v.taxRate), 0, 60);

    const poverty = povertyGuideline(familySize);
    const protectedIncome = poverty * 1.5;
    const discretionary = Math.max(0, income - protectedIncome);
    const formulaPayment = (discretionary * (idrPercent / 100)) / 12;
    const standardPayment = loanPayment(balance, rate, standardTerm);
    const idrPayment = Math.min(standardPayment, formulaPayment);
    const cappedByStandard = formulaPayment > standardPayment + 0.01;

    const pslfEligible = qualifyingEmployer && directLoans;
    const pslfRemaining = pslfEligible ? Math.max(0, 120 - paymentsMade) : 0;
    const pslf = pslfEligible
      ? simulate({ balance, rate, payment: idrPayment, months: pslfRemaining })
      : null;
    const pslfForgiven = pslf && !pslf.paidOff ? pslf.balance : 0;
    const pslfPaid = pslf ? pslf.totalPaid : 0;
    const pslfNet = pslfPaid;

    const idrRemaining = Math.max(0, forgivenessYears * 12 - paymentsMade);
    const idr = simulate({ balance, rate, payment: idrPayment, months: idrRemaining });
    const idrForgiven = idr.paidOff ? 0 : idr.balance;
    const idrTax = idrForgiven * (taxRate / 100);
    const idrNet = idr.totalPaid + idrTax;

    const standard = simulate({
      balance,
      rate,
      payment: standardPayment,
      months: standardTerm * 12,
    });
    const standardNet = standard.totalPaid;
    const pslfBenefit = pslfEligible ? Math.max(0, standardNet - pslfNet) : 0;
    const bestNet = pslfEligible
      ? Math.min(pslfNet, idrNet, standardNet)
      : Math.min(idrNet, standardNet);

    const chartLabels = ["Now"];
    for (let year = 1; year <= 10; year += 1) chartLabels.push(`Yr ${year}`);
    const standardPath = balancePath({
      balance,
      rate,
      payment: standardPayment,
      years: 10,
    });
    const alternativePath = balancePath({
      balance,
      rate,
      payment: idrPayment,
      forgiveMonth: pslfEligible ? pslfRemaining : idrRemaining,
      years: 10,
    });

    const warnings = [];
    if (!qualifyingEmployer) {
      warnings.push(
        "The employer toggle is off. PSLF needs full-time employment with a qualifying government, 501(c)(3) or other approved employer for all 120 payments."
      );
    }
    if (!directLoans) {
      warnings.push(
        "PSLF only forgives Direct Loans. FFEL and Perkins loans must be consolidated into a Direct Consolidation Loan, and qualifying payments generally restart."
      );
    }
    if (pslfEligible && paymentsMade >= 120) {
      warnings.push(
        "You already have 120 or more qualifying payments in this model. The remaining balance would be forgiven now, subject to servicer certification."
      );
    }
    if (pslfEligible && pslfForgiven === 0 && balance > 0) {
      warnings.push(
        "The loan is projected to be paid off before the 120th qualifying payment, so PSLF would add no forgiveness. A lower income-driven payment or a larger balance changes that."
      );
    }
    if (pslfEligible && idrPayment < balance * (rate / 100 / 12)) {
      warnings.push(
        "The income-driven payment is below the monthly interest charge, so the balance grows until forgiveness. That is common on PSLF and raises the forgiven amount, but it also means the balance is not shrinking."
      );
    }
    if (income <= 0 && pslfEligible) {
      warnings.push(
        "Income is $0, so the modeled payment is $0. The balance grows with interest until the 120th qualifying payment; real servicers still require annual income documentation."
      );
    }
    if (cappedByStandard) {
      warnings.push(
        "The income-driven formula produces a payment above the standard payment, so this model caps it at the standard amount. Check the servicer's actual plan calculation."
      );
    }
    if (idrForgiven > 0) {
      warnings.push(
        `The fallback income-driven plan leaves ${money(
          idrForgiven
        )} to be forgiven after ${forgivenessYears} years. This estimate adds ${money(
          idrTax
        )} of tax at ${pct(taxRate, 0)}; the federal tax treatment of IDR forgiveness can change.`
      );
    }
    if (balance === 0) {
      warnings.push("Enter a loan balance to see a forgiveness estimate.");
    }

    const rows = [
      { label: "Loan balance", value: money(balance) },
      { label: "Poverty guideline used", value: money(poverty), note: `Family of ${familySize}` },
      { label: "Protected income (150%)", value: money(protectedIncome) },
      { label: "Discretionary income", value: money(discretionary) },
      { label: "Income-driven monthly payment", value: money(idrPayment) },
      { label: "Standard monthly payment", value: money(standardPayment) },
      { label: "Qualifying payments made", value: `${paymentsMade} of 120` },
      {
        label: "Qualifying payments remaining",
        value: pslfEligible ? `${pslfRemaining}` : "Not eligible",
      },
      {
        label: "Projected balance at PSLF",
        value: pslfEligible ? money(pslfForgiven) : "—",
      },
      {
        label: "PSLF forgiveness (tax-free)",
        value: pslfEligible ? money(pslfForgiven) : "Not eligible",
      },
      {
        label: "Paid from today under PSLF",
        value: pslfEligible ? money(pslfPaid) : "—",
      },
      {
        label: "IDR-only forgiveness (taxable)",
        value: money(idrForgiven),
      },
      { label: "Tax on IDR forgiveness", value: money(idrTax) },
      { label: "IDR-only net cost", value: money(idrNet) },
      {
        label: `Standard ${standardTerm}-year net cost`,
        value: money(standardNet),
        total: true,
      },
      {
        label: "PSLF savings versus standard",
        value: pslfEligible ? money(pslfBenefit) : "—",
        total: true,
      },
      {
        label: "Lowest estimated net cost",
        value: pslfEligible && pslfNet <= bestNet ? "PSLF" : idrNet <= standardNet ? "IDR only" : "Standard",
      },
    ];

    const planRows = [
      {
        name: "PSLF",
        eligible: pslfEligible,
        monthly: idrPayment,
        remaining: pslfRemaining,
        paid: pslfPaid,
        forgiven: pslfForgiven,
        tax: 0,
        net: pslfNet,
      },
      {
        name: "IDR only",
        eligible: true,
        monthly: idrPayment,
        remaining: idrRemaining,
        paid: idr.totalPaid,
        forgiven: idrForgiven,
        tax: idrTax,
        net: idrNet,
      },
      {
        name: "Standard",
        eligible: true,
        monthly: standardPayment,
        remaining: standardTerm * 12,
        paid: standard.totalPaid,
        forgiven: 0,
        tax: 0,
        net: standardNet,
      },
    ];

    return {
      hero: {
        label: pslfEligible
          ? "Projected PSLF forgiveness"
          : "PSLF is not available with these inputs",
        value: pslfEligible ? money(pslfForgiven) : "Not eligible",
        note: pslfEligible
          ? `${pslfRemaining} qualifying payments to go at ${money(
              idrPayment
            )} a month. The standard plan would cost ${money(standardNet)} from today.`
          : "Turn on qualifying employment and Direct Loans, or use the taxable income-driven comparison below.",
      },
      kpis: [
        {
          label: "Monthly payment",
          value: money(idrPayment),
          note: `${pct(idrPercent, 1)} of ${money(discretionary)} discretionary income`,
        },
        {
          label: "Payments remaining",
          value: pslfEligible ? `${pslfRemaining}` : "—",
          note: `${paymentsMade} of 120 already counted`,
        },
        {
          label: "Projected forgiveness",
          value: pslfEligible ? money(pslfForgiven) : "—",
          note: "Tax-free under current PSLF rules",
        },
        {
          label: "Value versus standard",
          value: pslfEligible ? money(pslfBenefit) : "—",
          note: "Lower net cost from today",
        },
      ],
      rows,
      breakdownTitle: "Payment and forgiveness detail",
      warnings,
      charts: [
        {
          type: "line",
          title: "Balance path: forgiveness versus standard repayment",
          subtitle: pslfEligible
            ? "The forgiven balance drops to zero at the 120th qualifying payment. The standard loan keeps amortizing."
            : "PSLF is off, so the comparison shows income-driven repayment with forgiveness at the end of the IDR horizon.",
          labels: chartLabels,
          fmt: "money",
          series: [
            {
              name: pslfEligible ? "PSLF balance" : "IDR balance",
              values: alternativePath,
              fill: true,
            },
            {
              name: "Standard balance",
              values: standardPath,
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "PSLF, income-driven and standard side by side",
        columns: ["Plan", "Monthly", "Time left", "Paid from today", "Forgiven", "Tax", "Net cost"],
        rows: planRows.map((plan) => [
          plan.name,
          plan.eligible ? money(plan.monthly) : "Not eligible",
          plan.eligible ? monthsLabel(plan.remaining) : "—",
          plan.eligible ? money(plan.paid) : "—",
          plan.eligible ? money(plan.forgiven) : "—",
          plan.eligible ? money(plan.tax) : "—",
          plan.eligible ? money(plan.net) : "—",
        ]),
      },
      notes: [
        "PSLF requires 120 qualifying monthly payments while working full-time for a qualifying employer, on a qualifying repayment plan, for qualifying Direct Loans. Payments made before consolidating or on the wrong plan may not count.",
        "This tracker assumes every remaining payment qualifies and that the borrower stays with a qualifying employer. Certify employment annually and keep the servicer's payment count in writing; the count here is an estimate.",
        "PSLF forgiveness is modeled as tax-free. Income-driven repayment forgiveness after 20 or 25 years is modeled as ordinary income at the entered rate; the federal tax treatment of that forgiveness can change, and state tax may also apply.",
        "The income-driven payment is simplified: 150% of the poverty guideline is protected, and the entered percentage of income above that is charged monthly. Real plans use AGI, family size, loan type, marital status and annual documentation, and the available plans have changed repeatedly.",
        "The standard comparison uses a level payment over the entered term. A graduated, extended or consolidation plan would produce a different baseline. Past payments are treated as sunk; the net-cost comparison starts today.",
        `The poverty guideline used is the 2026 HHS 48-state figure (${money(
          POVERTY_2026.base
        )} for one, plus ${money(
          POVERTY_2026.additionalPerson
        )} per additional person). Alaska and Hawaii are not modeled. This is a planning estimate, not an eligibility determination or a servicer quote.`,
      ],
      links: [
        {
          label: "Compare student loan repayment plans",
          description: "See standard, income-driven, refinance and forgiveness side by side.",
          href: "#/student-loan-repayment",
        },
        {
          label: "Model the underlying loan",
          description: "Check the amortization and the effect of extra payments.",
          href: "#/student-loan",
        },
        {
          label: "Plan for the tax bill",
          description: "Estimate withholding and safe-harbor payments if forgiveness is taxable.",
          href: "#/tax-payments",
        },
        {
          label: "Fit the payment into retirement savings",
          description: "See how the loan payment competes with long-term goals.",
          href: "#/household-retirement",
        },
      ],
    };
  },
};
