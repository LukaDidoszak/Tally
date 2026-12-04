import { money, monthsLabel, pct } from "../lib/format.js";

function simulateMinimum({ balance, apr, principalPct, floor, extra = 0 }) {
  let current = Math.max(0, balance);
  const rate = Math.max(0, apr) / 100 / 12;
  let months = 0;
  let interest = 0;
  let firstPayment = 0;
  const yearly = [];
  let yearInterest = 0;
  let yearPrincipal = 0;
  let yearPaid = 0;
  const path = [current];

  if (current <= 0) {
    return { months: 0, interest: 0, firstPayment: 0, yearly, path, stuck: false };
  }

  while (current > 0.005 && months < 1200) {
    const charge = current * rate;
    let payment = Math.max((current * principalPct) / 100 + charge, floor) + extra;
    payment = Math.min(payment, current + charge);
    if (payment <= charge + 0.005) {
      return { months: Infinity, interest: Infinity, firstPayment: payment, yearly, path, stuck: true };
    }
    if (months === 0) firstPayment = payment;

    const principal = payment - charge;
    current = Math.max(0, current - principal);
    interest += charge;
    months += 1;
    yearInterest += charge;
    yearPrincipal += principal;
    yearPaid += payment;
    path.push(current);

    if (months % 12 === 0 || current <= 0.005) {
      yearly.push({
        year: Math.ceil(months / 12),
        principal: yearPrincipal,
        interest: yearInterest,
        paid: yearPaid,
        balance: current,
      });
      yearInterest = 0;
      yearPrincipal = 0;
      yearPaid = 0;
    }
  }

  return {
    months: current > 0.005 ? Infinity : months,
    interest,
    firstPayment,
    yearly,
    path,
    stuck: current > 0.005,
  };
}

