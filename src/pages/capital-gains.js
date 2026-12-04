import federal2026 from "../data/tax/federal-2026.js";
import { federalTax, STD_DEDUCTION } from "../lib/finance.js";
import { longTermGainTax, netInvestmentIncomeTax } from "../lib/capital-gains.js";
import { money, pct } from "../lib/format.js";

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married filing jointly" },
  { value: "hoh", label: "Head of household" },
];

const STATUS_LABEL = {
  single: "Single",
  married: "Married filing jointly",
  hoh: "Head of household",
};

const GAIN_POINTS = Array.from({ length: 11 }, (_, index) => index * 25000);

function taxOnShortGain(ordinaryTaxable, gain, status) {
  return Math.max(
    0,
    federalTax(ordinaryTaxable + Math.max(0, gain), status).tax -
      federalTax(ordinaryTaxable, status).tax
  );
}

function taxableGains({ ordinaryIncome, shortTermGain, longTermGain, status }) {
  const deduction = STD_DEDUCTION[status];
  const ordinaryTaxable = Math.max(0, ordinaryIncome - deduction);
  const deductionAfterOrdinary = Math.max(0, deduction - ordinaryIncome);
  const shortTermTaxable = Math.max(0, shortTermGain - deductionAfterOrdinary);
  const deductionAfterShortTerm = Math.max(
    0,
    deductionAfterOrdinary - shortTermGain
  );
  const longTermTaxable = Math.max(0, longTermGain - deductionAfterShortTerm);
  return { deduction, ordinaryTaxable, shortTermTaxable, longTermTaxable };
}

function gainTaxAtSize(gain, longTerm, { ordinaryIncome, status }) {
  const parts = taxableGains({
    ordinaryIncome,
    shortTermGain: longTerm ? 0 : gain,
    longTermGain: longTerm ? gain : 0,
    status,
  });
  const tax = longTerm
    ? longTermGainTax({
        ordinaryTaxable: parts.ordinaryTaxable + parts.shortTermTaxable,
        longTermGain: parts.longTermTaxable,
        status,
      }).tax
    : taxOnShortGain(parts.ordinaryTaxable, parts.shortTermTaxable, status);
  const niit = netInvestmentIncomeTax({
    magi: ordinaryIncome + gain,
    netInvestmentIncome: gain,
    status,
  }).tax;
  return tax + niit;
}

