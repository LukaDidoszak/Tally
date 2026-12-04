import { leaseQuote } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

const TERM_OPTIONS = [24, 36, 39, 48, 60].map((months) => ({
  value: months,
  label: `${months} months`,
}));

export default {
  id: "auto-lease",
  navTitle: "Auto lease",
  title: "Auto Lease Calculator",
  category: "home",
  icon: "car",
  blurb: "Monthly payment, rent charge and what the lease really costs.",
  lede: "A lease payment is depreciation plus a rent charge, minus whatever you put down. Enter the MSRP, negotiated price, residual and rate to see the monthly cost and the total you commit over the term.",

  fields: [
    {
      key: "msrp",
      label: "MSRP",
      type: "money",
      value: 40000,
      min: 0,
      step: 500,
      group: "The vehicle",
      slider: { min: 15000, max: 150000, step: 500 },
    },
    {
      key: "capCost",
      label: "Negotiated selling price",
      type: "money",
      value: 38500,
      min: 0,
      step: 250,
      hint: "The capitalized cost before fees and down payment.",
      group: "The vehicle",
    },
    {
      key: "residualPct",
      label: "Residual value",
      type: "percent",
      value: 58,
      min: 20,
      max: 90,
      step: 0.5,
      hint: "Share of MSRP the car is expected to be worth at lease end.",
      group: "The vehicle",
    },
    {
      key: "down",
      label: "Down payment",
      type: "money",
      value: 3000,
      min: 0,
      step: 250,
      group: "Due at signing",
    },
    {
      key: "tradeIn",
      label: "Trade-in value",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      group: "Due at signing",
    },
    {
      key: "fees",
      label: "Acquisition & doc fees",
      type: "money",
      value: 895,
      min: 0,
      step: 25,
      hint: "Capitalized into the lease; not paid at signing.",
      group: "The vehicle",
    },
    {
      key: "apr",
      label: "Lease rate (APR)",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 20,
      step: 0.05,
      hint: "The money factor is APR ÷ 2,400; 0.0027 is about 6.5%.",
      group: "The lease",
    },
    {
      key: "term",
      label: "Lease term",
      type: "select",
      value: 36,
      options: TERM_OPTIONS,
      group: "The lease",
    },
    {
      key: "taxRate",
      label: "Sales tax on payment",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 15,
      step: 0.1,
      group: "The lease",
    },
  ],

  compute(v) {
    const msrp = Math.max(0, v.msrp);
    const sellingPrice = Math.max(0, v.capCost);
    const down = Math.max(0, v.down);
    const trade = Math.max(0, v.tradeIn);
    const fees = Math.max(0, v.fees);
    const term = Number(v.term) || 36;
    const residualPct = Math.min(100, Math.max(0, v.residualPct));
    const adjustedCap = Math.max(0, sellingPrice + fees - down - trade);

    const quote = leaseQuote({
      msrp,
      capCost: adjustedCap,
      residualPct,
      apr: v.apr,
      termMonths: term,
    });

    const tax = quote.monthly * (Math.max(0, v.taxRate) / 100);
    const monthly = quote.monthly + tax;
    const dueAtSigning = down + monthly;
    const totalPayments = monthly * term;
    const totalCost = down + trade + totalPayments;
    const effectiveMonthly = totalCost / term;

    const labels = [0];
    for (let month = 6; month <= term; month += 6) labels.push(month);
    if (labels[labels.length - 1] !== term) labels.push(term);

    const cumulative = labels.map((month) => down + trade + monthly * month);

    return {
      hero: {
        label: "Estimated monthly lease payment",
        value: money(monthly),
        note: `${money(quote.depreciation)} depreciation + ${money(quote.rent)} rent charge + ${money(tax)} tax. ${money(dueAtSigning)} due at signing.`,
      },
      kpis: [
        { label: "Depreciation", value: money(quote.depreciation), note: "Per month" },
        { label: "Rent charge", value: money(quote.rent), note: `Money factor ${quote.moneyFactor.toFixed(5)}` },
        {
          label: "Total of payments",
          value: money(totalPayments),
          note: trade > 0 ? `Plus ${money(down)} down and ${money(trade)} trade-in` : `Plus ${money(down)} down`,
        },
        { label: "Effective monthly", value: money(effectiveMonthly), note: "Down payment spread over the term" },
      ],
      rows: [
        { label: "MSRP", value: money(msrp) },
        { label: "Negotiated price", value: money(sellingPrice) },
        { label: "Acquisition & doc fees", value: money(fees) },
        { label: "Down payment", value: money(down) },
        { label: "Trade-in", value: money(trade) },
        { label: "Adjusted capitalized cost", value: money(adjustedCap) },
        { label: `Residual (${pct(residualPct, 1)} of MSRP)`, value: money(quote.residual) },
        { label: "Monthly depreciation", value: money(quote.depreciation) },
        { label: "Monthly rent charge", value: money(quote.rent) },
        { label: "Monthly tax", value: money(tax) },
        { label: "Monthly payment", value: money(monthly) },
        { label: "Due at signing", value: money(dueAtSigning) },
        { label: "Total cost over the term", value: money(totalCost), total: true },
      ],
      breakdownTitle: "The lease math",
      warnings: [
        ...(sellingPrice > msrp
          ? ["You are paying above MSRP. Negotiate the capitalized cost down before signing."]
          : []),
        ...(down > 0
          ? [`A ${money(down)} down payment lowers the monthly payment but is lost if the car is totaled or stolen early in the lease. Gap insurance matters.`]
          : []),
      ],
      charts: [
        {
          type: "stacked",
          title: "What the monthly payment covers",
          subtitle: "Depreciation, the rent charge on the money tied up, and sales tax.",
          labels: ["Monthly payment"],
          fmt: "money",
          series: [
            { name: "Depreciation", values: [quote.depreciation] },
            { name: "Rent charge", values: [quote.rent] },
            { name: "Tax", values: [tax] },
          ],
        },
        {
          type: "line",
          title: "Cumulative cost of the lease",
          subtitle: "Down payment, trade-in value and every monthly payment through the term.",
          labels: labels.map((month) => (month === 0 ? "Start" : `Mo ${month}`)),
          fmt: "money",
          series: [{ name: "Cost so far", values: cumulative, fill: true }],
        },
      ],
      table: {
        title: "Lease cost by year",
        columns: ["Year", "Payments", "Cumulative cost"],
        rows: Array.from({ length: Math.ceil(term / 12) }, (_, index) => {
          const monthsThisYear = Math.min(12, term - index * 12);
          return [
            `Year ${index + 1}`,
            money(monthly * monthsThisYear),
            money(down + trade + monthly * Math.min(term, (index + 1) * 12)),
          ];
        }),
      },
      notes: [
        "The money factor is a lease-specific interest rate. Multiply it by 2400 to compare it with an APR; here the page converts the APR you enter back to a money factor.",
        "The residual value is set by the lender, not negotiated in the same way as the selling price. A higher residual lowers depreciation but can make buying the car at lease end expensive.",
        "Sales tax treatment varies. Some states tax the monthly payment, some tax the full selling price upfront, and some offer trade-in credits. This model taxes the monthly payment.",
        "Leases cap annual mileage, typically 10,000–15,000 miles. Excess miles, wear and tear, disposition fees and early termination can add significant cost at turn-in.",
        "A trade-in is treated as value given up, so the total cost includes it even though it is not cash at signing. A lease is not automatically cheaper than buying; compare the total cost over the same number of years, including what you own at the end.",
        "Insurance, registration, maintenance and fuel are not included in the payment.",
      ],
    };
  },
};
