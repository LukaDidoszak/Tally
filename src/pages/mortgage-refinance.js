import { balanceAt, loanPayment } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "mortgage-refinance",
  navTitle: "Mortgage refinance",
  title: "Mortgage Refinance Calculator",
  category: "home",
  icon: "home",
  blurb: "Break-even, monthly savings and the cost of resetting the term.",
  lede: "A refinance replaces your mortgage with a new one. Lower the rate and the payment can fall, but closing costs and a new 30-year term can eat the savings. Compare the current loan with the new offer and see how long the break-even takes.",

  fields: [
    {
      key: "balance",
      label: "Current loan balance",
      type: "money",
      value: 320000,
      min: 0,
      step: 5000,
      group: "Current mortgage",
      slider: { min: 50000, max: 1500000, step: 5000 },
    },
    {
      key: "homeValue",
      label: "Home value",
      type: "money",
      value: 550000,
      min: 0,
      step: 5000,
      hint: "Used for the loan-to-value check.",
      group: "Current mortgage",
    },
    {
      key: "currentRate",
      label: "Current rate",
      type: "percent",
      value: 7.25,
      min: 0,
      max: 20,
      step: 0.05,
      group: "Current mortgage",
      slider: { min: 0, max: 12, step: 0.05 },
    },
    {
      key: "remainingYears",
      label: "Years remaining",
      type: "number",
      value: 27,
      min: 1,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Current mortgage",
    },
    {
      key: "newRate",
      label: "New rate",
      type: "percent",
      value: 6.25,
      min: 0,
      max: 20,
      step: 0.05,
      group: "New mortgage",
      slider: { min: 0, max: 12, step: 0.05 },
    },
    {
      key: "newTerm",
      label: "New term",
      type: "select",
      value: 30,
      options: [
        { value: 30, label: "30 years" },
        { value: 25, label: "25 years" },
        { value: 20, label: "20 years" },
        { value: 15, label: "15 years" },
        { value: 10, label: "10 years" },
      ],
      group: "New mortgage",
    },
    {
      key: "closingCosts",
      label: "Closing costs",
      type: "money",
      value: 6000,
      min: 0,
      step: 250,
      hint: "Appraisal, title, origination and recording fees.",
      group: "New mortgage",
    },
    {
      key: "rollCosts",
      label: "Roll closing costs into the loan",
      type: "toggle",
      value: false,
      hint: "Financed costs raise the balance and the interest.",
      group: "New mortgage",
    },
  ],

  compute(v) {
    const balance = Math.max(0, v.balance);
    const currentMonths = Math.max(1, Math.round(v.remainingYears * 12));
    const newMonths = Math.max(1, Math.round(v.newTerm * 12));
    const costs = Math.max(0, v.closingCosts);
    const newLoan = balance + (v.rollCosts ? costs : 0);

    const currentPayment = loanPayment(balance, v.currentRate, currentMonths / 12);
    const newPayment = loanPayment(newLoan, v.newRate, newMonths / 12);
    const currentInterest = Math.max(0, currentPayment * currentMonths - balance);
    const newInterest = Math.max(0, newPayment * newMonths - newLoan);
    const monthlySavings = currentPayment - newPayment;
    const interestSavings = currentInterest - newInterest;
    const totalOld = currentPayment * currentMonths;
    const totalNew = newPayment * newMonths + (v.rollCosts ? 0 : costs);
    const totalSavings = totalOld - totalNew;
    const breakEven = monthlySavings > 0 ? costs / monthlySavings : Infinity;
    const ltv = Math.max(0, v.homeValue) > 0 ? (newLoan / v.homeValue) * 100 : 0;

    const horizon = Math.max(currentMonths, newMonths);
    const step = Math.max(1, Math.ceil(horizon / 10));
    const labels = [];
    const currentSeries = [];
    const newSeries = [];
    for (let month = 0; month <= horizon; month += step) {
      labels.push(month === 0 ? "Now" : `Yr ${(month / 12).toFixed(1).replace(".0", "")}`);
      currentSeries.push(balanceAt(balance, v.currentRate, currentMonths, month));
      newSeries.push(balanceAt(newLoan, v.newRate, newMonths, month));
    }

    return {
      hero: {
        label: monthlySavings >= 0 ? "Estimated monthly savings" : "Monthly payment increase",
        value: money(Math.abs(monthlySavings)),
        note: `${money(currentPayment)} now vs. ${money(newPayment)} after refinancing. ${
          totalSavings >= 0
            ? `All-in savings of ${money(totalSavings)} including closing costs.`
            : `All-in cost is ${money(Math.abs(totalSavings))} higher.`
        }`,
      },
      kpis: [
        { label: "New payment", value: money(newPayment), note: `${v.newTerm} years` },
        { label: "Break-even", value: Number.isFinite(breakEven) ? monthsLabel(breakEven) : "Never", note: "Closing costs recovered" },
        { label: "Interest saved", value: money(interestSavings), note: "New term vs. old remaining term" },
        { label: "New LTV", value: pct(ltv, 1), note: ltv > 80 ? "PMI may apply" : "No PMI expected" },
      ],
      rows: [
        { label: "Current balance", value: money(balance) },
        { label: "Current rate", value: pct(v.currentRate, 2) },
        { label: "Current payment", value: money(currentPayment) },
        { label: "Remaining interest", value: money(currentInterest) },
        { label: "New rate", value: pct(v.newRate, 2) },
        { label: "New term", value: `${v.newTerm} years` },
        { label: "New loan amount", value: money(newLoan) },
        ...(v.rollCosts ? [{ label: "Closing costs financed", value: money(costs) }] : []),
        { label: "New payment", value: money(newPayment) },
        { label: "New total interest", value: money(newInterest) },
        { label: "Closing costs", value: money(costs) },
        {
          label: "All-in savings",
          value: money(totalSavings),
          total: true,
        },
      ],
      breakdownTitle: "Old mortgage vs. new",
      warnings: [
        ...(monthlySavings <= 0 ? ["The new rate does not lower the monthly payment at this term."] : []),
        ...(newMonths > currentMonths
          ? [`You are extending the loan by ${Math.round((newMonths - currentMonths) / 12)} years. That is why the payment falls even when total interest does not.`]
          : []),
        ...(totalSavings < 0
          ? ["The refinance costs more in total than keeping the current loan, even if the monthly payment is lower."]
          : []),
        ...(ltv > 80 ? [`The new loan is ${pct(ltv, 1)} of the home value. Lenders usually require PMI above 80% LTV.`] : []),
      ],
      charts: [
        {
          type: "line",
          title: "Balance: current vs. refinanced",
          subtitle: "A new 30-year term starts the principal clock over.",
          labels,
          fmt: "money",
          series: [
            { name: "Current mortgage", values: currentSeries, fill: true },
            { name: "Refinanced", values: newSeries },
          ],
        },
        {
          type: "bar",
          title: "Payment and interest",
          subtitle: "Compare the monthly difference with the lifetime difference.",
          labels: ["Current payment", "New payment", "Current interest", "New interest"],
          fmt: "money",
          series: [{ name: "Amount", values: [currentPayment, newPayment, currentInterest, newInterest] }],
        },
      ],
      table: {
        title: "Side-by-side comparison",
        columns: ["", "Current mortgage", "Refinanced"],
        rows: [
          ["Rate", pct(v.currentRate, 2), pct(v.newRate, 2)],
          ["Term", `${v.remainingYears} years left`, `${v.newTerm} years`],
          ["Loan amount", money(balance), money(newLoan)],
          ["Payment", money(currentPayment), money(newPayment)],
          ["Interest", money(currentInterest), money(newInterest)],
          ["Closing costs", "—", money(costs)],
          ["Total paid", money(totalOld), money(totalNew)],
        ],
      },
      notes: [
        "Closing costs can be paid in cash or rolled into the new loan. Rolling them in raises the balance and the interest, but avoids writing a check at closing.",
        "The break-even is closing costs divided by the monthly payment savings. If you plan to move or refinance again before that point, the refinance may not pay off.",
        "Extending the term lowers the payment but can increase total interest. Compare the new loan with keeping the current one, not just with the old payment.",
        "A cash-out refinance borrows more than the current balance and turns home equity into debt. This calculator does not model cash out.",
        "Points, lender credits, escrow adjustments and prepayment penalties are not included. Compare Loan Estimates from at least two lenders.",
        "Refinancing resets the amortization schedule. On a 30-year loan, payments early in the new term are mostly interest.",
      ],
    };
  },
};