export default {
  id: "minimum-payment",
  navTitle: "Minimum payments",
  title: "Credit Card Minimum Payment Calculator",
  category: "saving",
  icon: "card",
  blurb: "How long the minimum takes, and what it costs in interest.",
  lede: "Card minimums are designed to keep the account current, not to clear the balance. See how many years a percentage-based minimum takes, how much interest it adds, and how much a little extra each month changes the picture.",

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
      key: "principalPct",
      label: "Principal share of minimum",
      type: "percent",
      value: 1,
      min: 0.5,
      max: 5,
      step: 0.1,
      hint: "Most issuers use 1–3% of the balance plus that month's interest.",
      group: "The minimum",
    },
    {
      key: "floor",
      label: "Minimum floor",
      type: "money",
      value: 35,
      min: 0,
      step: 5,
      group: "The minimum",
    },
    {
      key: "extra",
      label: "Extra each month",
      type: "money",
      value: 0,
      min: 0,
      step: 25,
      group: "The minimum",
      slider: { min: 0, max: 500, step: 25 },
    },
  ],

  compute(v) {
    const paidOff = Math.max(0, v.balance) <= 0;
    const base = simulateMinimum({
      balance: v.balance,
      apr: v.apr,
      principalPct: v.principalPct,
      floor: v.floor,
      extra: v.extra,
    });
    const plus50 = simulateMinimum({
      balance: v.balance,
      apr: v.apr,
      principalPct: v.principalPct,
      floor: v.floor,
      extra: v.extra + 50,
    });

    const reachable = Number.isFinite(base.months);
    const plusReachable = Number.isFinite(plus50.months);
    const monthlyInterest = (Math.max(0, v.balance) * Math.max(0, v.apr)) / 100 / 12;

    const horizon = Math.max(
      reachable ? base.months : 60,
      plusReachable ? plus50.months : 60
    );
    const step = Math.max(1, Math.ceil(horizon / 10));
    const labels = [];
    const baseSeries = [];
    const plusSeries = [];
    for (let month = 0; month <= horizon; month += step) {
      labels.push(month === 0 ? "Now" : `Mo ${month}`);
      baseSeries.push(month < base.path.length ? base.path[month] : base.path[base.path.length - 1] ?? 0);
      plusSeries.push(month < plus50.path.length ? plus50.path[month] : plus50.path[plus50.path.length - 1] ?? 0);
    }

    return {
      hero: paidOff
        ? {
            label: "Balance",
            value: money(0),
            note: "Nothing to pay off. Add a balance to see how long the minimum takes.",
          }
        : {
            label: reachable ? "Time to clear the balance" : "The minimum never clears this balance",
            value: reachable ? monthsLabel(base.months) : "Pay more",
            note: reachable
              ? `${money(base.interest)} of interest on top of the ${money(v.balance)} balance. First ${v.extra > 0 ? "payment" : "minimum payment"}: ${money(base.firstPayment)}.`
              : `The first ${v.extra > 0 ? "payment" : "minimum"} is ${money(base.firstPayment)}; interest alone is ${money(monthlyInterest)} a month.`,
          },
      kpis: [
        { label: "First payment", value: money(base.firstPayment) },
        { label: "Total interest", value: reachable ? money(base.interest) : "—" },
        { label: "Total paid", value: reachable ? money(v.balance + base.interest) : "—" },
        {
          label: `With ${money(v.extra + 50)}/mo`,
          value: plusReachable ? monthsLabel(plus50.months) : "Never",
          note: reachable && plusReachable ? `Saves ${money(base.interest - plus50.interest)}` : "",
        },
      ],
      rows: [
        { label: "Balance", value: money(v.balance) },
        { label: "APR", value: pct(v.apr, 2) },
        { label: "First-month interest", value: money(monthlyInterest) },
        { label: "First payment", value: money(base.firstPayment) },
        { label: "Principal portion of first payment", value: money(Math.max(0, base.firstPayment - monthlyInterest)) },
        { label: "Months to payoff", value: reachable ? `${base.months}` : "Never" },
        { label: "Total interest", value: reachable ? money(base.interest) : "—" },
        {
          label: "Time with an extra $50",
          value: plusReachable ? monthsLabel(plus50.months) : "Never",
        },
        {
          label: "Interest saved by the extra $50",
          value: reachable && plusReachable ? money(base.interest - plus50.interest) : "—",
          total: true,
        },
      ],
      breakdownTitle: "The minimum-payment math",
      warnings: paidOff
        ? []
        : [
            ...(!reachable
          ? ["At this minimum, the payment does not cover the monthly interest. The balance would never fall."]
          : []),
        ...(reachable && base.months > 60
          ? [`Paying only the minimum keeps this balance alive for ${monthsLabel(base.months)} and costs ${money(base.interest)} in interest.`]
          : []),
            ...(reachable && base.months <= 60
              ? [`Even here, the minimum takes ${monthsLabel(base.months)} and costs ${money(base.interest)} in interest.`]
              : []),
          ],
      charts: paidOff
        ? []
        : [
        {
          type: "line",
          title: "Balance with the minimum vs. an extra $50",
          subtitle: "The minimum shrinks as the balance does, so progress slows near the end.",
          labels,
          fmt: "money",
          series: [
            { name: "Minimum only", values: baseSeries, fill: true },
            { name: "Plus $50", values: plusSeries },
          ],
        },
        {
          type: "stacked",
          title: "Principal vs. interest each year",
          subtitle: "Early minimum payments are mostly interest.",
          labels: base.yearly.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [
            { name: "Principal", values: base.yearly.map((row) => row.principal) },
            { name: "Interest", values: base.yearly.map((row) => row.interest), color: "var(--chart-2)" },
          ],
        },
      ],
      table: paidOff
        ? null
        : {
            title: "Yearly payoff schedule",
            columns: ["Year", "Principal paid", "Interest paid", "Balance"],
            rows: base.yearly.map((row) => [
              `Year ${row.year}`,
              money(row.principal),
              money(row.interest),
              money(row.balance),
            ]),
          },
      notes: [
        "Issuers calculate minimums differently. A common formula is 1% of the balance plus the month's interest, with a dollar floor such as $25 or $35. Some cards use 2–3% of the full balance.",
        "The minimum falls as the balance falls, which is why the payoff can stretch for a decade or more. A fixed payment clears the balance much faster.",
        "New purchases, fees, a higher APR or a missed payment can reset the clock. This model assumes no new charges and a constant rate.",
        "Paying the statement balance in full each month avoids interest entirely. If that is not possible, pay more than the minimum and target the highest-rate balance first.",
        "A balance transfer or a lower-rate personal loan can reduce interest, but compare fees and the post-promotion rate first.",
        "This is an estimate, not a payoff quote. Check your statement for the exact minimum formula and due date.",
      ],
    };
  },
};
