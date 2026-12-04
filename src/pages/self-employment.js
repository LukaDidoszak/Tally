import { contractorGrossForAfterTax, contractorTax } from "../lib/self-employment.js";
import { estimateTakeHome } from "../lib/take-home.js";
import { STATES } from "../lib/state-tax.js";
import { FICA_2026 } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

const STATE_OPTIONS = [
  { value: "none", label: "No state income tax" },
  ...STATES.map((state) => ({ value: state.code, label: state.name })),
];

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married filing jointly" },
  { value: "hoh", label: "Head of household" },
];

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function statusKey(value) {
  return value === "married" || value === "hoh" ? value : "single";
}

export default {
  id: "self-employment",
  navTitle: "W-2 vs. contractor",
  title: "W-2 vs. Contractor & Quarterly Tax",
  category: "planning",
  icon: "briefcase",
  blurb: "Compare a salary with 1099 income after SE tax, QBI and benefits.",
  lede: "A contractor's gross invoice is not a salary. Business expenses, self-employment tax, the QBI deduction, income tax and lost benefits all come out first. Compare the two paths on the same footing and set aside enough for quarterly estimates.",

  sources: [
    {
      label: "IRS self-employment tax",
      url: "https://www.irs.gov/taxtopics/tc510",
    },
    {
      label: "IRS QBI deduction",
      url: "https://www.irs.gov/publications/p535",
    },
  ],

  fields: [
    {
      key: "w2Salary",
      label: "W-2 salary",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      group: "W-2 offer",
      slider: { min: 0, max: 400000, step: 1000 },
    },
    {
      key: "w2Benefits",
      label: "Value of W-2 benefits",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      hint: "Employer health premium, retirement match, paid leave and other benefits you would lose as a contractor. Use your own estimate.",
      group: "W-2 offer",
    },
    {
      key: "contractorGross",
      label: "Contractor gross revenue",
      type: "money",
      value: 150000,
      min: 0,
      step: 1000,
      hint: "What clients pay you before business expenses and taxes.",
      group: "Contractor path",
      slider: { min: 0, max: 400000, step: 1000 },
    },
    {
      key: "expenses",
      label: "Business expenses",
      type: "money",
      value: 15000,
      min: 0,
      step: 500,
      hint: "Software, insurance, equipment, home office, travel and other ordinary business costs.",
      group: "Contractor path",
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: STATUS_OPTIONS,
      group: "Taxes",
    },
    {
      key: "state",
      label: "State",
      type: "select",
      value: "CA",
      cast: "string",
      options: STATE_OPTIONS,
      hint: "State income tax only; local city and county taxes are not modeled.",
      group: "Taxes",
    },
    {
      key: "qbiEligible",
      label: "Qualified business income (QBI)",
      type: "toggle",
      value: true,
      hint: "On for an eligible non-SSTB business. The simplified deduction is 20% of QBI, limited to 20% of taxable income; the high-income wage/UBIA limits and SSTB phase-outs are not modeled.",
      group: "Taxes",
    },
  ],

  compute(v) {
    const status = statusKey(v.filingStatus);
    const salary = Math.max(0, toNumber(v.w2Salary));
    const benefits = Math.max(0, toNumber(v.w2Benefits));
    const gross = Math.max(0, toNumber(v.contractorGross));
    const expenses = Math.max(0, toNumber(v.expenses));
    const state = v.state || "none";

    const w2 = estimateTakeHome({
      gross: salary,
      state,
      status,
      includeFica: true,
      preTax: 0,
    });
    const w2Package = w2.takeHome + benefits;
    const contractor = contractorTax({
      gross,
      expenses,
      status,
      state,
      qbiEligible: Boolean(v.qbiEligible),
    });
    const difference = contractor.afterTax - w2Package;
    const contractorAhead = difference > 0.005;
    const even = Math.abs(difference) <= 0.005;
    const breakEvenGross = contractorGrossForAfterTax(w2Package, {
      expenses,
      status,
      state,
      qbiEligible: Boolean(v.qbiEligible),
    });
    const breakEvenGap = breakEvenGross - gross;

    const warnings = [];
    if (contractor.netProfit <= 0) {
      warnings.push(
        "Contractor revenue does not exceed business expenses, so there is no self-employment profit or SE tax in this estimate."
      );
    }
    if (gross > 0 && expenses === 0) {
      warnings.push(
        "No business expenses are entered. A contractor can usually deduct ordinary and necessary costs; without them this comparison overstates taxable profit."
      );
    }
    if (!v.qbiEligible) {
      warnings.push(
        "The QBI deduction is turned off. At higher incomes, specified service businesses and some other businesses face wage, UBIA and phase-out limits that this simplified page does not model."
      );
    }
    if (contractor.se.base > FICA_2026.socialSecurityWageBase) {
      warnings.push(
        `Self-employment earnings above the ${money(
          FICA_2026.socialSecurityWageBase
        )} Social Security wage base are not subject to the 12.4% Social Security part. Medicare still applies, plus the 0.9% additional Medicare tax above ${money(
          contractor.se.threshold
        )}.`
      );
    }
    if (contractor.afterTax === 0 && contractor.netProfit > 0) {
      warnings.push(
        "Taxes consume the entire net profit at these inputs. Check the state and filing status before relying on this result."
      );
    }
    if (benefits === 0) {
      warnings.push(
        "No W-2 benefit value is entered. Health coverage, retirement match and paid leave can be a large part of a salary package; leaving them at $0 favors the W-2 offer."
      );
    }
    if (breakEvenGross > 0 && Math.abs(breakEvenGap) < 1) {
      warnings.push(
        `This contractor revenue is roughly the break-even point against the W-2 package, within $1 of after-tax cash before the assumptions change.`
      );
    }

    const rows = [
      { label: "W-2 salary", value: money(salary) },
      { label: "W-2 take-home pay", value: money(w2.takeHome) },
      { label: "W-2 benefits value", value: money(benefits) },
      { label: "W-2 package after tax", value: money(w2Package), total: true },
      { label: "Contractor gross revenue", value: money(gross) },
      { label: "Business expenses", value: money(expenses) },
      { label: "Net profit", value: money(contractor.netProfit) },
      {
        label: "Self-employment tax",
        value: money(contractor.se.total),
        note: `${money(contractor.se.socialSecurity)} Social Security + ${money(
          contractor.se.medicare + contractor.se.additional
        )} Medicare`,
      },
      { label: "Half SE-tax deduction", value: money(contractor.se.halfDeduction) },
      { label: "Adjusted gross income", value: money(contractor.agi) },
      {
        label: `Federal standard deduction (${STATUS_OPTIONS.find((option) => option.value === status)?.label})`,
        value: money(contractor.standardDeduction),
      },
      { label: "QBI deduction", value: money(contractor.qbiDeduction) },
      { label: "Federal taxable income", value: money(contractor.federalTaxable) },
      { label: "Federal income tax", value: money(contractor.federal.tax) },
      { label: "State income tax", value: money(contractor.state.tax) },
      { label: "Total contractor tax", value: money(contractor.totalTax) },
      { label: "Contractor after-tax cash", value: money(contractor.afterTax), total: true },
      { label: "Quarterly tax reserve", value: money(contractor.quarterlyReserve) },
      {
        label: "Contractor revenue to match the W-2 package",
        value: money(breakEvenGross),
        note:
          breakEvenGap > 0
            ? `${money(breakEvenGap)} more revenue than this scenario`
            : `${money(Math.abs(breakEvenGap))} less revenue than this scenario`,
      },
    ];

    const chartLabels = ["Contractor", "W-2"];
    const chartSeries = [
      {
        name: "Self-employment / FICA",
        values: [contractor.se.total, w2.ficaDetail.total],
      },
      {
        name: "Federal income tax",
        values: [contractor.federal.tax, w2.federal.tax],
        color: "var(--chart-2)",
      },
      {
        name: "State income tax",
        values: [contractor.state.tax, w2.state.tax],
        color: "var(--chart-3)",
      },
    ];

    const tableRows = [
      ["Gross revenue / salary", money(gross), money(salary)],
      ["Business expenses", money(expenses), "—"],
      ["Net profit / gross pay", money(contractor.netProfit), money(salary)],
      ["Self-employment tax / FICA", money(contractor.se.total), money(w2.ficaDetail.total)],
      ["Federal income tax", money(contractor.federal.tax), money(w2.federal.tax)],
      ["State income tax", money(contractor.state.tax), money(w2.state.tax)],
      ["Total tax", money(contractor.totalTax), money(w2.federal.tax + w2.ficaDetail.total + w2.state.tax)],
      ["Benefits value", "$0", money(benefits)],
      ["After-tax cash / package", money(contractor.afterTax), money(w2Package)],
    ];

    return {
      hero: {
        label: even
          ? "The two paths are even"
          : contractorAhead
            ? "Contractor comes out ahead"
            : "W-2 comes out ahead",
        value: money(Math.abs(difference)),
        note: `${money(contractor.afterTax)} contractor after tax versus ${money(
          w2.takeHome
        )} W-2 take-home plus ${money(benefits)} of benefits.`,
      },
      kpis: [
        {
          label: "Contractor after tax",
          value: money(contractor.afterTax),
          note: `${pct(contractor.effectiveRate * 100, 1)} of gross revenue`,
        },
        {
          label: "W-2 package",
          value: money(w2Package),
          note: `${money(w2.takeHome)} take-home + ${money(benefits)} benefits`,
        },
        {
          label: "SE tax",
          value: money(contractor.se.total),
          note: `${money(contractor.se.halfDeduction)} is deductible`,
        },
        {
          label: "Quarterly reserve",
          value: money(contractor.quarterlyReserve),
          note: "Federal + SE + state ÷ 4",
        },
      ],
      rows,
      breakdownTitle: "The two paths side by side",
      warnings,
      charts: [
        {
          type: "stacked",
          title: "Taxes on each path",
          subtitle:
            "W-2 FICA includes the employee Social Security and Medicare shares. Contractor SE tax includes both halves.",
          labels: chartLabels,
          fmt: "money",
          series: chartSeries,
        },
        {
          type: "bar",
          title: "After-tax cash and benefits",
          subtitle:
            "The W-2 package adds the value of benefits; the contractor side is cash after business expenses and taxes.",
          labels: ["Contractor", "W-2 package"],
          fmt: "money",
          series: [{ name: "After tax", values: [contractor.afterTax, w2Package] }],
        },
      ],
      tables: [
        {
          title: "Comparison detail",
          columns: ["Item", "Contractor", "W-2"],
          rows: tableRows,
        },
        {
          title: "Contractor tax build-up",
          columns: ["Item", "Amount"],
          rows: [
            ["Net profit", money(contractor.netProfit)],
            ["SE tax base (92.35%)", money(contractor.se.base)],
            ["Social Security portion", money(contractor.se.socialSecurity)],
            ["Medicare portion", money(contractor.se.medicare)],
            ["Additional Medicare", money(contractor.se.additional)],
            ["Half SE-tax deduction", money(contractor.se.halfDeduction)],
            ["QBI deduction", money(contractor.qbiDeduction)],
            ["Federal taxable income", money(contractor.federalTaxable)],
            ["Federal income tax", money(contractor.federal.tax)],
            ["State taxable income", money(contractor.stateTaxable)],
            ["State income tax", money(contractor.state.tax)],
            ["Total tax", money(contractor.totalTax)],
            ["Quarterly reserve", money(contractor.quarterlyReserve)],
          ],
        },
      ],
      notes: [
        `Self-employment tax uses the 2026 92.35% base, 12.4% Social Security up to the ${money(
          FICA_2026.socialSecurityWageBase
        )} wage base, 2.9% Medicare and the 0.9% additional Medicare tax above ${money(
          contractor.se.threshold
        )} for this filing status. Half of SE tax is deductible against income tax.`,
        "The QBI deduction is simplified to 20% of net profit after the half-SE deduction, limited to 20% of taxable income before QBI. Real QBI can be reduced by W-2 wages, UBIA, specified service business rules, REIT dividends, state taxes and other adjustments.",
        "The W-2 comparison uses the same 2026 federal and state income-tax engine as the federal tax page, including employee FICA, and adds the benefit value you enter. It does not add employer retirement contributions unless you include them in that value.",
        "Contractor expenses reduce income tax and SE tax but not FICA in the same way; the estimate treats the net profit as the SE-tax base. Health insurance, retirement contributions, home-office deductions and estimated payments can change the result.",
        "Quarterly estimates are not simply one quarter of the annual total if income is uneven. Safe-harbor rules, withholding from a spouse's job, prior-year tax and penalties are not modeled. Consider a tax professional and the IRS estimated-tax worksheet.",
        "State tax uses the state's standard deduction and brackets applied to federal AGI. State QBI conformity, local taxes, credits and reciprocity are not modeled. Some states also tax self-employment income differently.",
        "This is a planning estimate, not tax, legal or benefits advice. A 1099 relationship can also raise worker-classification, contract, insurance and retirement-plan issues that are outside this calculator.",
      ],
      links: [
        {
          label: "Check the federal tax detail",
          description: "See the brackets behind the W-2 and contractor income-tax estimates.",
          href: "#/federal-tax",
        },
        {
          label: "Build the quarterly reserve",
          description: "Put the monthly tax set-aside into a cash-flow budget.",
          href: "#/budget",
        },
        {
          label: "Size the retirement gap",
          description: "A contractor has to replace the employer retirement match too.",
          href: "#/retirement-savings",
        },
      ],
    };
  },
};
