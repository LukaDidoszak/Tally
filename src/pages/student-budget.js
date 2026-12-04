import { money, pct } from "../lib/format.js";

export default {
  id: "student-budget",
  navTitle: "Student budget",
  title: "Student Budget Calculator",
  category: "budgeting",
  icon: "cap",
  blurb: "Tuition, books and living costs against a student income.",
  lede: "College costs arrive on different schedules: tuition and books once or twice a year, rent and food every month. Put them on the same monthly footing to see whether your income covers the year, and where the money is actually going.",

  fields: [
    {
      key: "monthlyIncome",
      label: "Monthly income",
      type: "money",
      value: 2200,
      min: 0,
      step: 50,
      hint: "Job, family support, scholarships paid in cash and stipends.",
      group: "Income",
      slider: { min: 0, max: 8000, step: 50 },
    },
    {
      key: "tuition",
      label: "Tuition & fees",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      hint: "Per academic year, after grants and scholarships.",
      group: "School costs",
    },
    {
      key: "books",
      label: "Books & supplies",
      type: "money",
      value: 1200,
      min: 0,
      step: 100,
      hint: "Per academic year.",
      group: "School costs",
    },
    {
      key: "housing",
      label: "Housing",
      type: "money",
      value: 900,
      min: 0,
      step: 25,
      group: "Monthly living costs",
    },
    {
      key: "food",
      label: "Food & groceries",
      type: "money",
      value: 400,
      min: 0,
      step: 25,
      group: "Monthly living costs",
    },
    {
      key: "transportation",
      label: "Transportation",
      type: "money",
      value: 150,
      min: 0,
      step: 10,
      group: "Monthly living costs",
    },
    {
      key: "phone",
      label: "Phone & internet",
      type: "money",
      value: 60,
      min: 0,
      step: 5,
      group: "Monthly living costs",
    },
    {
      key: "insurance",
      label: "Insurance",
      type: "money",
      value: 120,
      min: 0,
      step: 10,
      group: "Monthly living costs",
    },
    {
      key: "fun",
      label: "Entertainment & social",
      type: "money",
      value: 150,
      min: 0,
      step: 10,
      group: "Monthly living costs",
    },
    {
      key: "other",
      label: "Other",
      type: "money",
      value: 100,
      min: 0,
      step: 10,
      hint: "Laundry, subscriptions, personal care, club dues.",
      group: "Monthly living costs",
    },
  ],

  compute(v) {
    const income = Math.max(0, v.monthlyIncome);
    const tuitionMonthly = Math.max(0, v.tuition) / 12;
    const booksMonthly = Math.max(0, v.books) / 12;
    const living = [
      { key: "housing", label: "Housing", value: Math.max(0, v.housing) },
      { key: "food", label: "Food & groceries", value: Math.max(0, v.food) },
      { key: "transportation", label: "Transportation", value: Math.max(0, v.transportation) },
      { key: "phone", label: "Phone & internet", value: Math.max(0, v.phone) },
      { key: "insurance", label: "Insurance", value: Math.max(0, v.insurance) },
      { key: "fun", label: "Entertainment & social", value: Math.max(0, v.fun) },
      { key: "other", label: "Other", value: Math.max(0, v.other) },
    ];
    const livingTotal = living.reduce((sum, item) => sum + item.value, 0);
    const monthlyExpenses = tuitionMonthly + booksMonthly + livingTotal;
    const leftover = income - monthlyExpenses;
    const savingsRate = income > 0 ? (leftover / income) * 100 : 0;
    const annualIncome = income * 12;
    const annualExpenses = monthlyExpenses * 12;
    const tuitionShare = annualIncome > 0 ? (Math.max(0, v.tuition) / annualIncome) * 100 : 0;

    const items = [
      { key: "tuition", label: "Tuition & fees", value: tuitionMonthly },
      { key: "books", label: "Books & supplies", value: booksMonthly },
      ...living,
    ].filter((item) => item.value > 0);

    return {
      hero: {
        label: leftover >= 0 ? "Monthly cushion" : "Monthly shortfall",
        value: money(Math.abs(leftover)),
        note:
          income <= 0
            ? `${money(monthlyExpenses)} of monthly costs. Add income to see whether the year has a cushion or a shortfall.`
            : `${money(monthlyExpenses)} of monthly costs against ${money(income)} of income. That is ${pct(Math.abs(savingsRate), 1)} of income ${
                leftover >= 0 ? "left over" : "short"
              } each month.`,
      },
      kpis: [
        { label: "Monthly costs", value: money(monthlyExpenses), note: "Tuition spread over 12 months" },
        { label: "Annual costs", value: money(annualExpenses) },
        { label: "Annual income", value: money(annualIncome) },
        {
          label: leftover >= 0 ? "Annual cushion" : "Annual shortfall",
          value: money(Math.abs(leftover * 12)),
          note: leftover >= 0 ? "Before irregular costs" : "Needs loans, aid or cuts",
        },
      ],
      rows: [
        { label: "Monthly income", value: money(income) },
        { label: "Tuition & fees (monthly share)", value: money(tuitionMonthly) },
        { label: "Books & supplies (monthly share)", value: money(booksMonthly) },
        { label: "Living costs", value: money(livingTotal) },
        { label: "Total monthly costs", value: money(monthlyExpenses) },
        { label: "Annual income", value: money(annualIncome) },
        { label: "Annual costs", value: money(annualExpenses) },
        { label: "Tuition as a share of income", value: pct(tuitionShare, 1) },
        {
          label: leftover >= 0 ? "Left over for the year" : "Short for the year",
          value: money(Math.abs(leftover * 12)),
          total: true,
        },
      ],
      breakdownTitle: "The school year",
      warnings: [
        ...(income <= 0
          ? ["Enter monthly income above $0 to compare the year's costs with what you have coming in."]
          : []),
        ...(income > 0 && leftover < 0
          ? [`You are short about ${money(Math.abs(leftover * 12))} for the year. Plan for aid, a payment plan, more work hours or a lower-cost housing option before relying on a credit card.`]
          : []),
        ...(leftover >= 0 && leftover * 12 < 500
          ? ["The cushion is thin. A textbook surprise, a flight home or a medical bill could push the year into a deficit."]
          : []),
        ...(tuitionShare > 0 && tuitionShare > 50
          ? [`Tuition and fees take ${pct(tuitionShare, 1)} of your annual income. Grants, scholarships and payment plans can reduce the cash-flow crunch.`]
          : []),
      ],
      charts: [
        {
          type: "bar",
          title: "Monthly cost by category",
          subtitle: "Tuition and books are spread evenly across the year rather than billed all at once.",
          labels: items.map((item) => item.label),
          fmt: "money",
          series: [{ name: "Monthly cost", values: items.map((item) => item.value) }],
        },
        {
          type: "bar",
          title: "Income vs. costs",
          subtitle: "The gap is your cushion or the amount you need to cover.",
          labels: ["Income", "Costs", leftover >= 0 ? "Cushion" : "Shortfall"],
          fmt: "money",
          series: [
            {
              name: "Monthly",
              values: [income, monthlyExpenses, Math.abs(leftover)],
            },
          ],
        },
      ],
      table: {
        title: "Monthly and annual detail",
        columns: ["Category", "Monthly", "Annual", "Share of costs"],
        rows: items.map((item) => [
          item.label,
          money(item.value),
          money(item.value * 12),
          pct(monthlyExpenses > 0 ? (item.value / monthlyExpenses) * 100 : 0, 1),
        ]),
      },
      notes: [
        "Tuition and books are divided by 12 so they sit alongside monthly living costs. In reality they are usually billed per semester, so you need cash on hand before each term starts.",
        "Student loans are not income. If you borrow to cover the gap, add the loan payments that will follow graduation and avoid treating the disbursement as earnings.",
        "Financial aid, scholarships, grants and work-study are income only to the extent they exceed billed costs. Refunds can feel like income but may be borrowed money.",
        "Irregular costs — a laptop, a security deposit, travel home, graduation fees — are not included. Build a small sinking fund for them.",
        "The academic year is often nine or ten months of classes, but rent and phone bills run for twelve. This model uses a full year to be conservative.",
        "Track your actual spending for a month. Campus meal plans, shared housing and splitting utilities can change the numbers a lot.",
      ],
    };
  },
};
