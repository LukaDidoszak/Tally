import { STD_DEDUCTION, federalTax } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function singleTax(income, stateRate) {
  const taxable = Math.max(0, income - STD_DEDUCTION.single);
  const federal = federalTax(taxable, "single");
  return {
    taxable,
    federal: federal.tax,
    marginal: federal.marginal,
    state: taxable * (stateRate / 100),
    total: federal.tax + taxable * (stateRate / 100),
  };
}

export default {
  id: "marriage-tax",
  navTitle: "Marriage tax penalty",
  title: "Marriage Tax Penalty or Bonus",
  category: "planning",
  icon: "percent",
  blurb: "What two incomes save or lose by filing jointly.",
  lede: "Marriage changes the tax brackets, the standard deduction and the phase-outs. Two similar incomes often pay a marriage penalty; one high earner and one low earner often get a bonus. Enter both incomes to see which side you are on.",

  fields: [
    {
      key: "incomeA",
      label: "Income A",
      type: "money",
      value: 90000,
      min: 0,
      step: 1000,
      group: "Household",
      slider: { min: 0, max: 500000, step: 1000 },
    },
    {
      key: "incomeB",
      label: "Income B",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      group: "Household",
    },
    {
      key: "stateRate",
      label: "State income tax rate",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "A flat rate is used for a simple comparison. Real state brackets and deductions vary.",
      group: "Household",
    },
    {
      key: "mode",
      label: "Comparison",
      type: "select",
      cast: "string",
      value: "two-incomes",
      options: [
        { value: "two-incomes", label: "Two earners filing jointly" },
        { value: "single-earner", label: "One earner, married vs. single" },
      ],
      group: "Household",
    },
  ],

  compute(v) {
    const incomeA = positive(v.incomeA);
    const incomeB = v.mode === "single-earner" ? 0 : positive(v.incomeB);
    const stateRate = Math.max(0, Math.min(15, Number(v.stateRate) || 0));

    const a = singleTax(incomeA, stateRate);
    const b = singleTax(incomeB, stateRate);
    const singlesFederal = a.federal + b.federal;
    const singlesState = a.state + b.state;
    const singlesTotal = singlesFederal + singlesState;

    const jointTaxable = Math.max(0, incomeA + incomeB - STD_DEDUCTION.married);
    const joint = federalTax(jointTaxable, "married");
    const jointState = jointTaxable * (stateRate / 100);
    const jointTotal = joint.tax + jointState;
    const difference = jointTotal - singlesTotal;
    const combined = incomeA + incomeB;

    const rows = [
      { label: "Income A", value: money(incomeA) },
      { label: "Income B", value: money(incomeB) },
      { label: "Combined income", value: money(combined) },
      { label: "Single federal tax (A)", value: money(a.federal) },
      { label: "Single federal tax (B)", value: money(b.federal) },
      { label: "Federal tax as two singles", value: money(singlesFederal) },
      { label: "Federal tax filing jointly", value: money(joint.tax), total: true },
      { label: "State tax as two singles", value: money(singlesState) },
      { label: "State tax filing jointly", value: money(jointState) },
      { label: "Total tax as two singles", value: money(singlesTotal) },
      { label: "Total tax filing jointly", value: money(jointTotal), total: true },
      {
        label: difference >= 0 ? "Marriage penalty" : "Marriage bonus",
        value: money(Math.abs(difference)),
        total: true,
      },
      {
        label: "Effective joint rate",
        value: combined > 0 ? pct((jointTotal / combined) * 100, 2) : "—",
      },
      {
        label: "Marginal joint rate",
        value: `${pct((joint.marginal + stateRate / 100) * 100, 1)}`,
      },
    ];

    const warnings = [];
    if (difference > 0) {
      warnings.push(
        `Filing jointly costs ${money(difference)} more than two single returns at these incomes. The penalty is largest when both earners have similar, above-average incomes.`
      );
    } else if (difference < 0) {
      warnings.push(
        `Filing jointly saves ${money(-difference)} compared with two single returns. The bonus is largest when one spouse earns much more than the other.`
      );
    }
    if (v.mode === "single-earner") {
      warnings.push(
        "This mode compares one earner filing single with the same earner filing jointly with a non-earning spouse. It does not include credits for children or dependents."
      );
    }

    return {
      hero: {
        label: difference >= 0 ? "Marriage penalty" : "Marriage bonus",
        value: money(Math.abs(difference)),
        note:
          difference >= 0
            ? `Joint filing costs ${money(difference)} more than two single returns on ${money(combined)} of income.`
            : `Joint filing saves ${money(-difference)} versus two single returns on ${money(combined)} of income.`,
      },
      kpis: [
        { label: "Joint federal tax", value: money(joint.tax), note: `On ${money(jointTaxable)} taxable` },
        { label: "Two single returns", value: money(singlesFederal), note: "Federal only" },
        {
          label: "Difference",
          value: `${difference >= 0 ? "+" : "−"}${money(Math.abs(difference))}`,
          note: difference >= 0 ? "Penalty" : "Bonus",
        },
        {
          label: "Effective rate",
          value: combined > 0 ? pct((jointTotal / combined) * 100, 2) : "—",
          note: "Federal plus flat state",
        },
      ],
      rows,
      breakdownTitle: "Single vs. joint",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Taxes two ways",
          subtitle: "Federal and state tax as two single filers versus one joint return.",
          labels: ["Two singles", "Married filing jointly"],
          fmt: "money",
          series: [
            { name: "Federal", values: [singlesFederal, joint.tax], color: "var(--chart-1)" },
            { name: "State", values: [singlesState, jointState], color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Tax detail",
        columns: ["Item", "Two singles", "Joint"],
        rows: [
          ["Taxable income", money(a.taxable + b.taxable), money(jointTaxable)],
          ["Federal tax", money(singlesFederal), money(joint.tax)],
          ["State tax", money(singlesState), money(jointState)],
          ["Total", money(singlesTotal), money(jointTotal)],
          ["After-tax income", money(combined - singlesTotal), money(combined - jointTotal)],
        ],
      },
      notes: [
        "Federal tax uses the 2026 brackets and standard deductions for single and married-filing-jointly returns. State tax is a flat rate on federal taxable income; real state brackets, deductions and credits differ.",
        "The standard deduction doubles for joint filers, but some tax breaks phase out on combined income. That is why two similar earners can face a penalty and a single earner can get a bonus.",
        "Filing separately is not modeled. It can sometimes reduce a penalty, but it usually loses credits and deductions, so compare it with a tax preparer.",
        "Children, childcare, education, retirement contributions and itemized deductions are not included. Those can change the answer substantially.",
        "This is an estimate for planning, not tax advice. Use actual tax software or a preparer for a return.",
      ],
      links: [
        { label: "Federal tax calculator", description: "See the full bracket breakdown.", href: "#/federal-tax" },
        { label: "Itemized deductions", description: "Compare the standard deduction with itemizing.", href: "#/itemized-deductions" },
        { label: "Tax credits", description: "Children and dependent credits can change the comparison.", href: "#/tax-credits" },
      ],
    };
  },
};
