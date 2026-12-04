import { paydayApr } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

export default {
  id: "payday-loan",
  navTitle: "Payday loan",
  title: "Payday Loan Calculator",
  category: "saving",
  icon: "clock",
  blurb: "The fee, the annualized rate and the rollover trap.",
  lede: "Payday loans are short-term cash advances charged a fee per $100 borrowed. A $15 fee on a two-week loan sounds small until it is annualized. See the finance charge, the APR and what happens when the loan is rolled over.",

  fields: [
    {
      key: "amount",
      label: "Amount borrowed",
      type: "money",
      value: 500,
      min: 0,
      step: 50,
      group: "The loan",
      slider: { min: 100, max: 2000, step: 50 },
    },
    {
      key: "feePer100",
      label: "Fee per $100",
      type: "money",
      value: 15,
      min: 0,
      step: 1,
      hint: "Common ranges are $10–$30 per $100.",
      group: "The loan",
    },
    {
      key: "termDays",
      label: "Loan term",
      type: "number",
      value: 14,
      min: 1,
      max: 60,
      step: 1,
      suffix: "days",
      group: "The loan",
    },
    {
      key: "rollovers",
      label: "Times rolled over",
      type: "number",
      value: 0,
      min: 0,
      max: 20,
      step: 1,
      hint: "Each rollover pays the fee again and leaves the principal due.",
      group: "Rollovers",
      slider: { min: 0, max: 10, step: 1 },
    },
  ],

  compute(v) {
    const amount = Math.max(0, v.amount);
    const fee = (amount * Math.max(0, v.feePer100)) / 100;
    const apr = paydayApr(v.feePer100, v.termDays);
    const rollovers = Math.max(0, Math.round(v.rollovers));
    const totalFees = fee * (rollovers + 1);
    const totalRepaid = amount + totalFees;
    const costPer100 = v.feePer100 * (rollovers + 1);

    const chartRollovers = Math.min(10, rollovers + 2);
    const chartLabels = [];
    const chartValues = [];
    for (let index = 0; index <= chartRollovers; index += 1) {
      chartLabels.push(index === 0 ? "No rollover" : `${index} rollover${index === 1 ? "" : "s"}`);
      chartValues.push(fee * (index + 1));
    }

    return {
      hero: {
        label: "Finance charge for this loan",
        value: money(fee),
        note: `${money(v.feePer100)} per $100 for ${v.termDays} days is an annualized rate of ${pct(apr, 1)}.`,
      },
      kpis: [
        { label: "APR", value: pct(apr, 1), note: "Annualized, not a monthly rate" },
        { label: "Total fees", value: money(totalFees), note: `${rollovers + 1} fee${rollovers === 0 ? "" : "s"}` },
        { label: "Total repaid", value: money(totalRepaid), note: `On ${money(amount)} borrowed` },
        { label: "Cost per $100", value: money(costPer100), note: "Across all rollovers" },
      ],
      rows: [
        { label: "Amount borrowed", value: money(amount) },
        { label: "Fee per $100", value: money(v.feePer100) },
        { label: "Finance charge per term", value: money(fee) },
        { label: "Term", value: `${v.termDays} days` },
        { label: "Annualized rate", value: pct(apr, 1) },
        { label: "Rollovers", value: `${rollovers}` },
        { label: "Total fees paid", value: money(totalFees) },
        { label: "Total repaid", value: money(totalRepaid) },
        {
          label: "Extra cost vs. borrowing once",
          value: money(totalFees - fee),
          total: true,
        },
      ],
      breakdownTitle: "The cost",
      warnings: [
        ...(apr > 300
          ? [`An APR of ${pct(apr, 1)} is far above any mainstream loan or credit card.`]
          : []),
        ...(rollovers > 0
          ? [
              `Rolling the loan over ${rollovers} time${rollovers === 1 ? "" : "s"} pays the fee ${rollovers + 1} times while the ${money(amount)} principal stays due.`,
            ]
          : []),
        "Payday lenders generally do not report to credit bureaus, so on-time payments may not build credit — but a missed payment can still lead to collection.",
      ],
      charts: [
        {
          type: "bar",
          title: "Fees paid by number of rollovers",
          subtitle: "The principal does not shrink when a loan is rolled over; only the fee is paid again.",
          labels: chartLabels,
          fmt: "money",
          series: [{ name: "Fees paid", values: chartValues }],
        },
      ],
      table: {
        title: "Rollover schedule",
        columns: ["Rollover", "Fee paid", "Cumulative fees", "Principal still owed"],
        rows: Array.from({ length: rollovers + 1 }, (_, index) => [
          index === 0 ? "Original loan" : `Rollover ${index}`,
          money(fee),
          money(fee * (index + 1)),
          money(amount),
        ]),
      },
      notes: [
        "The APR is calculated as the fee divided by the amount borrowed, multiplied by 365 divided by the term in days. It is an annualized cost, not a rate you pay monthly.",
        "Payday loans are designed to be repaid on the next payday. If the borrower cannot repay, the lender may offer a rollover, which charges the fee again without reducing the principal.",
        "A $15 fee per $100 for 14 days works out to roughly 391% annualized. A $30 fee works out to roughly 782%.",
        "The Consumer Financial Protection Bureau has found that most payday borrowers renew at least once. The rollover cycle is how a small short-term loan becomes a long-term debt.",
        "Alternatives include a credit union small-dollar loan, an employer advance, a payment plan with the creditor, a 0% balance transfer or asking a friend or family member for a short-term loan.",
        "State rules vary widely. Some states cap fees, some ban payday loans, and some allow much larger amounts. This calculator does not account for state law.",
      ],
    };
  },
};
