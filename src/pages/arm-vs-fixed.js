import { loanPayment } from "../lib/finance.js";
import { money, moneyCompact, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function paymentSchedule({
  principal,
  startRate,
  years,
  changes = [],
  totalMonths = null,
}) {
  const months = totalMonths ?? Math.round(years * 12);
  let balance = principal;
  let rate = startRate;
  let payment = loanPayment(balance, rate, years);
  let totalInterest = 0;
  let totalPaid = 0;
  const payments = [payment];
  const balances = [balance];
  const rates = [rate];
  const changeMap = new Map(changes.map((change) => [change.month, change.rate]));

  for (let month = 1; month <= months && balance > 0.005; month += 1) {
    if (changeMap.has(month) && balance > 0) {
      rate = Math.max(0, changeMap.get(month));
      const remainingYears = (months - month + 1) / 12;
      payment = loanPayment(balance, rate, remainingYears);
    }
    const interest = (balance * rate) / 100 / 12;
    const due = Math.min(payment, balance + interest);
    const principalPaid = Math.max(0, due - interest);
    balance = Math.max(0, balance - principalPaid);
    totalInterest += interest;
    totalPaid += due;
    payments.push(payment);
    balances.push(balance);
    rates.push(rate);
  }

  while (payments.length <= months + 1) {
    payments.push(0);
    balances.push(0);
    rates.push(rate);
  }

  return { payment, payments, balances, rates, totalInterest, totalPaid, months };
}

function annualSeries(schedule, years) {
  const values = [schedule.payments[0]];
  for (let year = 1; year <= years; year += 1) {
    values.push(schedule.payments[Math.min(year * 12, schedule.payments.length - 1)] || 0);
  }
  return values;
}

export default {
  id: "arm-vs-fixed",
  navTitle: "ARM vs. fixed",
  title: "Adjustable-Rate vs. Fixed-Rate Mortgage",
  category: "home",
  icon: "home",
  blurb: "What the lower ARM teaser rate really saves — and what happens at reset.",
  lede: "An adjustable-rate mortgage starts cheaper because the lender is only fixing the rate for a few years. The gamble is what happens at the first reset and every adjustment after it. This page compares the full payment path, interest and break-even against a fixed loan.",

  fields: [
    {
      key: "loanAmount",
      label: "Loan amount",
      type: "money",
      value: 400000,
      min: 1000,
      step: 5000,
      group: "The loan",
      slider: { min: 50000, max: 1200000, step: 5000 },
    },
    {
      key: "years",
      label: "Loan term",
      type: "number",
      value: 30,
      min: 5,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "The loan",
    },
    {
      key: "fixedRate",
      label: "Fixed-rate mortgage rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 15,
      step: 0.05,
      group: "Fixed loan",
      slider: { min: 2, max: 12, step: 0.05 },
    },
    {
      key: "introRate",
      label: "ARM introductory rate",
      type: "percent",
      value: 5.5,
      min: 0,
      max: 15,
      step: 0.05,
      group: "ARM",
      slider: { min: 1, max: 12, step: 0.05 },
    },
    {
      key: "introYears",
      label: "Fixed-rate period",
      type: "select",
      value: 5,
      options: [
        { value: 3, label: "3 years" },
        { value: 5, label: "5 years" },
        { value: 7, label: "7 years" },
        { value: 10, label: "10 years" },
      ],
      group: "ARM",
    },
    {
      key: "expectedRate",
      label: "Expected rate after the intro period",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 18,
      step: 0.05,
      hint: "Index plus margin at the first reset. The caps below may limit how fast the ARM gets there.",
      group: "ARM",
      slider: { min: 2, max: 14, step: 0.05 },
    },
    {
      key: "index",
      label: "Current index rate",
      type: "percent",
      value: 4.3,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "For example SOFR or the 1-year Treasury. The fully indexed rate is the index plus the margin.",
      group: "ARM",
    },
    {
      key: "margin",
      label: "Lender margin",
      type: "percent",
      value: 2.25,
      min: 0,
      max: 8,
      step: 0.05,
      group: "ARM",
    },
    {
      key: "capInitial",
      label: "First-reset cap",
      type: "percent",
      value: 2,
      min: 0,
      max: 8,
      step: 0.25,
      hint: "The most the rate can rise at the first adjustment.",
      group: "ARM caps",
    },
    {
      key: "capPeriodic",
      label: "Periodic cap",
      type: "percent",
      value: 2,
      min: 0,
      max: 8,
      step: 0.25,
      hint: "The most the rate can rise at each later adjustment.",
      group: "ARM caps",
    },
    {
      key: "capLifetime",
      label: "Lifetime cap above the intro rate",
      type: "percent",
      value: 5,
      min: 0,
      max: 12,
      step: 0.25,
      group: "ARM caps",
    },
    {
      key: "frequency",
      label: "Adjustment frequency",
      type: "select",
      value: 1,
      options: [
        { value: 1, label: "Every year" },
        { value: 0.5, label: "Every 6 months" },
        { value: 2, label: "Every 2 years" },
      ],
      group: "ARM caps",
    },
  ],

  compute(v) {
    const loan = Math.max(1000, positive(v.loanAmount));
    const years = Math.max(5, Math.min(40, Math.round(Number(v.years) || 30)));
    const fixedRate = Math.max(0, Number(v.fixedRate) || 0);
    const introRate = Math.max(0, Number(v.introRate) || 0);
    const introYears = Math.max(1, Math.min(years, Math.round(Number(v.introYears) || 5)));
    const expectedRate = Math.max(0, Number(v.expectedRate) || 0);
    const index = Math.max(0, Number(v.index) || 0);
    const margin = Math.max(0, Number(v.margin) || 0);
    const capInitial = Math.max(0, Number(v.capInitial) || 0);
    const capPeriodic = Math.max(0, Number(v.capPeriodic) || 0);
    const capLifetime = Math.max(0, Number(v.capLifetime) || 0);
    const frequency = Math.max(0.5, Number(v.frequency) || 1);
    const months = years * 12;
    const introMonths = introYears * 12;
    const fullyIndexed = index + margin;

    const fixed = paymentSchedule({ principal: loan, startRate: fixedRate, years });
    const introPayment = loanPayment(loan, introRate, years);
    const resetRate = Math.max(
      0,
      Math.min(
        Math.max(expectedRate, fullyIndexed),
        introRate + capLifetime,
        introRate + capInitial
      )
    );

    const changes = [];
    let previousRate = introRate;
    let changeMonth = introMonths + 1;
    let isFirst = true;
    while (changeMonth <= months) {
      const target = Math.max(expectedRate, fullyIndexed);
      const rate = Math.max(
        0,
        Math.min(
          target,
          previousRate + (isFirst ? capInitial : capPeriodic),
          introRate + capLifetime
        )
      );
      changes.push({ month: changeMonth, rate });
      previousRate = rate;
      isFirst = false;
      changeMonth += Math.round(frequency * 12);
    }

    const arm = paymentSchedule({
      principal: loan,
      startRate: introRate,
      years,
      changes,
    });
    const resetPayment = arm.payments[introMonths + 1] || introPayment;
    const maxRate = Math.max(introRate, ...changes.map((change) => change.rate));
    const maxPayment = Math.max(introPayment, ...arm.payments);

    const balanceAtReset = arm.balances[Math.min(introMonths, arm.balances.length - 1)] || loan;
    const remainingYears = Math.max(1, years - introYears);
    const firstResetCapRate = Math.min(introRate + capInitial, introRate + capLifetime);
    const lifetimeCapRate = introRate + capLifetime;
    const firstResetCapPayment =
      introYears >= years
        ? introPayment
        : loanPayment(balanceAtReset, firstResetCapRate, remainingYears);
    const worstCasePayment =
      introYears >= years
        ? introPayment
        : loanPayment(balanceAtReset, lifetimeCapRate, remainingYears);

    let breakEvenMonth = null;
    let fixedCumulative = 0;
    let armCumulative = 0;
    for (let month = 1; month <= months; month += 1) {
      fixedCumulative += fixed.payments[month] || 0;
      armCumulative += arm.payments[month] || 0;
      if (breakEvenMonth === null && armCumulative > fixedCumulative + 0.01) {
        breakEvenMonth = month;
      }
    }
    const armInterestDelta = arm.totalInterest - fixed.totalInterest;

    const labels = [];
    for (let year = 0; year <= years; year += 1) labels.push(year === 0 ? "Now" : `Yr ${year}`);
    const fixedCurve = annualSeries(fixed, years);
    const armCurve = annualSeries(arm, years);

    const balanceAtIntro = fixed.balances[introMonths] || 0;
    const tableYears = [1, introYears, introYears + 1, 10, 15, 20, 25, years]
      .filter((year, index, list) => year >= 1 && year <= years && list.indexOf(year) === index)
      .sort((a, b) => a - b);

    const tableRows = tableYears.map((year) => [
      `Year ${year}`,
      pct(fixed.rates[Math.min(year * 12, fixed.rates.length - 1)] || fixedRate, 2),
      money(fixed.payments[Math.min(year * 12, fixed.payments.length - 1)] || 0),
      pct(arm.rates[Math.min(year * 12, arm.rates.length - 1)] || introRate, 2),
      money(arm.payments[Math.min(year * 12, arm.payments.length - 1)] || 0),
      money(fixed.balances[Math.min(year * 12, fixed.balances.length - 1)] || 0),
    ]);

    const warnings = [];
    if (armInterestDelta > 0) {
      warnings.push(
        `Under this rate path the ARM pays ${money(armInterestDelta)} more interest overall than the fixed loan. The lower teaser rate is outweighed by the resets.`
      );
    }
    if (resetPayment > introPayment * 1.2) {
      warnings.push(
        `The payment jumps ${pct(((resetPayment - introPayment) / Math.max(1, introPayment)) * 100, 1)} at the first reset, from ${money(
          introPayment
        )} to ${money(resetPayment)}. Make sure the budget survives that.`
      );
    }
    if (worstCasePayment > maxPayment * 1.05) {
      warnings.push(
        `The modeled rate path peaks at ${money(
          maxPayment
        )} a month, but the contract allows about ${money(
          worstCasePayment
        )} at the ${pct(lifetimeCapRate, 2)} lifetime cap. Budget for the cap, not the model.`
      );
    }
    if (expectedRate < index + margin) {
      warnings.push(
        `The expected rate is below the fully indexed rate of ${pct(fullyIndexed, 2)}. The ARM may reset higher than the rate entered here unless the index falls.`
      );
    }
    if (introYears >= years) {
      warnings.push("The fixed-rate period covers the whole term, so this is effectively a fixed loan.");
    }
    if (fullyIndexed > introRate + capLifetime) {
      warnings.push(
        `The fully indexed rate (${pct(fullyIndexed, 2)}) is above the lifetime ceiling (${pct(
          introRate + capLifetime,
          2
        )}), so the caps are doing real work in this projection.`
      );
    }

    return {
      hero: {
        label: breakEvenMonth
          ? "ARM starts cheaper, then falls behind"
          : "ARM stays ahead under these assumptions",
        value: breakEvenMonth ? `Month ${breakEvenMonth}` : money(Math.abs(armInterestDelta)),
        note: breakEvenMonth
          ? `Cumulative ARM payments pass the fixed loan in year ${(breakEvenMonth / 12).toFixed(
              1
            )}. ${armInterestDelta >= 0 ? `The ARM pays ${money(armInterestDelta)} more interest overall.` : `The ARM still saves ${money(Math.abs(armInterestDelta))} in interest.`}`
          : `The ARM pays ${money(Math.abs(armInterestDelta))} less interest and never catches the fixed loan on cumulative payments.`,
      },
      kpis: [
        {
          label: "Fixed payment",
          value: money(fixed.payment),
          note: `${pct(fixedRate, 2)} for ${years} years`,
        },
        {
          label: "ARM payment now",
          value: money(introPayment),
          note: `${pct(introRate, 2)} for ${introYears} years`,
        },
        {
          label: "ARM payment after reset",
          value: money(resetPayment),
          note: `${pct(resetRate, 2)} at first reset`,
        },
        {
          label: "Worst-case ARM payment",
          value: money(worstCasePayment),
          note: `At the ${pct(lifetimeCapRate, 2)} lifetime cap after the fixed period`,
        },
      ],
      rows: [
        { label: "Loan amount", value: money(loan) },
        { label: "Fully indexed rate (index + margin)", value: pct(fullyIndexed, 2) },
        { label: "Fixed monthly payment", value: money(fixed.payment) },
        { label: "ARM introductory payment", value: money(introPayment) },
        { label: "Monthly savings during the intro period", value: money(fixed.payment - introPayment) },
        {
          label: "ARM rate at first reset",
          value: pct(resetRate, 2),
        },
        { label: "ARM payment after first reset", value: money(resetPayment) },
        { label: "Payment increase at reset", value: pct(introPayment > 0 ? ((resetPayment - introPayment) / introPayment) * 100 : 0, 1) },
        { label: "Highest modeled ARM rate", value: pct(maxRate, 2) },
        { label: "Highest modeled ARM payment", value: money(maxPayment) },
        { label: "First-reset cap rate", value: pct(firstResetCapRate, 2) },
        { label: "Payment at the first-reset cap", value: money(firstResetCapPayment) },
        { label: "Lifetime cap rate", value: pct(lifetimeCapRate, 2) },
        { label: "Worst-case payment at the lifetime cap", value: money(worstCasePayment) },
        { label: "Fixed total interest", value: money(fixed.totalInterest) },
        { label: "ARM total interest", value: money(arm.totalInterest) },
        {
          label: armInterestDelta >= 0 ? "ARM extra interest" : "ARM interest saved",
          value: money(Math.abs(armInterestDelta)),
          total: true,
        },
        {
          label: "Balance at first reset (fixed)",
          value: money(balanceAtIntro),
        },
        {
          label: "Break-even on cumulative payments",
          value: breakEvenMonth ? `Year ${(breakEvenMonth / 12).toFixed(1)}` : "Never",
        },
      ],
      breakdownTitle: "Payment path and interest",
      warnings,
      charts: [
        {
          type: "line",
          title: "Monthly payment over the life of the loan",
          subtitle: "The ARM resets toward the expected rate, subject to the caps; the fixed payment never changes.",
          labels,
          fmt: "money",
          series: [
            { name: "Fixed", values: fixedCurve, color: "var(--chart-2)" },
            { name: "ARM", values: armCurve, fill: true },
          ],
        },
      ],
      table: {
        title: "Rate and payment at key points",
        columns: ["Point", "Fixed rate", "Fixed payment", "ARM rate", "ARM payment", "Fixed balance"],
        rows: tableRows,
      },
      notes: [
        "The ARM rate is modeled from the expected rate and the caps, not from a forecast of the index. The first reset uses the smaller of the expected rate, the initial cap and the lifetime ceiling; later resets use the periodic cap. Real ARMs reset from the index plus margin, so a falling index can lower the rate.",
        "The payment is recalculated at each reset to amortize the remaining balance over the remaining term. A cap that keeps the rate below the fully indexed rate does not forgive the difference; the rate can keep climbing at later resets until it reaches the ceiling.",
        "Qualification for an ARM usually uses the fully indexed rate, not the teaser rate. A borrower who can only afford the introductory payment may not qualify, and may struggle if the rate resets.",
        "Fixed-rate loans can be refinanced, and ARMs often have a conversion option or a prepayment window. Those choices have their own costs and are not modeled here.",
        "Taxes, insurance, HOA dues, points and closing costs are excluded. The comparison is principal and interest only, on the same loan amount and term.",
        "A 3/1, 5/1 or 7/1 ARM means fixed for 3, 5 or 7 years and adjusting every 1 year afterward. This page lets you choose the fixed period and adjustment frequency separately.",
      ],
      links: [
        {
          label: "Mortgage payment",
          description: "Add taxes, insurance and HOA to the principal-and-interest payment.",
          href: "#/mortgage",
        },
        {
          label: "Mortgage refinance",
          description: "Compare a refi with keeping the current loan.",
          href: "#/mortgage-refinance",
        },
        {
          label: "Home affordability",
          description: "Check the payment against income and other debts.",
          href: "#/home-affordability",
        },
      ],
    };
  },
};
