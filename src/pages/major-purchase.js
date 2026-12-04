import { loanPayment, loanPrincipal, monthsToTarget, savingsAfter } from "../lib/finance.js";
import { dateFromNow, money, monthsLabel, pct } from "../lib/format.js";

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Monthly deposit needed to reach `target` in `months`, at a monthly rate. */
function monthlyNeeded(target, months, current, apy) {
  const period = Math.max(1, Math.round(months));
  const r = Math.max(0, apy) / 100 / 12;
  const growth = Math.pow(1 + r, period);
  const annuity = r === 0 ? period : (growth - 1) / r;
  if (annuity <= 0) return 0;
  return Math.max(0, (target - current * growth) / annuity);
}

export default {
  id: "major-purchase",
  navTitle: "Major purchase",
  title: "Major Purchase & Financing Calculator",
  category: "budgeting",
  icon: "wallet",
  blurb: "When you can pay cash, what financing adds, and what it costs each month.",
  lede: "A big purchase is a timing decision as much as a price. See the all-in cost with sales tax, how long your current savings habit needs, the monthly amount that hits a target date, and what borrowing would add.",

  fields: [
    {
      key: "price",
      label: "Purchase price",
      type: "money",
      value: 4000,
      min: 0,
      step: 100,
      group: "The purchase",
      slider: { min: 100, max: 30000, step: 100 },
    },
    {
      key: "taxPct",
      label: "Sales tax",
      type: "percent",
      value: 8,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "Applied to the purchase price.",
      group: "The purchase",
    },
    {
      key: "current",
      label: "Already saved",
      type: "money",
      value: 1000,
      min: 0,
      step: 100,
      group: "Your savings",
    },
    {
      key: "monthly",
      label: "Monthly savings",
      type: "money",
      value: 400,
      min: 0,
      step: 25,
      group: "Your savings",
      slider: { min: 0, max: 2000, step: 25 },
    },
    {
      key: "apy",
      label: "Savings APY",
      type: "percent",
      value: 4,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "Interest compounds monthly while you save.",
      group: "Your savings",
    },
    {
      key: "targetMonths",
      label: "Target months from now",
      type: "number",
      value: 12,
      min: 1,
      max: 60,
      step: 1,
      suffix: "mo",
      group: "Your savings",
    },
    {
      key: "apr",
      label: "Financing APR",
      type: "percent",
      value: 24,
      min: 0,
      max: 40,
      step: 0.5,
      hint: "Credit cards, store financing and buy-now-pay-later can be expensive.",
      group: "Financing",
    },
    {
      key: "termMonths",
      label: "Financing term",
      type: "number",
      value: 24,
      min: 1,
      max: 84,
      step: 1,
      suffix: "mo",
      group: "Financing",
    },
    {
      key: "paymentCapPct",
      label: "Comfortable payment cap",
      type: "percent",
      value: 10,
      min: 1,
      max: 30,
      step: 1,
      hint: "The share of monthly take-home you are willing to put toward the payment.",
      group: "Financing",
    },
    {
      key: "income",
      label: "Monthly take-home income",
      type: "money",
      value: 6000,
      min: 0,
      step: 100,
      hint: "Used only for the payment burden check.",
      group: "Financing",
    },
  ],

  compute(v) {
    const price = Math.max(0, toNumber(v.price));
    const taxPct = Math.min(30, Math.max(0, toNumber(v.taxPct)));
    const current = Math.max(0, toNumber(v.current));
    const monthly = Math.max(0, toNumber(v.monthly));
    const apy = Math.max(0, toNumber(v.apy));
    const targetMonths = Math.min(60, Math.max(1, Math.round(toNumber(v.targetMonths))));
    const apr = Math.max(0, toNumber(v.apr));
    const termMonths = Math.min(84, Math.max(1, Math.round(toNumber(v.termMonths))));
    const income = Math.max(0, toNumber(v.income));
    const capPct = Math.min(30, Math.max(1, toNumber(v.paymentCapPct) || 10));

    const tax = price * (taxPct / 100);
    const allIn = price + tax;
    const target = monthlyNeeded(allIn, targetMonths, current, apy);

    const sim = monthsToTarget({ current, target: allIn, monthly, apy });
    const reached = Number.isFinite(sim.months);

    const payment = loanPayment(price, apr, termMonths / 12);
    const totalFinancedPayments = payment * termMonths;
    const interest = Math.max(0, totalFinancedPayments - price);
    const financedTotal = allIn + interest;
    const extraToFinance = financedTotal - allIn;
    const paymentShare = income > 0 ? (payment / income) * 100 : null;
    const paymentCap = (income * capPct) / 100;
    const affordablePrice = loanPrincipal(paymentCap, apr, termMonths / 12);

    const horizon = Math.min(
      60,
      Math.max(12, targetMonths, reached ? Math.min(60, sim.months) : 12)
    );
    const labels = ["Now"];
    const balances = [current];
    for (let month = 1; month <= horizon; month += 1) {
      labels.push(`Mo ${month}`);
      balances.push(savingsAfter({ current, monthly, apy, months: month }));
    }

    const warnings = [];
    if (!reached) {
      warnings.push(
        monthly === 0
          ? "With no monthly savings and no interest, the balance never reaches the all-in price. Add a monthly amount or plan to finance part of it."
          : "This savings pace does not reach the all-in price within 100 years. Raise the monthly amount or lower the target."
      );
    }
    if (current >= allIn) {
      warnings.push("Your current savings already cover the all-in price, so no financing or waiting is needed.");
    }
    if (paymentShare !== null && paymentShare > capPct) {
      warnings.push(
        `The financed payment would be ${pct(paymentShare, 1)} of your take-home pay, above your ${pct(capPct, 0)} cap. At that cap you could finance about ${money(affordablePrice)} on this rate and term.`
      );
    }
    if (apr >= 20 && interest > 0) {
      warnings.push(
        `At ${pct(apr, 1)} APR, financing adds ${money(interest)} of interest. That is ${pct(price > 0 ? (interest / price) * 100 : 0, 1)} of the purchase price for the convenience of paying later.`
      );
    }
    if (reached && sim.months > targetMonths && monthly > 0) {
      warnings.push(
        `At ${money(monthly)} a month you would need about ${monthsLabel(sim.months)}. To buy in ${targetMonths} months you need ${money(target)} a month.`
      );
    }

    const saveRows = [3, 6, 12, 24].map((months) => [
      `${months} months`,
      money(monthlyNeeded(allIn, months, current, apy)),
    ]);

    const financeRows = [12, 24, 36, 48].map((months) => {
      const monthlyPayment = loanPayment(price, apr, months / 12);
      const termInterest = Math.max(0, monthlyPayment * months - price);
      return [
        `${months} months`,
        money(monthlyPayment),
        money(termInterest),
        money(allIn + termInterest),
      ];
    });

    return {
      hero: current >= allIn
        ? {
            label: "You already have the cash",
            value: money(allIn),
            note: `Your ${money(current)} of savings covers the ${money(allIn)} all-in price, including ${money(tax)} of sales tax.`,
          }
        : {
            label: reached ? "Time to save at your current pace" : "This pace does not get there",
            value: reached ? monthsLabel(sim.months) : "Add savings",
            note: reached
              ? `Around ${dateFromNow(sim.months)} for a ${money(allIn)} all-in price, including ${money(sim.interest)} of interest at ${pct(apy, 2)}.`
              : "No combination of these deposits and this APY reaches the target within 100 years.",
          },
      kpis: [
        {
          label: "All-in price",
          value: money(allIn),
          note: `${money(price)} + ${money(tax)} sales tax`,
        },
        {
          label: `For a ${targetMonths}-month target`,
          value: money(target),
          note: "Needed per month",
        },
        {
          label: "Financed payment",
          value: money(payment),
          note: `${money(price)} at ${pct(apr, 2)} for ${termMonths} months`,
        },
        {
          label: "Cash vs. financed",
          value: money(extraToFinance),
          note: "Extra cost of borrowing",
        },
        {
          label: "Affordable at your cap",
          value: money(affordablePrice),
          note: `${money(paymentCap)} a month, ${pct(capPct, 0)} of take-home`,
        },
      ],
      rows: [
        { label: "Purchase price", value: money(price) },
        { label: `Sales tax (${pct(taxPct, 1)})`, value: money(tax) },
        { label: "All-in price", value: money(allIn) },
        { label: "Current savings", value: money(current) },
        { label: "Monthly savings", value: money(monthly) },
        { label: "Savings APY", value: pct(apy, 2) },
        {
          label: "Time to save",
          value: reached ? monthsLabel(sim.months) : "Never",
        },
        { label: "Interest earned while saving", value: reached ? money(sim.interest) : "—" },
        { label: `Monthly needed for ${targetMonths} months`, value: money(target) },
        { label: "Amount financed", value: money(price) },
        { label: "Financing APR", value: pct(apr, 2) },
        { label: "Monthly payment", value: money(payment) },
        { label: "Total interest", value: money(interest) },
        { label: "Total financed cost", value: money(financedTotal), total: true },
        { label: "Extra cost vs. paying cash", value: money(extraToFinance) },
        {
          label: "Payment share of take-home",
          value: paymentShare === null ? "—" : pct(paymentShare, 1),
        },
        { label: `Payment cap (${pct(capPct, 0)} of take-home)`, value: money(paymentCap) },
        {
          label: "Affordable financed price at that cap",
          value: income > 0 ? money(affordablePrice) : "—",
        },
      ],
      breakdownTitle: "Cash vs. financing",
      warnings,
      charts: [
        {
          type: "line",
          title: "Savings path vs. all-in price",
          subtitle: `Monthly deposits at a ${pct(apy, 2)} APY. Sales tax is included in the target.`,
          labels,
          fmt: "money",
          reference: { value: allIn, label: "All-in price" },
          series: [{ name: "Savings", values: balances, fill: true }],
        },
        {
          type: "bar",
          title: "What each route costs",
          subtitle: "Cash costs the price plus tax. Financing adds the interest over the term.",
          labels: ["Pay cash", "Finance"],
          fmt: "money",
          series: [{ name: "Total cost", values: [allIn, financedTotal] }],
        },
      ],
      tables: [
        {
          title: "Monthly amount to buy sooner",
          columns: ["Target", "Monthly needed"],
          rows: saveRows,
        },
        {
          title: `Financing at ${pct(apr, 2)} APR`,
          columns: ["Term", "Payment", "Total interest", "Total cost"],
          rows: financeRows,
        },
      ],
      notes: [
        "Paying cash avoids interest, but it also delays the purchase and spends savings that may be needed for emergencies. Keep a separate emergency fund before draining savings for a want.",
        "Financing is modeled on the price only; sales tax is assumed to be paid upfront. Dealer, delivery, installation and origination fees are not included and can change the math.",
        "The affordable price uses your payment cap, APR and financing term. It is the amount the cap supports before sales tax; savings you put toward the purchase reduce what you need to finance. A lender may approve more than is comfortable.",
        "The savings path compounds monthly at a fixed APY and adds the deposit at the end of each month. High-yield savings rates are variable and can fall.",
        "A 0% promotional offer can still have fees, a higher cash price, or deferred interest that applies retroactively if the balance is not paid in full by the deadline. Read the terms.",
        "The payment burden compares the financed payment with take-home income, not gross. Housing, food, insurance and other debts still need room in the same paycheck.",
        "The financing table uses the same APR for every term. Real offers often price shorter and longer terms differently, and some charge prepayment penalties.",
        "The purchase may lose value or need accessories, warranties or setup that are not in the price. Those costs belong in the budget too.",
        "This is a planning estimate for a one-off purchase, not a credit offer or advice. Check the actual loan disclosure before signing.",
      ],
      links: [
        {
          label: "Check your emergency fund",
          description: "Make sure a big purchase does not wipe out your cushion.",
          href: "#/emergency-fund",
        },
        {
          label: "Compare savings options",
          description: "A higher APY shortens the time to the target.",
          href: "#/savings-goal",
        },
        {
          label: "See the real loan cost",
          description: "Compare a personal loan payment and total interest.",
          href: "#/personal-loan",
        },
      ],
    };
  },
};
