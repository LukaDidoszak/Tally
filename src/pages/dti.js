import { debtToIncome } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

export default {
  id: "dti",
  navTitle: "Debt-to-income",
  title: "Debt-to-Income (DTI) Calculator",
  category: "home",
  icon: "percent",
  blurb: "How lenders judge your monthly obligations against your income.",
  lede: "DTI compares the money you owe each month with the money you earn before tax. It is one of the first things a lender looks at for a mortgage, auto loan or apartment application. See your front-end housing ratio and back-end total ratio.",

  fields: [
    {
      key: "monthlyIncome",
      label: "Gross monthly income",
      type: "money",
      value: 8000,
      min: 0,
      step: 100,
      hint: "Before tax, including salary, bonuses and other steady income.",
      group: "Income",
      slider: { min: 1000, max: 30000, step: 100 },
    },
    {
      key: "housing",
      label: "Housing payment",
      type: "money",
      value: 2000,
      min: 0,
      step: 50,
      hint: "Rent, or mortgage principal, interest, taxes and insurance.",
      group: "Monthly debts",
    },
    {
      key: "auto",
      label: "Auto loans",
      type: "money",
      value: 450,
      min: 0,
      step: 25,
      group: "Monthly debts",
    },
    {
      key: "student",
      label: "Student loans",
      type: "money",
      value: 250,
      min: 0,
      step: 25,
      group: "Monthly debts",
    },
    {
      key: "creditCards",
      label: "Credit card minimums",
      type: "money",
      value: 100,
      min: 0,
      step: 10,
      group: "Monthly debts",
    },
    {
      key: "other",
      label: "Other debt payments",
      type: "money",
      value: 100,
      min: 0,
      step: 25,
      hint: "Personal loans, child support, co-signed loans.",
      group: "Monthly debts",
    },
    {
      key: "proposed",
      label: "New payment you are applying for",
      type: "money",
      value: 0,
      min: 0,
      step: 50,
      hint: "Leave at zero to measure your current DTI.",
      group: "Monthly debts",
    },
  ],

  compute(v) {
    const proposed = Math.max(0, v.proposed);
    const debts = Math.max(0, v.auto) + Math.max(0, v.student) + Math.max(0, v.creditCards) + Math.max(0, v.other);
    const ratio = debtToIncome({
      monthlyIncome: v.monthlyIncome,
      housing: v.housing,
      debts: debts + proposed,
    });
    const totalDebt = ratio.housingPayment + ratio.other;
    const max43 = ratio.monthlyIncome * 0.43;
    const room = Math.max(0, max43 - totalDebt);
    const hasIncome = ratio.monthlyIncome > 0;

    return {
      hero: {
        label: "Total debt-to-income ratio",
        value: hasIncome ? pct(ratio.total * 100, 1) : "—",
        note: hasIncome
          ? `${money(totalDebt)} of monthly debt against ${money(ratio.monthlyIncome)} of gross monthly income.`
          : "Add gross monthly income to calculate a ratio.",
      },
      kpis: [
        {
          label: "Housing ratio",
          value: hasIncome ? pct(ratio.housing * 100, 1) : "—",
          note: !hasIncome
            ? "Add income"
            : ratio.housing <= 0.28
              ? "Within the 28% guide"
              : "Above the 28% guide",
        },
        {
          label: "Total DTI",
          value: hasIncome ? pct(ratio.total * 100, 1) : "—",
          note: !hasIncome
            ? "Add income"
            : ratio.total <= 0.36
              ? "Within the 36% guide"
              : ratio.total <= 0.43
                ? "Between 36% and 43%"
                : "Above 43%",
        },
        { label: "Room to 43%", value: money(room), note: "Before hitting the common cap" },
        {
          label: "Max total debt at 43%",
          value: money(max43),
          note: `${money(Math.max(0, max43 - ratio.housingPayment))} outside housing`,
        },
      ],
      rows: [
        { label: "Gross monthly income", value: money(ratio.monthlyIncome) },
        { label: "Housing payment", value: money(ratio.housingPayment) },
        { label: "Auto loans", value: money(v.auto) },
        { label: "Student loans", value: money(v.student) },
        { label: "Credit card minimums", value: money(v.creditCards) },
        { label: "Other debt", value: money(v.other) },
        ...(proposed > 0 ? [{ label: "Proposed new payment", value: money(proposed) }] : []),
        { label: "Total monthly debt", value: money(totalDebt) },
        { label: "Front-end ratio", value: pct(ratio.housing * 100, 1) },
        { label: "Back-end ratio", value: pct(ratio.total * 100, 1), total: true },
      ],
      breakdownTitle: "The ratio",
      warnings: [
        ...(!hasIncome ? ["Enter a gross monthly income to calculate a ratio."] : []),
        ...(ratio.total > 0.43
          ? [`A back-end DTI of ${pct(ratio.total * 100, 1)} is above the 43% level many lenders treat as a maximum for qualified mortgages.`]
          : []),
      ],
      charts: hasIncome
        ? [
            {
              type: "bar",
              title: "Your ratios vs. common guidelines",
          subtitle: "Front-end counts housing only; back-end counts every monthly debt.",
          labels: ["Housing ratio", "Total DTI"],
          fmt: "percent",
          series: [
            { name: "You", values: [ratio.housing * 100, ratio.total * 100] },
                { name: "Guideline", values: [28, 36], color: "var(--chart-2)" },
              ],
            },
          ]
        : [],
      table: {
        title: "Monthly debt limits at different DTI caps",
        columns: ["DTI cap", "Max total debt", "Room beyond housing"],
        rows: [28, 36, 41, 43, 45, 50].map((cap) => [
          pct(cap, 0),
          money(ratio.monthlyIncome * (cap / 100)),
          money(Math.max(0, ratio.monthlyIncome * (cap / 100) - ratio.housingPayment)),
        ]),
      },
      notes: [
        "Front-end DTI is the housing payment divided by gross monthly income. Back-end DTI adds auto loans, student loans, credit card minimums, personal loans and other obligations.",
        "The 28/36 guideline is a traditional conventional-loan rule of thumb. FHA loans often allow 31% front-end and 43% back-end; some automated approvals go to 50% with compensating factors.",
        "Lenders also look at credit score, savings, down payment, employment history and the loan-to-value ratio. DTI alone does not approve or deny an application.",
        "Child support, alimony, co-signed loans and timeshare payments generally count. Utilities, groceries, insurance and subscriptions usually do not.",
        "Paying down a credit card can help twice: it may lower the minimum payment and it reduces the balance lenders see. Closing an old card can hurt your credit score.",
        "This uses gross income. A large DTI with a high tax burden can still leave very little cash after taxes and debt.",
      ],
    };
  },
};
