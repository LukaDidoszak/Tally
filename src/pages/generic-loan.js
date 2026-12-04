import { loanPayment } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/**
 * Monthly amortization that can start with an interest-only period and can
 * apply an extra principal payment every month. After the interest-only
 * period the remaining balance is re-amortized over the rest of the term.
 */
function buildSchedule({ principal, annualRate, months, extra = 0, ioMonths = 0 }) {
  const amount = Math.max(0, principal);
  const term = Math.max(0, Math.round(months));
  const rate = Math.max(0, annualRate) / 100 / 12;
  const extraSafe = Math.max(0, extra);
  const io = Math.min(Math.max(0, Math.round(ioMonths)), Math.max(0, term - 1));

  if (amount <= 0 || term <= 0) {
    return {
      payment: 0,
      ioPayment: 0,
      months: 0,
      interest: 0,
      totalPaid: 0,
      schedule: [],
      ioMonths: io,
    };
  }

  const ioPayment = io > 0 ? amount * rate : 0;
  let payment = io > 0 ? ioPayment : loanPayment(amount, annualRate, term / 12);
  let balance = amount;
  let month = 0;
  let interest = 0;
  let totalPaid = 0;
  const schedule = [];

  while (balance > 0.005 && month < term + 1 && month < 1200) {
    month += 1;
    const charge = balance * rate;
    let due;

    if (month <= io) {
      due = Math.min(charge + extraSafe, balance + charge);
      balance = Math.max(0, balance + charge - due);
    } else {
      if (month === io + 1) {
        const remaining = Math.max(1, term - io);
        balance = Math.max(0, balance);
        payment = loanPayment(balance, annualRate, remaining / 12);
      }
      due = Math.min(payment + extraSafe, balance + charge);
      balance = Math.max(0, balance + charge - due);
    }

    interest += charge;
    totalPaid += due;
    schedule.push({
      month,
      payment: due,
      interest: charge,
      principal: due - charge,
      balance,
      cumInterest: interest,
    });
  }

  return {
    payment,
    ioPayment,
    months: schedule.length,
    interest,
    totalPaid,
    schedule,
    ioMonths: io,
  };
}

function groupYearly(schedule) {
  const yearly = [];
  for (let index = 0; index < schedule.length; index += 12) {
    const chunk = schedule.slice(index, index + 12);
    yearly.push({
      year: Math.floor(index / 12) + 1,
      principal: chunk.reduce((sum, row) => sum + row.principal, 0),
      interest: chunk.reduce((sum, row) => sum + row.interest, 0),
      payment: chunk.reduce((sum, row) => sum + row.payment, 0),
      balance: chunk[chunk.length - 1].balance,
    });
  }
  return yearly;
}

/**
 * A simplified accelerated-biweekly schedule: 26 payments a year of half the
 * monthly payment, with interest charged at 1/24 of the annual rate every two
 * weeks. It is a comparison model, not a lender's payment calendar.
 */
function simulateBiweekly(principal, annualRate, monthlyPayment) {
  const amount = Math.max(0, principal);
  const rate = Math.max(0, annualRate) / 100 / 24;
  const payment = Math.max(0, monthlyPayment) / 2;
  let balance = amount;
  let interest = 0;
  let periods = 0;
  const path = [balance];

  if (amount <= 0) {
    return { periods: 0, months: 0, interest: 0, path, stuck: false };
  }

  while (balance > 0.005 && periods < 2400) {
    const charge = balance * rate;
    if (payment <= charge + 0.005) {
      return { periods: Infinity, months: Infinity, interest: Infinity, path, stuck: true };
    }
    periods += 1;
    balance = Math.max(0, balance + charge - Math.min(payment, balance + charge));
    interest += charge;
    path.push(balance);
  }

  return {
    periods,
    months: (periods * 12) / 26,
    interest,
    path,
    stuck: balance > 0.005,
  };
}

