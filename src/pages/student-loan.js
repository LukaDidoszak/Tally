import { amortize } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "student-loan",
  navTitle: "Student loan",
  title: "Student Loan Calculator",
  category: "saving",
  icon: "cap",
  blurb: "Standard repayment, total interest and extra-payment savings.",
  lede: "See what a standard repayment plan costs each month, how much interest you pay over the term, and what extra payments would save.",

  fields: [
    {
      key: "balance",
      label: "Loan balance",
      type: "money",
      value: 35000,
      min: 0,
      step: 500,
      group: "The loan",
      slider: { min: 1000, max: 200000, step: 500 },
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
      slider: { min: 0, max: 12, step: 0.05 },
    },
    {
      key: "term",
      label: "Repayment term",
      type: "select",
      value: 10,
      options: [
        { value: 10, label: "10 years (standard)" },
        { value: 15, label: "15 years" },
        { value: 20, label: "20 years" },
        { value: 25, label: "25 years" },
      ],
      group: "The loan",
    },
    {
      key: "extra",
      label: "Extra monthly payment",
      type: "money",
      value: 0,
      min: 0,
      step: 25,
      group: "The payment",
      slider: { min: 0, max: 500, step: 25 },
    },
  ],

  compute(v) {
    const balance = Math.max(0, v.balance);
    const base = amortize({ principal: balance, annualRate: v.rate, years: v.term });
    const withExtra = v.extra > 0
      ? amortize({ principal: balance, annualRate: v.rate, years: v.term, extra: v.extra })
      : base;

    const interestSaved = base.totalInterest - withExtra.totalInterest;
    const monthsSaved = base.months - withExtra.months;
    const labels = ["Now", ...withExtra.yearly.map((row) => `Yr ${row.year}`)];

    return {
      hero: {
        label: "Monthly payment",
        value: money(withExtra.payment + v.extra),
        note: `${money(balance)} at ${pct(v.rate, 2)} over ${v.term} years.`,
      },
      kpis: [
        { label: "Total interest", value: money(withExtra.totalInterest) },
        { label: "Total paid", value: money(withExtra.totalPaid) },
        { label: "Payoff time", value: monthsLabel(withExtra.months) },
        v.extra > 0
          ? { label: "Interest saved", value: money(interestSaved), note: `${monthsLabel(monthsSaved)} sooner` }
          : { label: "Interest per dollar", value: `$${(withExtra.totalInterest / (balance || 1)).toFixed(2)}` },
      ],
      rows: [
        { label: "Loan balance", value: money(balance) },
        { label: "Rate", value: pct(v.rate, 2) },
        { label: "Term", value: `${v.term} years` },
        { label: "Payment", value: money(withExtra.payment) },
        { label: "Extra payment", value: money(v.extra) },
        { label: "Total interest", value: money(withExtra.totalInterest) },
        { label: "Total paid", value: money(withExtra.totalPaid), total: true },
      ],
      breakdownTitle: "The loan",
      charts: [
        {
          type: "line",
          title: "Balance over time",
          subtitle: "The slower early decline is because interest is front-loaded.",
          labels,
          fmt: "money",
          series: [{ name: "Balance", values: [balance, ...withExtra.yearly.map((row) => row.balance)], fill: true }],
        },
        {
          type: "stacked",
          title: "Principal vs. interest",
          subtitle: "Where each year's payment goes.",
          labels: withExtra.yearly.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [
            { name: "Principal", values: withExtra.yearly.map((row) => row.principal) },
            { name: "Interest", values: withExtra.yearly.map((row) => row.interest), color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Yearly schedule",
        columns: ["Year", "Principal paid", "Interest paid", "Balance"],
        rows: withExtra.yearly.map((row) => [
          `Year ${row.year}`,
          money(row.principal),
          money(row.interest),
          money(row.balance),
        ]),
      },
      notes: [
        "This models a fixed-rate, fully amortizing loan with level payments, like the federal standard repayment plan.",
        "Federal income-driven repayment, Public Service Loan Forgiveness, deferment, forbearance and refinancing are not modeled. Those programs can change the answer substantially.",
        "Interest on federal student loans may be tax-deductible below certain income limits. That benefit is not included.",
        "Extra payments go to principal and shorten the term. Check whether your servicer applies extra payments the way you expect.",
        "Private loan terms and variable rates vary widely. Use the rate and term in your actual loan agreement.",
      ],
    };
  },
};
