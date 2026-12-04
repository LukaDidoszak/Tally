/**
 * Core financial math shared by every calculator.
 * All rates are passed in percent units (6.5 means 6.5%), not decimals.
 */

import { data as SS_2026 } from "../data/benefits/social-security-2026.js";
import { IRS_2026 } from "../data/limits/irs-2026.js";
import { RMD_DIVISORS } from "../data/limits/rmd-2022.js";
import {
  BRACKETS,
  LTCG_2026,
  NIIT_2026,
  STD_DEDUCTION,
} from "../data/tax/federal-2026.js";

export { BRACKETS, IRS_2026, LTCG_2026, NIIT_2026, STD_DEDUCTION };

/**
 * Number of paychecks left in the year, counting from the later of the start
 * date and today. Dates are local Date objects; the end date is inclusive.
 */
export function remainingPayPeriods(startDate, today, yearEnd, frequency) {
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) return 0;
  if (!(yearEnd instanceof Date) || Number.isNaN(yearEnd.getTime())) return 0;
  if (startDate > yearEnd) return 0;
  if (today instanceof Date && !Number.isNaN(today.getTime()) && today > yearEnd) return 0;
  const from =
    today instanceof Date && !Number.isNaN(today.getTime()) && startDate < today
      ? today
      : startDate;
  const days = (yearEnd - from) / (1000 * 60 * 60 * 24);
  const months = Math.min(12, Math.max(0, (days + 1) / 30.4375));
  if (months <= 0) return 0;
  return Math.max(1, Math.round(((Number(frequency) || 26) * months) / 12));
}

/** Remaining balance after a given number of on-time payments. */
export function balanceAt(principal, apr, termMonths, month) {
  if (month >= termMonths) return 0;
  const i = apr / 100 / 12;
  const payment = loanPayment(principal, apr, termMonths / 12);
  if (i === 0) return Math.max(0, principal - payment * month);
  return Math.max(
    0,
    principal * Math.pow(1 + i, month) - payment * ((Math.pow(1 + i, month) - 1) / i)
  );
}

export const TAX_YEAR = 2026;

/** 2026 FICA rates and thresholds for the employee share. */
export const FICA_2026 = {
  socialSecurityRate: 0.062,
  socialSecurityWageBase: SS_2026.wageBase,
  medicareRate: 0.0145,
  additionalMedicareRate: 0.009,
  additionalMedicareThreshold: { single: 200000, married: 250000, hoh: 200000, mfs: 125000 },
};

/**
 * Employee FICA: Social Security up to the wage base, Medicare on all wages,
 * and the additional Medicare tax above the filing-status threshold.
 */
export function ficaTax(gross, status = "single") {
  const income = Math.max(0, Number(gross) || 0);
  const threshold = FICA_2026.additionalMedicareThreshold[status] ?? 200000;
  const socialSecurity = Math.min(income, FICA_2026.socialSecurityWageBase) * FICA_2026.socialSecurityRate;
  const medicare = income * FICA_2026.medicareRate;
  const additional = Math.max(0, income - threshold) * FICA_2026.additionalMedicareRate;
  return {
    socialSecurity,
    medicare,
    additional,
    total: socialSecurity + medicare + additional,
  };
}

export const FILING_STATUS = {
  single: "Single",
  married: "Married filing jointly",
  hoh: "Head of household",
  mfs: "Married filing separately",
};

/**
 * Progressive federal income tax for 2026.
 * Returns the tax, marginal and effective rates, and a per-bracket breakdown.
 */
export function federalTax(taxableIncome, status = "single") {
  const brackets = BRACKETS[status] || BRACKETS.single;
  const income = Math.max(0, Number(taxableIncome) || 0);
  let lower = 0;
  let tax = 0;
  let marginal = 0;
  const rows = [];

  for (const [upper, rate] of brackets) {
    if (income > lower) {
      const amount = Math.min(income, upper) - lower;
      const bracketTax = amount * rate;
      tax += bracketTax;
      marginal = rate;
      rows.push({
        rate,
        from: lower,
        to: Math.min(income, upper),
        amount,
        tax: bracketTax,
      });
    }
    lower = upper;
    if (income <= upper) break;
  }

  return {
    tax,
    marginal,
    effective: income > 0 ? tax / income : 0,
    taxableIncome: income,
    rows,
  };
}

