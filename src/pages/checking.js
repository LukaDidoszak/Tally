import { money, pct } from "../lib/format.js";

export default {
  id: "checking",
  navTitle: "Checking account",
  title: "Checking Account Cost",
  category: "saving",
  icon: "card",
  blurb: "Monthly fees, ATM charges and the interest you give up.",
  lede: "A checking account is a utility, but it is not always free. Add up the monthly fee, ATM and overdraft charges, and the interest your balance could earn somewhere else.",

  fields: [
    {
      key: "balance",
      label: "Average balance",
      type: "money",
      value: 4000,
      min: 0,
      step: 100,
      group: "Your account",
      slider: { min: 0, max: 50000, step: 100 },
    },
    {
      key: "monthlyFee",
      label: "Monthly fee",
      type: "money",
      value: 12,
      min: 0,
      step: 1,
      group: "Fees",
    },
    {
      key: "minToWaive",
      label: "Balance to waive the fee",
      type: "money",
      value: 1500,
      min: 0,
      step: 100,
      hint: "The minimum balance that avoids the monthly fee.",
      group: "Fees",
    },
    {
      key: "apy",
      label: "Interest you earn",
      type: "percent",
      value: 0.01,
      min: 0,
      max: 10,
      step: 0.01,
      hint: "APY on the checking balance.",
      group: "Fees",
    },
    {
      key: "atmFees",
      label: "ATM fees",
      type: "money",
      value: 3,
      min: 0,
      step: 1,
      hint: "Per month, including out-of-network charges.",
      group: "Fees",
    },
    {
      key: "overdrafts",
      label: "Overdrafts per year",
      type: "number",
      value: 2,
      min: 0,
      max: 50,
      step: 1,
      group: "Fees",
    },
    {
      key: "overdraftFee",
      label: "Overdraft fee",
      type: "money",
      value: 35,
      min: 0,
      step: 1,
      group: "Fees",
    },
    {
      key: "hysaApy",
      label: "Alternative savings APY",
      type: "percent",
      value: 4,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "What the same balance could earn in a high-yield savings account.",
      group: "Opportunity cost",
      slider: { min: 0, max: 8, step: 0.05 },
    },
  ],

  compute(v) {
    const balance = Math.max(0, v.balance);
    const waived = v.minToWaive === 0 || balance >= v.minToWaive;
    const annualFee = waived ? 0 : v.monthlyFee * 12;
    const atmCost = v.atmFees * 12;
    const overdraftCost = v.overdrafts * v.overdraftFee;
    const interestEarned = (balance * v.apy) / 100;
    const interestPossible = (balance * v.hysaApy) / 100;
    const forgone = Math.max(0, interestPossible - interestEarned);
    const annualCost = annualFee + atmCost + overdraftCost + forgone;

    return {
      hero: {
        label: "True annual cost of this account",
        value: money(annualCost),
        note: waived
          ? `The monthly fee is waived at this balance. The rest is ATM fees, overdrafts and ${money(forgone)} of interest you do not earn.`
          : `Includes ${money(annualFee)} of monthly fees because the balance is below ${money(v.minToWaive)}.`,
      },
      kpis: [
        { label: "Per month", value: money(annualCost / 12) },
        { label: "Over five years", value: money(annualCost * 5) },
        {
          label: "Fee-free balance",
          value: v.minToWaive === 0 ? "None needed" : money(v.minToWaive),
        },
        { label: "Interest forgone", value: money(forgone), note: `vs. ${pct(v.hysaApy, 2)} APY` },
      ],
      rows: [
        {
          label: waived ? "Monthly fee (waived)" : "Monthly fee",
          value: money(annualFee),
        },
        { label: "ATM fees", value: money(atmCost) },
        { label: "Overdraft fees", value: money(overdraftCost) },
        { label: "Interest earned", value: money(interestEarned) },
        { label: "Interest available elsewhere", value: money(interestPossible) },
        { label: "Interest given up", value: money(forgone), tone: "positive" },
        { label: "Total annual cost", value: money(annualCost), total: true },
      ],
      breakdownTitle: "Where the cost comes from",
      warnings: [
        ...(waived
          ? []
          : [`Keeping ${money(Math.max(0, v.minToWaive - balance))} more in the account would waive the monthly fee.`]),
        ...(v.atmFees * 12 + overdraftCost > annualFee + forgone
          ? ["Most of the cost is behavior-driven: ATM and overdraft fees are easier to change than the rate."]
          : []),
      ],
      charts: [
        {
          type: "bar",
          title: "Cost breakdown per year",
          subtitle: "Fees plus the yield you leave on the table.",
          labels: ["Monthly fees", "ATM fees", "Overdraft fees", "Lost interest"],
          fmt: "money",
          series: [
            {
              name: "Cost",
              values: [annualFee, atmCost, overdraftCost, forgone],
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "Five-year view",
        columns: ["Year", "Fees", "Lost interest", "Cumulative cost"],
        rows: Array.from({ length: 5 }, (_, index) => {
          const year = index + 1;
          const fees = annualFee + atmCost + overdraftCost;
          return [
            `Year ${year}`,
            money(fees),
            money(forgone * year),
            money(fees * year + (forgone * year * (year + 1)) / 2),
          ];
        }),
      },
      notes: [
        "Checking accounts trade yield for convenience, ATMs, bill pay and a safe place to hold spending money. The point is not to chase yield on every dollar, but to know what the convenience costs.",
        "The interest comparison assumes the entire average balance could move to a savings account earning the alternative APY. In practice you need some cash in checking.",
        "Overdraft fees vary widely and many banks now offer low-cost overdraft lines or grace periods. Ask about them.",
        "Monthly fees are either charged in full or waived, not prorated. Some accounts waive fees for direct deposits instead of a minimum balance; that is not modeled here.",
      ],
    };
  },
};
