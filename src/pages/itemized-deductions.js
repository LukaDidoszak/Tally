import { FILING_STATUS, STD_DEDUCTION, federalTax } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";
import { meta as SALT_META, SALT_2026 } from "../data/tax/salt-2026.js";

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married filing jointly" },
  { value: "mfs", label: "Married filing separately" },
  { value: "hoh", label: "Head of household" },
];

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nonNegative(value) {
  return Math.max(0, number(value));
}

function statusKey(value) {
  if (value === "mfs") return "mfs";
  return STATUS_OPTIONS.some((option) => option.value === value) ? value : "single";
}

/** The SALT cap after the MAGI phase-down, floored at the statutory minimum. */
export function saltLimit(magi, status = "single") {
  const key = statusKey(status);
  const cap = SALT_2026.cap[key];
  const threshold = SALT_2026.threshold[key];
  const floor = SALT_2026.floor[key];
  const excess = Math.max(0, nonNegative(magi) - threshold);
  return Math.max(floor, cap - SALT_2026.reductionRate * excess);
}

export default {
  id: "itemized-deductions",
  navTitle: "Itemized vs standard",
  title: "Itemized Deductions vs. Standard Deduction",
  category: "planning",
  icon: "doc",
  blurb: "Compare itemized deductions with the 2026 standard deduction, including the SALT cap.",
  lede: "Itemizing only helps when the deductions you can actually claim beat the standard deduction. This comparison applies the 2026 SALT limitation and shows the federal tax difference, including the income-based SALT phase-down.",

  sources: [
    { label: "IRS Publication 505 (2026)", url: SALT_META.sourceUrl },
    { label: "IRS 2026 Form 1040-ES SALT correction", url: SALT_META.reportUrl },
  ],

  fields: [
    {
      key: "status",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: STATUS_OPTIONS,
      group: "You",
    },
    {
      key: "magi",
      label: "Modified adjusted gross income (MAGI)",
      type: "money",
      value: 200000,
      min: 0,
      step: 1000,
      hint: "The SALT phase-down uses MAGI, not taxable income.",
      group: "You",
      slider: { min: 0, max: 800000, step: 5000 },
    },
    {
      key: "stateLocalTaxes",
      label: "State and local income + property taxes paid",
      type: "money",
      value: 16000,
      min: 0,
      step: 500,
      hint: "The SALT deduction is limited to the lesser of this amount and the cap below.",
      group: "Itemized deductions",
      slider: { min: 0, max: 60000, step: 500 },
    },
    {
      key: "mortgageInterest",
      label: "Qualified mortgage interest",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      group: "Itemized deductions",
    },
    {
      key: "charitable",
      label: "Charitable cash contributions",
      type: "money",
      value: 5000,
      min: 0,
      step: 250,
      group: "Itemized deductions",
    },
    {
      key: "otherDeductions",
      label: "Other itemized deductions",
      type: "money",
      value: 1000,
      min: 0,
      step: 250,
      hint: "Medical expenses above the AGI floor, casualty losses and other Schedule A items are not modeled in detail.",
      group: "Itemized deductions",
    },
  ],

  compute(v) {
    const status = statusKey(v.status);
    const magi = nonNegative(v.magi);
    const stateLocalTaxes = nonNegative(v.stateLocalTaxes);
    const mortgageInterest = nonNegative(v.mortgageInterest);
    const charitable = nonNegative(v.charitable);
    const otherDeductions = nonNegative(v.otherDeductions);
    const standardDeduction = STD_DEDUCTION[status];
    const limit = saltLimit(magi, status);
    const allowedSalt = Math.min(stateLocalTaxes, limit);
    const itemized = allowedSalt + mortgageInterest + charitable + otherDeductions;
    const itemizedWins = itemized > standardDeduction;
    const deduction = Math.max(standardDeduction, itemized);
    const taxableStandard = Math.max(0, magi - standardDeduction);
    const taxableItemized = Math.max(0, magi - itemized);
    const standardTax = federalTax(taxableStandard, status).tax;
    const itemizedTax = federalTax(taxableItemized, status).tax;
    const taxSavings = Math.max(0, standardTax - itemizedTax);
    const taxAtBest = Math.min(standardTax, itemizedTax);
    const taxDifference = itemizedTax - standardTax;
    const saltReduction = SALT_2026.cap[status] - limit;
    const warning = [];

    if (stateLocalTaxes > limit) {
      warning.push(
        `Your SALT deduction is capped at ${money(limit)}; ${money(
          stateLocalTaxes - limit
        )} of the taxes you entered is not deductible.`
      );
    }
    if (magi > SALT_2026.threshold[status]) {
      warning.push(
        `MAGI is above ${money(SALT_2026.threshold[status])}, so the 2026 SALT phase-down reduces the cap by 30% of the excess${
          saltReduction > 0 ? ` to ${money(limit)}` : ""
        }.`
      );
    }
    if (!itemizedWins && itemized > 0) {
      warning.push(
        `Itemizing produces ${money(itemized)} of deductions, below the ${money(
          standardDeduction
        )} standard deduction. The standard deduction is the better choice with these inputs.`
      );
    }
    if (itemizedWins) {
      warning.push(
        `Itemizing beats the standard deduction by ${money(
          itemized - standardDeduction
        )}. The federal tax saving is ${money(taxSavings)} at these inputs.`
      );
    }
    if (stateLocalTaxes === 0 && mortgageInterest === 0 && charitable === 0 && otherDeductions === 0) {
      warning.push("Enter at least one itemized deduction to compare the two paths.");
    }
    if (status === "mfs") {
      warning.push(
        "This evaluates one married-filing-separately return. Spouses generally must both itemize or both take the standard deduction, and each spouse's SALT and mortgage-interest amounts need to be allocated correctly."
      );
    }

    const brackets = federalTax(Math.max(0, magi - deduction), status);

    return {
      hero: {
        label: itemizedWins ? "Itemizing gives the larger deduction" : "The standard deduction wins",
        value: money(deduction),
        note: itemizedWins
          ? `Itemized deductions total ${money(itemized)}; the 2026 standard deduction is ${money(
              standardDeduction
            )}. Estimated federal tax saving: ${money(taxSavings)}.`
          : `The 2026 standard deduction is ${money(standardDeduction)}. Itemizing would produce ${money(
              itemized
            )}, so the standard deduction is used.`,
      },
      kpis: [
        {
          label: "Allowed SALT deduction",
          value: money(allowedSalt),
          note: `${money(stateLocalTaxes)} paid · ${money(limit)} cap`,
        },
        {
          label: "Itemized total",
          value: money(itemized),
          note: "SALT + mortgage interest + charitable + other",
        },
        {
          label: "Standard deduction",
          value: money(standardDeduction),
          note: FILING_STATUS[status],
        },
        {
          label: "Federal tax",
          value: money(taxAtBest),
          note: itemizedWins ? `${money(taxSavings)} less than standard` : "Standard path used",
        },
      ],
      rows: [
        { label: "MAGI", value: money(magi) },
        { label: "State and local taxes paid", value: money(stateLocalTaxes) },
        { label: "2026 SALT cap before phase-down", value: money(SALT_2026.cap[status]) },
        { label: "SALT cap after MAGI phase-down", value: money(limit) },
        { label: "Allowed SALT deduction", value: money(allowedSalt) },
        { label: "Mortgage interest", value: money(mortgageInterest) },
        { label: "Charitable contributions", value: money(charitable) },
        { label: "Other itemized deductions", value: money(otherDeductions) },
        { label: "Total itemized deductions", value: money(itemized), total: true },
        { label: "Standard deduction", value: money(standardDeduction) },
        {
          label: "Deduction used",
          value: money(deduction),
          total: true,
          tone: "positive",
        },
        { label: "Taxable income with the better choice", value: money(Math.max(0, magi - deduction)) },
        { label: "Federal tax with the better choice", value: money(taxAtBest) },
        { label: "Tax if taking the standard deduction", value: money(standardTax) },
        { label: "Tax if itemizing", value: money(itemizedTax) },
        { label: "Estimated federal tax saving", value: money(taxSavings), total: true },
        { label: "Marginal federal rate", value: pct(brackets.marginal * 100, 0) },
      ],
      breakdownTitle: "Standard vs. itemized",
      warnings: warning,
      charts: [
        {
          type: "bar",
          title: "Deduction paths",
          subtitle: "The deduction used is the larger of the itemized total and the standard deduction.",
          labels: ["Standard", "Itemized", "Used"],
          fmt: "money",
          series: [{ name: "Deduction", values: [standardDeduction, itemized, deduction] }],
        },
        {
          type: "bar",
          title: "Federal tax by path",
          subtitle: "The tax difference is the value of the extra deduction, not a refund estimate.",
          labels: ["Standard", "Itemized"],
          fmt: "money",
          series: [{ name: "Federal tax", values: [standardTax, itemizedTax] }],
        },
      ],
      table: {
        title: "Deduction comparison",
        columns: ["Line", "Standard path", "Itemized path"],
        rows: [
          ["Deduction", money(standardDeduction), money(itemized)],
          ["Taxable income", money(taxableStandard), money(taxableItemized)],
          ["Federal income tax", money(standardTax), money(itemizedTax)],
          [
            "Difference",
            "—",
            `${taxDifference <= 0 ? "−" : "+"}${money(Math.abs(taxDifference))}`,
          ],
        ],
      },
      notes: [
        "The 2026 SALT cap is $40,400 for single, married filing jointly and head of household filers, and $20,200 for married filing separately. Above $505,000 of MAGI ($252,500 MFS), the cap falls by 30% of the excess but not below $10,000 ($5,000 MFS).",
        "Only state and local income, sales and property taxes are SALT. The page assumes the amount entered is eligible and does not model the choice between income and sales tax.",
        "Mortgage interest is assumed to be qualified home-acquisition debt. The page does not apply the mortgage-interest limit, the charitable deduction's adjusted-gross-income limits or the OBBBA charitable floor.",
        "Medical expenses, casualty losses, investment interest and other Schedule A items are grouped into Other deductions. The page does not test their individual eligibility or AGI floors.",
        "The comparison uses the 2026 federal brackets and standard deductions. State tax, credits, AMT, additional Medicare tax and phase-outs are not included. The result is a planning estimate, not a tax return.",
        "Married filing separately uses the 2026 MFS brackets, the $16,100 MFS standard deduction and the $20,200 SALT cap with its $5,000 floor. The page evaluates one separate return; coordinating both spouses' itemized deductions is outside this model.",
        "Standard deduction amounts can be higher at 65 or older or if blind. Those additional amounts are not modeled.",
      ],
      links: [
        {
          label: "Estimate federal and state tax",
          description: "Put the deduction in context with the full take-home estimate.",
          href: "#/federal-tax",
        },
        {
          label: "Review temporary deductions",
          description: "See the senior, tips, overtime and car-loan deductions separately.",
          href: "#/temporary-tax-deductions",
        },
        {
          label: "Compare retirement tax paths",
          description: "See how future brackets and withdrawals can change the answer.",
          href: "#/multi-year-tax",
        },
      ],
    };
  },
};