/** RMDs start at 73 for 1951–1959 births and 75 from 1960 on. */
export function rmdStartAge(birthYear) {
  const year = Math.trunc(Number(birthYear) || 0);
  if (year && year < 1951) return 72;
  if (year >= 1960) return 75;
  return 73;
}

/** Uniform Lifetime Table distribution period for an age; 0 means no RMD yet. */
export function rmdDivisor(age) {
  const index = Math.round(Number(age) || 0) - 72;
  if (!Number.isFinite(index) || index < 0) return 0;
  if (index >= RMD_DIVISORS.length) return 2.0;
  return RMD_DIVISORS[index];
}

/** RMD for a prior year-end balance and the owner's age that year. */
export function requiredMinimumDistribution(balance, age) {
  const divisor = rmdDivisor(age);
  if (divisor <= 0) return 0;
  return Math.max(0, Number(balance) || 0) / divisor;
}

/** Front-end and back-end debt-to-income ratios (decimals). */
export function debtToIncome({ monthlyIncome, housing, debts = 0 }) {
  const income = Math.max(0, Number(monthlyIncome) || 0);
  const housingPayment = Math.max(0, Number(housing) || 0);
  const other = Math.max(0, Number(debts) || 0);
  return {
    housing: income > 0 ? housingPayment / income : 0,
    total: income > 0 ? (housingPayment + other) / income : 0,
    monthlyIncome: income,
    housingPayment,
    other,
  };
}

/**
 * Lease quote using the standard depreciation + rent charge method.
 * APR is converted to a money factor by dividing by 2400.
 */
export function leaseQuote({ msrp, capCost, residualPct, apr, termMonths }) {
  const term = Math.max(1, Math.round(Number(termMonths) || 1));
  const residual = Math.max(0, Number(msrp) || 0) * (Math.max(0, Number(residualPct) || 0) / 100);
  const cost = Math.max(0, Number(capCost) || 0);
  const depreciation = Math.max(0, cost - residual) / term;
  const moneyFactor = Math.max(0, Number(apr) || 0) / 2400;
  const rent = (cost + residual) * moneyFactor;
  return { residual, depreciation, rent, moneyFactor, monthly: depreciation + rent, term };
}

/** Annual percentage rate for a payday-style fee per $100 borrowed. */
export function paydayApr(feePer100, days) {
  const fee = Math.max(0, Number(feePer100) || 0);
  const term = Math.max(1, Number(days) || 1);
  return (fee / 100) * (365 / term) * 100;
}

/**
 * Pay a balance down with a fixed payment, optionally through a promotional
 * rate period and then a post-promotional rate.
 */
export function payoffSchedule({
  balance,
  apr,
  payment,
  promoApr = 0,
  promoMonths = 0,
  postApr = null,
}) {
  const start = Math.max(0, Number(balance) || 0);
  const pay = Math.max(0, Number(payment) || 0);
  const schedule = [];
  const path = [start];

  if (start <= 0) {
    return { months: 0, interest: 0, path, schedule, stuck: false };
  }

  let current = start;
  let months = 0;
  let interest = 0;

  while (current > 0.005 && months < 1200) {
    const annual = months < promoMonths ? promoApr : postApr ?? apr;
    const monthlyRate = Math.max(0, annual) / 100 / 12;
    const charge = current * monthlyRate;
    const due = Math.min(pay, current + charge);

    if (due <= charge + 0.005) {
      return { months: Infinity, interest: Infinity, path, schedule, stuck: true };
    }

    current = current + charge - due;
    interest += charge;
    months += 1;
    path.push(Math.max(0, current));
    schedule.push({ month: months, interest: charge, payment: due, balance: current, rate: annual });
  }

  return {
    months: current > 0.005 ? Infinity : months,
    interest,
    path,
    schedule,
    stuck: current > 0.005,
  };
}

/** Fixed monthly payment for a fully amortizing loan. */
export function loanPayment(principal, annualRatePct, years) {
  const p = Math.max(0, Number(principal) || 0);
  const n = Math.max(1, Math.round((Number(years) || 0) * 12));
  const i = (Number(annualRatePct) || 0) / 100 / 12;
  if (p === 0) return 0;
  if (i === 0) return p / n;
  return (p * i) / (1 - Math.pow(1 + i, -n));
}

