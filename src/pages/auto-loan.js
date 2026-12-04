import { amortize } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "auto-loan",
  navTitle: "Auto loan",
  title: "Auto Loan Calculator",
  category: "home",
  icon: "car",
  blurb: "Payment, sales tax, trade-in and total interest.",
  lede: "A car loan is usually quoted by monthly payment, which hides the total cost. Enter the price, trade-in, tax and rate to see the payment and the interest over the life of the loan.",

  fields: [
    {
      key: "price",
      label: "Vehicle price",
      type: "money",
      value: 32000,
      min: 0,
      step: 500,
      group: "The deal",
      slider: { min: 5000, max: 120000, step: 500 },
    },
    {
      key: "down",
      label: "Down payment",
      type: "money",
      value: 4000,
      min: 0,
      step: 500,
      group: "The deal",
    },
    {
      key: "tradeIn",
      label: "Trade-in value",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      hint: "Usually reduces the taxable amount as well as the loan.",
      group: "The deal",
    },
    {
      key: "tradeInOwed",
      label: "Balance owed on the trade-in",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      hint: "If you still owe money on the car you are trading in, that balance is rolled into the new loan.",
      group: "The deal",
    },
    {
      key: "salesTax",
      label: "Sales tax",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 15,
      step: 0.1,
      group: "Taxes & fees",
    },
    {
      key: "fees",
      label: "Title, registration & dealer fees",
      type: "money",
      value: 400,
      min: 0,
      step: 25,
      group: "Taxes & fees",
    },
    {
      key: "rate",
      label: "Interest rate (APR)",
      type: "percent",
      value: 7.5,
      min: 0,
      max: 30,
      step: 0.05,
      group: "The loan",
      slider: { min: 0, max: 20, step: 0.05 },
    },
    {
      key: "termMonths",
      label: "Loan term",
      type: "select",
      value: 60,
      options: [
        { value: 24, label: "24 months" },
        { value: 36, label: "36 months" },
        { value: 48, label: "48 months" },
        { value: 60, label: "60 months" },
        { value: 72, label: "72 months" },
        { value: 84, label: "84 months" },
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
      group: "The loan",
    },
  ],

  compute(v) {
    const price = Math.max(0, v.price);
    const tradeInValue = Math.max(0, v.tradeIn);
    const tradeIn = Math.min(tradeInValue, price);
    const tradeInOwed = Math.max(0, Number(v.tradeInOwed) || 0);
    const tradeEquity = tradeInValue - tradeInOwed;
    const negativeEquity = Math.max(0, -tradeEquity);
    const taxable = Math.max(0, price - tradeIn);
    const salesTax = (taxable * v.salesTax) / 100;
    const financed = Math.max(
      0,
      price - v.down - tradeInValue + negativeEquity + salesTax + v.fees
    );
    const years = Math.max(0.5, v.termMonths / 12);

    const base = amortize({ principal: financed, annualRate: v.rate, years });
    const withExtra = v.extra > 0
      ? amortize({ principal: financed, annualRate: v.rate, years, extra: v.extra })
      : base;

    const totalCost = Math.max(0, v.down) + withExtra.totalPaid;
    const interestSaved = base.totalInterest - withExtra.totalInterest;
    const monthsSaved = base.months - withExtra.months;

    const labels = ["Now", ...withExtra.yearly.map((row) => `Yr ${row.year}`)];
    const balanceSeries = [financed, ...withExtra.yearly.map((row) => row.balance)];

    return {
      hero: {
        label: "Estimated monthly payment",
        value: money(withExtra.payment + v.extra),
        note: `${money(financed)} financed over ${v.termMonths} months at ${pct(v.rate, 2)} APR${
          negativeEquity > 0 ? `, including ${money(negativeEquity)} of negative equity` : ""
        }.`,
      },
      kpis: [
        { label: "Amount financed", value: money(financed) },
        { label: "Total interest", value: money(withExtra.totalInterest) },
        { label: "Payoff time", value: monthsLabel(withExtra.months) },
        v.extra > 0
          ? { label: "Interest saved", value: money(interestSaved), note: `${monthsLabel(monthsSaved)} sooner` }
          : { label: "Total cost", value: money(totalCost), note: "Including tax and fees" },
      ],
      rows: [
        { label: "Vehicle price", value: money(price) },
        { label: "Down payment", value: money(v.down) },
        { label: "Trade-in value", value: money(tradeInValue) },
        { label: "Balance owed on trade-in", value: money(tradeInOwed) },
        { label: "Trade-in equity", value: money(tradeEquity) },
        { label: "Negative equity rolled in", value: money(negativeEquity) },
        { label: "Sales tax", value: money(salesTax) },
        { label: "Fees", value: money(v.fees) },
        { label: "Amount financed", value: money(financed) },
        { label: "Interest", value: money(withExtra.totalInterest) },
        { label: "Total cost", value: money(totalCost), total: true },
      ],
      breakdownTitle: "The deal",
      warnings: [
        ...(v.termMonths >= 72
          ? [
              `A ${v.termMonths}-month loan keeps the payment down but you pay interest for longer. Compare the total interest with a shorter term before signing.`,
            ]
          : []),
        ...(negativeEquity > 0
          ? [
              `You owe ${money(negativeEquity)} more on the trade-in than it is worth. That negative equity is added to the new loan, so you pay interest on it and may be underwater on the new car for longer.`,
            ]
          : []),
        ...(tradeInValue > 0 && tradeInOwed === 0
          ? [
              `The trade-in reduces the amount financed by ${money(tradeInValue)} and, in most states, the sales tax is calculated after that credit.`,
            ]
          : []),
      ],
      charts: [
        {
          type: "line",
          title: "Loan balance",
          subtitle: "What you still owe after each year of payments.",
          labels,
          fmt: "money",
          series: [{ name: "Balance", values: balanceSeries, fill: true }],
        },
        {
          type: "stacked",
          title: "Principal vs. interest by year",
          subtitle: "Total interest is the price of spreading the payments out.",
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
        "Sales tax is calculated on the price minus the trade-in, which is how most states treat a trade. Local rules vary.",
        "Dealer add-ons, extended warranties, gap insurance and documentation fees beyond the amount entered are not included. Negative equity from the trade-in is included and rolled into the new loan.",
        "Interest is calculated monthly on the remaining balance. Extra payments go straight to principal and shorten the term.",
        "Car loans are often quoted by payment. Compare the APR and the total interest, not just the monthly number.",
        "The total cost shown is cash out the door: your down payment plus every loan payment, including tax and fees. A trade-in does not count as cash; it reduces the amount financed. Negative equity increases the amount financed.",
      ],
    };
  },
};
