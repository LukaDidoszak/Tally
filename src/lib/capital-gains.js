import { LTCG_2026, NIIT_2026 } from "./finance.js";

/**
 * Tax on a long-term gain stacked on top of ordinary taxable income. The
 * 0%, 15% and 20% bands use 2026 thresholds. Returns the amount in each band,
 * not just the total, so the page can show its work.
 */
export function longTermGainTax({
  ordinaryTaxable = 0,
  longTermGain = 0,
  status = "single",
  brackets = LTCG_2026,
} = {}) {
  const bands = brackets[status] || brackets.single;
  const start = Math.max(0, Number(ordinaryTaxable) || 0);
  const gain = Math.max(0, Number(longTermGain) || 0);
  const end = start + gain;
  const zeroUpTo = Math.max(0, Number(bands.zeroUpTo) || 0);
  const fifteenUpTo = Math.max(zeroUpTo, Number(bands.fifteenUpTo) || 0);

  const zeroAmount = Math.max(0, Math.min(end, zeroUpTo) - start);
  const fifteenStart = Math.max(start, zeroUpTo);
  const fifteenAmount = Math.max(0, Math.min(end, fifteenUpTo) - fifteenStart);
  const twentyStart = Math.max(start, fifteenUpTo);
  const twentyAmount = Math.max(0, end - twentyStart);

  const rows = [
    { rate: 0, amount: zeroAmount, tax: 0 },
    { rate: 0.15, amount: fifteenAmount, tax: fifteenAmount * 0.15 },
    { rate: 0.2, amount: twentyAmount, tax: twentyAmount * 0.2 },
  ].filter((row) => row.amount > 0);

  return {
    tax: rows.reduce((sum, row) => sum + row.tax, 0),
    zeroAmount,
    fifteenAmount,
    twentyAmount,
    totalTaxable: end,
    rows,
  };
}

/** 3.8% net investment income tax on the lesser of NII or MAGI over the threshold. */
export function netInvestmentIncomeTax({
  magi = 0,
  netInvestmentIncome = 0,
  status = "single",
  rules = NIIT_2026,
} = {}) {
  const threshold = rules.threshold[status] ?? rules.threshold.single;
  const base = Math.min(
    Math.max(0, Number(netInvestmentIncome) || 0),
    Math.max(0, (Number(magi) || 0) - threshold)
  );
  return {
    tax: base * rules.rate,
    base,
    threshold,
    rate: rules.rate,
  };
}