/** Principal supported by a fixed monthly payment at a fixed rate and term. */
export function loanPrincipal(payment, annualRatePct, years) {
  const m = Math.max(0, Number(payment) || 0);
  const n = Math.max(1, Math.round((Number(years) || 0) * 12));
  const i = (Number(annualRatePct) || 0) / 100 / 12;
  if (m === 0) return 0;
  if (i === 0) return m * n;
  return (m * (1 - Math.pow(1 + i, -n))) / i;
}

/**
 * Full amortization schedule with optional extra principal each month.
 * Yearly rows group the schedule into 12-month chunks.
 */
export function amortize({ principal, annualRate, years, extra = 0 }) {
  const p = Math.max(0, Number(principal) || 0);
  const yearsSafe = Math.max(0, Number(years) || 0);
  const termMonths = Math.max(0, Math.round(yearsSafe * 12));
  const rate = Math.max(0, Number(annualRate) || 0);
  const i = rate / 100 / 12;
  const extraSafe = Math.max(0, Number(extra) || 0);
  const payment = loanPayment(p, rate, yearsSafe);

  if (p === 0 || termMonths === 0) {
    return {
      payment: 0,
      monthlyOutlay: 0,
      months: 0,
      totalInterest: 0,
      totalPaid: 0,
      schedule: [],
      yearly: [],
    };
  }

  const schedule = [];
  let balance = p;
  let totalInterest = 0;
  let totalPaid = 0;
  let month = 0;
  const maxMonths = Math.max(termMonths + 1, 1200);

  while (balance > 0.005 && month < maxMonths) {
    month += 1;
    const interest = balance * i;
    let due = payment + extraSafe;
    if (due > balance + interest) due = balance + interest;
    const principalPaid = due - interest;
    balance = Math.max(0, balance - principalPaid);
    totalInterest += interest;
    totalPaid += due;
    schedule.push({
      month,
      payment: due,
      interest,
      principal: principalPaid,
      balance,
      cumInterest: totalInterest,
      cumPrincipal: p - balance,
    });
  }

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

  return {
    payment,
    monthlyOutlay: payment + extraSafe,
    months: schedule.length,
    totalInterest,
    totalPaid,
    schedule,
    yearly,
  };
}

/**
 * Compound growth with monthly contributions made at the end of each month.
 * Contributions rise once a year when annualIncrease is set.
 */
export function grow({ initial = 0, monthly = 0, annualReturn = 0, years = 0, annualIncrease = 0 }) {
  const start = Math.max(0, Number(initial) || 0);
  const contribution = Math.max(0, Number(monthly) || 0);
  const months = Math.max(0, Math.round((Number(years) || 0) * 12));
  const r = (Number(annualReturn) || 0) / 100 / 12;
  const increase = Number(annualIncrease) || 0;

  let balance = start;
  let contributed = start;
  let installment = contribution;
  const series = [{ year: 0, balance, contributed }];

  for (let m = 1; m <= months; m += 1) {
    if (r !== 0) balance *= 1 + r;
    balance += installment;
    contributed += installment;
    if (m % 12 === 0) {
      series.push({ year: m / 12, balance, contributed });
      if (increase) installment *= 1 + increase / 100;
    }
  }

  return {
    balance,
    contributed,
    growth: balance - contributed,
    series,
  };
}

/** Balance of a lump sum after compounding at APR over a term. */
export function compoundBalance(principal, aprPct, years, periodsPerYear = 12) {
  const p = Math.max(0, Number(principal) || 0);
  const rate = Number(aprPct) || 0;
  const n = Math.max(1, Number(periodsPerYear) || 1);
  const t = Math.max(0, Number(years) || 0);
  return p * Math.pow(1 + rate / 100 / n, n * t);
}

/** Effective annual yield for a nominal APR compounded n times a year. */
export function effectiveApy(aprPct, periodsPerYear = 12) {
  const n = Math.max(1, Number(periodsPerYear) || 1);
  return (Math.pow(1 + (Number(aprPct) || 0) / 100 / n, n) - 1) * 100;
}

/** Savings balance after a number of months with an APY and monthly deposits. */
export function savingsAfter({ current = 0, monthly = 0, apy = 0, months = 0 }) {
  const r = (Number(apy) || 0) / 100 / 12;
  let balance = Math.max(0, Number(current) || 0);
  const deposit = Math.max(0, Number(monthly) || 0);
  for (let m = 0; m < months; m += 1) {
    balance = balance * (1 + r) + deposit;
  }
  return balance;
}

