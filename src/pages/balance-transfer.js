import { loanPayment, payoffSchedule } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

export default {
  id: "balance-transfer",
  navTitle: "Balance transfer",
  title: "Credit Card Balance Transfer Calculator",
  category: "saving",
  icon: "swap",
  blurb: "Promo period, transfer fee and the real break-even.",
  lede: "A 0% balance transfer can stop interest for a while, but the fee is charged up front and the rate jumps when the promotion ends. Compare transferring with staying put to see whether the offer actually saves money.",

  fields: [
    {
      key: "balance",
      label: "Balance to transfer",
      type: "money",
      value: 7500,
      min: 0,
      step: 250,
      group: "The balance",
      slider: { min: 0, max: 50000, step: 250 },
    },
    {
      key: "currentApr",
      label: "Current card APR",
      type: "percent",
      value: 24.99,
      min: 0,
      max: 40,
      step: 0.01,
      group: "The balance",
    },
    {
      key: "payment",
      label: "Monthly payment",
      type: "money",
      value: 250,
      min: 0,
      step: 25,
      hint: "Assumed the same on both cards so the comparison is fair.",
      group: "The balance",
    },
    {
      key: "transferFee",
      label: "Transfer fee",
      type: "percent",
      value: 3,
      min: 0,
      max: 10,
      step: 0.5,
      hint: "Charged on the amount transferred.",
      group: "The new card",
    },
    {
      key: "promoApr",
      label: "Promotional APR",
      type: "percent",
      value: 0,
      min: 0,
      max: 30,
      step: 0.01,
      group: "The new card",
    },
    {
      key: "promoMonths",
      label: "Promotion length",
      type: "number",
      value: 18,
      min: 0,
      max: 36,
      step: 1,
      suffix: "mo",
      group: "The new card",
      slider: { min: 0, max: 30, step: 1 },
    },
    {
      key: "postApr",
      label: "Rate after the promotion",
      type: "percent",
      value: 27.99,
      min: 0,
      max: 40,
      step: 0.01,
      group: "The new card",
    },
  ],

  compute(v) {
    const balance = Math.max(0, v.balance);
    const noBalance = balance <= 0;
    const payment = Math.max(0, v.payment);
    const fee = (balance * Math.max(0, v.transferFee)) / 100;
    const newBalance = balance + fee;

    const currentPlan = payoffSchedule({ balance, apr: v.currentApr, payment });
    const transferPlan = payoffSchedule({
      balance: newBalance,
      apr: v.postApr,
      payment,
      promoApr: v.promoApr,
      promoMonths: v.promoMonths,
      postApr: v.postApr,
    });

    const promoInterest = transferPlan.schedule
      .filter((row) => row.month <= v.promoMonths)
      .reduce((sum, row) => sum + row.interest, 0);
    const transferCost = fee + transferPlan.interest;
    const currentStuck = !Number.isFinite(currentPlan.months);
    const transferStuck = !Number.isFinite(transferPlan.months);
    const savings = currentStuck || transferStuck ? null : currentPlan.interest - transferCost;
    const paymentToClearPromo =
      v.promoMonths > 0 ? loanPayment(newBalance, v.promoApr, v.promoMonths / 12) : Infinity;
    const clearsInPromo = transferPlan.months <= v.promoMonths;
    const costLabel = (value) => (Number.isFinite(value) ? money(value) : "Never");

    const horizon = Math.max(
      Number.isFinite(currentPlan.months) ? currentPlan.months : 60,
      Number.isFinite(transferPlan.months) ? transferPlan.months : 60
    );
    const step = Math.max(1, Math.ceil(horizon / 10));
    const labels = [];
    for (let month = 0; month <= horizon; month += step) {
      labels.push(month === 0 ? "Now" : `Mo ${month}`);
    }
    const currentSeries = [];
    const transferSeries = [];
    labels.forEach((_, index) => {
      const month = index * step;
      const currentPath = currentPlan.path;
      const transferPath = transferPlan.path;
      currentSeries.push(
        month < currentPath.length ? currentPath[month] : currentPath[currentPath.length - 1] ?? 0
      );
      transferSeries.push(
        month < transferPath.length ? transferPath[month] : transferPath[transferPath.length - 1] ?? 0
      );
    });

    const warnings = [];
    if (!noBalance && currentStuck && transferStuck) {
      warnings.push(
        "At this payment neither balance pays off: the payment does not cover the monthly interest. Raise the payment to compare the two paths."
      );
    } else if (!noBalance && transferStuck) {
      warnings.push(
        "The payment does not cover post-promotion interest on the transferred balance, so that balance would never clear."
      );
    } else if (!noBalance && currentStuck) {
      warnings.push(
        "The current card would never clear at this payment, so any payoff on the transfer is an improvement."
      );
    }
    if (!noBalance && !clearsInPromo && v.promoMonths > 0 && !transferStuck) {
      warnings.push(
        `At ${money(payment)} a month, the transferred balance is not cleared before the promotion ends. Pay at least ${money(paymentToClearPromo)} a month to finish within ${v.promoMonths} months.`
      );
    }
    if (!noBalance && savings !== null && savings <= 0) {
      warnings.push(
        `After the ${money(fee)} fee and the interest that follows, the transfer costs ${money(Math.abs(savings))} more than staying with the current card.`
      );
    }

    const hero = (() => {
      if (noBalance) {
        return {
          label: "Balance to transfer",
          value: money(0),
          note: "Add a balance to compare a transfer with staying put.",
        };
      }
      if (currentStuck && transferStuck) {
        return {
          label: "Neither plan pays off at this payment",
          value: "Pay more",
          note: `At ${money(payment)} a month, neither the current card nor the transfer covers its monthly interest. Raise the payment to compare them.`,
        };
      }
      if (transferStuck) {
        return {
          label: "The transfer never pays off",
          value: "Pay more",
          note: `At ${money(payment)} a month, the transferred balance stops falling after the promotion. The current card clears in ${monthsLabel(currentPlan.months)}.`,
        };
      }
      if (currentStuck) {
        return {
          label: "The transfer clears; the current card does not",
          value: monthsLabel(transferPlan.months),
          note: `At ${money(payment)} a month the transfer is repaid in full. The current card never clears at this payment.`,
        };
      }
      return {
        label: savings >= 0 ? "Estimated savings from transferring" : "The transfer costs more",
        value: money(Math.abs(savings)),
        note: `${money(fee)} fee on ${money(balance)}. ${
          v.promoMonths <= 0
            ? "There is no promotional period, so the post-promotion rate applies immediately."
            : clearsInPromo
              ? `The balance clears within the ${v.promoMonths}-month promotion.`
              : "The promotion ends with a balance still owed."
        }`,
      };
    })();

    return {
      hero,
      kpis: [
        { label: "Transfer fee", value: money(fee), note: `${pct(v.transferFee, 2)} of the balance` },
        { label: "Interest during promo", value: money(promoInterest), note: `${v.promoMonths} months` },
        { label: "Total transfer cost", value: costLabel(transferCost), note: "Fee + all interest" },
        {
          label: "Payment to clear in time",
          value: Number.isFinite(paymentToClearPromo) ? money(paymentToClearPromo) : "—",
          note: "During the promotion",
        },
      ],
      rows: [
        { label: "Balance transferred", value: money(balance) },
        { label: "Transfer fee", value: money(fee) },
        { label: "New balance", value: money(newBalance) },
        { label: "Promotional APR", value: pct(v.promoApr, 2) },
        { label: "Rate after promotion", value: pct(v.postApr, 2) },
        { label: "Monthly payment", value: money(payment) },
        { label: "Current card interest", value: costLabel(currentPlan.interest) },
        { label: "Transfer interest", value: costLabel(transferPlan.interest) },
        { label: "Transfer fee + interest", value: costLabel(transferCost) },
        {
          label:
            savings === null
              ? "Net savings"
              : savings >= 0
                ? "Net savings"
                : "Net extra cost",
          value: savings === null ? "Not comparable" : money(Math.abs(savings)),
          total: true,
        },
      ],
      breakdownTitle: "The offer",
      warnings,
      charts: noBalance
        ? []
        : [
            {
              type: "line",
              title: "Balance: transfer vs. staying",
              subtitle: "The transfer starts higher because of the fee, then stops accruing interest during the promotion.",
              labels,
              fmt: "money",
              series: [
                { name: "Current card", values: currentSeries, fill: true },
                { name: "Balance transfer", values: transferSeries },
              ],
            },
            ...(Number.isFinite(currentPlan.interest) && Number.isFinite(transferCost)
              ? [
                  {
                    type: "bar",
                    title: "What each path costs",
                    subtitle: "Interest on the current card vs. the fee plus interest on the new card.",
                    labels: ["Stay put", "Transfer"],
                    fmt: "money",
                    series: [{ name: "Cost", values: [currentPlan.interest, transferCost] }],
                  },
                ]
              : []),
          ],
      table: noBalance
        ? null
        : {
            title: "Transfer vs. staying",
            columns: ["", "Stay put", "Transfer"],
            rows: [
              ["Starting balance", money(balance), money(newBalance)],
              ["APR now", pct(v.currentApr, 2), pct(v.promoApr, 2)],
              ["APR later", pct(v.currentApr, 2), pct(v.postApr, 2)],
              ["Months to payoff", monthsLabel(currentPlan.months), monthsLabel(transferPlan.months)],
              ["Interest", costLabel(currentPlan.interest), costLabel(transferPlan.interest)],
              ["Fees", "—", money(fee)],
              ["Total cost", costLabel(currentPlan.interest), costLabel(transferCost)],
            ],
          },
      notes: [
        "The transfer fee is usually added to the new balance, so you start owing more than you moved. A 3% fee on $7,500 is $225 before any interest.",
        "Promotional rates usually apply only to the transferred balance. New purchases may carry the standard APR immediately, and some issuers void the promotion if you pay late.",
        "The post-promotion APR is often higher than the old card's rate. The offer only works if the balance is paid down aggressively during the promotion.",
        "The comparison assumes the same monthly payment on both cards and no new charges. Paying only the minimum on either card stretches the payoff out for years.",
        "Opening a new card can temporarily lower your credit score and may reduce the credit limit on other cards. Closing the old card can also hurt your utilization ratio.",
        "Some issuers limit how often you can transfer a balance or charge a different fee for each transfer. Check the terms before applying.",
      ],
    };
  },
};
