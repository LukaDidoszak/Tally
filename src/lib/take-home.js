import { STD_DEDUCTION, federalTax, ficaTax } from "./finance.js";
import { stateStandardDeduction, stateTax } from "./state-tax.js";

/**
 * Estimate annual take-home pay from a gross salary using the same 2026
 * federal and state rules as the Income Tax page. Local city taxes, itemized
 * deductions and credits are not modeled.
 */
export function estimateTakeHome({
  gross,
  state = "",
  status = "single",
  includeFica = true,
  preTax = 0,
} = {}) {
  const income = Math.max(0, Number(gross) || 0);
  const contributions = Math.max(0, Number(preTax) || 0);
  const agi = Math.max(0, income - contributions);
  const filingStatus = STD_DEDUCTION[status] ? status : "single";
  const standardDeduction = STD_DEDUCTION[filingStatus];
  const federal = federalTax(Math.max(0, agi - standardDeduction), filingStatus);
  const ficaDetail = includeFica
    ? ficaTax(income, filingStatus)
    : { socialSecurity: 0, medicare: 0, additional: 0, total: 0 };
  const fica = ficaDetail.total;
  const stateDeduction = stateStandardDeduction(state, filingStatus);
  const stateTaxable = Math.max(0, agi - stateDeduction);
  const stateResult = stateTax(stateTaxable, state, filingStatus);
  const totalTax = federal.tax + fica + stateResult.tax;
  const takeHome = Math.max(0, income - contributions - totalTax);

  return {
    gross: income,
    contributions,
    agi,
    standardDeduction,
    federalTaxable: Math.max(0, agi - standardDeduction),
    federal,
    fica,
    ficaDetail,
    state: stateResult,
    stateDeduction,
    stateTaxable,
    totalTax,
    takeHome,
  };
}

/**
 * Gross salary needed to produce a target take-home amount. Tax is monotonic,
 * so a bounded binary search is enough and avoids modeling an inverse tax.
 */
export function grossForTakeHome(target, options = {}) {
  const goal = Math.max(0, Number(target) || 0);
  if (goal <= 0) return 0;

  let low = 0;
  let high = Math.max(goal * 2, 100000);
  let guard = 0;
  while (
    estimateTakeHome({ ...options, gross: high }).takeHome < goal &&
    guard < 30
  ) {
    high *= 2;
    guard += 1;
  }
  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    if (estimateTakeHome({ ...options, gross: mid }).takeHome < goal) low = mid;
    else high = mid;
  }
  return high;
}
