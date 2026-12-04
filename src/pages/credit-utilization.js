import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "credit-utilization",
  navTitle: "Credit utilization",
  title: "Credit Utilization & Annual Fee Calculator",
  category: "saving",
  icon: "card",
  blurb: "How much of your limit is in use, and whether a fee card pays for itself.",
  lede: "Credit utilization is the share of your available credit that a balance uses. See the overall and per-card numbers, how much a payment would lower them, and whether a card's rewards actually beat its annual fee.",

  fields: [
    {
      key: "balance1",
      label: "Card 1 balance",
      type: "money",
      value: 4500,
      min: 0,
      step: 100,
      group: "Your cards",
    },
    {
      key: "limit1",
      label: "Card 1 credit limit",
      type: "money",
      value: 15000,
      min: 0,
      step: 500,
      group: "Your cards",
    },
    {
      key: "balance2",
      label: "Card 2 balance",
      type: "money",
      value: 1200,
      min: 0,
      step: 100,
      group: "Your cards",
    },
    {
      key: "limit2",
      label: "Card 2 credit limit",
      type: "money",
      value: 6000,
      min: 0,
      step: 500,
      group: "Your cards",
    },
    {
      key: "targetUtil",
      label: "Target utilization",
      type: "percent",
      value: 30,
      min: 1,
      max: 100,
      step: 1,
      hint: "30% is a common rule of thumb, not a scoring formula.",
      group: "Your target",
      slider: { min: 5, max: 50, step: 1 },
    },
    {
      key: "fee",
      label: "Rewards card annual fee",
      type: "money",
      value: 95,
      min: 0,
      step: 5,
      group: "Rewards card",
    },
    {
      key: "rewardsRate",
      label: "Rewards rate",
      type: "percent",
      value: 2,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "Percent back on the annual spending below.",
      group: "Rewards card",
    },
    {
      key: "altRate",
      label: "No-fee card rewards rate",
      type: "percent",
      value: 1.5,
      min: 0,
      max: 20,
      step: 0.1,
      group: "Rewards card",
    },
    {
      key: "spending",
      label: "Annual spending on the card",
      type: "money",
      value: 18000,
      min: 0,
      step: 500,
      group: "Rewards card",
      slider: { min: 0, max: 60000, step: 500 },
    },
  ],

  compute(v) {
    const balance1 = Math.max(0, toNumber(v.balance1));
    const limit1 = Math.max(0, toNumber(v.limit1));
    const balance2 = Math.max(0, toNumber(v.balance2));
    const limit2 = Math.max(0, toNumber(v.limit2));
    const target = clamp(toNumber(v.targetUtil), 1, 100);
    const fee = Math.max(0, toNumber(v.fee));
    const rewardsRate = Math.max(0, toNumber(v.rewardsRate));
    const altRate = Math.max(0, toNumber(v.altRate));
    const spending = Math.max(0, toNumber(v.spending));

    const cards = [
      { name: "Card 1", balance: balance1, limit: limit1 },
      { name: "Card 2", balance: balance2, limit: limit2 },
    ];
    const totalBalance = balance1 + balance2;
    const totalLimit = limit1 + limit2;
    const utilization = totalLimit > 0 ? (totalBalance / totalLimit) * 100 : null;
    const targetBalance = (totalLimit * target) / 100;
    const toTarget = totalLimit > 0 ? Math.max(0, totalBalance - targetBalance) : 0;
    const headroom = totalLimit > 0 ? Math.max(0, targetBalance - totalBalance) : 0;

    const cardRows = cards.map((card) => ({
      ...card,
      utilization: card.limit > 0 ? (card.balance / card.limit) * 100 : null,
      toTarget: card.limit > 0 ? Math.max(0, card.balance - (card.limit * target) / 100) : 0,
      toTen: card.limit > 0 ? Math.max(0, card.balance - card.limit * 0.1) : 0,
    }));
    const ranked = [...cardRows].sort((a, b) => (b.utilization ?? -1) - (a.utilization ?? -1));
    const largest = ranked[0] ?? null;

    const paymentLevels = [500, 1000, 2000];
    const paymentRows = paymentLevels.map((payment) => {
      const balance = Math.max(0, totalBalance - payment);
      const after = totalLimit > 0 ? (balance / totalLimit) * 100 : null;
      return { payment, balance, utilization: after };
    });

    const rewards = (spending * rewardsRate) / 100;
    const altRewards = (spending * altRate) / 100;
    const netFee = rewards - fee;
    const netDifference = netFee - altRewards;
    const rateGap = rewardsRate - altRate;
    const breakEven = fee <= 0 ? 0 : rateGap > 0 ? fee / (rateGap / 100) : Infinity;
    const breakEvenLabel =
      fee <= 0 ? "$0" : Number.isFinite(breakEven) ? money(breakEven) : "Never";

    const utilizationLabel = utilization === null ? "—" : pct(utilization, 1);
    const largestLabel = largest?.utilization != null ? pct(largest.utilization, 1) : "—";

    const warnings = [];
    if (totalLimit <= 0) {
      warnings.push("Add at least one credit limit above $0 to calculate utilization.");
    }
    for (const card of cardRows) {
      if (card.limit > 0 && card.balance > card.limit) {
        warnings.push(
          `${card.name} is over its limit by ${money(card.balance - card.limit)}. Over-limit fees and a higher reported utilization can follow.`
        );
      }
      if (card.balance > 0 && card.limit <= 0) {
        warnings.push(
          `${card.name} has a balance but no credit limit, so its utilization cannot be calculated.`
        );
      }
    }
    if (utilization !== null && utilization > target) {
      warnings.push(
        `Overall utilization is ${pct(utilization, 1)}, above your ${pct(target, 0)} target. Paying ${money(toTarget)} would bring it to target.`
      );
    }
    if (utilization !== null && utilization >= 50) {
      warnings.push(
        "Utilization at or above 50% is high. It is one factor in credit scores, and a high balance also costs interest if you carry it."
      );
    }
    if (fee > 0 && netDifference < 0) {
      warnings.push(
        `After the ${money(fee)} annual fee, the rewards card returns ${money(Math.abs(netDifference))} less than the no-fee card at ${money(spending)} of spending.`
      );
    }
    if (fee > 0 && rateGap <= 0) {
      warnings.push(
        "The rewards card's earn rate is not above the no-fee card's, so rewards alone never repay the annual fee."
      );
    }
    if (totalBalance > 0 && rewards > 0) {
      warnings.push(
        "Rewards are only worth it if you pay the statement balance in full. Interest on a carried balance usually costs more than the rewards earn."
      );
    }

    return {
      hero: {
        label: "Overall credit utilization",
        value: utilizationLabel,
        note:
          totalLimit > 0
            ? `${money(totalBalance)} of ${money(totalLimit)} in credit is in use across ${cards.length} cards. The highest single card is at ${largestLabel}.`
            : "Add a credit limit to see how much of your available credit is in use.",
      },
      kpis: [
        { label: "Overall utilization", value: utilizationLabel, note: `Target ${pct(target, 0)}` },
        {
          label: "Largest card",
          value: largestLabel,
          note: largest?.limit > 0 ? `${money(largest.balance)} of ${money(largest.limit)}` : "No limit entered",
        },
        {
          label: "To reach target",
          value: toTarget > 0 ? money(toTarget) : "Below target",
          note:
            totalLimit > 0
              ? `Target balance ${money(targetBalance)}`
              : "Add a credit limit",
        },
        {
          label: "Fee card advantage",
          value: money(netDifference),
          note: fee > 0 ? `After the ${money(fee)} fee` : "No annual fee",
        },
      ],
      rows: [
        { label: "Total balance", value: money(totalBalance) },
        { label: "Total credit limit", value: money(totalLimit) },
        { label: "Overall utilization", value: utilizationLabel },
        { label: "Largest single card", value: largestLabel },
        { label: `Balance to reach ${pct(target, 0)}`, value: money(toTarget) },
        { label: "Headroom below target", value: money(headroom) },
        { label: "Rewards on spending", value: money(rewards) },
        { label: "Annual fee", value: money(fee) },
        { label: "Net rewards after fee", value: money(netFee) },
        { label: "No-fee card rewards", value: money(altRewards) },
        { label: "Fee card advantage", value: money(netDifference), total: true },
        { label: "Break-even spending", value: breakEvenLabel },
      ],
      breakdownTitle: "Utilization and rewards",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Utilization by card",
          subtitle: `The dashed target is ${pct(target, 0)}. Lower utilization is generally better for a credit profile.`,
          labels: ["Card 1", "Card 2", "Overall"],
          fmt: "percent",
          reference: { value: target, label: `Target ${pct(target, 0)}` },
          series: [
            {
              name: "Utilization",
              values: [
                cardRows[0]?.utilization ?? 0,
                cardRows[1]?.utilization ?? 0,
                utilization ?? 0,
              ],
            },
          ],
        },
        {
          type: "bar",
          title: "Rewards after the annual fee",
          subtitle: "The fee card has to beat the no-fee card's rewards, not just earn something.",
          labels: ["Fee card after fee", "No-fee card"],
          fmt: "money",
          series: [
            {
              name: "Value",
              values: [netFee, altRewards],
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      tables: [
        {
          title: "Utilization after a payment",
          columns: ["Payment", "Balance left", "Utilization", "Versus target"],
          rows: paymentRows.map((row) => [
            money(row.payment),
            money(row.balance),
            row.utilization === null ? "—" : pct(row.utilization, 1),
            row.utilization !== null && row.utilization <= target ? "At or below" : "Above",
          ]),
        },
        {
          title: "Card by card",
          columns: ["Card", "Balance", "Limit", "Utilization", `To ${pct(target, 0)}`, "To 10%"],
          rows: cardRows.map((card) => [
            card.name,
            money(card.balance),
            money(card.limit),
            card.utilization === null ? "—" : pct(card.utilization, 1),
            money(card.toTarget),
            money(card.toTen),
          ]),
        },
      ],
      links: [
        {
          label: "Compare card rewards",
          description: "Put several cards' earn rates and fees against your actual spending.",
          href: "#/card-rewards",
        },
        {
          label: "Pay down a card balance",
          description: "See how long a fixed payment takes and what interest costs.",
          href: "#/credit-card",
        },
      ],
      notes: [
        "Utilization is a balance divided by a credit limit. It is usually reported at the statement closing date, so a payment made before that date can lower the number even if you pay in full later.",
        "The 30% figure is a common rule of thumb, not an official scoring threshold. Scoring models use utilization differently and also look at payment history, account age, inquiries and other factors.",
        "Overall utilization and per-card utilization both matter. A maxed-out card can look worse than the same total balance spread across several cards, even when the overall number is identical.",
        "Paying down a balance lowers utilization and also reduces interest if you carry the balance. Do not carry a balance just to earn rewards; the interest usually costs more.",
        "The annual-fee comparison counts rewards and the fee only. Sign-up bonuses, statement credits, lounge access, insurance, foreign transaction fees and category caps can change the answer.",
        "Break-even spending is the fee divided by the difference between the two earn rates. If the fee card earns less than the no-fee card, no amount of spending makes it break even on rewards alone.",
        "Closing a card can raise overall utilization by shrinking the total limit, even if the balance does not change. This page does not model a credit score.",
      ],
    };
  },
};
