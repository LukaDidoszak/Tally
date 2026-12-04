import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, toNumber(value)));
}

export default {
  id: "valuation",
  navTitle: "DCF & valuation",
  title: "Business and Stock Valuation: DCF, DDM and Multiples",
  category: "investing",
  icon: "chart",
  blurb: "Intrinsic value per share from cash flow, dividends or a multiple.",
  lede: "Three valuation routes, one question: what is this business or stock worth? A discounted cash flow values the cash the business produces, a dividend discount model values the cash an owner receives, and a multiple applies the market's price for a comparable metric. Each is a set of assumptions, not a price target.",

  fields: [
    {
      key: "mode",
      label: "Valuation method",
      type: "select",
      value: "dcf",
      cast: "string",
      options: [
        { value: "dcf", label: "Discounted cash flow (DCF)" },
        { value: "ddm", label: "Dividend discount model (DDM)" },
        { value: "multiples", label: "EBITDA multiple" },
      ],
      group: "Method",
    },
    {
      key: "revenue",
      label: "Annual revenue",
      type: "money",
      value: 10000000,
      min: 0,
      step: 100000,
      group: "Cash flow",
      showWhen: (state) => state.mode === "dcf",
    },
    {
      key: "ebitMargin",
      label: "EBIT margin",
      type: "percent",
      value: 18,
      min: -50,
      max: 60,
      step: 0.5,
      hint: "Operating margin before interest and taxes. This model treats EBIT as a proxy for free cash flow before reinvestment.",
      group: "Cash flow",
      showWhen: (state) => state.mode === "dcf",
    },
    {
      key: "growth",
      label: "Revenue growth",
      type: "percent",
      value: 8,
      min: -20,
      max: 40,
      step: 0.5,
      group: "Cash flow",
      showWhen: (state) => state.mode === "dcf",
    },
    {
      key: "years",
      label: "Explicit forecast years",
      type: "number",
      value: 5,
      min: 1,
      max: 15,
      step: 1,
      suffix: "yrs",
      group: "Cash flow",
      showWhen: (state) => state.mode === "dcf",
    },
    {
      key: "taxRate",
      label: "Tax rate",
      type: "percent",
      value: 25,
      min: 0,
      max: 50,
      step: 0.5,
      group: "Cash flow",
      showWhen: (state) => state.mode === "dcf",
    },
    {
      key: "discountRate",
      label: "Discount rate",
      type: "percent",
      value: 10,
      min: 1,
      max: 40,
      step: 0.5,
      hint: "The return an investor requires, often approximated by the weighted average cost of capital.",
      group: "Cash flow",
      showWhen: (state) => state.mode === "dcf",
    },
    {
      key: "terminalGrowth",
      label: "Terminal growth rate",
      type: "percent",
      value: 2.5,
      min: -5,
      max: 10,
      step: 0.1,
      hint: "The long-run growth rate after the forecast. It must stay below the discount rate, and usually below GDP growth.",
      group: "Cash flow",
      showWhen: (state) => state.mode === "dcf",
    },
    {
      key: "dividend",
      label: "Current annual dividend per share",
      type: "money",
      value: 2,
      min: 0,
      step: 0.05,
      group: "Dividend",
      showWhen: (state) => state.mode === "ddm",
    },
    {
      key: "dividendGrowth",
      label: "Dividend growth rate",
      type: "percent",
      value: 4,
      min: -10,
      max: 15,
      step: 0.1,
      group: "Dividend",
      showWhen: (state) => state.mode === "ddm",
    },
    {
      key: "requiredReturn",
      label: "Required return",
      type: "percent",
      value: 9,
      min: 1,
      max: 40,
      step: 0.5,
      hint: "The return an investor demands for the risk. It must exceed the dividend growth rate for the Gordon model.",
      group: "Dividend",
      showWhen: (state) => state.mode === "ddm",
    },
    {
      key: "ebitda",
      label: "Annual EBITDA",
      type: "money",
      value: 3000000,
      min: 0,
      step: 50000,
      group: "Multiple",
      showWhen: (state) => state.mode === "multiples",
    },
    {
      key: "multiple",
      label: "EV / EBITDA multiple",
      type: "number",
      value: 8,
      min: 0,
      max: 40,
      step: 0.1,
      suffix: "×",
      group: "Multiple",
      showWhen: (state) => state.mode === "multiples",
    },
    {
      key: "netDebt",
      label: "Net debt",
      type: "money",
      value: 2000000,
      min: -10000000,
      step: 50000,
      hint: "Total debt minus cash. Enter a negative number for net cash.",
      group: "Bridge to equity",
    },
    {
      key: "shares",
      label: "Shares outstanding",
      type: "number",
      value: 1000000,
      min: 0,
      step: 10000,
      hint: "Diluted shares are usually the right count for a per-share value.",
      group: "Bridge to equity",
    },
    {
      key: "price",
      label: "Current share price",
      type: "money",
      value: 25,
      min: 0,
      step: 0.5,
      hint: "Used only to show upside or downside versus the model's value.",
      group: "Market check",
    },
  ],

  compute(v) {
    const mode = ["dcf", "ddm", "multiples"].includes(v.mode) ? v.mode : "dcf";
    const shares = nonNegative(v.shares);
    const netDebt = toNumber(v.netDebt);
    const price = nonNegative(v.price);
    const revenue = nonNegative(v.revenue);
    const ebitda = nonNegative(v.ebitda);
    const margin = clamp(v.ebitMargin, -100, 100) / 100;
    const growth = clamp(v.growth, -50, 100) / 100;
    const years = Math.round(clamp(v.years, 1, 15));
    const taxRate = clamp(v.taxRate, 0, 60) / 100;
    const discountRate = clamp(v.discountRate, 1, 40);
    const terminalInput = clamp(v.terminalGrowth, -10, 10);
    const dividend = nonNegative(v.dividend);
    const dividendGrowth = clamp(v.dividendGrowth, -20, 20) / 100;
    const requiredReturn = clamp(v.requiredReturn, 1, 40) / 100;
    const multiple = nonNegative(v.multiple);

    let enterpriseValue = 0;
    let equityValue = 0;
    let perShare = 0;
    let impliedMultiple = 0;
    let chart = null;
    let table = null;
    let terminalShare = 0;
    let discount = discountRate / 100;
    let terminalGrowth = terminalInput / 100;
    const warnings = [];

    if (mode === "dcf") {
      if (discount <= terminalGrowth + 0.005) {
        terminalGrowth = Math.max(0, discount - 0.005);
        warnings.push(
          `The terminal growth rate must stay below the discount rate. It was reduced to ${pct(
            terminalGrowth * 100,
            2
          )} for this calculation; a terminal rate at or above the discount rate produces an infinite value.`
        );
      }

      const projection = [];
      let pvSum = 0;
      for (let year = 1; year <= years; year += 1) {
        const projectedRevenue = revenue * Math.pow(1 + growth, year);
        const fcf = projectedRevenue * margin * (1 - taxRate);
        const pv = fcf / Math.pow(1 + discount, year);
        pvSum += pv;
        projection.push({ year, revenue: projectedRevenue, fcf, pv });
      }
      const finalFcf = projection[projection.length - 1]?.fcf || 0;
      const terminalValue =
        discount > terminalGrowth
          ? (finalFcf * (1 + terminalGrowth)) / (discount - terminalGrowth)
          : 0;
      const pvTerminal = terminalValue / Math.pow(1 + discount, years);
      enterpriseValue = pvSum + pvTerminal;
      equityValue = enterpriseValue - netDebt;
      perShare = shares > 0 ? equityValue / shares : 0;
      impliedMultiple = ebitda > 0 ? enterpriseValue / ebitda : 0;
      terminalShare = enterpriseValue > 0 ? (pvTerminal / enterpriseValue) * 100 : 0;

      const baseFcf = revenue * margin * (1 - taxRate);
      if (baseFcf <= 0) {
        warnings.push(
          "The business produces zero or negative free cash flow at these assumptions. A DCF can still be calculated, but the value is driven entirely by the terminal value and should be treated with caution."
        );
      }
      if (terminalShare > 75) {
        warnings.push(
          `The terminal value is ${pct(
            terminalShare,
            0
          )} of the total enterprise value. The result depends mostly on the long-run growth and discount assumptions, not on the explicit forecast.`
        );
      }
      if (equityValue < 0) {
        warnings.push(
          `Net debt of ${money(netDebt)} exceeds the estimated enterprise value. Equity value is negative; shareholders would receive nothing in this scenario, and the debt load needs a closer look.`
        );
      }
      if (growth > 20) {
        warnings.push(
          "A long forecast at a very high growth rate is fragile. Competitive advantage, reinvestment needs and the law of large numbers usually pull growth down."
        );
      }

      const chartLabels = [];
      const chartValues = [];
      for (let rate = 4; rate <= 16.0001; rate += 1) {
        const r = rate / 100;
        let pv = 0;
        for (const row of projection) {
          pv += row.fcf / Math.pow(1 + r, row.year);
        }
        const tv =
          r > terminalGrowth + 0.005
            ? (finalFcf * (1 + terminalGrowth)) / (r - terminalGrowth)
            : 0;
        const ev = pv + tv / Math.pow(1 + r, years);
        const equity = ev - netDebt;
        chartLabels.push(`${rate}%`);
        chartValues.push(shares > 0 ? equity / shares : 0);
      }
      chart = {
        type: "line",
        title: "Value per share vs. discount rate",
        subtitle: "A higher required return lowers the value today. The curve steepens when the terminal value dominates.",
        labels: chartLabels,
        fmt: "money",
        reference: { value: price, label: "Current price" },
        series: [{ name: "DCF value per share", values: chartValues, fill: true }],
      };
      table = {
        title: "Explicit forecast",
        columns: ["Year", "Revenue", "Free cash flow", "Present value"],
        rows: projection.map((row) => [
          String(row.year),
          money(row.revenue),
          money(row.fcf),
          money(row.pv),
        ]),
      };
    } else if (mode === "ddm") {
      const nextDividend = dividend * (1 + dividendGrowth);
      const usable = requiredReturn > dividendGrowth;
      if (!usable) {
        warnings.push(
          "The required return must be above the dividend growth rate. At or below it, the Gordon growth model has no finite answer; the value is shown as $0 instead of a meaningless number."
        );
      }
      perShare = usable ? nextDividend / (requiredReturn - dividendGrowth) : 0;
      equityValue = perShare * shares;
      enterpriseValue = equityValue + netDebt;
      impliedMultiple = perShare > 0 ? nextDividend / perShare : 0;

      if (dividend <= 0) {
        warnings.push(
          "The current dividend is $0, so the dividend discount model produces no value. Use a DCF or a multiples approach for a non-paying company."
        );
      }
      if (dividendGrowth > requiredReturn - 0.02 && usable) {
        warnings.push(
          "Dividend growth is very close to the required return. Small changes in either input cause enormous swings in the value; the result is not robust."
        );
      }
      if (dividendGrowth > 0.08) {
        warnings.push(
          "Sustained dividend growth above roughly 8% is unusual for a mature company. Check whether the payout ratio and earnings growth can support it."
        );
      }

      const chartLabels = [];
      const chartValues = [];
      for (let rate = 4; rate <= 16.0001; rate += 1) {
        const r = rate / 100;
        chartLabels.push(`${rate}%`);
        chartValues.push(r > dividendGrowth ? nextDividend / (r - dividendGrowth) : 0);
      }
      chart = {
        type: "line",
        title: "Value per share vs. required return",
        subtitle: "The Gordon model is very sensitive to the gap between the required return and dividend growth.",
        labels: chartLabels,
        fmt: "money",
        reference: { value: price, label: "Current price" },
        series: [{ name: "DDM value per share", values: chartValues, fill: true }],
      };
      table = {
        title: "Dividend projection",
        columns: ["Year", "Dividend per share", "Present value"],
        rows: Array.from({ length: 5 }, (_, index) => {
          const year = index + 1;
          const projected = dividend * Math.pow(1 + dividendGrowth, year);
          return [
            String(year),
            money(projected, 2),
            money(projected / Math.pow(1 + requiredReturn, year), 2),
          ];
        }),
      };
    } else {
      enterpriseValue = ebitda * multiple;
      equityValue = enterpriseValue - netDebt;
      perShare = shares > 0 ? equityValue / shares : 0;
      impliedMultiple = multiple;

      if (ebitda <= 0) {
        warnings.push(
          "EBITDA is zero, so the multiple produces a $0 enterprise value. A multiple needs a positive earnings base to be meaningful."
        );
      }
      if (equityValue < 0) {
        warnings.push(
          `Net debt of ${money(netDebt)} exceeds the multiple-based enterprise value. Equity value is negative; the debt load is the story here, not the multiple.`
        );
      }
      if (multiple > 20) {
        warnings.push(
          "A multiple above 20× EBITDA is high for most mature businesses. Check whether the comparison set, growth and margins justify it."
        );
      }

      const chartLabels = [];
      const chartValues = [];
      const center = multiple > 0 ? multiple : 8;
      for (let step = 0; step < 7; step += 1) {
        const candidate = Math.max(0, center * 0.5 + (center * step) / 6);
        const ev = ebitda * candidate;
        const equity = ev - netDebt;
        chartLabels.push(`${candidate.toFixed(1)}×`);
        chartValues.push(shares > 0 ? equity / shares : 0);
      }
      chart = {
        type: "line",
        title: "Value per share vs. EBITDA multiple",
        subtitle: "Each extra turn of EBITDA adds the same enterprise value; the per-share effect depends on net debt and share count.",
        labels: chartLabels,
        fmt: "money",
        reference: { value: price, label: "Current price" },
        series: [{ name: "Value per share", values: chartValues, fill: true }],
      };
      const scenarios = [0.75, 1, 1.25, 1.5];
      table = {
        title: "Multiple scenarios",
        columns: ["Scenario", "Multiple", "Enterprise value", "Equity value", "Value per share"],
        rows: scenarios.map((factor) => {
          const candidate = multiple * factor;
          const ev = ebitda * candidate;
          const equity = ev - netDebt;
          return [
            `${Math.round(factor * 100)}% of base`,
            `${candidate.toFixed(1)}×`,
            money(ev),
            money(equity),
            money(shares > 0 ? equity / shares : 0, 2),
          ];
        }),
      };
    }

    const upside = price > 0 ? ((perShare - price) / price) * 100 : 0;
    const modeLabel =
      mode === "dcf"
        ? "Discounted cash flow"
        : mode === "ddm"
          ? "Dividend discount model"
          : "EBITDA multiple";

    if (shares <= 0) {
      warnings.push("Shares outstanding is zero, so a per-share value cannot be calculated.");
    }
    if (price <= 0) {
      warnings.push("Enter a current share price to see the upside or downside versus the model value.");
    }

    const row = (label, value, total = false) =>
      total ? { label, value, total: true } : { label, value };

    return {
      hero: {
        label: `${modeLabel} value per share`,
        value: money(perShare, 2),
        note:
          mode === "dcf"
            ? `${money(enterpriseValue)} enterprise value at a ${pct(
                discount * 100,
                1
              )} discount rate and ${pct(terminalGrowth * 100, 1)} terminal growth.`
            : mode === "ddm"
              ? `A ${money(dividend, 2)} dividend growing ${pct(
                  dividendGrowth * 100,
                  1
                )} a year, discounted at ${pct(requiredReturn * 100, 1)}.`
              : `${money(ebitda)} of EBITDA at ${num(multiple, 1)}×, less ${money(
                  netDebt
                )} of net debt.`,
      },
      kpis: [
        {
          label: "Equity value",
          value: money(equityValue),
          note: "Enterprise value less net debt",
        },
        mode === "ddm"
          ? {
              label: "Next year's dividend",
              value: money(dividend * (1 + dividendGrowth), 2),
              note: "The cash flow the model capitalizes",
            }
          : {
              label: "Enterprise value",
              value: money(enterpriseValue),
              note: "Before the debt-and-cash bridge",
            },
        {
          label: "Upside vs. price",
          value: price > 0 ? pct(upside, 1) : "—",
          note: price > 0 ? `At a ${money(price, 2)} share price` : "Enter a share price",
        },
        mode === "dcf"
          ? {
              label: "Terminal value share",
              value: pct(terminalShare, 0),
              note: "Portion of enterprise value beyond the forecast",
            }
          : mode === "ddm"
            ? {
                label: "Implied dividend yield",
                value: perShare > 0 ? pct((dividend * (1 + dividendGrowth) * 100) / perShare, 2) : "—",
                note: "Next year's dividend divided by the model value",
              }
            : {
                label: "Implied EV / EBITDA",
                value: `${num(impliedMultiple, 1)}×`,
                note: "The multiple used in this scenario",
              },
      ],
      rows: [
        row("Valuation method", modeLabel),
        row("Revenue", mode === "dcf" ? money(revenue) : "—"),
        row("EBITDA", mode === "multiples" ? money(ebitda) : "—"),
        row(
          "Starting free cash flow",
          mode === "dcf" ? money(revenue * margin * (1 - taxRate)) : "—"
        ),
        row("Revenue growth", mode === "dcf" ? pct(growth * 100, 1) : "—"),
        row("Discount rate", mode === "dcf" ? pct(discount * 100, 1) : "—"),
        row(
          "Terminal growth",
          mode === "dcf" ? pct(terminalGrowth * 100, 2) : "—"
        ),
        row(
          "Current dividend",
          mode === "ddm" ? money(dividend, 2) : "—"
        ),
        row(
          "Dividend growth",
          mode === "ddm" ? pct(dividendGrowth * 100, 1) : "—"
        ),
        row(
          "Required return",
          mode === "ddm" ? pct(requiredReturn * 100, 1) : "—"
        ),
        row("EV / EBITDA multiple", mode === "multiples" ? `${num(multiple, 1)}×` : "—"),
        row("Enterprise value", money(enterpriseValue), true),
        row("Net debt", money(netDebt)),
        row("Equity value", money(equityValue), true),
        row("Shares outstanding", num(shares)),
        row("Value per share", money(perShare, 2), true),
        row("Current price", price > 0 ? money(price, 2) : "—"),
        row("Upside / downside", price > 0 ? pct(upside, 1) : "—"),
        mode === "ddm"
          ? row(
              "Implied dividend yield",
              perShare > 0
                ? pct((dividend * (1 + dividendGrowth) * 100) / perShare, 2)
                : "—"
            )
          : row(
              "Implied EV / EBITDA",
              impliedMultiple > 0 ? `${num(impliedMultiple, 1)}×` : "—"
            ),
      ],
      breakdownTitle: "From the metric to value per share",
      warnings,
      charts: chart ? [chart] : [],
      table,
      notes: [
        "A DCF is only as good as its assumptions. The explicit forecast, the discount rate and the terminal growth rate all matter, and the terminal value often accounts for most of the answer. Small changes in the discount rate or terminal growth produce large changes in value.",
        "The DCF here uses EBIT after tax as a proxy for free cash flow. It does not subtract capital expenditures, working-capital investment, stock-based compensation or acquisitions. A fuller model would build free cash flow from the cash-flow statement.",
        "The dividend discount model is a Gordon growth model: value = next year's dividend ÷ (required return − growth). It assumes dividends grow at a constant rate forever and that the required return exceeds that growth rate. It is a poor fit for companies that do not pay dividends or whose growth is uneven.",
        "An EBITDA multiple is a relative valuation, not an intrinsic one. It says what the market pays for a comparable business, not what the cash flows are worth. The comparison set, size, growth, margins, customer concentration and deal terms all affect the appropriate multiple.",
        "Enterprise value is before debt and cash; equity value subtracts net debt. The per-share value divides equity value by the share count. Diluted shares, options, preferred stock, minority interests, leases and transaction costs can all change the bridge.",
        "The current price is only a comparison point. A model value above the price does not mean the stock is a bargain, and a value below it does not mean the stock is overpriced; the market may be using different assumptions or may be wrong.",
        "This page is an educational model, not an appraisal, fairness opinion or investment recommendation. For a transaction or a tax valuation, use a qualified appraiser or advisor who can review the actual financial statements and deal terms.",
      ],
      links: [
        {
          label: "Small business multiples",
          description: "Build a revenue or EBITDA range with a low, mid and high multiple.",
          href: "#/business-valuation",
        },
        {
          label: "Dividend income",
          description: "See how a dividend grows and what it produces over time.",
          href: "#/dividend",
        },
        {
          label: "Compound growth",
          description: "Check the return assumptions behind any valuation.",
          href: "#/investing",
        },
        {
          label: "CAGR",
          description: "Measure the growth rate a business or investment actually delivered.",
          href: "#/cagr",
        },
      ],
    };
  },
};
