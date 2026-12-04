import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

export default {
  id: "business-valuation",
  navTitle: "Business valuation",
  title: "Small Business Valuation Range",
  category: "planning",
  icon: "briefcase",
  blurb: "A revenue or EBITDA multiple range, with net debt and cash bridge.",
  lede: "Estimate a valuation range for a small business from revenue or EBITDA multiples you choose. The output is a range, not an appraisal: private-company multiples vary by size, growth, margins, customer concentration, transferability and the deal terms.",

  fields: [
    {
      key: "basis",
      label: "Valuation basis",
      type: "select",
      value: "ebitda",
      cast: "string",
      options: [
        { value: "ebitda", label: "EBITDA multiple" },
        { value: "revenue", label: "Revenue multiple" },
      ],
      hint: "EBITDA is usually more meaningful for profitable businesses; revenue multiples are common for high-growth or asset-light businesses.",
      group: "The business",
    },
    {
      key: "revenue",
      label: "Annual revenue",
      type: "money",
      value: 2000000,
      min: 0,
      step: 10000,
      group: "The business",
      slider: { min: 0, max: 10000000, step: 25000 },
    },
    {
      key: "ebitda",
      label: "Annual EBITDA",
      type: "money",
      value: 300000,
      min: 0,
      step: 5000,
      hint: "Earnings before interest, taxes, depreciation and amortization. Use a normalized figure if one-time items distort it.",
      group: "The business",
    },
    {
      key: "growth",
      label: "Revenue growth",
      type: "percent",
      value: 10,
      min: -50,
      max: 100,
      step: 0.5,
      hint: "Context for the multiple, not an automatic adjustment in this model.",
      group: "The business",
    },
    {
      key: "lowMultiple",
      label: "Low multiple",
      type: "number",
      value: 4,
      min: 0,
      max: 30,
      step: 0.1,
      suffix: "×",
      group: "Multiple range",
    },
    {
      key: "midMultiple",
      label: "Midpoint multiple",
      type: "number",
      value: 6,
      min: 0,
      max: 30,
      step: 0.1,
      suffix: "×",
      group: "Multiple range",
    },
    {
      key: "highMultiple",
      label: "High multiple",
      type: "number",
      value: 8,
      min: 0,
      max: 30,
      step: 0.1,
      suffix: "×",
      group: "Multiple range",
    },
    {
      key: "cash",
      label: "Cash and equivalents",
      type: "money",
      value: 100000,
      min: 0,
      step: 5000,
      hint: "Cash added to enterprise value to reach equity value, if it is not already reflected in the multiple.",
      group: "Bridge to equity",
    },
    {
      key: "debt",
      label: "Interest-bearing debt",
      type: "money",
      value: 500000,
      min: 0,
      step: 5000,
      hint: "Debt subtracted from enterprise value. Include loans and leases treated as debt.",
      group: "Bridge to equity",
    },
  ],

  compute(v) {
    const basis = v.basis === "revenue" ? "revenue" : "ebitda";
    const revenue = nonNegative(v.revenue);
    const ebitda = nonNegative(v.ebitda);
    const growth = toNumber(v.growth);
    const low = Math.max(0, toNumber(v.lowMultiple));
    const mid = Math.max(0, toNumber(v.midMultiple));
    const high = Math.max(0, toNumber(v.highMultiple));
    const cash = nonNegative(v.cash);
    const debt = nonNegative(v.debt);
    const metric = basis === "revenue" ? revenue : ebitda;
    const metricLabel = basis === "revenue" ? "Revenue" : "EBITDA";

    const multiples = [low, mid, high].sort((a, b) => a - b);
    const [lowMultiple, midMultiple, highMultiple] = multiples;
    const enterpriseValues = [lowMultiple * metric, midMultiple * metric, highMultiple * metric];
    const equityValues = enterpriseValues.map((value) => value + cash - debt);
    const netDebt = debt - cash;
    const margin = revenue > 0 ? (ebitda / revenue) * 100 : 0;
    const impliedEbitdaMultiple = ebitda > 0 ? enterpriseValues[1] / ebitda : 0;
    const midEnterprise = enterpriseValues[1];
    const midEquity = equityValues[1];

    const warnings = [];
    if (metric <= 0) {
      warnings.push(
        `The ${metricLabel.toLowerCase()} figure is $0, so the valuation range is $0. Enter a positive ${metricLabel.toLowerCase()} or switch the valuation basis.`
      );
    }
    if (basis === "ebitda" && ebitda <= 0 && revenue > 0) {
      warnings.push(
        "EBITDA is zero or negative. An EBITDA multiple cannot produce a meaningful positive range; consider a revenue multiple only as a rough cross-check, not a substitute for an appraisal."
      );
    }
    if (revenue > 0 && ebitda > revenue) {
      warnings.push("EBITDA is greater than revenue. Check for one-time gains or an input error.");
    }
    if (midEquity < 0) {
      warnings.push(
        `Debt exceeds the midpoint enterprise value plus cash by ${money(Math.abs(midEquity))}. The equity value is negative; the owner would need to contribute cash or renegotiate debt in a sale.`
      );
    }
    if (low > high) {
      warnings.push("The low multiple was above the high multiple; the range has been sorted from low to high.");
    }
    if (netDebt > midEnterprise && midEnterprise > 0) {
      warnings.push("Net debt is larger than the midpoint enterprise value. Equity value is very sensitive to the debt figure.");
    }
    if (growth < 0) {
      warnings.push("Revenue is shrinking in this scenario. Buyers usually apply a lower multiple or require a turnaround plan; the entered multiple range is still used as-is.");
    }
    if (revenue === 0 && basis === "revenue") {
      warnings.push("With no revenue, a revenue multiple produces a $0 range.");
    }

    const rangeText =
      metric > 0
        ? `${money(enterpriseValues[0])} – ${money(enterpriseValues[2])}`
        : "$0";
    const equityRangeText =
      metric > 0 ? `${money(equityValues[0])} – ${money(equityValues[2])}` : "$0";

    return {
      hero: {
        label: "Estimated enterprise value",
        value: rangeText,
        note:
          metric > 0
            ? `${money(metric)} of ${metricLabel.toLowerCase()} at ${num(lowMultiple, 1)}×–${num(
                highMultiple,
                1
              )}×. Midpoint ${money(midEnterprise)}; equity value ${money(midEquity)}.`
            : `Enter a positive ${metricLabel.toLowerCase()} to build a range.`,
      },
      kpis: [
        {
          label: "Midpoint enterprise value",
          value: money(midEnterprise),
          note: `${num(midMultiple, 1)}× ${metricLabel.toLowerCase()}`,
        },
        {
          label: "Midpoint equity value",
          value: money(midEquity),
          note: `${money(cash)} cash − ${money(debt)} debt`,
        },
        {
          label: "Implied EBITDA multiple",
          value: ebitda > 0 ? `${num(impliedEbitdaMultiple, 1)}×` : "—",
          note: basis === "ebitda" ? "Midpoint EV / EBITDA" : "Cross-check on the revenue range",
        },
        {
          label: "EBITDA margin",
          value: revenue > 0 ? pct(margin, 1) : "—",
          note: "Normalized EBITDA / revenue",
        },
      ],
      rows: [
        { label: "Valuation basis", value: basis === "revenue" ? "Revenue multiple" : "EBITDA multiple" },
        { label: `${metricLabel} (metric)`, value: money(metric) },
        { label: "Revenue", value: money(revenue) },
        { label: "EBITDA", value: money(ebitda) },
        { label: "Revenue growth", value: pct(growth, 1) },
        { label: "Low multiple", value: `${num(lowMultiple, 1)}×` },
        { label: "Midpoint multiple", value: `${num(midMultiple, 1)}×` },
        { label: "High multiple", value: `${num(highMultiple, 1)}×` },
        { label: "Low enterprise value", value: money(enterpriseValues[0]) },
        { label: "Midpoint enterprise value", value: money(midEnterprise) },
        { label: "High enterprise value", value: money(enterpriseValues[2]) },
        { label: "Cash", value: money(cash) },
        { label: "Debt", value: money(debt) },
        { label: "Net debt", value: money(netDebt) },
        {
          label: "Low equity value",
          value: money(equityValues[0]),
        },
        {
          label: "Midpoint equity value",
          value: money(midEquity),
          total: true,
        },
        {
          label: "High equity value",
          value: money(equityValues[2]),
          total: true,
        },
      ],
      breakdownTitle: "From enterprise value to equity value",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Valuation range",
          subtitle: "Enterprise value before debt and cash; equity value after the bridge.",
          labels: ["Low", "Midpoint", "High"],
          fmt: "money",
          series: [
            { name: "Enterprise value", values: enterpriseValues },
            { name: "Equity value", values: equityValues, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Multiple scenarios",
        columns: ["Scenario", "Multiple", `${metricLabel} metric`, "Enterprise value", "Equity value"],
        rows: [
          ["Low", `${num(lowMultiple, 1)}×`, money(metric), money(enterpriseValues[0]), money(equityValues[0])],
          ["Midpoint", `${num(midMultiple, 1)}×`, money(metric), money(midEnterprise), money(midEquity)],
          ["High", `${num(highMultiple, 1)}×`, money(metric), money(enterpriseValues[2]), money(equityValues[2])],
        ],
      },
      notes: [
        "This is a multiple-based range, not an appraisal, fairness opinion, tax valuation or investment recommendation. A real transaction depends on due diligence, deal structure, working capital, customer concentration, contracts, management and negotiation.",
        "The multiples are entered by the reader. They are not live market data and are not a survey of comparable transactions. Small businesses often trade at a discount to public-company multiples because of size, key-person risk and limited buyer pools.",
        "EBITDA should be normalized for owner compensation, one-time expenses, related-party rent and non-recurring items. The page uses the EBITDA entered and does not adjust it.",
        "Enterprise value is typically debt-free and cash-free. The bridge adds cash and subtracts interest-bearing debt to estimate equity value; working capital, transaction fees, taxes and earn-outs are not modeled.",
        "A negative equity value means the business's debt exceeds the estimated enterprise value plus cash. That is a signal to check the debt and the assumptions, not a prediction of what a buyer would pay.",
        "Revenue growth is shown for context. The model does not automatically raise or lower the multiple for growth, margins, retention or risk; those judgments belong in the multiple range you choose.",
        "For a transaction, use a qualified business appraiser, transaction advisor or CPA who can review the actual financial statements and deal terms.",
      ],
    };
  },
};