/**
 * Months needed to reach a savings target, capped at 100 years.
 * Returns Infinity when the target can never be reached.
 */
export function monthsToTarget({ current = 0, target = 0, monthly = 0, apy = 0 }) {
  const start = Math.max(0, Number(current) || 0);
  const goal = Math.max(0, Number(target) || 0);
  const deposit = Math.max(0, Number(monthly) || 0);
  const r = (Number(apy) || 0) / 100 / 12;

  if (start >= goal) {
    return { months: 0, interest: 0, contributed: 0, balance: start };
  }
  if (deposit === 0 && r === 0) {
    return { months: Infinity, interest: 0, contributed: 0, balance: start };
  }

  let balance = start;
  let months = 0;
  let contributed = 0;
  while (balance < goal && months < 1200) {
    balance = balance * (1 + r) + deposit;
    contributed += deposit;
    months += 1;
  }

  const reached = balance >= goal;
  return {
    months: reached ? months : Infinity,
    interest: reached ? Math.max(0, balance - start - contributed) : 0,
    contributed,
    balance,
  };
}

/** Future value of a fixed monthly contribution stream. */
export function futureValueOfMonthly(monthly, annualReturnPct, years) {
  const r = (Number(annualReturnPct) || 0) / 100 / 12;
  const n = Math.max(0, Math.round((Number(years) || 0) * 12));
  const amount = Math.max(0, Number(monthly) || 0);
  if (r === 0) return amount * n;
  return amount * ((Math.pow(1 + r, n) - 1) / r);
}

/**
 * Simulate a debt payoff strategy across several debts.
 * strategy: "avalanche" (highest APR first) or "snowball" (smallest balance first).
 * Returns the payoff order, total interest, months, and a monthly balance timeline.
 */
export function simulateDebts({ debts, extra = 0, strategy = "avalanche" }) {
  const active = (debts || [])
    .filter((d) => Number(d.balance) > 0)
    .map((d) => ({
      name: d.name || "Debt",
      balance: Number(d.balance) || 0,
      apr: Math.max(0, Number(d.apr) || 0),
      min: Math.max(0, Number(d.min) || 0),
    }));

  if (active.length === 0) {
    return { months: 0, totalInterest: 0, totalPaid: 0, order: [], timeline: [], stuck: false };
  }

  const ordered = [...active].sort((a, b) =>
    strategy === "avalanche" ? b.apr - a.apr || a.balance - b.balance : a.balance - b.balance || b.apr - a.apr
  );

  const extraBudget = Math.max(0, Number(extra) || 0);
  let month = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  const order = [];
  const timeline = [{ month: 0, balance: active.reduce((sum, d) => sum + d.balance, 0) }];
  let stuck = false;

  while (active.some((d) => d.balance > 0.005) && month < 1200) {
    month += 1;
    let monthInterest = 0;
    let paidThisMonth = 0;

    for (const debt of active) {
      if (debt.balance <= 0) continue;
      const interest = (debt.balance * debt.apr) / 100 / 12;
      monthInterest += interest;
      debt.balance += interest;
      const pay = Math.min(debt.min, debt.balance);
      debt.balance -= pay;
      paidThisMonth += pay;
      totalInterest += interest;
      if (debt.balance < 0.005) debt.balance = 0;
    }

    let pool = extraBudget;
    for (const debt of ordered) {
      if (pool <= 0) break;
      if (debt.balance <= 0) continue;
      const pay = Math.min(pool, debt.balance);
      debt.balance -= pay;
      pool -= pay;
      paidThisMonth += pay;
      if (debt.balance < 0.005) debt.balance = 0;
    }

    totalPaid += paidThisMonth;

    for (const debt of active) {
      if (debt.balance === 0 && !debt.done) {
        debt.done = true;
        order.push({ name: debt.name, month });
      }
    }

    timeline.push({
      month,
      balance: active.reduce((sum, d) => sum + Math.max(0, d.balance), 0),
    });
  }

  // If balances remain after the 100-year cap, the payments cannot cover interest.
  stuck = active.some((d) => d.balance > 0.005);

  return {
    months: stuck ? Infinity : month,
    totalInterest,
    totalPaid,
    order,
    timeline,
    stuck,
  };
}
