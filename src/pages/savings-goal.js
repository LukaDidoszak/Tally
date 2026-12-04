import { monthsToTarget, savingsAfter } from "../lib/finance.js";
import { dateFromNow, money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "savings-goal",
  navTitle: "High-yield savings",
  title: "High-Yield Savings Goal",
  category: "saving",
  icon: "target",
  blurb: "How long until your savings target — and what interest adds.",
  lede: "High-yield savings accounts pay a variable APY and keep your money liquid. Set a target and see how much comes from deposits versus interest, plus what a slightly bigger monthly habit would change.",

  fields: [
    {
      key: "goal",
      label: "Savings goal",
      type: "money",
      value: 30000,
      min: 0,
      step: 500,
      group: "The goal",
      slider: { min: 1000, max: 200000, step: 1000 },
    },
    {
      key: "current",
      label: "Already saved",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      group: "The goal",
    },
    {
      key: "monthly",
      label: "Monthly deposit",
      type: "money",
      value: 500,
      min: 0,
      step: 50,
      group: "The plan",
      slider: { min: 0, max: 3000, step: 50 },
    },
    {
      key: "apy",
      label: "Account APY",
      type: "percent",
      value: 4,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "High-yield savings rates move with the market.",
      group: "The plan",
      slider: { min: 0, max: 8, step: 0.05 },
    },
  ],

  compute(v) {
    const goal = Math.max(0, v.goal);
    const current = Math.max(0, v.current);
    const sim = monthsToTarget({
      current,
      target: goal,
      monthly: v.monthly,
      apy: v.apy,
    });

    const reached = Number.isFinite(sim.months);
    const months = reached ? sim.months : 120;
    const chartYears = Math.min(40, Math.max(2, Math.ceil(months / 12) + 1));
    const labels = ["Now"];
    const values = [current];
    for (let year = 1; year <= chartYears; year += 1) {
      labels.push(`Yr ${year}`);
      values.push(savingsAfter({ current, monthly: v.monthly, apy: v.apy, months: year * 12 }));
    }

    const plus100 = monthsToTarget({
      current,
      target: goal,
      monthly: v.monthly + 100,
      apy: v.apy,
    });
    const plus250 = monthsToTarget({
      current,
      target: goal,
      monthly: v.monthly + 250,
      apy: v.apy,
    });

    const r = v.apy / 100 / 12;
    const monthsForTwoYears = 24;
    const growthFactor = Math.pow(1 + r, monthsForTwoYears);
    const annuity =
      r === 0 ? monthsForTwoYears : (Math.pow(1 + r, monthsForTwoYears) - 1) / r;
    const neededForTwoYears = Math.max(0, (goal - current * growthFactor) / annuity);

    return {
      hero: reached
        ? {
            label: "Time to reach your goal",
            value: monthsLabel(sim.months),
            note:
              sim.months === 0
                ? "You have already reached this target."
                : `Around ${dateFromNow(sim.months)} at ${money(v.monthly)} a month and a ${pct(v.apy, 2)} APY.`,
          }
        : {
            label: "This plan never reaches the goal",
            value: "Add a deposit",
            note:
              v.monthly === 0
                ? "With no monthly deposit and no interest, the balance cannot grow. Try adding a monthly amount."
                : "The deposits and interest are not enough. Increase the monthly amount or lower the goal.",
          },
      kpis: [
        { label: "Interest earned", value: reached ? money(sim.interest) : "—" },
        { label: "You contribute", value: reached ? money(sim.contributed) : "—" },
        { label: "Finish by", value: reached ? dateFromNow(sim.months) : "—" },
        {
          label: "For a 2-year finish",
          value: money(neededForTwoYears),
          note: "Needed per month",
        },
      ],
      rows: [
        { label: "Goal", value: money(goal) },
        { label: "Starting balance", value: money(current) },
        { label: "Gap to fill", value: money(Math.max(0, goal - current)) },
        { label: "Monthly deposit", value: money(v.monthly) },
        { label: "Interest earned", value: reached ? money(sim.interest) : "—" },
        {
          label: "Total deposits",
          value: reached ? money(sim.contributed) : "—",
        },
        {
          label: "Balance at finish",
          value: reached ? money(current + sim.contributed + sim.interest) : "—",
          total: true,
        },
      ],
      breakdownTitle: "Goal details",
      warnings: reached
        ? []
        : ["No combination of these deposits and this APY reaches the target within 100 years."],
      charts: [
        {
          type: "line",
          title: "Savings balance vs. goal",
          subtitle: "Assumes the APY stays fixed and interest compounds monthly.",
          labels,
          fmt: "money",
          reference: { value: goal, label: "Goal" },
          series: [{ name: "Balance", values, fill: true }],
        },
      ],
      table: {
        title: "Faster what-ifs",
        columns: ["Monthly deposit", "Time to goal", "Finish by"],
        rows: [
          [money(v.monthly), monthsLabel(sim.months), reached ? dateFromNow(sim.months) : "—"],
          [money(v.monthly + 100), monthsLabel(plus100.months), Number.isFinite(plus100.months) ? dateFromNow(plus100.months) : "—"],
          [money(v.monthly + 250), monthsLabel(plus250.months), Number.isFinite(plus250.months) ? dateFromNow(plus250.months) : "—"],
        ],
      },
      notes: [
        "Interest is compounded monthly at a fixed APY. High-yield savings rates are variable and can fall (or rise) at any time.",
        "The balance stays liquid: you can withdraw without a penalty, though some banks limit transfers or charge fees.",
        "Interest is taxable as ordinary income. No tax is deducted in this estimate.",
        "Deposits at FDIC-insured banks are covered up to $250,000 per depositor, per bank, per ownership category. Check that your bank is insured.",
        "The what-if table adds $100 or $250 to the monthly deposit without changing the APY or goal.",
      ],
    };
  },
};
