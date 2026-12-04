/**
 * Cash-flow math used by the finance-math, valuation, rental-exit and
 * business pages. Rates are in percent units (8 means 8%) unless a function
 * name says otherwise; cash flows are ordered with the first entry at time 0.
 */

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

/** Net present value for equally spaced cash flows: [t0, t1, t2, …]. */
export function npv(ratePct, cashflows = []) {
  const rate = finite(ratePct) / 100;
  if (rate <= -1) return Number.NaN;
  return cashflows.reduce(
    (total, flow, index) => total + finite(flow) / Math.pow(1 + rate, index),
    0
  );
}

/** Net present value when each flow has its own time in years. */
export function npvAtTimes(ratePct, flows = []) {
  const rate = finite(ratePct) / 100;
  if (rate <= -1) return Number.NaN;
  return flows.reduce(
    (total, flow) => total + finite(flow.amount) / Math.pow(1 + rate, finite(flow.years)),
    0
  );
}

function bisect(fn, low, high, iterations = 200) {
  let a = low;
  let b = high;
  let fa = fn(a);
  let fb = fn(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (fa * fb > 0) return null;
  for (let index = 0; index < iterations; index += 1) {
    const mid = (a + b) / 2;
    const fm = fn(mid);
    if (Math.abs(fm) < 1e-9) return mid;
    if (fa * fm <= 0) {
      b = mid;
      fb = fm;
    } else {
      a = mid;
      fa = fm;
    }
  }
  return (a + b) / 2;
}

/**
 * Internal rate of return for equally spaced flows, in percent. Returns null
 * when the flows never change sign or no root can be bracketed. A dense scan
 * handles the multiple-root cases that a single Newton step can miss.
 */
export function irr(cashflows = [], { min = -99.9, max = 1000 } = {}) {
  if (cashflows.length < 2) return null;
  const hasNegative = cashflows.some((flow) => finite(flow) < 0);
  const hasPositive = cashflows.some((flow) => finite(flow) > 0);
  if (!hasNegative || !hasPositive) return null;

  const fn = (ratePct) => npv(ratePct, cashflows);
  const steps = 4000;
  let previousRate = min;
  let previousValue = fn(min);
  let best = null;
  for (let index = 1; index <= steps; index += 1) {
    const rate = min + ((max - min) * index) / steps;
    const value = fn(rate);
    if (Number.isFinite(previousValue) && Number.isFinite(value)) {
      if (previousValue === 0) return previousRate;
      if (previousValue * value < 0) {
        const root = bisect(fn, previousRate, rate);
        if (root !== null) {
          if (best === null || Math.abs(root) < Math.abs(best)) best = root;
        }
      }
    }
    previousRate = rate;
    previousValue = value;
  }
  return best;
}

function dayNumber(value) {
  const date = value instanceof Date ? value : new Date(value);
  const time = date.getTime();
  if (!Number.isFinite(time)) return null;
  return Math.floor(time / 86400000);
}

/**
 * Annualized return for dated cash flows: [{ date: "2026-01-01", amount: -1000 }].
 * Uses an actual/365 day count. Returns null when no root is bracketed.
 */
export function xirr(flows = []) {
  const dated = flows
    .map((flow) => ({ day: dayNumber(flow.date), amount: finite(flow.amount) }))
    .filter((flow) => flow.day !== null && flow.amount !== 0)
    .sort((left, right) => left.day - right.day);
  if (dated.length < 2) return null;
  if (!dated.some((flow) => flow.amount < 0) || !dated.some((flow) => flow.amount > 0)) {
    return null;
  }

  const origin = dated[0].day;
  const shaped = dated.map((flow) => ({
    years: (flow.day - origin) / 365,
    amount: flow.amount,
  }));
  const fn = (ratePct) => npvAtTimes(ratePct, shaped);

  // Scan a wide range, then polish the bracketed root.
  let previousRate = -99;
  let previousValue = fn(previousRate);
  let best = null;
  for (let index = 1; index <= 2200; index += 1) {
    const rate = -99 + ((1000 + 99) * index) / 2200;
    const value = fn(rate);
    if (Number.isFinite(previousValue) && Number.isFinite(value)) {
      if (previousValue === 0) return previousRate;
      if (previousValue * value < 0) {
        const root = bisect(fn, previousRate, rate);
        if (root !== null && (best === null || Math.abs(root) < Math.abs(best))) best = root;
      }
    }
    previousRate = rate;
    previousValue = value;
  }
  return best;
}

/** Present value of a level annuity, with optional annual growth in the payment. */
export function annuityPV({
  payment = 0,
  ratePct = 0,
  years = 0,
  growthPct = 0,
  due = false,
} = {}) {
  const pmt = finite(payment);
  const rate = finite(ratePct) / 100;
  const growth = finite(growthPct) / 100;
  const periods = Math.max(0, Math.round(finite(years) * 12));
  const monthlyRate = rate / 12;
  const monthlyGrowth = growth / 12;
  if (periods === 0) return 0;
  let value;
  if (Math.abs(monthlyRate - monthlyGrowth) < 1e-12) {
    value = pmt * periods / (1 + monthlyRate);
  } else {
    value =
      pmt *
      (1 - Math.pow((1 + monthlyGrowth) / (1 + monthlyRate), periods)) /
      (monthlyRate - monthlyGrowth);
  }
  return due ? value * (1 + monthlyRate) : value;
}

/** Future value of a level annuity at the end of the term. */
export function annuityFV({
  payment = 0,
  ratePct = 0,
  years = 0,
  growthPct = 0,
  due = false,
} = {}) {
  const rate = finite(ratePct) / 100;
  const growth = finite(growthPct) / 100;
  const periods = Math.max(0, Math.round(finite(years) * 12));
  const monthlyRate = rate / 12;
  const monthlyGrowth = growth / 12;
  if (periods === 0) return 0;
  let value;
  if (Math.abs(monthlyRate - monthlyGrowth) < 1e-12) {
    value = finite(payment) * periods * Math.pow(1 + monthlyRate, periods - 1);
  } else {
    value =
      finite(payment) *
      (Math.pow(1 + monthlyRate, periods) - Math.pow(1 + monthlyGrowth, periods)) /
      (monthlyRate - monthlyGrowth);
  }
  return due ? value * (1 + monthlyRate) : value;
}

/** Present value of a growing perpetuity, in percent units. */
export function perpetuityPV({ payment = 0, ratePct = 0, growthPct = 0 } = {}) {
  const rate = finite(ratePct) / 100;
  const growth = finite(growthPct) / 100;
  if (rate <= growth) return null;
  return finite(payment) / (rate - growth);
}

/** Weighted average cost of capital, in percent. */
export function wacc({
  equityValue = 0,
  debtValue = 0,
  costOfEquityPct = 0,
  costOfDebtPct = 0,
  taxRatePct = 0,
} = {}) {
  const equity = Math.max(0, finite(equityValue));
  const debt = Math.max(0, finite(debtValue));
  const total = equity + debt;
  if (total <= 0) return null;
  const afterTaxDebt = finite(costOfDebtPct) * (1 - Math.max(0, finite(taxRatePct)) / 100);
  return (equity / total) * finite(costOfEquityPct) + (debt / total) * afterTaxDebt;
}

/** Years until cumulative undiscounted cash flows recover the initial cost. */
export function paybackYears(cashflows = []) {
  let cumulative = 0;
  for (let index = 0; index < cashflows.length; index += 1) {
    const flow = finite(cashflows[index]);
    if (index === 0 && flow < 0) {
      cumulative = flow;
      continue;
    }
    const before = cumulative;
    cumulative += flow;
    if (before < 0 && cumulative >= 0 && flow > 0) {
      return index - 1 + Math.abs(before) / flow;
    }
  }
  return null;
}

/** Years until discounted cash flows recover the initial cost at ratePct. */
export function discountedPaybackYears(cashflows = [], ratePct = 0) {
  let cumulative = 0;
  for (let index = 0; index < cashflows.length; index += 1) {
    const discounted = finite(cashflows[index]) / Math.pow(1 + finite(ratePct) / 100, index);
    const before = cumulative;
    cumulative += discounted;
    if (before < 0 && cumulative >= 0) {
      return index - 1 + Math.abs(before) / discounted;
    }
  }
  return null;
}
