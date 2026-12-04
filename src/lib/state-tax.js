/**
 * State wage income tax estimates.
 *
 * Brackets are the latest published single-filer schedules, written as
 * [upper threshold, rate] and applied progressively from the previous
 * threshold. Married thresholds are doubled unless a state publishes the same
 * brackets for every filer (marriedSame) or has its own joint schedule
 * (marriedBrackets).
 *
 * Several states have local or city income taxes, credits and subtractions
 * that are not modeled here. These are planning estimates, not withholding
 * tables, and states revise their schedules most years.
 */

import { STATES } from "../data/tax/state-2026.js";

export { STATES };

export function getState(code) {
  return STATES.find((state) => state.code === code) || null;
}

export function hasIncomeTax(code) {
  const state = getState(code);
  return Boolean(state && state.brackets.length);
}

/** The state's standard deduction for a filing status. */
export function stateStandardDeduction(code, status = "single") {
  const state = getState(code);
  if (!state || !state.brackets.length) return 0;
  const base = state.std ?? 0;
  if (status === "married") return state.stdMarried ?? base * 2;
  if (status === "hoh") return state.stdHoh ?? base;
  return base;
}

/**
 * Progressive state income tax on income already reduced by the state's
 * standard deduction. Returns tax, marginal and effective rates and rows.
 */
export function stateTax(taxableIncome, code, status = "single") {
  const state = getState(code);
  const income = Math.max(0, Number(taxableIncome) || 0);

  if (!state || !state.brackets.length) {
    return {
      tax: 0,
      marginal: 0,
      effective: 0,
      taxableIncome: income,
      rows: [],
      name: state?.name || "No state",
      code: state?.code || "none",
    };
  }

  let brackets = state.brackets;
  let scale = status === "married" ? 2 : 1;
  if (status === "married") {
    if (state.marriedBrackets) {
      brackets = state.marriedBrackets;
      scale = 1;
    } else if (state.marriedSame) {
      scale = 1;
    }
  }

  let lower = 0;
  let tax = 0;
  let marginal = 0;
  const rows = [];

  for (const [rawUpper, rate] of brackets) {
    const upper = rawUpper === Infinity ? Infinity : rawUpper * scale;
    if (income > lower) {
      const amount = Math.min(income, upper) - lower;
      const bracketTax = amount * rate;
      tax += bracketTax;
      marginal = rate;
      rows.push({ rate, from: lower, to: Math.min(income, upper), amount, tax: bracketTax });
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
    name: state.name,
    code: state.code,
  };
}
