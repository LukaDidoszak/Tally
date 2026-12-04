import { balanceAt, loanPayment } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "auto-refinance",
  navTitle: "Auto refinance",
  title: "Auto Loan Refinance Calculator",
  category: "saving",
  icon: "car",
  blurb: "Lower the rate, change the term, and see the real break-even.",
  lede: "Refinancing replaces an existing car loan with a new one. A lower rate can cut the payment or the interest; a longer term can do both while quietly costing more. Compare the current loan with the refinance offer, including fees.",

  fields: [
    {
      key: "balance",
      label: "Current loan balance",
      type: "money",
      value: 20000,
      min: 0,
      step: 500,
      group: "Current loan",
      slider: { min: 0, max: 100000, step: 500 },
    },
    {
      key: "currentApr",
      label: "Current APR",
      type: "percent",
      value: 8.5,
      min: 0,
      max: 35,
      step: 0.05,
      group: "Current loan",
      slider: { min: 0, max: 25, step: 0.05 },
    },
    {
      key: "remainingMonths",
      label: "Months remaining",
      type: "number",
      value: 48,
      min: 1,
      max: 120,
      step: 1,
      suffix: "mo",
      group: "Current loan",
      slider: { min: 6, max: 84, step: 1 },
    },
    {
      key: "newApr",
      label: "Refinance APR",
      type: "percent",
      value: 6.25,
      min: 0,
      max: 35,
      step: 0.05,
      group: "New loan",
      slider: { min: 0, max: 25, step: 0.05 },
    },
    {
      key: "newTerm",
      label: "New term",
      type: "number",
      value: 48,
      min: 6,
      max: 120,
      step: 1,
      suffix: "mo",
      group: "New loan",
      slider: { min: 12, max: 84, step: 1 },
    },
    {
      key: "fees",
      label: "Refinance fees",
      type: "money",
      value: 250,
      min: 0,
      step: 25,
      hint: "Application, title and filing fees, paid upfront here.",
      group: "New loan",
    },
  ],

  compute(v) {
    const balance = Math.max(0, v.balance);
    const currentMonths = Math.max(1, Math.round(v.remainingMonths));
    const newMonths = Math.max(1, Math.round(v.newTerm));
    const fees = Math.max(0, v.fees);

    const currentPayment = loanPayment(balance, v.currentApr, currentMonths / 12);
    const newPayment = loanPayment(balance, v.newApr, newMonths / 12);
    const currentInterest = Math.max(0, currentPayment * currentMonths - balance);
    const newInterest = Math.max(0, newPayment * newMonths - balance);
    const currentTotal = currentPayment * currentMonths;
    const newTotal = newPayment * newMonths + fees;
    const monthlySavings = currentPayment - newPayment;
    const totalSavings = currentTotal - newTotal;
    const breakEven = monthlySavings > 0 ? fees / monthlySavings : Infinity;

    const horizon = Math.max(currentMonths, newMonths);
    const step = Math.max(1, Math.ceil(horizon / 10));
    const labels = [];
    const currentSeries = [];
    const newSeries = [];
    for (let month = 0; month <= horizon; month += step) {
      labels.push(month === 0 ? "Now" : `Mo ${month}`);
      currentSeries.push(balanceAt(balance, v.currentApr, currentMonths, month));
      newSeries.push(balanceAt(balance, v.newApr, newMonths, month));
    }

    return {
      hero: {
        label: monthlySavings >= 0 ? "Estimated monthly savings" : "Monthly payment increase",
        value: money(Math.abs(monthlySavings)),
        note: `${money(currentPayment)} now vs. ${money(newPayment)} refinanced. ${
          totalSavings >= 0
            ? `Total savings of ${money(totalSavings)} over both terms.`
            : `The new loan costs ${money(Math.abs(totalSavings))} more in total.`
        }`,
      },
      kpis: [
        { label: "New payment", value: money(newPayment), note: `${newMonths} months` },
        { label: "Monthly savings", value: money(monthlySavings), note: monthlySavings > 0 ? "Before fees" : "Payment is higher" },
        { label: "Total savings", value: money(totalSavings), note: "Including fees" },
        {
          label: "Break-even",
          value: Number.isFinite(breakEven) ? monthsLabel(breakEven) : "Never",
          note: "Fees recovered by lower payment",
        },
      ],
      rows: [
        { label: "Current balance", value: money(balance) },
        { label: "Current APR", value: pct(v.currentApr, 2) },
        { label: "Months remaining", value: `${currentMonths}` },
        { label: "Current payment", value: money(currentPayment) },
        { label: "Current remaining interest", value: money(currentInterest) },
        { label: "Refinance APR", value: pct(v.newApr, 2) },
        { label: "New term", value: `${newMonths} months` },
        { label: "Fees paid upfront", value: money(fees) },
        { label: "New loan amount", value: money(balance) },
        { label: "New payment", value: money(newPayment) },
        { label: "New total interest", value: money(newInterest) },
        {
          label: totalSavings >= 0 ? "Total savings" : "Extra total cost",
          value: money(Math.abs(totalSavings)),
          total: true,
        },
      ],
      breakdownTitle: "Old loan vs. new loan",
      warnings: [
        ...(monthlySavings <= 0 ? ["The refinance does not lower the monthly payment."] : []),
        ...(totalSavings < 0
          ? ["A longer term can lower the payment while increasing the total interest. Compare the total cost, not just the monthly number."]
          : []),
        ...(fees > 0 && Number.isFinite(breakEven) && breakEven > 24
          ? [`It takes ${monthsLabel(breakEven)} to recover the fees. If you may sell or trade the car sooner, the refinance may not pay off.`]
          : []),
      ],
      charts: [
        {
          type: "line",
          title: "Loan balance: current vs. refinanced",
          subtitle: "Both loans start at the current balance; the refinance fees are paid upfront.",
          labels,
          fmt: "money",
          series: [
            { name: "Current loan", values: currentSeries, fill: true },
            { name: "Refinanced", values: newSeries },
          ],
        },
        {
          type: "bar",
          title: "Payment and interest",
          subtitle: "A lower payment does not always mean a lower total cost.",
          labels: ["Current payment", "New payment", "Current interest", "New interest"],
          fmt: "money",
          series: [{ name: "Amount", values: [currentPayment, newPayment, currentInterest, newInterest] }],
        },
      ],
      table: {
        title: "Side-by-side comparison",
        columns: ["", "Current loan", "Refinanced"],
        rows: [
          ["APR", pct(v.currentApr, 2), pct(v.newApr, 2)],
          ["Term", `${currentMonths} months`, `${newMonths} months`],
          ["Payment", money(currentPayment), money(newPayment)],
          ["Interest", money(currentInterest), money(newInterest)],
          ["Fees", "—", money(fees)],
          ["Total paid", money(currentTotal), money(newTotal)],
        ],
      },
      notes: [
        "Refinance fees are treated as paid upfront and added to the total cost. Financing them instead would raise the payment and the interest, but would not change the break-even on the cash fee.",
        "Refinancing resets the clock. Extending a 48-month loan back to 60 or 72 months can lower the payment while increasing total interest.",
        "The lender pays off the old loan directly. Confirm there is no prepayment penalty and that the old lien is released.",
        "Refinancing does not fix negative equity. If the car is worth less than the loan, a new lender may require cash or reject the application.",
        "Keep full coverage insurance in place. Gaps in coverage can violate the loan terms.",
        "Credit unions and banks often offer better rates than dealership financing, but rates depend on credit, age of the vehicle, mileage and loan-to-value.",
      ],
    };
  },
};
