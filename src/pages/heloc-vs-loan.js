import { loanPayment } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "heloc-vs-loan",
  navTitle: "HELOC vs. home equity loan",
  title: "HELOC vs. Home Equity Loan vs. Cash-Out Refinance",
  category: "home",
  icon: "bank",
  blurb: "Three ways to borrow against home equity, compared on cost and payment.",
  lede: "A HELOC, a fixed home equity loan and a cash-out refinance all turn home equity into cash, but they price and behave differently. This page estimates the payment in each phase, the interest over the life of the borrowing, the closing costs and the resulting loan-to-value.",

  fields: [
    {
      key: "amount",
      label: "Cash you need",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      group: "The borrowing",
      slider: { min: 5000, max: 300000, step: 5000 },
    },
    {
      key: "homeValue",
      label: "Home value",
      type: "money",
      value: 500000,
      min: 0,
      step: 5000,
      group: "The borrowing",
    },
    {
      key: "firstMortgage",
      label: "First mortgage balance",
      type: "money",
      value: 300000,
      min: 0,
      step: 1000,
      group: "The borrowing",
    },
    {
      key: "firstRate",
      label: "First mortgage rate",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      group: "The borrowing",
    },
    {
      key: "firstRemaining",
      label: "First mortgage years remaining",
      type: "number",
      value: 25,
      min: 1,
      max: 40,
      suffix: "yrs",
      group: "The borrowing",
    },
    {
      key: "helocRate",
      label: "HELOC rate",
      type: "percent",
      value: 8.5,
      min: 0,
      max: 25,
      step: 0.1,
      hint: "Usually variable. The draw-period payment is interest-only in this model.",
      group: "HELOC",
    },
    {
      key: "helocDraw",
      label: "HELOC draw period",
      type: "number",
      value: 10,
      min: 0,
      max: 20,
      suffix: "yrs",
      group: "HELOC",
    },
    {
      key: "helocRepay",
      label: "HELOC repayment period",
      type: "number",
      value: 15,
      min: 1,
      max: 30,
      suffix: "yrs",
      group: "HELOC",
    },
    {
      key: "helocClosing",
      label: "HELOC closing costs",
      type: "money",
      value: 500,
      min: 0,
      step: 100,
      group: "HELOC",
    },
    {
      key: "loanRate",
      label: "Home equity loan rate",
      type: "percent",
      value: 7.5,
      min: 0,
      max: 25,
      step: 0.1,
      group: "Home equity loan",
    },
    {
      key: "loanTerm",
      label: "Home equity loan term",
      type: "number",
      value: 15,
      min: 1,
      max: 30,
      suffix: "yrs",
      group: "Home equity loan",
    },
    {
      key: "loanClosing",
      label: "Home equity loan closing costs",
      type: "money",
      value: 1500,
      min: 0,
      step: 100,
      group: "Home equity loan",
    },
    {
      key: "refiRate",
      label: "Cash-out refinance rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 15,
      step: 0.1,
      group: "Cash-out refinance",
    },
    {
      key: "refiTerm",
      label: "New mortgage term",
      type: "number",
      value: 30,
      min: 1,
      max: 40,
      suffix: "yrs",
      group: "Cash-out refinance",
    },
    {
      key: "refiClosing",
      label: "Refinance closing costs",
      type: "money",
      value: 4000,
      min: 0,
      step: 250,
      group: "Cash-out refinance",
    },
  ],

  compute(v) {
    const amount = positive(v.amount);
    const homeValue = positive(v.homeValue);
    const firstMortgage = positive(v.firstMortgage);
    const firstRate = positive(v.firstRate);
    const firstRemaining = Math.max(1, Math.round(Number(v.firstRemaining) || 25));
    const helocRate = positive(v.helocRate);
    const drawYears = Math.max(0, Math.round(Number(v.helocDraw) || 0));
    const repayYears = Math.max(1, Math.round(Number(v.helocRepay) || 15));
    const helocClosing = positive(v.helocClosing);
    const loanRate = positive(v.loanRate);
    const loanTerm = Math.max(1, Math.round(Number(v.loanTerm) || 15));
    const loanClosing = positive(v.loanClosing);
    const refiRate = positive(v.refiRate);
    const refiTerm = Math.max(1, Math.round(Number(v.refiTerm) || 30));
    const refiClosing = positive(v.refiClosing);

    const ltvAfter = homeValue > 0 ? ((firstMortgage + amount) / homeValue) * 100 : 0;
    const equityBefore = Math.max(0, homeValue - firstMortgage);

    const helocInterestOnly = (amount * (helocRate / 100)) / 12;
    const helocRepayPayment = loanPayment(amount, helocRate, repayYears);
    const helocDrawInterest = helocInterestOnly * drawYears * 12;
    const helocRepayInterest = Math.max(
      0,
      helocRepayPayment * repayYears * 12 - amount
    );
    const helocInterest = helocDrawInterest + helocRepayInterest;
    const helocTotal = helocInterest + helocClosing;

    const loanPaymentAmount = loanPayment(amount, loanRate, loanTerm);
    const loanInterest = Math.max(0, loanPaymentAmount * loanTerm * 12 - amount);
    const loanTotal = loanInterest + loanClosing;

    const newMortgage = firstMortgage + amount;
    const refiPayment = loanPayment(newMortgage, refiRate, refiTerm);
    const currentFirstPayment = loanPayment(firstMortgage, firstRate, firstRemaining);
    const refiMonthlyIncrease = refiPayment - currentFirstPayment;
    const refiTotalPayments = refiPayment * refiTerm * 12;
    const currentRemainingPayments = currentFirstPayment * firstRemaining * 12;
    // Compare interest, not total payments: the new loan also repays the cash
    // principal and the old mortgage balance, which are not costs.
    const refiInterest = Math.max(
      0,
      refiTotalPayments - newMortgage - (currentRemainingPayments - firstMortgage)
    );
    const refiIncremental = refiInterest + refiClosing;

    const options = [
      {
        name: "HELOC",
        monthly: helocInterestOnly,
        after: helocRepayPayment,
        interest: helocInterest,
        closing: helocClosing,
        total: helocTotal,
        years: drawYears + repayYears,
      },
      {
        name: "Home equity loan",
        monthly: loanPaymentAmount,
        after: loanPaymentAmount,
        interest: loanInterest,
        closing: loanClosing,
        total: loanTotal,
        years: loanTerm,
      },
      {
        name: "Cash-out refinance",
        monthly: refiPayment,
        after: refiPayment,
        interest: refiInterest,
        closing: refiClosing,
        total: refiIncremental,
        years: refiTerm,
      },
    ];
    const cheapest = [...options].sort((a, b) => a.total - b.total)[0];

    const rows = [
      { label: "Cash needed", value: money(amount) },
      { label: "Home equity before", value: money(equityBefore) },
      { label: "Loan-to-value after", value: pct(ltvAfter, 1) },
      {
        label: "HELOC payment during draw",
        value: money(helocInterestOnly),
      },
      {
        label: "HELOC payment during repayment",
        value: money(helocRepayPayment),
      },
      { label: "HELOC interest", value: money(helocInterest) },
      { label: "HELOC closing costs", value: money(helocClosing) },
      { label: "HELOC total cost", value: money(helocTotal), total: true },
      { label: "Home equity loan payment", value: money(loanPaymentAmount) },
      { label: "Home equity loan interest", value: money(loanInterest) },
      { label: "Home equity loan total cost", value: money(loanTotal), total: true },
      { label: "Cash-out refinance payment", value: money(refiPayment) },
      {
        label: "Refinance payment vs. current first mortgage",
        value: `${refiMonthlyIncrease >= 0 ? "+" : "−"}${money(Math.abs(refiMonthlyIncrease))}`,
      },
      { label: "Cash-out refinance interest", value: money(refiInterest) },
      { label: "Cash-out refinance closing costs", value: money(refiClosing) },
      {
        label: "Refinance extra interest plus closing costs",
        value: money(refiIncremental),
        total: true,
      },
      { label: "Lowest-cost option", value: cheapest.name, total: true },
    ];

    const warnings = [];
    if (ltvAfter > 85) {
      warnings.push(
        `The combined loan-to-value would be ${pct(ltvAfter, 1)}. Many lenders cap home equity borrowing at 80–85%, and pricing worsens above that.`
      );
    }
    if (helocRate >= 8) {
      warnings.push(
        "A HELOC at this rate is usually variable. The interest-only draw payment can rise quickly when the index moves, and the payment jumps again when repayment begins."
      );
    }
    if (refiMonthlyIncrease > 0 && refiTerm > firstRemaining) {
      warnings.push(
        `The cash-out refinance restarts a ${refiTerm}-year mortgage and raises the monthly payment by ${money(
          refiMonthlyIncrease
        )}. A longer term can look cheaper monthly while costing more overall.`
      );
    }
    if (amount > equityBefore) {
      warnings.push("The cash requested is more than the equity you have. The loan would exceed the home's value.");
    }
    if (drawYears === 0) {
      warnings.push("With no draw period, the HELOC is modeled as a fully amortizing loan from day one.");
    }

    return {
      hero: {
        label: "Lowest estimated cost",
        value: cheapest.name,
        note: `${money(cheapest.total)} of interest and closing costs over the modeled life, versus ${money(
          helocTotal
        )} for the HELOC.`,
      },
      kpis: [
        { label: "HELOC monthly (draw)", value: money(helocInterestOnly), note: `${pct(helocRate, 2)} interest-only` },
        { label: "Home equity loan monthly", value: money(loanPaymentAmount), note: `${loanTerm}-year fixed` },
        {
          label: "Cash-out refinance monthly",
          value: money(refiPayment),
          note: `New ${money(newMortgage)} mortgage`,
        },
        { label: "Combined LTV", value: pct(ltvAfter, 1), note: "First mortgage plus new borrowing" },
      ],
      rows,
      breakdownTitle: "Option by option",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Total interest plus closing costs",
          subtitle: "Cash-out refinance is the extra interest versus keeping the current first mortgage, plus closing costs.",
          labels: options.map((option) => option.name),
          fmt: "money",
          series: [
            {
              name: "Total cost",
              values: options.map((option) => Math.max(0, option.total)),
              color: "var(--chart-3)",
            },
          ],
        },
      ],
      table: {
        title: "Payment and cost comparison",
        columns: ["Option", "Monthly now", "Monthly later", "Interest", "Closing", "Total cost", "Years"],
        rows: options.map((option) => [
          option.name,
          money(option.monthly),
          money(option.after),
          money(option.interest),
          money(option.closing),
          money(option.total),
          monthsLabel(option.years * 12),
        ]),
      },
      notes: [
        "The HELOC is modeled as interest-only during the draw period, then fully amortizing over the repayment period at the same rate. A real HELOC is usually variable and may have a balloon at the end of the draw.",
        "The home equity loan is a fixed-rate, fully amortizing second mortgage. The cash-out refinance replaces the first mortgage with a larger one at the new rate and term.",
        "The refinance comparison measures the extra interest over the new term against the interest remaining on the current first mortgage, plus closing costs. It does not count the cash principal or the old mortgage balance as a cost. It ignores the time value of money and any change in the first mortgage's rate.",
        "Closing costs, appraisal fees, title insurance and recording fees vary by lender and state. A HELOC may also have an annual fee or an early-closure penalty.",
        "Interest on home equity debt is deductible only in limited cases. The Tax Cuts and Jobs Act generally limits the deduction to debt used to buy, build or improve the home.",
        "Borrowing against home equity puts the house at risk. A HELOC with a payment shock or a refinance that stretches the term can turn a short-term cash need into a long-term problem.",
      ],
      links: [
        {
          label: "Home equity overview",
          description: "How much equity you have and what borrowing against it costs.",
          href: "#/home-equity",
        },
        {
          label: "Mortgage refinance",
          description: "Test a straight rate-and-term refinance without taking cash out.",
          href: "#/mortgage-refinance",
        },
        {
          label: "Closing costs",
          description: "Estimate the fees that come with a refinance or equity loan.",
          href: "#/closing-costs",
        },
      ],
    };
  },
};
