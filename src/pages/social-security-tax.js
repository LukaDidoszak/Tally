import { data as SS, meta as SS_META } from "../data/benefits/social-security-2026.js";
import { STD_DEDUCTION, federalTax } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";
import { irmaaBand, taxableSocialSecurity } from "../lib/social-security.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function statusLabel(status) {
  return status === "married" ? "Married filing jointly" : status === "hoh" ? "Head of household" : "Single";
}

function bandLimit(value, exclusive = false) {
  if (value === null) return "No limit";
  return exclusive ? `Under ${money(value)}` : money(value);
}

export default {
  id: "social-security-tax",
  navTitle: "SS tax & IRMAA",
  title: "Social Security Taxation & Medicare IRMAA",
  category: "planning",
  icon: "shield",
  blurb: "How much of your benefit is taxable, and what Medicare will cost.",
  lede: "Social Security is not automatically tax-free, and higher income can raise your Medicare Part B and Part D premiums. Enter your benefit and other income to see the taxable share, the federal tax and the IRMAA band.",

  sources: [
    { label: "IRS Publication 915", url: "https://www.irs.gov/publications/p915" },
    { label: "CMS 2026 Medicare premiums", url: SS_META.extractUrl },
  ],

  fields: [
    {
      key: "ssBenefit",
      label: "Annual Social Security benefit",
      type: "money",
      value: 30000,
      min: 0,
      step: 500,
      group: "Income",
      slider: { min: 0, max: 80000, step: 500 },
    },
    {
      key: "otherIncome",
      label: "Other taxable income",
      type: "money",
      value: 30000,
      min: 0,
      step: 1000,
      hint: "Wages, pensions, IRA withdrawals, interest and dividends before deductions.",
      group: "Income",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "taxExemptInterest",
      label: "Tax-exempt interest",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      hint: "Municipal bond interest. It is not taxable income, but it still counts for Social Security taxation and IRMAA.",
      group: "Income",
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: [
        { value: "single", label: "Single" },
        { value: "married", label: "Married filing jointly" },
        { value: "hoh", label: "Head of household" },
      ],
      group: "Taxes",
    },
    {
      key: "age",
      label: "Age",
      type: "number",
      value: 67,
      min: 0,
      max: 120,
      step: 1,
      suffix: "yrs",
      hint: "IRMAA applies to Medicare enrollees; the standard Part B premium is shown for planning.",
      group: "Taxes",
    },
  ],

  compute(v) {
    const ssBenefit = Math.max(0, toNumber(v.ssBenefit));
    const otherIncome = Math.max(0, toNumber(v.otherIncome));
    const taxExemptInterest = Math.max(0, toNumber(v.taxExemptInterest));
    const status = ["single", "married", "hoh"].includes(v.filingStatus) ? v.filingStatus : "single";
    const age = clamp(Math.round(toNumber(v.age)), 0, 120);

    const ssTax = taxableSocialSecurity({
      ssBenefit,
      otherIncome,
      taxExemptInterest,
      filingStatus: status,
    });
    const agi = otherIncome + ssTax.taxable;
    const standardDeduction = STD_DEDUCTION[status] ?? STD_DEDUCTION.single;
    const taxableIncome = Math.max(0, agi - standardDeduction);
    const federal = federalTax(taxableIncome, status);
    const magi = agi + taxExemptInterest;
    const irmaa = irmaaBand(magi, status);
    const irmaaLabel = irmaa.index === 0 ? "Standard" : `Tier ${irmaa.index}`;
    const taxableShare = ssBenefit > 0 ? (ssTax.taxable / ssBenefit) * 100 : 0;

    const chartLabels = [];
    const chartTaxable = [];
    for (let income = 0; income <= 150000; income += 5000) {
      chartLabels.push(money(income));
      chartTaxable.push(
        taxableSocialSecurity({
          ssBenefit,
          otherIncome: income,
          taxExemptInterest,
          filingStatus: status,
        }).taxable
      );
    }

    const irmaaLabels = ["Standard", "Tier 1", "Tier 2", "Tier 3", "Tier 4", "Tier 5"];
    const irmaaAnnual = SS.medicare.irmaa.map((band) => (band.partB + band.partD) * 12);
    const bandRows = SS.medicare.irmaa.map((band, index) => [
      bandLimit(band.singleMax, index === SS.medicare.irmaa.length - 2),
      bandLimit(band.marriedMax, index === SS.medicare.irmaa.length - 2),
      money(band.partB, 2),
      money(band.partD, 2),
      money((band.partB + band.partD) * 12),
      index === irmaa.index ? "Your band" : "",
    ]);

    const warnings = [];
    if (ssBenefit === 0) {
      warnings.push("No Social Security benefit is entered, so there is no taxable benefit to calculate.");
    }
    if (ssTax.taxable >= 0.85 * ssBenefit - 0.005 && ssBenefit > 0) {
      warnings.push(
        "At this income, the maximum 85% of the benefit is taxable. The other 15% stays tax-free for federal purposes."
      );
    }
    if (irmaa.index > 0) {
      warnings.push(
        `This MAGI falls in ${irmaaLabel}. IRMAA uses modified adjusted gross income from two years earlier, so a one-time Roth conversion or capital gain can raise Medicare premiums later.`
      );
    }
    if (age < 65) {
      warnings.push(
        "The IRMAA amount is shown for planning. Medicare eligibility generally begins at 65, and the premium depends on the year you enroll."
      );
    }
    if (taxExemptInterest > 0) {
      warnings.push(
        "Tax-exempt interest does not appear in taxable income, but it still counts in provisional income and in the IRMAA MAGI calculation."
      );
    }
    if (status === "married" && ssBenefit > 0) {
      warnings.push(
        "This models one person's benefit and income. A married couple's joint return combines both spouses' benefits and income, and each spouse may owe a separate Part B premium."
      );
    }

    return {
      hero: {
        label: "Taxable Social Security",
        value: money(ssTax.taxable),
        note: `${pct(taxableShare, 1)} of your ${money(
          ssBenefit
        )} benefit is included in federal taxable income. Provisional income is ${money(ssTax.provisionalIncome)}.`,
      },
      kpis: [
        {
          label: "Provisional income",
          value: money(ssTax.provisionalIncome),
          note: `Thresholds: ${money(ssTax.base1)} and ${money(ssTax.base2)}`,
        },
        {
          label: "Federal income tax",
          value: money(federal.tax),
          note: `${pct(federal.effective * 100, 1)} effective on ${money(taxableIncome)} taxable`,
        },
        {
          label: "Part B premium",
          value: money(irmaa.partB, 2),
          note: `${irmaaLabel} · ${money(irmaa.partB * 12)} a year`,
        },
        {
          label: "Annual Medicare",
          value: money(irmaa.annualTotal),
          note: `Part B + Part D${irmaa.index > 0 ? " with IRMAA" : ", standard premium"}`,
        },
      ],
      rows: [
        { label: "Social Security benefit", value: money(ssBenefit) },
        { label: "Other taxable income", value: money(otherIncome) },
        { label: "Tax-exempt interest", value: money(taxExemptInterest) },
        { label: "Provisional income", value: money(ssTax.provisionalIncome) },
        { label: "First threshold", value: money(ssTax.base1) },
        { label: "Second threshold", value: money(ssTax.base2) },
        { label: "Taxable Social Security", value: money(ssTax.taxable), total: true },
        { label: "Adjusted gross income (AGI)", value: money(agi) },
        { label: `${statusLabel(status)} standard deduction`, value: money(standardDeduction) },
        { label: "Federal taxable income", value: money(taxableIncome) },
        { label: "Federal income tax", value: money(federal.tax) },
        { label: "MAGI for IRMAA", value: money(magi) },
        { label: "IRMAA band", value: irmaaLabel },
        { label: "Part B monthly premium", value: money(irmaa.partB, 2) },
        { label: "Part D monthly surcharge", value: money(irmaa.partD, 2) },
        { label: "Annual Part B + D", value: money(irmaa.annualTotal), total: true },
        { label: "Annual surcharge above standard", value: money(irmaa.annualSurcharge) },
      ],
      breakdownTitle: "From benefit to taxable income",
      warnings,
      charts: [
        {
          type: "line",
          title: "Taxable Social Security vs. other income",
          subtitle: `Benefit held at ${money(ssBenefit)}; tax-exempt interest held at ${money(taxExemptInterest)}.`,
          labels: chartLabels,
          fmt: "money",
          series: [{ name: "Taxable benefit", values: chartTaxable, fill: true }],
        },
        {
          type: "bar",
          title: "Annual Medicare premium by IRMAA band",
          subtitle: "Part B plus the Part D income-related surcharge, per person. Plan premiums are extra.",
          labels: irmaaLabels,
          fmt: "money",
          series: [{ name: "Annual premium", values: irmaaAnnual, color: "var(--chart-2)" }],
        },
      ],
      table: {
        title: "2026 IRMAA bands",
        columns: ["Single MAGI", "Married MAGI", "Part B / mo", "Part D / mo", "Annual total", "Your band"],
        rows: bandRows,
      },
      notes: [
        "Provisional income is other taxable income plus tax-exempt interest plus half of the Social Security benefit. The 2026 thresholds are $25,000 and $34,000 for single and head of household filers, and $32,000 and $44,000 for married filing jointly.",
        "Below the first threshold none of the benefit is taxable. Between the thresholds, up to 50% is taxable. Above the second, up to 85% is taxable. The exact formula is applied here, not a flat 85%.",
        "IRMAA is based on modified adjusted gross income from two years earlier. The 2026 bands use 2024 MAGI. A life-changing event can justify a reduction request, but the calculator does not model that appeal.",
        "The standard deduction shown is the 2026 base amount. The additional standard deduction for age 65 and older, itemized deductions, credits and state income taxes are not included.",
        "Part B premiums are usually deducted from Social Security, so the cash benefit can be lower than the gross benefit. Part D plan premiums vary and are not included beyond the IRMAA surcharge.",
        "Married filing separately has a harsher IRMAA table and is not modeled. This page also does not include spousal or survivor benefits, the earnings test, or state taxation of Social Security.",
        "This is an estimate for planning, not a tax return or a Medicare premium notice. Check your Social Security statement and your Medicare plan materials.",
      ],
      links: [
        {
          label: "Compare claiming ages",
          description: "See the monthly benefit and break-even age before taxes.",
          href: "#/social-security",
        },
        {
          label: "Estimate federal income tax",
          description: "Add other income and deductions to see the full bracket.",
          href: "#/federal-tax",
        },
        {
          label: "Test the retirement plan",
          description: "See how withdrawals and benefits fit together.",
          href: "#/retirement-withdrawal",
        },
      ],
    };
  },
};
