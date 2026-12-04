import { amortize } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "personal-loan",
  navTitle: "Personal loan",
  title: "Personal Loan Calculator",
  category: "saving",
  icon: "coins",
  blurb: "Payment, fees and what an extra payment saves.",
  lede: "Personal loans are usually unsecured, fixed-rate and fully amortized. Enter the amount, rate, term and origination fee to see the monthly payment, the cash you actually receive and the total cost of borrowing.",

  fields: [
    {
      key: "amount",
      label: "Loan amount",
      type: "money",
      value: 15000,
      min: 0,
      step: 500,
      group: "The loan",
      slider: { min: 1000, max: 100000, step: 500 },
    },
    {
      key: "apr",
      label: "Interest rate (APR)",
      type: "percent",
      value: 11.5,
      min: 0,
      max: 40,
      step: 0.05,
      group: "The loan",
      slider: { min: 0, max: 30, step: 0.05 },
    },
    {
      key: "years",
      label: "Term",
      type: "number",
      value: 5,
      min: 1,
      max: 10,
      step: 1,
      suffix: "yrs",
      group: "The loan",
      slider: { min: 1, max: 10, step: 1 },
    },
    {
      key: "feePct",
      label: "Origination fee",
      type: "percent",
      value: 3,
      min: 0,
      max: 10,
      step: 0.25,
      hint: "Often deducted from the amount disbursed.",
      group: "Costs",
    },
    {
      key: "extra",
      label: "Extra monthly payment",
      type: "money",
      value: 0,
      min: 0,
      step: 25,
      group: "Costs",
      slider: { min: 0, max: 500, step: 25 },
    },
  ],

  compute(v) {
    const amount = Math.max(0, v.amount);
    const years = Math.max(1, v.years);
    const fee = (amount * Math.max(0, v.feePct)) / 100;
    const netProceeds = Math.max(0, amount - fee);

    const base = amortize({ principal: amount, annualRate: v.apr, years });
    const withExtra =
      v.extra > 0
        ? amortize({ principal: amount, annualRate: v.apr, years, extra: v.extra })
        : base;

    const interestSaved = base.totalInterest - withExtra.totalInterest;
    const monthsSaved = base.months - withExtra.months;
    const totalCost = withExtra.totalPaid + fee;
    const monthlyWithExtra = withExtra.payment + v.extra;

    const labels = ["Now", ...withExtra.yearly.map((row) => `Yr ${row.year}`)];
    const balances = [amount, ...withExtra.yearly.map((row) => row.balance)];
    let runningInterest = 0;
    const cumulativeInterest = [0];
    for (const row of withExtra.yearly) {
      runningInterest += row.interest;
      cumulativeInterest.push(runningInterest);
    }

    return {
      hero: {
        label: "Estimated monthly payment",
        value: money(monthlyWithExtra),
        note: `${money(amount)} over ${years} years at ${pct(v.apr, 2)}. You receive ${money(netProceeds)} after the ${money(fee)} fee.`,
      },
      kpis: [
        { label: "Amount received", value: money(netProceeds), note: `${money(fee)} fee deducted` },
        { label: "Total interest", value: money(withExtra.totalInterest) },
        { label: "Total cost", value: money(totalCost), note: "Payments plus fee" },
        v.extra > 0
          ? { label: "Interest saved", value: money(interestSaved), note: `${monthsLabel(monthsSaved)} sooner` }
          : { label: "Payoff time", value: monthsLabel(withExtra.months) },
      ],
      rows: [
        { label: "Loan amount", value: money(amount) },
        { label: "Interest rate", value: pct(v.apr, 2) },
        { label: "Term", value: `${years} years` },
        { label: "Monthly payment", value: money(withExtra.payment) },
        { label: "Origination fee", value: money(fee) },
        { label: "Cash received", value: money(netProceeds) },
        ...(v.extra > 0 ? [{ label: "Extra each month", value: money(v.extra) }] : []),
        { label: "Total interest", value: money(withExtra.totalInterest) },
        { label: "Total cost", value: money(totalCost), total: true },
      ],
      breakdownTitle: "The loan",
      warnings: [
        ...(v.feePct > 5
          ? [`A ${pct(v.feePct, 1)} origination fee is high. Compare the total cost with other lenders, not just the rate.`]
          : []),
        ...(v.apr > 25
          ? ["Rates above 25% are expensive. A credit union, a balance transfer or a secured loan may be cheaper if you qualify."]
          : []),
      ],
      charts: [
        {
          type: "line",
          title: "Balance and interest",
          subtitle: "What remains to owe and how much interest has accumulated.",
          labels,
          fmt: "money",
          series: [
            { name: "Remaining balance", values: balances, fill: true },
            { name: "Interest paid", values: cumulativeInterest },
          ],
        },
        {
          type: "stacked",
          title: "Principal vs. interest by year",
          subtitle: "Early payments go mostly to interest; later payments build equity in yourself.",
          labels: withExtra.yearly.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [
            { name: "Principal", values: withExtra.yearly.map((row) => row.principal) },
            { name: "Interest", values: withExtra.yearly.map((row) => row.interest), color: "var(--chart-2)" },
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
        "The origination fee is assumed to be deducted from the proceeds rather than added to the balance. If it is financed, the payment and total cost are higher.",
        "Personal loans are usually unsecured, so rates depend heavily on credit score, income and debt-to-income ratio. A prequalified offer is not a guaranteed rate.",
        "Fixed-rate personal loans have predictable payments. Variable-rate loans can rise, which makes budgeting harder.",
        "Late fees, returned-payment fees, prepayment penalties and optional insurance are not included. Check whether extra payments are applied to principal without a penalty.",
        "Using a personal loan to consolidate credit cards can work if you stop adding new card balances. Otherwise the debt tends to come back.",
        "Shop at least three lenders, including a local credit union, and compare the APR and total cost rather than the monthly payment alone.",
      ],
    };
  },
};