export default {
  id: "capital-gains",
  navTitle: "Capital gains",
  title: "Capital Gains Tax & NIIT Calculator",
  category: "planning",
  icon: "chart",
  blurb: "Long-term vs. short-term tax, the 0/15/20% bands and the 3.8% NIIT.",
  lede: "Selling an investment can trigger two different federal tax schedules: long-term gains get 0%, 15% or 20% rates, while short-term gains are taxed like ordinary income. Stack a gain on your income, see the difference, and check whether the 3.8% net investment income tax applies.",

  sources: [
    { label: "IRS Rev. Proc. 2025-32", url: federal2026.meta.sourceUrl },
  ],

  fields: [
    {
      key: "ordinaryIncome",
      label: "Ordinary income",
      type: "money",
      value: 100000,
      min: 0,
      step: 1000,
      hint: "Wages, interest, business income and other income taxed at ordinary rates.",
      group: "Your income",
      slider: { min: 0, max: 500000, step: 1000 },
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: STATUS_OPTIONS,
      group: "Your income",
    },
    {
      key: "longTermGain",
      label: "Long-term gain",
      type: "money",
      value: 30000,
      min: 0,
      step: 1000,
      hint: "Assets held more than one year. Qualified dividends use the same rates.",
      group: "The sale",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "shortTermGain",
      label: "Short-term gain",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Assets held one year or less. Taxed as ordinary income.",
      group: "The sale",
      slider: { min: 0, max: 250000, step: 1000 },
    },
  ],

  compute(v) {
    const ordinaryIncome = Math.max(0, Number(v.ordinaryIncome) || 0);
    const longTermGain = Math.max(0, Number(v.longTermGain) || 0);
    const shortTermGain = Math.max(0, Number(v.shortTermGain) || 0);
    const status = STATUS_OPTIONS.some((option) => option.value === v.filingStatus)
      ? v.filingStatus
      : "single";
    const standardDeduction = STD_DEDUCTION[status];
    const parts = taxableGains({
      ordinaryIncome,
      shortTermGain,
      longTermGain,
      status,
    });
    const ordinaryTaxable = parts.ordinaryTaxable;
    const ordinaryTax = federalTax(ordinaryTaxable, status);
    const shortTermTax = taxOnShortGain(
      ordinaryTaxable,
      parts.shortTermTaxable,
      status
    );
    const ltcg = longTermGainTax({
      ordinaryTaxable: ordinaryTaxable + parts.shortTermTaxable,
      longTermGain: parts.longTermTaxable,
      status,
    });
    const niit = netInvestmentIncomeTax({
      magi: ordinaryIncome + longTermGain + shortTermGain,
      netInvestmentIncome: longTermGain + shortTermGain,
      status,
    });
    const totalFederal = ordinaryTax.tax + shortTermTax + ltcg.tax + niit.tax;
    const gainTax = shortTermTax + ltcg.tax + niit.tax;
    const combinedGains = longTermGain + shortTermGain;
    const allShortParts = taxableGains({
      ordinaryIncome,
      shortTermGain: shortTermGain + longTermGain,
      longTermGain: 0,
      status,
    });
    const allShortTax = taxOnShortGain(
      allShortParts.ordinaryTaxable,
      allShortParts.shortTermTaxable,
      status
    );
    const allShortWithNiit = allShortTax + niit.tax;
    const longTermSaving = allShortWithNiit - gainTax;
    const totalIncome = ordinaryIncome + combinedGains;
    const effectiveRate = totalIncome > 0 ? (totalFederal / totalIncome) * 100 : 0;
    const marginalRate = ordinaryTax.marginal * 100;

    const longChart = GAIN_POINTS.map((point) => point);
    const shortSeries = GAIN_POINTS.map((point) =>
      gainTaxAtSize(point, false, { ordinaryIncome, status })
    );
    const longSeries = GAIN_POINTS.map((point) =>
      gainTaxAtSize(point, true, { ordinaryIncome, status })
    );

    const rows = [
      { label: "Ordinary income", value: money(ordinaryIncome) },
      { label: `Standard deduction (${STATUS_LABEL[status]})`, value: money(standardDeduction) },
      { label: "Ordinary taxable income", value: money(ordinaryTaxable) },
      { label: "Federal tax on ordinary income", value: money(ordinaryTax.tax) },
      { label: "Long-term gain", value: money(longTermGain) },
      { label: "Short-term gain", value: money(shortTermGain) },
      { label: "Taxable long-term gain", value: money(parts.longTermTaxable) },
      { label: "Taxable short-term gain", value: money(parts.shortTermTaxable) },
      { label: "Tax on short-term gain", value: money(shortTermTax) },
      { label: "Tax on long-term gain", value: money(ltcg.tax) },
      { label: "Net investment income tax", value: money(niit.tax) },
      { label: "Total federal tax", value: money(totalFederal), total: true },
      { label: "Effective rate on total income", value: pct(effectiveRate, 1) },
      { label: "Tax if both gains were short-term", value: money(allShortWithNiit) },
      {
        label:
          longTermSaving >= 0
            ? "Long-term holding saves"
            : "Long-term holding costs extra",
        value: money(Math.abs(longTermSaving)),
      },
    ];

    const warnings = [];
    if (combinedGains === 0) {
      warnings.push("Enter a long-term or short-term gain to price the sale.");
    }
    if (shortTermGain > 0) {
      warnings.push(
        "Short-term gains are added to ordinary income and can push your long-term gain into a higher capital-gains band. The standard deduction is applied to ordinary income first, then to short-term gains and long-term gains."
      );
    }
    if (niit.tax > 0) {
      warnings.push(
        `The 3.8% NIIT applies to ${money(niit.base)} of net investment income because MAGI is above ${money(
          niit.threshold
        )} for this filing status.`
      );
    }
    if (ltcg.twentyAmount > 0) {
      warnings.push(
        "Part of this gain reaches the 20% long-term capital-gains band because total taxable income is above the 15% ceiling."
      );
    }

    return {
      hero: {
        label: "Federal tax on the gains",
        value: money(gainTax),
        note:
          combinedGains > 0
            ? `${money(ltcg.tax)} long-term, ${money(shortTermTax)} short-term and ${money(
                niit.tax
              )} NIIT on ${money(combinedGains)} of gains.`
            : "No gains entered yet.",
      },
      kpis: [
        {
          label: "Long-term tax",
          value: money(ltcg.tax),
          note:
            ltcg.rows.length > 0
              ? ltcg.rows.map((row) => `${pct(row.rate * 100, 0)} on ${money(row.amount)}`).join(" · ")
              : "No long-term gain",
        },
        {
          label: "Short-term tax",
          value: money(shortTermTax),
          note: shortTermGain > 0 ? `At a ${pct(marginalRate, 1)} marginal rate` : "No short-term gain",
        },
        {
          label: "NIIT",
          value: money(niit.tax),
          note:
            niit.tax > 0
              ? `3.8% of ${money(niit.base)}`
              : `MAGI below ${money(niit.threshold)}`,
        },
        {
          label: "Effective rate",
          value: pct(effectiveRate, 1),
          note: "Total federal tax ÷ total income",
        },
      ],
      rows,
      breakdownTitle: "From income to the tax on the sale",
      warnings,
      charts: [
        {
          type: "line",
          title: "Tax on a gain as it grows",
          subtitle:
            "Long-term rates are 0%, 15% and 20%; short-term gains follow ordinary brackets. Both lines include NIIT where it applies.",
          labels: longChart.map((point) => (point === 0 ? "$0" : `$${point / 1000}k`)),
          fmt: "money",
          series: [
            { name: "Long-term", values: longSeries, fill: true },
            { name: "Short-term", values: shortSeries, color: "var(--chart-2)", dash: true },
          ],
        },
        {
          type: "stacked",
          title: "Current federal tax bill",
          subtitle: "Ordinary income tax plus the tax on each kind of gain.",
          labels: ["Current"],
          fmt: "money",
          series: [
            { name: "Ordinary tax", values: [ordinaryTax.tax] },
            { name: "Short-term tax", values: [shortTermTax], color: "var(--chart-2)" },
            { name: "Long-term tax", values: [ltcg.tax], color: "var(--chart-3)" },
            { name: "NIIT", values: [niit.tax], color: "var(--chart-4)" },
          ],
        },
      ],
      table: {
        title: "Long-term capital-gains bracket detail",
        columns: ["Rate", "Amount in band", "Tax"],
        rows:
          ltcg.rows.length > 0
            ? ltcg.rows.map((row) => [pct(row.rate * 100, 0), money(row.amount), money(row.tax)])
            : [["—", "No long-term gain", "$0"]],
      },
      notes: [
        "Uses 2026 federal ordinary brackets and standard deductions from IRS Rev. Proc. 2025-32, and the 2026 long-term capital-gains breakpoints: $49,450 / $545,500 single, $98,900 / $613,700 married filing jointly and $66,200 / $579,600 head of household.",
        "Long-term gains and qualified dividends stack on top of ordinary taxable income. The 0% band is not a free allowance that applies to the whole gain; only the portion that fits below the threshold gets that rate.",
        "Short-term gains are taxed at ordinary rates and also raise the starting point for the long-term gain, which can push more of it into the 15% or 20% band. The standard deduction offsets ordinary income first, then short-term gains, then long-term gains.",
        "The 3.8% net investment income tax applies to the lesser of net investment income or MAGI above $200,000 single/head of household or $250,000 married filing jointly. Those thresholds are not indexed.",
        "State income tax, local tax, the alternative minimum tax and the additional Medicare tax on wages are not included. Some states tax capital gains as ordinary income; others have their own rates or exemptions.",
        "The model does not net capital losses, carry forward losses, apply the $3,000 ordinary-loss deduction, or handle qualified small-business stock, collectibles, section 1250 gain or opportunity-zone investments. Those can change the rate that applies.",
        "Only the standard deduction is modeled. Itemized deductions, credits and other income adjustments can change taxable income and the band where the gain lands.",
        "This is a planning estimate, not a tax return. The actual Schedule D and Form 8960 can differ with your full return.",
      ],
      links: [
        {
          label: "Estimate your ordinary tax",
          description: "See the full federal and state picture without a gain.",
          href: "#/federal-tax",
        },
        {
          label: "Check the NIIT on retirement income",
          description: "See how Social Security and Medicare premiums interact with MAGI.",
          href: "#/social-security-tax",
        },
        {
          label: "Compare a taxable account with a 401(k)",
          description: "Put the after-tax return in a longer-term context.",
          href: "#/roth-vs-traditional",
        },
      ],
    };
  },
};
