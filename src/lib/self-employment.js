import { FICA_2026, STD_DEDUCTION, federalTax } from "./finance.js";
import { stateStandardDeduction, stateTax } from "./state-tax.js";

const SE_FACTOR = 0.9235;
const SE_SOCIAL_SECURITY_RATE = 0.124;
const SE_MEDICARE_RATE = 0.029;
const SE_ADDITIONAL_MEDICARE_RATE = 0.009;

/**
 * Self-employment tax for a net profit. The 92.35% factor reflects the
 * employee/employer split; the Social Security portion stops at the 2026 wage
 * base and the additional 0.9% Medicare tax applies above the filing-status
 * threshold. This is a full-year estimate and does not combine W-2 wages.
 */
export function selfEmploymentTax(netProfit, status = "single") {
  const profit = Math.max(0, Number(netProfit) || 0);
  const base = profit * SE_FACTOR;
  const threshold =
    FICA_2026.additionalMedicareThreshold[status] ??
    FICA_2026.additionalMedicareThreshold.single;
  const socialSecurity =
    Math.min(base, FICA_2026.socialSecurityWageBase) * SE_SOCIAL_SECURITY_RATE;
  const medicare = base * SE_MEDICARE_RATE;
  const additional = Math.max(0, base - threshold) * SE_ADDITIONAL_MEDICARE_RATE;

  return {
    profit,
    base,
    socialSecurity,
    medicare,
    additional,
    total: socialSecurity + medicare + additional,
    halfDeduction: (socialSecurity + medicare + additional) / 2,
    threshold,
    wageBase: FICA_2026.socialSecurityWageBase,
  };
}

/**
 * Contractor income tax and after-tax cash. QBI is a deliberately simplified
 * 20% deduction for a non-SSTB business, limited to 20% of taxable income
 * before the QBI deduction. State tax uses the state's own standard deduction
 * and brackets, applied to AGI; state QBI conformity is not modeled.
 */
export function contractorTax({
  gross = 0,
  expenses = 0,
  status = "single",
  state = "",
  qbiEligible = true,
} = {}) {
  const revenue = Math.max(0, Number(gross) || 0);
  const costs = Math.max(0, Number(expenses) || 0);
  const netProfit = Math.max(0, revenue - costs);
  const filingStatus = STD_DEDUCTION[status] ? status : "single";
  const se = selfEmploymentTax(netProfit, filingStatus);
  const agi = Math.max(0, netProfit - se.halfDeduction);
  const standardDeduction = STD_DEDUCTION[filingStatus];
  const taxableBeforeQbi = Math.max(0, agi - standardDeduction);
  const qbiIncome = Math.max(0, netProfit - se.halfDeduction);
  const qbiDeduction = qbiEligible
    ? Math.min(0.2 * qbiIncome, 0.2 * taxableBeforeQbi)
    : 0;
  const federalTaxable = Math.max(0, taxableBeforeQbi - qbiDeduction);
  const federal = federalTax(federalTaxable, filingStatus);
  const stateDeduction = stateStandardDeduction(state, filingStatus);
  const stateTaxable = Math.max(0, agi - stateDeduction);
  const stateResult = stateTax(stateTaxable, state, filingStatus);
  const totalTax = se.total + federal.tax + stateResult.tax;
  const afterTax = Math.max(0, netProfit - totalTax);
  const quarterlyReserve = totalTax / 4;

  return {
    revenue,
    expenses: costs,
    netProfit,
    filingStatus,
    se,
    agi,
    standardDeduction,
    taxableBeforeQbi,
    qbiIncome,
    qbiDeduction,
    federalTaxable,
    federal,
    stateDeduction,
    stateTaxable,
    state: stateResult,
    totalTax,
    afterTax,
    quarterlyReserve,
    effectiveRate: revenue > 0 ? totalTax / revenue : 0,
  };
}

/**
 * Gross contractor revenue needed to leave the same after-tax cash as a W-2
 * package. Expenses and tax assumptions stay fixed; a bounded binary search is
 * enough because after-tax contractor cash rises monotonically with revenue.
 */
export function contractorGrossForAfterTax(target, options = {}) {
  const goal = Math.max(0, Number(target) || 0);
  if (goal <= 0) return 0;

  let low = 0;
  let high = Math.max(goal * 2, 100000);
  let guard = 0;
  while (
    contractorTax({ ...options, gross: high }).afterTax < goal &&
    guard < 30
  ) {
    high *= 2;
    guard += 1;
  }

  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    if (contractorTax({ ...options, gross: mid }).afterTax < goal) low = mid;
    else high = mid;
  }
  return high;
}
