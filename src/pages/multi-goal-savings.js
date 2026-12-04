import { money, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Future value of a level month-end deposit stream. */
function depositFactor(monthlyRate, months) {
  if (months <= 0) return 0;
  if (Math.abs(monthlyRate) < 1e-12) return months;
  return (Math.pow(1 + monthlyRate, months) - 1) / monthlyRate;
}

export default {
  id: "multi-goal-savings",
  navTitle: "Multi-goal savings",
  title: "Save for Several Goals at Once",
  category: "saving",
  icon: "target",
  blurb: "Split one monthly savings amount across three goals by priority.",
  lede: "Most people are saving for more than one thing at the same time. Enter up to three goals and one monthly amount, and this page works out what each goal needs, funds them in priority order, and shows where the plan falls short.",

  fields: [
    {
      key: "monthlySavings",
      label: "Monthly amount available",
      type: "money",
      value: 2000,
      min: 0,
      step: 50,
      hint: "The total you can put toward all goals combined.",
      group: "The plan",
      slider: { min: 0, max: 5000, step: 50 },
    },
    {
      key: "returnPct",
      label: "Expected return",
      type: "percent",
      value: 4,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "A high-yield savings account may pay 4%; a diversified portfolio has a wider range. Compounded monthly.",
      group: "The plan",
      slider: { min: 0, max: 10, step: 0.1 },
    },
    {
      key: "goal1Name",
      label: "Goal 1 name",
      type: "text",
      value: "Emergency fund",
      group: "Goal 1 — highest priority",
    },
    {
      key: "goal1Target",
      label: "Goal 1 target",
      type: "money",
      value: 20000,
      min: 0,
      step: 500,
      group: "Goal 1 — highest priority",
    },
    {
      key: "goal1Current",
      label: "Goal 1 already saved",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      group: "Goal 1 — highest priority",
    },
    {
      key: "goal1Years",
      label: "Goal 1 years until needed",
      type: "number",
      value: 2,
      min: 0,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Goal 1 — highest priority",
    },
    {
      key: "goal2Name",
      label: "Goal 2 name",
      type: "text",
      value: "House down payment",
      group: "Goal 2",
    },
    {
      key: "goal2Target",
      label: "Goal 2 target",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      group: "Goal 2",
    },
    {
      key: "goal2Current",
      label: "Goal 2 already saved",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      group: "Goal 2",
    },
    {
      key: "goal2Years",
      label: "Goal 2 years until needed",
      type: "number",
      value: 5,
      min: 0,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Goal 2",
    },
    {
      key: "goal3Name",
      label: "Goal 3 name",
      type: "text",
      value: "New car",
      group: "Goal 3",
    },
    {
      key: "goal3Target",
      label: "Goal 3 target",
      type: "money",
      value: 25000,
      min: 0,
      step: 500,
      group: "Goal 3",
    },
    {
      key: "goal3Current",
      label: "Goal 3 already saved",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      group: "Goal 3",
    },
    {
      key: "goal3Years",
      label: "Goal 3 years until needed",
      type: "number",
      value: 4,
      min: 0,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Goal 3",
    },
  ],

  compute(v) {
    const monthly = positive(v.monthlySavings);
    const returnPct = clamp(Number(v.returnPct) || 0, 0, 30);
    const monthlyRate = returnPct / 100 / 12;

    const goals = [
      {
        key: 1,
        name: String(v.goal1Name || "Goal 1").trim() || "Goal 1",
        target: positive(v.goal1Target),
        current: positive(v.goal1Current),
        years: clamp(Math.round(Number(v.goal1Years) || 0), 0, 40),
      },
      {
        key: 2,
        name: String(v.goal2Name || "Goal 2").trim() || "Goal 2",
        target: positive(v.goal2Target),
        current: positive(v.goal2Current),
        years: clamp(Math.round(Number(v.goal2Years) || 0), 0, 40),
      },
      {
        key: 3,
        name: String(v.goal3Name || "Goal 3").trim() || "Goal 3",
        target: positive(v.goal3Target),
        current: positive(v.goal3Current),
        years: clamp(Math.round(Number(v.goal3Years) || 0), 0, 40),
      },
    ];

    let remaining = monthly;
    const planned = goals.map((goal) => {
      const months = goal.years * 12;
      const growth = Math.pow(1 + monthlyRate, months);
      const futureCurrent = goal.current * growth;
      const gap = Math.max(0, goal.target - futureCurrent);
      const factor = depositFactor(monthlyRate, months);
      const funded = goal.target <= goal.current + 0.005;
      const needed = funded ? 0 : months === 0 ? gap : gap / Math.max(factor, 1e-9);
      const allocated = Math.min(needed, Math.max(0, remaining));
      remaining -= allocated;
      const projected = Math.max(
        0,
        futureCurrent + allocated * factor
      );
      const shortfall = Math.max(0, goal.target - projected);
      const onTrack = funded || allocated + 0.005 >= needed;
      return {
        ...goal,
        months,
        needed,
        allocated,
        projected,
        shortfall,
        funded,
        onTrack,
        priority: goal.key,
      };
    });

    const totalNeeded = planned.reduce((sum, goal) => sum + goal.needed, 0);
    const totalAllocated = planned.reduce((sum, goal) => sum + goal.allocated, 0);
    const surplus = monthly - totalNeeded;
    const shortfall = Math.max(0, totalNeeded - monthly);
    const fundedCount = planned.filter((goal) => goal.onTrack).length;

    const maxYears = Math.max(1, ...planned.map((goal) => goal.years));
    const chartLabels = [];
    const chartSeries = planned.map((goal) => ({ name: goal.name, values: [] }));
    for (let year = 0; year <= maxYears; year += 1) {
      chartLabels.push(year === 0 ? "Now" : `Yr ${year}`);
      planned.forEach((goal, index) => {
        const months = Math.min(year * 12, goal.months);
        const growth = Math.pow(1 + monthlyRate, months);
        const factor = depositFactor(monthlyRate, months);
        const balance =
          goal.current * growth + (year <= goal.years ? goal.allocated * factor : 0);
        chartSeries[index].values.push(
          year > goal.years ? goal.projected : Math.min(goal.target || balance, balance)
        );
      });
    }

    const rows = [
      { label: "Monthly amount available", value: money(monthly) },
      ...planned.flatMap((goal) => [
        { label: `${goal.name} — needed per month`, value: money(goal.needed) },
        { label: `${goal.name} — allocated`, value: money(goal.allocated) },
      ]),
      { label: "Total needed per month", value: money(totalNeeded) },
      { label: "Total allocated", value: money(totalAllocated) },
      {
        label: surplus >= 0 ? "Monthly surplus" : "Monthly shortfall",
        value: money(Math.abs(surplus)),
        total: true,
      },
    ];

    const tableRows = planned.map((goal) => [
      goal.name,
      money(goal.target),
      money(goal.current),
      `${goal.years} ${goal.years === 1 ? "yr" : "yrs"}`,
      money(goal.needed),
      money(goal.allocated),
      money(goal.projected),
      goal.funded ? "Already funded" : goal.onTrack ? "On track" : goal.allocated > 0 ? "Partial" : "Unfunded",
    ]);

    const warnings = [];
    if (monthly <= 0) {
      warnings.push("With no monthly amount, none of the goals can grow from new deposits.");
    }
    if (shortfall > 0) {
      warnings.push(
        `The goals need ${money(totalNeeded)} a month but only ${money(monthly)} is available. The plan is ${money(shortfall)} short each month; later goals are funded only after earlier ones.`
      );
    }
    for (const goal of planned) {
      if (!goal.funded && goal.needed > 0 && goal.allocated <= 0) {
        warnings.push(
          `${goal.name} receives nothing under this priority order. Increase the monthly amount, extend its deadline or lower the target.`
        );
      }
    }
    if (returnPct === 0) {
      warnings.push("With a 0% return, the plan is purely deposits; no interest helps close the gaps.");
    }
    if (planned.some((goal) => goal.years === 0 && !goal.funded)) {
      warnings.push("A goal with no time left needs its full gap immediately, so it consumes the monthly amount before later goals.");
    }

    return {
      hero:
        surplus >= 0
          ? {
              label: "All goals funded with room to spare",
              value: money(surplus),
              note: `${money(totalNeeded)} a month covers all three goals; ${money(surplus)} a month is left over.`,
            }
          : {
              label: "Monthly shortfall",
              value: money(shortfall),
              note: `${money(totalNeeded)} a month is needed for all three goals; ${money(monthly)} is available.`,
            },
      kpis: [
        {
          label: "Total needed",
          value: money(totalNeeded),
          note: "Per month, all goals",
        },
        {
          label: "Goals on track",
          value: `${fundedCount} of 3`,
          note: "Fully funded by their deadlines",
        },
        {
          label: "Monthly surplus",
          value: money(Math.max(0, surplus)),
          note: surplus >= 0 ? "Available to add or accelerate" : "Shortfall, see warning",
        },
        {
          label: "First goal",
          value: money(planned[0].allocated),
          note: `${planned[0].name} per month`,
        },
      ],
      rows,
      breakdownTitle: "Goal-by-goal funding",
      warnings,
      charts: [
        {
          type: "line",
          title: "Projected balance by goal",
          subtitle: "Each goal grows at the same return; deposits stop at its deadline.",
          labels: chartLabels,
          fmt: "money",
          series: chartSeries,
        },
      ],
      table: {
        title: "Goals and funding",
        columns: [
          "Goal",
          "Target",
          "Saved",
          "Deadline",
          "Needed/mo",
          "Allocated",
          "At deadline",
          "Status",
        ],
        rows: tableRows,
      },
      notes: [
        "The monthly amount is allocated in the order shown: goal 1 first, then goal 2, then goal 3. That is a deliberate priority rule, not an optimization. Reorder the goals if a different one should be protected first.",
        "Each goal's required deposit is solved so the current balance plus month-end deposits reaches the target by its deadline, compounding monthly at the return you enter.",
        "A single return is applied to every goal. In practice a short deadline belongs in cash or a high-yield savings account, while a long deadline can accept more market risk. Using 6% for a two-year goal is a plan, not a promise.",
        "The projected balance at the deadline is before tax. Interest is taxable, and investment gains may be taxed when sold.",
        "Inflation is not modeled. A $60,000 down payment in five years buys less than $60,000 today; consider raising the target for inflation.",
        "The chart holds each goal at its projected deadline value after the deadline. It does not model spending the money, so a funded goal stays visible rather than dropping to zero.",
        "Keeping goals in separate accounts makes progress easier to see and prevents one goal from quietly borrowing from another.",
      ],
      links: [
        {
          label: "Run a single savings goal",
          description: "See the month-by-month path and what a bigger deposit changes.",
          href: "#/savings-goal",
        },
        {
          label: "Build a sinking fund",
          description: "Match a dated bill to a monthly deposit and a CD ladder.",
          href: "#/sinking-fund",
        },
        {
          label: "Check the emergency fund",
          description: "The first goal should usually be a liquid cushion.",
          href: "#/emergency-fund",
        },
        {
          label: "Give every dollar a job",
          description: "Fit the monthly savings amount into a zero-based budget.",
          href: "#/zero-based-budget",
        },
      ],
    };
  },
};