export default {
  id: "generic-loan",
  navTitle: "Any loan",
  title: "Generic Loan Calculator",
  category: "saving",
  icon: "debt",
  blurb: "Payment, amortization, biweekly, interest-only and balloon loans.",
  lede: "Auto, personal, student and mortgage pages each cover a specific case. This is the any-loan page: enter an amount, a fixed rate and a term to see the payment and the full amortization, then test extra principal, biweekly payments, an interest-only start or a balloon.",

  fields: [
    {
      key: "amount",
      label: "Loan amount",
      type: "money",
      value: 25000,
      min: 0,
      step: 500,
      group: "The loan",
      slider: { min: 1000, max: 100000, step: 500 },
    },
    {
      key: "rate",
      label: "Interest rate (APR)",
      type: "percent",
      value: 8,
      min: 0,
      max: 40,
      step: 0.05,
      group: "The loan",
      slider: { min: 0, max: 20, step: 0.05 },
    },
    {
      key: "years",
      label: "Term",
      type: "number",
      value: 5,
      min: 0.5,
      max: 30,
      step: 0.5,
      suffix: "yrs",
      group: "The loan",
      slider: { min: 1, max: 30, step: 1 },
    },
    {
      key: "extra",
      label: "Extra principal each month",
      type: "money",
      value: 0,
      min: 0,
      step: 25,
      hint: "Paid on top of the required payment and applied to principal.",
      group: "Payments",
      slider: { min: 0, max: 500, step: 25 },
    },
    {
      key: "biweekly",
      label: "Compare biweekly payments",
      type: "toggle",
      value: false,
      hint: "Half the monthly payment every two weeks, 26 times a year.",
      group: "Payments",
    },
    {
      key: "interestOnlyMonths",
      label: "Interest-only period",
      type: "number",
      value: 0,
      min: 0,
      max: 120,
      step: 1,
      suffix: "mo",
      hint: "Payments cover interest only; the balance is recast afterward.",
      group: "Advanced",
    },
    {
      key: "balloonYears",
      label: "Balloon due after",
      type: "number",
      value: 0,
      min: 0,
      max: 30,
      step: 1,
      suffix: "yrs",
      hint: "0 means no balloon. The payment is still based on the full term.",
      group: "Advanced",
    },
  ],

  compute(v) {
    const amount = Math.max(0, toNumber(v.amount));
    const rate = Math.max(0, toNumber(v.rate));
    const years = Math.max(0.5, toNumber(v.years));
    const termMonths = Math.max(1, Math.round(years * 12));
    const extra = Math.max(0, toNumber(v.extra));
    const ioRequested = Math.max(0, Math.round(toNumber(v.interestOnlyMonths)));
    const ioMonths = Math.min(ioRequested, termMonths - 1);
    const balloonYears = Math.max(0, toNumber(v.balloonYears));
    const balloonMonth =
      balloonYears > 0 && balloonYears < years ? Math.max(1, Math.round(balloonYears * 12)) : 0;

    const full = buildSchedule({
      principal: amount,
      annualRate: rate,
      months: termMonths,
      extra,
      ioMonths,
    });

    const display =
      balloonMonth > 0 && balloonMonth < full.schedule.length
        ? full.schedule.slice(0, balloonMonth)
        : full.schedule;

    const balloonBalance =
      balloonMonth > 0 && display.length === balloonMonth && display.length < full.schedule.length
        ? display[display.length - 1].balance
        : 0;

    const interestPaid = display.reduce((sum, row) => sum + row.interest, 0);
    const totalPaid = display.reduce((sum, row) => sum + row.payment, 0);
    const payoffMonths = display.length;

    const baseline = buildSchedule({
      principal: amount,
      annualRate: rate,
      months: termMonths,
      extra: 0,
      ioMonths,
    });
    const extraInterestSaved = Math.max(0, baseline.interest - full.interest);

    const plain = buildSchedule({
      principal: amount,
      annualRate: rate,
      months: termMonths,
    });
    const biweekly = simulateBiweekly(amount, rate, plain.payment);
    const biweeklySaved = plain.interest - biweekly.interest;

    const currentPayment = ioMonths > 0 ? full.ioPayment : full.payment;
    const yearly = groupYearly(display);

    const horizonYears = Math.min(
      40,
      Math.max(
        1,
        Math.ceil(Math.max(display.length, Number.isFinite(biweekly.months) ? biweekly.months : 0) / 12)
      )
    );
    const labels = ["Now", ...Array.from({ length: horizonYears }, (_, index) => `Yr ${index + 1}`)];
    const finalBalance = display.length > 0 ? display[display.length - 1].balance : 0;
    const monthlyAt = (year) => {
      const index = year * 12 - 1;
      if (index < display.length) return display[index].balance;
      return balloonBalance > 0 ? finalBalance : 0;
    };
    const biweeklyAt = (year) => {
      const index = year * 26;
      if (index < biweekly.path.length) return biweekly.path[index];
      return biweekly.stuck ? biweekly.path[biweekly.path.length - 1] : 0;
    };
    const balanceSeries = [amount, ...Array.from({ length: horizonYears }, (_, index) => monthlyAt(index + 1))];
    const biweeklySeries = [amount, ...Array.from({ length: horizonYears }, (_, index) => biweeklyAt(index + 1))];

    const rows = [
      { label: "Loan amount", value: money(amount) },
      { label: "Interest rate", value: pct(rate, 2) },
      { label: "Term", value: `${years} ${years === 1 ? "year" : "years"}` },
      {
        label: ioMonths > 0 ? "Interest-only payment" : "Monthly payment",
        value: money(currentPayment),
      },
      ...(ioMonths > 0
        ? [{ label: "Payment after interest-only", value: money(full.payment) }]
        : []),
      ...(extra > 0 ? [{ label: "Extra principal", value: money(extra) }] : []),
      {
        label: balloonBalance > 0 ? "Interest through balloon" : "Total interest",
        value: money(interestPaid),
      },
      {
        label: balloonBalance > 0 ? "Payments before balloon" : "Total paid",
        value: money(totalPaid),
      },
      ...(balloonBalance > 0
        ? [{ label: "Balloon balance", value: money(balloonBalance), total: true }]
        : []),
      { label: "Payoff time", value: monthsLabel(payoffMonths) },
      { label: "Biweekly payment", value: money(plain.payment / 2) },
      { label: "Biweekly payoff", value: monthsLabel(biweekly.months) },
      { label: "Interest saved with biweekly", value: money(biweeklySaved) },
      ...(extra > 0
        ? [{ label: "Interest saved with extra", value: money(extraInterestSaved) }]
        : []),
    ];

    const kpis = [
      { label: "Monthly payment", value: money(currentPayment) },
      {
        label: balloonBalance > 0 ? "Interest through balloon" : "Total interest",
        value: money(interestPaid),
      },
      { label: "Payoff time", value: monthsLabel(payoffMonths) },
      balloonBalance > 0
        ? { label: "Balloon due", value: money(balloonBalance), note: `After ${monthsLabel(payoffMonths)}` }
        : v.biweekly
          ? {
              label: "Biweekly savings",
              value: money(biweeklySaved),
              note: `${monthsLabel(Math.max(0, payoffMonths - biweekly.months))} sooner`,
            }
          : extra > 0
            ? { label: "Interest saved", value: money(extraInterestSaved), note: "From extra principal" }
            : { label: "Biweekly payoff", value: monthsLabel(biweekly.months) },
    ];

    let heroNote;
    if (amount <= 0) {
      heroNote = "Enter a loan amount to see the payment and amortization.";
    } else {
      const parts = [];
      if (ioMonths > 0) {
        parts.push(
          `Interest-only for ${monthsLabel(ioMonths)}, then ${money(full.payment)} a month for the rest of the term.`
        );
      }
      if (balloonBalance > 0) {
        parts.push(
          `${money(balloonBalance)} is due as a balloon after ${monthsLabel(payoffMonths)}; the payment assumes the full term.`
        );
      }
      if (v.biweekly && Number.isFinite(biweekly.months)) {
        parts.push(
          `Paying half every two weeks clears it in ${monthsLabel(biweekly.months)} and saves ${money(biweeklySaved)} of interest.`
        );
      }
      if (parts.length === 0) {
        parts.push(
          `${money(amount)} over ${monthsLabel(termMonths)} at ${pct(rate, 2)} APR, paid monthly.`
        );
      }
      if (extra > 0) {
        parts.push(`${money(extra)} extra toward principal each month.`);
      }
      heroNote = parts.join(" ");
    }

    const warnings = [];
    if (amount <= 0) {
      warnings.push("Enter a loan amount above $0 to calculate a payment.");
    }
    if (ioRequested >= termMonths && amount > 0) {
      warnings.push(
        "The interest-only period covers the entire term, so the loan never amortizes. The balance would be due at the end; the schedule here uses one month of amortization to keep the math finite."
      );
    }
    if (balloonBalance > 0) {
      warnings.push(
        `A ${money(balloonBalance)} balloon is due after ${monthsLabel(payoffMonths)}. You will need to pay it, refinance or sell. The monthly payment is not a full payoff.`
      );
    }
    if (balloonYears >= years && balloonYears > 0) {
      warnings.push("The balloon date is at or after the scheduled payoff, so there is no balloon balance.");
    }
    if (extra > 0 && extra > currentPayment * 2) {
      warnings.push(
        "The extra payment is more than twice the required payment. Check that the lender applies it to principal and not to future scheduled payments."
      );
    }
    if (rate >= 20) {
      warnings.push(
        `A ${pct(rate, 1)} rate is expensive. Compare the total cost with a credit union, a balance transfer or a smaller loan.`
      );
    }

    return {
      hero: {
        label: ioMonths > 0 ? "Interest-only monthly payment" : "Estimated monthly payment",
        value: money(amount <= 0 ? 0 : currentPayment),
        note: heroNote,
      },
      kpis,
      rows,
      breakdownTitle: "The loan",
      warnings,
      charts:
        amount > 0
          ? [
              {
                type: "line",
                title:
                  balloonBalance > 0 ? "Balance through the balloon" : "Monthly vs. biweekly balance",
                subtitle:
                  balloonBalance > 0
                    ? "Payments through the balloon date. The remaining balance is still due; the biweekly comparison is hidden because it assumes no balloon."
                    : v.biweekly
                      ? "Half the monthly payment every two weeks pays the balance down faster."
                      : "The dashed line shows the same loan paid in 26 half-payments a year.",
                labels,
                fmt: "money",
                series: [
                  { name: "Monthly", values: balanceSeries, fill: true },
                  ...(balloonBalance > 0
                    ? []
                    : [
                        {
                          name: "Biweekly",
                          values: biweeklySeries,
                          color: "var(--chart-2)",
                          dash: true,
                        },
                      ]),
                ],
              },
              {
                type: "stacked",
                title: "Principal vs. interest by year",
                subtitle: balloonBalance > 0 ? "Payments through the balloon date only." : "How each year's payments split.",
                labels: yearly.map((row) => `Yr ${row.year}`),
                fmt: "money",
                series: [
                  { name: "Principal", values: yearly.map((row) => row.principal) },
                  {
                    name: "Interest",
                    values: yearly.map((row) => row.interest),
                    color: "var(--chart-2)",
                  },
                ],
              },
            ]
          : [],
      table:
        yearly.length > 0
          ? {
              title: balloonBalance > 0 ? "Amortization through the balloon" : "Yearly amortization",
              columns: ["Year", "Payment", "Principal", "Interest", "Balance"],
              rows: yearly.map((row) => [
                `Year ${row.year}`,
                money(row.payment),
                money(row.principal),
                money(row.interest),
                money(row.balance),
              ]),
            }
          : null,
      links: [
        {
          label: "Compare loan offers side by side",
          description: "Put two loans with different rates, fees and terms next to each other.",
          href: "#/loan-comparison",
        },
        {
          label: "See the payment against your income",
          description: "Check the debt-to-income ratio a lender will look at.",
          href: "#/dti",
        },
      ],
      notes: [
        "The rate is fixed and interest is charged monthly on the remaining balance. The payment is calculated for the term you enter.",
        "Extra principal is applied after each month's interest. That shortens the term and reduces total interest; it does not lower the required payment.",
        "During an interest-only period the required payment covers interest only, so the balance does not fall on its own. Any extra principal still reduces the balance immediately. When the period ends, the payment is recalculated over the remaining term, so it can jump substantially.",
        "A balloon loan keeps the payment based on a longer term but requires the remaining balance in a lump sum earlier. If you cannot pay or refinance at that point, the lender may force a sale.",
        "The biweekly comparison assumes 26 half-payments a year and interest at 1/24 of the annual rate every two weeks, applied to the base loan before any interest-only period, extra principal or balloon. Lender payment calendars and interest accrual methods vary, so treat it as an estimate.",
        "Fees, origination charges, prepayment penalties, taxes and insurance are not included. A loan's APR can be higher than its quoted interest rate once fees are counted.",
        "This is a planning estimate for a fixed-rate loan, not a loan offer or a payoff quote. Ask the lender for an amortization schedule before signing.",
      ],
    };
  },
};
