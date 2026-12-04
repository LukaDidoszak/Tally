import { money, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "zero-based-budget",
  navTitle: "Zero-based budget",
  title: "Zero-Based Budget Calculator",
  category: "budgeting",
  icon: "wallet",
  blurb: "Give every dollar a job, then see what is still unassigned.",
  lede: "A zero-based budget assigns each dollar of take-home pay to a category until nothing is left. Enter the month as it actually looks, then compare your needs, wants and savings with the 50/30/20 guideline and find the money that is still unassigned.",

  fields: [
    {
      key: "income",
      label: "Monthly take-home pay",
      type: "money",
      value: 7000,
      min: 0,
      step: 100,
      hint: "After tax and payroll deductions.",
      group: "Income",
      slider: { min: 0, max: 25000, step: 100 },
    },
    {
      key: "housing",
      label: "Housing",
      type: "money",
      value: 2200,
      min: 0,
      step: 50,
      hint: "Rent or mortgage payment, including escrow if any.",
      group: "Needs",
    },
    {
      key: "utilities",
      label: "Utilities",
      type: "money",
      value: 350,
      min: 0,
      step: 10,
      group: "Needs",
    },
    {
      key: "groceries",
      label: "Groceries",
      type: "money",
      value: 650,
      min: 0,
      step: 25,
      group: "Needs",
    },
    {
      key: "transport",
      label: "Transportation",
      type: "money",
      value: 450,
      min: 0,
      step: 25,
      hint: "Car payment, fuel, transit, insurance and repairs.",
      group: "Needs",
    },
    {
      key: "insurance",
      label: "Insurance not in housing or transport",
      type: "money",
      value: 300,
      min: 0,
      step: 10,
      hint: "Health, life, disability, umbrella and other premiums.",
      group: "Needs",
    },
    {
      key: "debt",
      label: "Debt payments",
      type: "money",
      value: 400,
      min: 0,
      step: 25,
      hint: "Minimum payments on cards, student loans and personal loans.",
      group: "Needs",
    },
    {
      key: "childcare",
      label: "Childcare",
      type: "money",
      value: 0,
      min: 0,
      step: 25,
      group: "Needs",
    },
    {
      key: "dining",
      label: "Dining and entertainment",
      type: "money",
      value: 300,
      min: 0,
      step: 25,
      group: "Wants",
    },
    {
      key: "subscriptions",
      label: "Subscriptions",
      type: "money",
      value: 120,
      min: 0,
      step: 5,
      hint: "Streaming, apps, memberships and recurring digital charges.",
      group: "Wants",
    },
    {
      key: "other",
      label: "Other spending",
      type: "money",
      value: 300,
      min: 0,
      step: 25,
      hint: "Clothing, personal care, gifts, hobbies and travel.",
      group: "Wants",
    },
    {
      key: "savings",
      label: "Savings and investing",
      type: "money",
      value: 800,
      min: 0,
      step: 25,
      hint: "Emergency fund, retirement, sinking funds and extra debt payoff.",
      group: "Future",
      slider: { min: 0, max: 5000, step: 25 },
    },
  ],

  compute(v) {
    const income = positive(v.income);

    const needsItems = [
      { label: "Housing", value: positive(v.housing) },
      { label: "Utilities", value: positive(v.utilities) },
      { label: "Groceries", value: positive(v.groceries) },
      { label: "Transportation", value: positive(v.transport) },
      { label: "Insurance", value: positive(v.insurance) },
      { label: "Debt payments", value: positive(v.debt) },
      { label: "Childcare", value: positive(v.childcare) },
    ];
    const wantItems = [
      { label: "Dining and entertainment", value: positive(v.dining) },
      { label: "Subscriptions", value: positive(v.subscriptions) },
      { label: "Other spending", value: positive(v.other) },
    ];
    const savings = positive(v.savings);

    const needs = needsItems.reduce((sum, item) => sum + item.value, 0);
    const wants = wantItems.reduce((sum, item) => sum + item.value, 0);
    const assigned = needs + wants + savings;
    const remaining = income - assigned;
    const savingsRate = income > 0 ? (savings / income) * 100 : 0;
    const needsShare = income > 0 ? (needs / income) * 100 : 0;
    const wantsShare = income > 0 ? (wants / income) * 100 : 0;
    const assignedShare = income > 0 ? (assigned / income) * 100 : 0;
    const remainingShare = income > 0 ? (remaining / income) * 100 : 0;

    const targets = {
      needs: income * 0.5,
      wants: income * 0.3,
      savings: income * 0.2,
    };

    const items = [
      ...needsItems,
      { label: "Savings and investing", value: savings, group: "Future" },
      ...wantItems,
      ...(remaining > 0 ? [{ label: "Unassigned", value: remaining, group: "Unassigned" }] : []),
    ]
      .filter((item) => item.value > 0)
      .sort((left, right) => right.value - left.value);

    const chartItems = items.length ? items : [{ label: "No categories yet", value: 0 }];

    const tableRows = [
      ...needsItems.map((item) => [item.label, "Need", item.value]),
      { label: "Savings and investing", group: "Future", value: savings },
      ...wantItems.map((item) => [item.label, "Want", item.value]),
      ...(remaining > 0 ? [{ label: "Unassigned", group: "Unassigned", value: remaining }] : []),
    ].map((item) => {
      const isArray = Array.isArray(item);
      const label = isArray ? item[0] : item.label;
      const group = isArray ? item[1] : item.group;
      const value = isArray ? item[2] : item.value;
      return [
        label,
        group,
        money(value),
        money(value * 12),
        pct(income > 0 ? (value / income) * 100 : 0, 1),
      ];
    });

    const warnings = [];
    if (income <= 0) {
      warnings.push("Enter take-home pay above $0 to calculate category shares and the savings rate.");
    }
    if (remaining < 0) {
      warnings.push(
        `The plan is over budget by ${money(Math.abs(remaining))} a month. In a zero-based budget, that gap has to come from a category, income or new debt — it does not disappear.`
      );
    }
    if (remaining > 0) {
      warnings.push(
        `${money(remaining)} a month is still unassigned. Give it a job — savings, debt payoff or a sinking fund — before it gets spent by default.`
      );
    }
    if (income > 0 && savingsRate < 20) {
      warnings.push(
        `Savings are ${pct(savingsRate, 1)} of take-home pay, below the 20% guideline. Extra debt payoff beyond minimums can count toward this bucket.`
      );
    }
    if (income > 0 && needsShare > 50) {
      warnings.push(
        `Needs take ${pct(needsShare, 1)} of take-home pay, above the 50% guideline. Housing, transport and debt are usually the biggest levers.`
      );
    }
    if (income > 0 && wantsShare > 30) {
      warnings.push(
        `Wants take ${pct(wantsShare, 1)} of take-home pay, above the 30% guideline. That is a choice, not an error, as long as the needs and savings buckets still work.`
      );
    }

    return {
      hero:
        remaining >= 0
          ? {
              label: "Left to assign",
              value: money(remaining),
              note:
                remaining === 0
                  ? "Every dollar has a job. The budget is fully zero-based."
                  : `${pct(remainingShare, 1)} of take-home pay is still unassigned.`,
            }
          : {
              label: "Over budget each month",
              value: money(Math.abs(remaining)),
              note: `${money(assigned)} of spending and savings exceeds ${money(income)} of take-home pay.`,
            },
      kpis: [
        { label: "Needs", value: money(needs), note: `${pct(needsShare, 1)} of income` },
        { label: "Wants", value: money(wants), note: `${pct(wantsShare, 1)} of income` },
        {
          label: "Savings",
          value: money(savings),
          note: `${pct(savingsRate, 1)} of income`,
        },
        {
          label: "Unassigned",
          value: money(remaining),
          note: remaining >= 0 ? "Still needs a job" : "Over budget",
        },
      ],
      rows: [
        { label: "Monthly take-home pay", value: money(income) },
        { label: "Total assigned", value: money(assigned) },
        { label: "Left to assign", value: money(remaining), total: true },
        { label: "Needs", value: money(needs) },
        { label: "Wants", value: money(wants) },
        { label: "Savings and investing", value: money(savings) },
        { label: "Savings rate", value: pct(savingsRate, 1) },
        { label: "50/30/20 needs target", value: money(targets.needs) },
        { label: "50/30/20 wants target", value: money(targets.wants) },
        { label: "50/30/20 savings target", value: money(targets.savings) },
        { label: "Needs vs. target", value: money(needs - targets.needs) },
        { label: "Wants vs. target", value: money(wants - targets.wants) },
        { label: "Savings vs. target", value: money(savings - targets.savings) },
        { label: "Assigned share of income", value: pct(assignedShare, 1) },
      ],
      breakdownTitle: "The month, bucket by bucket",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Your split vs. 50/30/20",
          subtitle: "Unassigned cash is not savings until you assign it.",
          labels: ["Needs", "Wants", "Savings", "Unassigned"],
          fmt: "percent",
          series: [
            {
              name: "Your budget",
              values: [needsShare, wantsShare, savingsRate, Math.max(0, remainingShare)],
            },
            { name: "50/30/20", values: [50, 30, 20, 0], color: "var(--chart-2)" },
          ],
        },
        {
          type: "bar",
          title: "Largest categories",
          subtitle: "Monthly dollars, largest first.",
          labels: chartItems.map((item) => item.label),
          fmt: "money",
          series: [{ name: "Monthly amount", values: chartItems.map((item) => item.value) }],
        },
      ],
      table: {
        title: "Category detail",
        columns: ["Category", "Bucket", "Monthly", "Annual", "Share of income"],
        rows: tableRows,
      },
      notes: [
        "Zero-based budgeting means income minus every assignment equals zero. If money is left over, it is not really a zero-based budget yet: assign it to savings, debt payoff or a sinking fund.",
        "The 50/30/20 guideline is a comparison, not a rule. It uses take-home pay, so taxes and payroll deductions are already out of the numbers. High-cost housing or a low income can make 50% needs unrealistic.",
        "Needs are obligations that are hard to skip: housing, utilities, groceries, transport, insurance, minimum debt payments and childcare. Wants are discretionary. Savings includes emergency savings, retirement and extra debt payoff.",
        "Irregular expenses — car repairs, holidays, annual insurance, medical bills — are not monthly lines here. Add a sinking fund category so they do not turn into card debt.",
        "The budget is a plan, not a record. Compare it with a month or two of actual spending before tightening categories; guessed numbers tend to fail quietly.",
        "Cutting a want is easier than cutting a need, but the biggest savings usually come from housing, transport and debt. Check those three before trimming small subscriptions.",
      ],
      links: [
        {
          label: "Compare with the monthly budget",
          description: "A simpler needs, wants and savings view with 50/30/20.",
          href: "#/budget",
        },
        {
          label: "Plan several savings goals",
          description: "Turn the savings bucket into funded goals with deadlines.",
          href: "#/multi-goal-savings",
        },
        {
          label: "Build an emergency fund",
          description: "Give the first savings dollars a clear target.",
          href: "#/emergency-fund",
        },
        {
          label: "Pay down debt",
          description: "See how extra payments change the payoff date.",
          href: "#/debt-payoff",
        },
      ],
    };
  },
};
