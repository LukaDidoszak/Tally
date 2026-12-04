import { netInvestmentIncomeTax } from "../lib/capital-gains.js";
import { money, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married filing jointly" },
];

const YIELD_POINTS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export default {
  id: "dividend-tax",
  navTitle: "Dividend tax",
  title: "Dividend Tax & After-Tax Yield Calculator",
  category: "investing",
  icon: "coins",
  blurb: "Qualified vs. ordinary dividends, NIIT and what actually reaches you.",
  lede: "A dividend yield is quoted before tax. Qualified dividends can be taxed at long-term capital-gains rates, ordinary dividends at your income rate, and high earners also owe the 3.8% net investment income tax. Enter a position and see the after-tax income it really produces.",

  fields: [
    {
      key: "investment",
      label: "Amount invested",
      type: "money",
      value: 100000,
      min: 0,
      step: 1000,
      group: "The position",
      slider: { min: 1000, max: 1000000, step: 1000 },
    },
    {
      key: "yieldPct",
      label: "Dividend yield",
      type: "percent",
      value: 3.5,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "Annual dividends divided by the current market value.",
      group: "The position",
      slider: { min: 0, max: 10, step: 0.1 },
    },
    {
      key: "qualifiedShare",
      label: "Share of dividends that are qualified",
      type: "percent",
      value: 80,
      min: 0,
      max: 100,
      step: 5,
      hint: "Qualified dividends generally require a US corporation (or qualifying foreign stock) and a holding period around the ex-dividend date.",
      group: "Tax treatment",
    },
    {
      key: "holdingQualified",
      label: "Holding period met",
      type: "toggle",
      value: true,
      hint: "If off, all dividends are treated as ordinary, even the ones that would otherwise qualify.",
      group: "Tax treatment",
    },
    {
      key: "ordinaryRate",
      label: "Ordinary income tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 1,
      hint: "Your marginal federal rate on ordinary income.",
      group: "Tax treatment",
    },
    {
      key: "ltcgRate",
      label: "Long-term capital-gains rate",
      type: "percent",
      value: 15,
      min: 0,
      max: 30,
      step: 1,
      group: "Tax treatment",
    },
    {
      key: "niitEnabled",
      label: "Include the 3.8% NIIT",
      type: "toggle",
      value: true,
      hint: "The net investment income tax applies above $200,000 single or $250,000 married MAGI.",
      group: "Tax treatment",
    },
    {
      key: "magi",
      label: "Modified adjusted gross income",
      type: "money",
      value: 220000,
      min: 0,
      step: 1000,
      group: "Tax treatment",
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: STATUS_OPTIONS,
      group: "Tax treatment",
    },
    {
      key: "stateRate",
      label: "State income tax rate",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Most states tax dividends as ordinary income. A few have no income tax.",
      group: "Tax treatment",
    },
  ],

  compute(v) {
    const investment = positive(v.investment);
    const yieldPct = Math.min(20, Math.max(0, Number(v.yieldPct) || 0));
    const qualifiedShare = Math.min(100, Math.max(0, Number(v.qualifiedShare) || 0));
    const holdingQualified = Boolean(v.holdingQualified);
    const ordinaryRate = Math.min(50, Math.max(0, Number(v.ordinaryRate) || 0));
    const ltcgRate = Math.min(30, Math.max(0, Number(v.ltcgRate) || 0));
    const stateRate = Math.min(15, Math.max(0, Number(v.stateRate) || 0));
    const magi = positive(v.magi);
    const status =
      STATUS_OPTIONS.find((option) => option.value === v.filingStatus)?.value || "single";
    const niitEnabled = Boolean(v.niitEnabled);

    const dividends = (investment * yieldPct) / 100;
    const qualified = holdingQualified ? (dividends * qualifiedShare) / 100 : 0;
    const ordinary = dividends - qualified;
    const qualifiedTax = (qualified * ltcgRate) / 100;
    const ordinaryTax = (ordinary * ordinaryRate) / 100;
    const federalTax = qualifiedTax + ordinaryTax;
    const niit = niitEnabled
      ? netInvestmentIncomeTax({
          magi,
          netInvestmentIncome: dividends,
          status,
        })
      : { tax: 0, base: 0, threshold: 0, rate: 0.038 };
    const stateTax = (dividends * stateRate) / 100;
    const totalTax = federalTax + niit.tax + stateTax;
    const afterTax = Math.max(0, dividends - totalTax);
    const afterTaxYield = investment > 0 ? (afterTax / investment) * 100 : 0;
    const drag = dividends > 0 ? (totalTax / dividends) * 100 : 0;
    const taxPerTenThousand = investment > 0 ? (totalTax / investment) * 10000 : 0;

    const grossPath = YIELD_POINTS.map((value) => (investment * value) / 100);
    const afterTaxPath = YIELD_POINTS.map((value) => {
      const gross = (investment * value) / 100;
      return Math.max(0, gross * (1 - drag / 100));
    });

    const tableRows = [2, 3, 4, 5].map((value) => {
      const gross = (investment * value) / 100;
      const tax = gross * (drag / 100);
      const net = Math.max(0, gross - tax);
      return [
        pct(value, 1),
        money(gross),
        money(tax),
        money(net),
        pct(investment > 0 ? (net / investment) * 100 : 0, 2),
      ];
    });

    const warnings = [];
    if (investment <= 0) {
      warnings.push("Enter an amount invested to see the after-tax dividend income.");
    }
    if (dividends > 0 && qualifiedShare > 0 && !holdingQualified) {
      warnings.push(
        "The holding period is marked as not met, so all dividends are taxed at ordinary rates even though part of the payout would otherwise be qualified."
      );
    }
    if (niit.tax > 0) {
      warnings.push(
        `The 3.8% NIIT adds ${money(niit.tax)} because ${money(
          niit.base
        )} of dividends sit above the ${money(niit.threshold)} MAGI threshold for this filing status.`
      );
    }
    if (yieldPct > 8) {
      warnings.push(
        `${pct(
          yieldPct,
          1
        )} is a very high yield. Check the payout ratio and the price history; a falling share price can produce a high yield right before a cut.`
      );
    }
    if (stateRate === 0) {
      warnings.push(
        "State tax is set to zero. That fits a no-income-tax state, but most states tax dividends as ordinary income."
      );
    }
    if (investment > 0 && dividends === 0) {
      warnings.push("The yield is zero, so there is no dividend income or tax to show.");
    }

    return {
      hero: {
        label: "After-tax dividend income",
        value: money(afterTax),
        note:
          dividends > 0
            ? `${money(dividends)} gross, ${money(totalTax)} of tax, ${pct(
                afterTaxYield,
                2
              )} after-tax yield.`
            : "Set a yield above zero to see the income.",
      },
      kpis: [
        {
          label: "Gross dividends",
          value: money(dividends),
          note: `${pct(yieldPct, 2)} on ${money(investment)}`,
        },
        {
          label: "Total tax",
          value: money(totalTax),
          note: `${pct(drag, 1)} of the dividend`,
        },
        {
          label: "After-tax income",
          value: money(afterTax),
          note: `${pct(afterTaxYield, 2)} after-tax yield`,
        },
        {
          label: "Qualified share",
          value: pct(dividends > 0 ? (qualified / dividends) * 100 : 0, 0),
          note: `Taxed at ${pct(ltcgRate, 0)}`,
        },
      ],
      rows: [
        { label: "Amount invested", value: money(investment) },
        { label: "Dividend yield", value: pct(yieldPct, 2) },
        { label: "Gross annual dividends", value: money(dividends) },
        { label: "Qualified dividends", value: money(qualified) },
        { label: "Ordinary dividends", value: money(ordinary) },
        {
          label: `Federal tax on qualified (${pct(ltcgRate, 0)})`,
          value: money(qualifiedTax),
        },
        {
          label: `Federal tax on ordinary (${pct(ordinaryRate, 0)})`,
          value: money(ordinaryTax),
        },
        { label: "Net investment income tax", value: money(niit.tax) },
        {
          label: `State tax (${pct(stateRate, 1)})`,
          value: money(stateTax),
        },
        { label: "Total tax", value: money(totalTax), total: true },
        { label: "After-tax dividend income", value: money(afterTax), total: true },
        { label: "After-tax yield", value: pct(afterTaxYield, 2) },
        { label: "Tax drag", value: pct(drag, 1) },
        { label: "Tax per $10,000 invested", value: money(taxPerTenThousand) },
        {
          label: "Keep per $1 of dividends",
          value: dividends > 0 ? `$${(afterTax / dividends).toFixed(2)}` : "—",
        },
      ],
      breakdownTitle: "From gross dividend to money kept",
      warnings,
      charts: [
        {
          type: "line",
          title: "Dividend income by yield",
          subtitle:
            "Gross income and what remains after the same tax rates, on this position size.",
          labels: YIELD_POINTS.map((value) => pct(value, 0)),
          fmt: "money",
          series: [
            { name: "Gross", values: grossPath, fill: true },
            { name: "After tax", values: afterTaxPath, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "After-tax income at other yields",
        columns: ["Yield", "Gross dividends", "Tax", "After tax", "After-tax yield"],
        rows: tableRows,
      },
      notes: [
        "Qualified dividends are taxed at 0%, 15% or 20% depending on taxable income. This page applies the rate you enter flatly; it does not stack the dividend on top of your other income to find the exact band.",
        "The qualified holding period is generally more than 60 days during the 121-day window beginning 60 days before the ex-dividend date. Preferred stock and some foreign shares have different rules. If the period is not met, the dividend is ordinary.",
        "The 3.8% net investment income tax applies to the lesser of net investment income or MAGI above $200,000 single or $250,000 married filing jointly. Those thresholds are not indexed for inflation.",
        "State tax is modeled as a flat rate on the full dividend. Most states tax dividends as ordinary income; a few have preferential rates or exemptions, and some municipalities add their own tax.",
        "Foreign dividends may face withholding tax in the source country. A foreign tax credit can offset some of it, but the credit and its limits are not modeled here.",
        "Dividends are taxable when paid, even if you reinvest them through a DRIP. Reinvested dividends also raise your cost basis, which reduces the capital gain when you eventually sell.",
        "A return of capital, a special distribution or a REIT distribution can be taxed differently. Check the fund's year-end tax statement rather than assuming every payout is a qualified dividend.",
        "This is a planning estimate, not tax advice. Your actual Form 1099-DIV and Form 1040 may differ.",
      ],
      links: [
        {
          label: "Project dividend income",
          description: "See how reinvesting dividends compounds the position over time.",
          href: "#/dividend",
        },
        {
          label: "Check the capital-gains rates",
          description: "Qualified dividends share the long-term capital-gains schedule.",
          href: "#/capital-gains",
        },
        {
          label: "Plan the estimated tax payments",
          description: "Dividends can create an underpayment if no tax is withheld.",
          href: "#/tax-payments",
        },
        {
          label: "Compare with tax-advantaged investing",
          description: "See how a retirement account changes the after-tax result.",
          href: "#/investing",
        },
      ],
    };
  },
};
