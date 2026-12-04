import { loanPayment } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

function offer(name, apr, years, fee) {
  const months = Math.max(1, Math.round(years * 12));
  return { name, apr, months, fee };
}

export default {
  id: "loan-comparison",
  navTitle: "Loan comparison",
  title: "Loan Comparison Calculator",
  category: "saving",
  icon: "scale",
  blurb: "Three offers side by side, including fees and total cost.",
  lede: "The lowest rate is not always the cheapest loan. Compare three offers on the same amount, including term length and upfront fees, to see which one costs the least over its full life.",

  fields: [
    {
      key: "amount",
      label: "Loan amount",
      type: "money",
      value: 20000,
      min: 0,
      step: 500,
      group: "The loan",
      slider: { min: 1000, max: 150000, step: 500 },
    },
    {
      key: "aprA",
      label: "Offer A rate",
      type: "percent",
      value: 8.5,
      min: 0,
      max: 40,
      step: 0.05,
      group: "Offer A",
    },
    {
      key: "yearsA",
      label: "Offer A term",
      type: "number",
      value: 5,
      min: 1,
      max: 15,
      step: 1,
      suffix: "yrs",
      group: "Offer A",
    },
    {
      key: "feeA",
      label: "Offer A fees",
      type: "money",
      value: 0,
      min: 0,
      step: 25,
      group: "Offer A",
    },
    {
      key: "aprB",
      label: "Offer B rate",
      type: "percent",
      value: 7.9,
      min: 0,
      max: 40,
      step: 0.05,
      group: "Offer B",
    },
    {
      key: "yearsB",
      label: "Offer B term",
      type: "number",
      value: 6,
      min: 1,
      max: 15,
      step: 1,
      suffix: "yrs",
      group: "Offer B",
    },
    {
      key: "feeB",
      label: "Offer B fees",
      type: "money",
      value: 500,
      min: 0,
      step: 25,
      group: "Offer B",
    },
    {
      key: "aprC",
      label: "Offer C rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 40,
      step: 0.05,
      group: "Offer C",
    },
    {
      key: "yearsC",
      label: "Offer C term",
      type: "number",
      value: 5,
      min: 1,
      max: 15,
      step: 1,
      suffix: "yrs",
      group: "Offer C",
    },
    {
      key: "feeC",
      label: "Offer C fees",
      type: "money",
      value: 1200,
      min: 0,
      step: 25,
      group: "Offer C",
    },
  ],

  compute(v) {
    const amount = Math.max(0, v.amount);
    const offers = [
      offer("Offer A", v.aprA, v.yearsA, v.feeA),
      offer("Offer B", v.aprB, v.yearsB, v.feeB),
      offer("Offer C", v.aprC, v.yearsC, v.feeC),
    ].map((entry) => {
      const payment = loanPayment(amount, entry.apr, entry.months / 12);
      const paid = payment * entry.months;
      const interest = Math.max(0, paid - amount);
      const total = paid + entry.fee;
      return { ...entry, payment, paid, interest, total };
    });

    const ranked = [...offers].sort((a, b) => a.total - b.total);
    const best = ranked[0];
    const worst = ranked[ranked.length - 1];
    const savings = Math.max(0, worst.total - best.total);
    const minInterest = Math.min(...offers.map((entry) => entry.interest));
    const maxInterest = Math.max(...offers.map((entry) => entry.interest));

    return {
      hero: {
        label: `Lowest total cost: ${best.name}`,
        value: money(best.total),
        note: `${money(best.payment)} a month for ${monthsLabel(best.months)}, plus ${money(best.fee)} in fees. About ${money(savings)} less than the most expensive offer.`,
      },
      kpis: [
        { label: "Best monthly", value: money(Math.min(...offers.map((entry) => entry.payment))) },
        { label: "Lowest total", value: money(best.total), note: best.name },
        { label: "Interest range", value: money(minInterest), note: `vs. ${money(maxInterest)}` },
        { label: "Potential savings", value: money(savings), note: "Cheapest vs. costliest" },
      ],
      rows: [
        { label: "Loan amount", value: money(amount) },
        ...offers.flatMap((entry) => [
          { label: `${entry.name} rate`, value: pct(entry.apr, 2) },
          { label: `${entry.name} payment`, value: money(entry.payment) },
          { label: `${entry.name} total cost`, value: money(entry.total) },
        ]),
        { label: `Lowest total: ${best.name}`, value: money(best.total), total: true },
      ],
      breakdownTitle: "The offers",
      warnings: [
        ...(best.total === worst.total ? ["All three offers cost the same at these inputs."] : []),
        ...(offers.some((entry) => entry.months > 72)
          ? ["At least one term is longer than six years. A longer term lowers the payment but usually raises total interest."]
          : []),
      ],
      charts: [
        {
          type: "stacked",
          title: "Total cost by offer",
          subtitle: "Principal, interest and fees stack up to the full cost of each loan.",
          labels: offers.map((entry) => entry.name),
          fmt: "money",
          series: [
            { name: "Principal", values: offers.map(() => amount) },
            { name: "Interest", values: offers.map((entry) => entry.interest), color: "var(--chart-2)" },
            { name: "Fees", values: offers.map((entry) => entry.fee) },
          ],
        },
        {
          type: "bar",
          title: "Monthly payment",
          subtitle: "A lower payment can come from a longer term rather than a better deal.",
          labels: offers.map((entry) => entry.name),
          fmt: "money",
          series: [{ name: "Payment", values: offers.map((entry) => entry.payment) }],
        },
      ],
      table: {
        title: "Offer detail",
        columns: ["Offer", "Rate", "Term", "Payment", "Interest", "Fees", "Total"],
        rows: offers.map((entry) => [
          entry.name,
          pct(entry.apr, 2),
          `${entry.months} mo`,
          money(entry.payment),
          money(entry.interest),
          money(entry.fee),
          money(entry.total),
        ]),
      },
      notes: [
        "Fees are treated as paid upfront and added to the total cost. If a fee is financed, it also accrues interest, which makes the offer slightly more expensive than shown.",
        "The APR you enter is a nominal annual rate. A true APR includes some fees and compounding, so the APR quote on a loan can differ from its nominal rate.",
        "A longer term lowers the monthly payment but usually increases total interest. Compare total cost if you can afford the higher payment.",
        "Variable-rate loans can change after closing. These offers are modeled as fixed rates for the full term.",
        "Prepayment penalties, late fees, origination points and required insurance are not included. Ask for the full truth-in-lending disclosure for each offer.",
        "The lowest total cost is not automatically the best choice. Consider the payment you can comfortably afford, job stability and how long you plan to keep the loan.",
      ],
    };
  },
};
