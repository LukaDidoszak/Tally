import { amortize } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "mortgage",
  navTitle: "Mortgage",
  title: "Mortgage Calculator",
  category: "home",
  icon: "home",
  blurb: "Monthly payment, amortization and the true cost of the loan.",
  lede: "Work out what a home loan really costs — principal and interest, property tax, insurance, PMI, HOA dues and anything extra you pay toward the balance.",

  fields: [
    {
      key: "price",
      label: "Home price",
      type: "money",
      value: 450000,
      min: 0,
      step: 1000,
      group: "The purchase",
      slider: { min: 100000, max: 1500000, step: 5000 },
    },
    {
      key: "downPct",
      label: "Down payment",
      type: "percent",
      value: 20,
      min: 0,
      max: 100,
      step: 0.5,
      hint: "20% avoids PMI on most conventional loans.",
      group: "The purchase",
      slider: { min: 0, max: 50, step: 1 },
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
      label: "Loan term",
      type: "select",
      value: 30,
      options: [
        { value: 30, label: "30 years" },
        { value: 20, label: "20 years" },
        { value: 15, label: "15 years" },
        { value: 10, label: "10 years" },
      ],
      group: "The loan",
    },
    {
      key: "taxRate",
      label: "Property tax",
      type: "percent",
      value: 1.1,
      min: 0,
      max: 5,
      step: 0.05,
      hint: "Annual, as a share of home value.",
      group: "Ongoing costs",
    },
    {
      key: "insurance",
      label: "Home insurance",
      type: "money",
      value: 2200,
      min: 0,
      step: 100,
      hint: "Per year.",
      group: "Ongoing costs",
    },
    {
      key: "pmi",
      label: "PMI rate",
      type: "percent",
      value: 0.55,
      min: 0,
      max: 3,
      step: 0.05,
      hint: "Annual, on the loan balance. Only applies under 20% down.",
      group: "Ongoing costs",
    },
    {
      key: "hoa",
      label: "HOA dues",
      type: "money",
      value: 0,
      min: 0,
      step: 10,
      hint: "Per month.",
      group: "Ongoing costs",
    },
    {
      key: "extra",
      label: "Extra principal",
      type: "money",
      value: 0,
      min: 0,
      step: 50,
      hint: "Additional payment each month.",
      group: "Ongoing costs",
      slider: { min: 0, max: 2000, step: 50 },
    },
  ],

  compute(v) {
    const price = Math.max(0, v.price);
    const downPct = Math.min(100, Math.max(0, v.downPct));
    const down = (price * downPct) / 100;
    const loan = Math.max(0, price - down);

    const base = amortize({ principal: loan, annualRate: v.rate, years: v.term });
    const withExtra = v.extra > 0
      ? amortize({ principal: loan, annualRate: v.rate, years: v.term, extra: v.extra })
      : base;

    const pmiMonthly = downPct < 20 ? (loan * v.pmi) / 100 / 12 : 0;
    const taxMonthly = (price * v.taxRate) / 100 / 12;
    const insuranceMonthly = v.insurance / 12;
    const hoa = Math.max(0, v.hoa);

    const pi = withExtra.payment;
    const monthly = pi + taxMonthly + insuranceMonthly + pmiMonthly + hoa;
    const outlay = monthly + v.extra;

    const interestSaved = base.totalInterest - withExtra.totalInterest;
    const monthsSaved = base.months - withExtra.months;

    const labels = ["Now", ...withExtra.yearly.map((row) => `Yr ${row.year}`)];
    const balances = [loan, ...withExtra.yearly.map((row) => row.balance)];

    let runningInterest = 0;
    const cumulativeInterest = [0];
    for (const row of withExtra.yearly) {
      runningInterest += row.interest;
      cumulativeInterest.push(runningInterest);
    }

    const yearlyLabels = withExtra.yearly.map((row) => `Yr ${row.year}`);

    const rows = [
      { label: "Principal & interest", value: money(pi) },
      { label: "Property tax", value: money(taxMonthly) },
      { label: "Home insurance", value: money(insuranceMonthly) },
    ];
    if (pmiMonthly > 0) rows.push({ label: "PMI", value: money(pmiMonthly) });
    if (hoa > 0) rows.push({ label: "HOA dues", value: money(hoa) });
    if (v.extra > 0) rows.push({ label: "Extra principal", value: money(v.extra) });
    rows.push({ label: "Estimated monthly outlay", value: money(outlay), total: true });

    const kpis = [
      { label: "Loan amount", value: money(loan), note: `${pct(100 - downPct, 0)} financed` },
      { label: "Total interest", value: money(withExtra.totalInterest) },
      { label: "Payoff time", value: monthsLabel(withExtra.months) },
      v.extra > 0
        ? {
            label: "Interest saved",
            value: money(interestSaved),
            note: monthsSaved > 0 ? `${monthsLabel(monthsSaved)} sooner` : "",
          }
        : { label: "Down payment", value: money(down) },
    ];

    return {
      hero: {
        label: "Estimated monthly payment",
        value: money(outlay),
        note: v.extra > 0
          ? `Includes ${money(v.extra)} extra toward principal. Principal and interest alone: ${money(pi)}.`
          : "Principal, interest, taxes, insurance and any HOA dues.",
      },
      kpis,
      rows,
      breakdownTitle: "Monthly breakdown",
      warnings:
        pmiMonthly > 0
          ? [
              `PMI adds ${money(pmiMonthly)} a month. It usually drops off once you have 20% equity, but the exact rule depends on your lender.`,
            ]
          : [],
      charts: [
        {
          type: "line",
          title: "Balance and interest over time",
          subtitle: "What is left to owe, and how much interest has piled up.",
          labels,
          fmt: "money",
          series: [
            { name: "Remaining balance", values: balances, fill: true },
            { name: "Interest paid", values: cumulativeInterest, color: "var(--chart-2)" },
          ],
        },
        {
          type: "stacked",
          title: "Principal vs. interest each year",
          subtitle: "Early payments are mostly interest; later ones are mostly principal.",
          labels: yearlyLabels,
          fmt: "money",
          series: [
            { name: "Principal", values: withExtra.yearly.map((row) => row.principal) },
            {
              name: "Interest",
              values: withExtra.yearly.map((row) => row.interest),
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "Yearly amortization",
        columns: ["Year", "Principal paid", "Interest paid", "Balance"],
        rows: withExtra.yearly.map((row) => [
          `Year ${row.year}`,
          money(row.principal),
          money(row.interest),
          money(row.balance),
        ]),
      },
      notes: [
        "Payments are monthly and the loan is fully amortized over the term you choose. Extra principal shortens the term rather than lowering the required payment.",
        "Property tax is estimated as a percentage of the purchase price each year; your county reassesses on its own schedule.",
        "PMI is modeled as a percentage of the original loan balance and is included only when the down payment is under 20%.",
        "Closing costs, points, escrow adjustments and prepayment penalties are not included. Ask your lender for a Loan Estimate to see the real numbers.",
      ],
    };
  },
};
