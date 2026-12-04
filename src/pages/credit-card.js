import { dateFromNow, money, monthsLabel, pct } from "../lib/format.js";

function payoffPlan(balance, apr, payment) {
  const r = apr / 100 / 12;
  let bal = Math.max(0, balance);
  let months = 0;
  let interest = 0;
  const path = [bal];

  if (bal === 0) return { months: 0, interest: 0, paid: 0, path };

  while (bal > 0.005 && months < 1200) {
    const monthlyInterest = bal * r;
    if (payment <= monthlyInterest + 0.005) {
      return { months: Infinity, interest: Infinity, paid: Infinity, path };
    }
    const pay = Math.min(payment, bal + monthlyInterest);
    bal = bal + monthlyInterest - pay;
    interest += monthlyInterest;
    months += 1;
    path.push(Math.max(0, bal));
  }

  return { months, interest, paid: balance + interest, path };
}

function chartPath(path) {
  const months = path.length - 1;
  if (months === 0) {
    return { labels: ["Now"], values: [path[0]] };
  }
  if (months <= 18) {
    const labels = path.map((_, index) => (index === 0 ? "Now" : `Mo ${index}`));
    return { labels, values: path };
  }
  const step = Math.max(1, Math.ceil(months / 12));
  const labels = [];
  const values = [];
  path.forEach((value, index) => {
    if (index === 0 || index % step === 0 || index === months) {
      labels.push(index === 0 ? "Now" : `Mo ${index}`);
      values.push(value);
    }
  });
  return { labels, values };
}

export default {
  id: "credit-card",
  navTitle: "Credit card payoff",
  title: "Credit Card Payoff",
  category: "saving",
  icon: "card",
  blurb: "How long a balance takes to clear, and what interest adds.",
  lede: "Credit card interest compounds against you. See how many months a fixed payment needs, what the interest costs, and how much a slightly larger payment saves.",

  fields: [
    {
      key: "balance",
      label: "Current balance",
      type: "money",
      value: 6000,
      min: 0,
      step: 100,
      group: "The balance",
      slider: { min: 0, max: 30000, step: 100 },
    },
    {
      key: "apr",
      label: "Interest rate (APR)",
      type: "percent",
      value: 24.99,
      min: 0,
      max: 40,
      step: 0.01,
      group: "The balance",
      slider: { min: 0, max: 36, step: 0.01 },
    },
    {
      key: "payment",
      label: "Monthly payment",
      type: "money",
      value: 250,
      min: 0,
      step: 25,
      hint: "Keep this above the monthly interest or the balance never falls.",
      group: "The payment",
      slider: { min: 25, max: 2000, step: 25 },
    },
  ],

  compute(v) {
    const plan = payoffPlan(v.balance, v.apr, v.payment);
    const plus50 = payoffPlan(v.balance, v.apr, v.payment + 50);
    const plus100 = payoffPlan(v.balance, v.apr, v.payment + 100);
    const reachable = Number.isFinite(plan.months);
    const firstMonthInterest = (v.balance * v.apr) / 100 / 12;
    const chart = chartPath(plan.path);

    return {
      hero: reachable
        ? {
            label: "Time to pay off the balance",
            value: monthsLabel(plan.months),
            note: `${money(plan.interest)} of interest. Payoff around ${dateFromNow(plan.months)}.`,
          }
        : {
            label: "This payment never clears the balance",
            value: "Pay more",
            note: `${money(firstMonthInterest)} of interest accrues in the first month alone. A payment at or below that keeps the balance flat or growing.`,
          },
      kpis: [
        { label: "Total interest", value: reachable ? money(plan.interest) : "—" },
        { label: "Total paid", value: reachable ? money(plan.paid) : "—" },
        { label: "First-month interest", value: money(firstMonthInterest) },
        {
          label: "Add $100/mo",
          value: Number.isFinite(plus100.months) ? monthsLabel(plus100.months) : "—",
          note: Number.isFinite(plus100.interest) ? `Saves ${money(plan.interest - plus100.interest)}` : "",
        },
      ],
      rows: [
        { label: "Balance", value: money(v.balance) },
        { label: "APR", value: pct(v.apr, 2) },
        { label: "Monthly payment", value: money(v.payment) },
        { label: "Interest at this payment", value: reachable ? money(plan.interest) : "—" },
        { label: "Total paid", value: reachable ? money(plan.paid) : "—" },
        { label: "Payoff date", value: reachable ? dateFromNow(plan.months) : "—" },
        {
          label: "Payment needed for 2 years",
          value: money((v.balance * (v.apr / 1200)) / (1 - Math.pow(1 + v.apr / 1200, -24)) || v.balance / 24),
          total: true,
        },
      ],
      breakdownTitle: "The debt",
      warnings: reachable
        ? []
        : [
            `Your payment is ${money(v.payment)} and the first month's interest is ${money(firstMonthInterest)}. Increase the payment above the interest to make progress.`,
          ],
      charts: reachable
        ? [
            {
              type: "line",
              title: "Balance over time",
              subtitle: "Every dollar of interest keeps the balance higher for longer.",
              labels: chart.labels,
              fmt: "money",
              series: [{ name: "Balance", values: chart.values, fill: true }],
            },
          ]
        : [],
      table: {
        title: "What a bigger payment does",
        columns: ["Monthly payment", "Time to payoff", "Total interest"],
        rows: [
          [money(v.payment), monthsLabel(plan.months), reachable ? money(plan.interest) : "Never"],
          [money(v.payment + 50), monthsLabel(plus50.months), Number.isFinite(plus50.interest) ? money(plus50.interest) : "Never"],
          [money(v.payment + 100), monthsLabel(plus100.months), Number.isFinite(plus100.interest) ? money(plus100.interest) : "Never"],
        ],
      },
      notes: [
        "The model applies interest monthly on the current balance and assumes no new charges. New spending will slow the payoff.",
        "Credit card minimum payments are usually a small percentage of the balance, which is why balances can linger for years. This calculator uses a fixed payment instead.",
        "A balance transfer or a lower-rate personal loan can reduce interest, but watch for transfer fees and promotional rates that expire.",
        "Missing a payment can trigger penalty APRs well above the rate shown here. The estimate assumes on-time payments.",
        "Paying more than the minimum, and paying earlier in the billing cycle, both reduce the interest that accrues.",
      ],
    };
  },
};
