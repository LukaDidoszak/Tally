import { money, pct } from "../lib/format.js";

export default {
  id: "budget",
  navTitle: "Monthly budget",
  title: "Monthly Budget Calculator",
  category: "budgeting",
  icon: "wallet",
  blurb: "Where the paycheck goes, and how it compares to 50/30/20.",
  lede: "A budget is just a plan for money you already earn. Enter your take-home pay and the monthly bills, then see what is left, your savings rate, and how your needs, wants and savings compare with the common 50/30/20 guideline.",

  fields: [
    {
      key: "income",
      label: "Monthly take-home pay",
      type: "money",
      value: 5000,
      min: 0,
      step: 100,
      hint: "After tax and other payroll deductions.",
      group: "Income",
      slider: { min: 0, max: 20000, step: 100 },
    },
    {
      key: "housing",
      label: "Housing",
      type: "money",
      value: 1600,
      min: 0,
      step: 50,
      group: "Needs",
    },
    {
      key: "utilities",
      label: "Utilities",
      type: "money",
      value: 220,
      min: 0,
      step: 10,
      group: "Needs",
    },
    {
      key: "groceries",
      label: "Groceries",
      type: "money",
      value: 550,
      min: 0,
      step: 25,
      group: "Needs",
    },
    {
      key: "transportation",
      label: "Transportation",
      type: "money",
      value: 400,
      min: 0,
      step: 25,
      group: "Needs",
    },
    {
      key: "insurance",
      label: "Insurance",
      type: "money",
      value: 250,
      min: 0,
      step: 10,
      group: "Needs",
    },
    {
      key: "debt",
      label: "Debt payments",
      type: "money",
      value: 300,
      min: 0,
      step: 25,
      hint: "Minimums on cards, student loans, auto and personal loans.",
      group: "Needs",
    },
    {
      key: "savings",
      label: "Savings & investing",
      type: "money",
      value: 500,
      min: 0,
      step: 25,
      group: "Future",
    },
    {
      key: "entertainment",
      label: "Entertainment & dining",
      type: "money",
      value: 250,
      min: 0,
      step: 25,
      group: "Wants",
    },
    {
      key: "other",
      label: "Other spending",
      type: "money",
      value: 200,
      min: 0,
      step: 25,
      hint: "Clothing, personal care, subscriptions, gifts.",
      group: "Wants",
    },
  ],

  compute(v) {
    const income = Math.max(0, v.income);
    const needsItems = [
      { key: "housing", label: "Housing", value: Math.max(0, v.housing) },
      { key: "utilities", label: "Utilities", value: Math.max(0, v.utilities) },
      { key: "groceries", label: "Groceries", value: Math.max(0, v.groceries) },
      { key: "transportation", label: "Transportation", value: Math.max(0, v.transportation) },
      { key: "insurance", label: "Insurance", value: Math.max(0, v.insurance) },
      { key: "debt", label: "Debt payments", value: Math.max(0, v.debt) },
    ];
    const wantsItems = [
      { key: "entertainment", label: "Entertainment & dining", value: Math.max(0, v.entertainment) },
      { key: "other", label: "Other spending", value: Math.max(0, v.other) },
    ];
    const savings = Math.max(0, v.savings);

    const needs = needsItems.reduce((sum, item) => sum + item.value, 0);
    const wants = wantsItems.reduce((sum, item) => sum + item.value, 0);
    const allocated = needs + wants + savings;
    const leftover = income - allocated;
    const savingsRate = income > 0 ? (savings / income) * 100 : 0;
    const needsShare = income > 0 ? (needs / income) * 100 : 0;
    const wantsShare = income > 0 ? (wants / income) * 100 : 0;
    const unassignedShare = income > 0 ? (leftover / income) * 100 : 0;

    const items = [
      ...needsItems,
      { key: "savings", label: "Savings & investing", value: savings },
      ...wantsItems,
      ...(leftover > 0 ? [{ key: "unassigned", label: "Unassigned", value: leftover }] : []),
    ]
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);

    return {
      hero: {
        label: leftover >= 0 ? "Left over each month" : "Over budget each month",
        value: money(Math.abs(leftover)),
        note:
          leftover >= 0
            ? `${money(allocated)} of ${money(income)} is allocated, leaving ${money(leftover)} unassigned. Planned savings are ${pct(savingsRate, 1)} of income.`
            : `Spending and planned savings exceed income by ${money(Math.abs(leftover))}. Planned savings are ${pct(savingsRate, 1)} of income.`,
      },
      kpis: [
        { label: "Needs", value: money(needs), note: `${pct(needsShare, 1)} of income` },
        { label: "Wants", value: money(wants), note: `${pct(wantsShare, 1)} of income` },
        { label: "Planned savings", value: money(savings), note: `${pct(savingsRate, 1)} of income` },
        {
          label: "Unassigned",
          value: money(leftover),
          note: leftover >= 0 ? "Not yet given a job" : "Over budget",
        },
      ],
      rows: [
        { label: "Monthly take-home pay", value: money(income) },
        { label: "Needs", value: money(needs) },
        { label: "Wants", value: money(wants) },
        { label: "Planned savings", value: money(savings) },
        { label: "Unassigned", value: money(leftover) },
        { label: "Planned savings rate", value: pct(savingsRate, 1) },
        { label: "Total allocated", value: money(allocated), total: true },
      ],
      breakdownTitle: "The month",
      warnings: [
        ...(income <= 0
          ? ["Enter take-home pay above $0 to calculate category shares and the savings rate."]
          : []),
        ...(income > 0 && leftover < 0
          ? [`Spending and savings exceed income by ${money(Math.abs(leftover))} a month. Cut a category or increase income before the gap goes on a card.`]
          : []),
        ...(leftover >= 0 && savingsRate < 20
          ? [
              `Only ${pct(savingsRate, 1)} of income is deliberately saved${
                leftover > 0 ? `, while ${money(leftover)} is unassigned` : ""
              }. The 50/30/20 guideline puts 20% toward savings and debt payoff beyond minimums.`,
            ]
          : []),
        ...(income > 0 && needsShare > 50
          ? [`Needs take ${pct(needsShare, 1)} of take-home pay, above the 50% guideline. Housing is usually the biggest lever.`]
          : []),
      ],
      charts: [
        {
          type: "bar",
          title: "Where the money goes",
          subtitle: "Monthly amounts by category, largest first.",
          labels: items.map((item) => item.label),
          fmt: "money",
          series: [{ name: "Monthly amount", values: items.map((item) => item.value) }],
        },
        {
          type: "bar",
          title: "Your split vs. 50/30/20",
          subtitle: "A guideline, not a rule. Unassigned cash is not savings until you assign it.",
          labels: ["Needs", "Wants", "Planned savings", "Unassigned"],
          fmt: "percent",
          series: [
            {
              name: "Your budget",
              values: [needsShare, wantsShare, savingsRate, Math.max(0, unassignedShare)],
            },
            { name: "50/30/20", values: [50, 30, 20, 0], color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Category detail",
        columns: ["Category", "Monthly", "Annual", "Share of income"],
        rows: [
          ...needsItems,
          { key: "savings", label: "Savings & investing", value: savings },
          ...wantsItems,
          ...(leftover > 0 ? [{ key: "unassigned", label: "Unassigned", value: leftover }] : []),
        ].map((item) => [
          item.label,
          money(item.value),
          money(item.value * 12),
          pct(income > 0 ? (item.value / income) * 100 : 0, 1),
        ]),
      },
      notes: [
        "The 50/30/20 guideline allocates 50% of take-home pay to needs, 30% to wants and 20% to savings and extra debt payments. It is a starting point, not a law; high-cost cities and low incomes can make it unrealistic.",
        "Needs are obligations you cannot easily skip: housing, utilities, groceries, transportation, insurance and minimum debt payments. Wants are discretionary. Savings includes emergency fund, retirement and investments.",
        "This budget uses take-home pay, so income taxes and payroll deductions are already accounted for. If you enter gross income, the percentages will be misleading.",
        "Irregular costs — car repairs, medical bills, holidays, annual insurance — are not in the monthly figures. Add a sinking fund line so they do not become emergencies.",
        "Unassigned money is not counted as savings. In practice it often gets spent; give every dollar a job by assigning it to savings, debt payoff or a sinking fund.",
        "Track actual spending for a month or two before setting strict limits. A budget built on guessed numbers tends to fail quietly.",
      ],
    };
  },
};
