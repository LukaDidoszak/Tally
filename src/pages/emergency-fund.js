import { monthsToTarget, savingsAfter } from "../lib/finance.js";
import { dateFromNow, money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "emergency-fund",
  navTitle: "Emergency fund",
  title: "Emergency Fund Calculator",
  category: "saving",
  icon: "shield",
  blurb: "How big a cash cushion you need, and how long to build it.",
  lede: "An emergency fund is boring on purpose: cash you can reach without selling investments or borrowing. Pick how many months of expenses you want covered and see the gap.",

  fields: [
    {
      key: "expenses",
      label: "Essential monthly expenses",
      type: "money",
      value: 4000,
      min: 0,
      step: 100,
      hint: "Housing, food, utilities, insurance, transport and minimum debt payments.",
      group: "Your expenses",
      slider: { min: 500, max: 20000, step: 100 },
    },
    {
      key: "months",
      label: "Months of cover",
      type: "number",
      value: 6,
      min: 1,
      max: 24,
      step: 1,
      suffix: "mo",
      group: "Your expenses",
      slider: { min: 1, max: 18, step: 1 },
    },
    {
      key: "current",
      label: "Already saved",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      group: "Your plan",
    },
    {
      key: "monthly",
      label: "Monthly deposit",
      type: "money",
      value: 400,
      min: 0,
      step: 25,
      group: "Your plan",
      slider: { min: 0, max: 3000, step: 25 },
    },
    {
      key: "apy",
      label: "Savings APY",
      type: "percent",
      value: 4,
      min: 0,
      max: 15,
      step: 0.05,
      group: "Your plan",
    },
  ],

  compute(v) {
    const target = Math.max(0, v.expenses) * Math.max(1, v.months);
    const current = Math.max(0, v.current);
    const sim = monthsToTarget({
      current,
      target,
      monthly: v.monthly,
      apy: v.apy,
    });
    const reached = Number.isFinite(sim.months);
    const gap = Math.max(0, target - current);

    const chartMonths = reached ? Math.max(12, sim.months) : 120;
    const chartYears = Math.min(30, Math.max(2, Math.ceil(chartMonths / 12) + 1));
    const labels = ["Now"];
    const values = [current];
    for (let year = 1; year <= chartYears; year += 1) {
      labels.push(`Yr ${year}`);
      values.push(savingsAfter({ current, monthly: v.monthly, apy: v.apy, months: year * 12 }));
    }

    const inOneYear = savingsAfter({ current, monthly: v.monthly, apy: v.apy, months: 12 });

    return {
      hero: {
        label: `${v.months} months of expenses`,
        value: money(target),
        note:
          gap === 0
            ? "You are already fully funded. Consider whether the account still matches your expenses."
            : `${money(gap)} to go. At ${money(v.monthly)} a month, you get there in ${reached ? monthsLabel(sim.months) : "over 100 years"}.`,
      },
      kpis: [
        { label: "Still to save", value: money(gap) },
        {
          label: "Time to fill",
          value: reached ? monthsLabel(sim.months) : "Never",
          note: reached && sim.months > 0 ? dateFromNow(sim.months) : "",
        },
        { label: "Interest earned", value: reached ? money(sim.interest) : "—" },
        { label: "Balance in 12 months", value: money(inOneYear), note: `at ${pct(v.apy, 2)} APY` },
      ],
      rows: [
        { label: "Essential expenses", value: `${money(v.expenses)}/mo` },
        { label: "Months of cover", value: String(v.months) },
        { label: "Target fund", value: money(target) },
        { label: "Current balance", value: money(current) },
        { label: "Gap", value: money(gap) },
        { label: "Monthly deposit", value: money(v.monthly) },
        { label: "Interest earned", value: reached ? money(sim.interest) : "—" },
        {
          label: "Funded by",
          value: reached ? dateFromNow(sim.months) : "—",
          total: true,
        },
      ],
      breakdownTitle: "The fund",
      warnings: reached
        ? []
        : ["At this deposit and APY, the fund does not reach the target. Increase the monthly amount or extend the timeline."],
      charts: [
        {
          type: "line",
          title: "Emergency fund vs. target",
          subtitle: "Cash kept in a liquid savings account, earning a fixed APY.",
          labels,
          fmt: "money",
          reference: { value: target, label: "Target" },
          series: [{ name: "Balance", values, fill: true }],
        },
      ],
      table: {
        title: "Milestones",
        columns: ["Milestone", "Balance", "Date"],
        rows: [
          ["Today", money(current), "Today"],
          [`${Math.round(v.months / 2)} months of cover`, money(Math.min(target, current + gap / 2)), "—"],
          [`${v.months} months of cover`, money(target), reached ? dateFromNow(sim.months) : "—"],
        ],
      },
      notes: [
        "Three to six months of essential expenses is a common starting point. Longer gaps, variable income, a single income household, or self-employment usually call for more.",
        "Keep the fund somewhere liquid and low-risk: a high-yield savings account, money market deposit account or short-term Treasury bills. It is not an investment; its job is to be there.",
        "The model assumes a fixed APY and monthly deposits. Rates change, and the point of this account is access, not maximum yield.",
        "Interest is taxable. No tax is deducted here.",
        "Once the fund is full, redirect the monthly deposit toward debt or long-term investing.",
      ],
    };
  },
};
