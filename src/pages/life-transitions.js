import { money, monthsLabel, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "life-transitions",
  navTitle: "Life transitions",
  title: "Parental Leave, Career Change & Single-Income Runway",
  category: "budgeting",
  icon: "swap",
  blurb: "What a leave, a career change or losing one income does to the budget.",
  lede: "Income rarely arrives in a perfectly steady line. A leave, a career change or a partner stopping work can open a cash gap that the monthly budget hides. Pick a transition and see the gap, the savings draw and the break-even.",

  fields: [
    {
      key: "mode",
      label: "Transition",
      type: "select",
      cast: "string",
      value: "leave",
      options: [
        { value: "leave", label: "Parental or medical leave" },
        { value: "career", label: "Career change" },
        { value: "single-income", label: "One income stops" },
      ],
      group: "Mode",
    },
    {
      key: "annualSalary",
      label: "Annual salary",
      type: "money",
      value: 95000,
      min: 0,
      step: 1000,
      group: "Leave",
      showWhen: (v) => v.mode === "leave",
    },
    {
      key: "paidWeeks",
      label: "Paid leave weeks",
      type: "number",
      value: 8,
      min: 0,
      max: 52,
      group: "Leave",
      showWhen: (v) => v.mode === "leave",
    },
    {
      key: "paidPercent",
      label: "Pay during paid leave",
      type: "percent",
      value: 100,
      min: 0,
      max: 100,
      step: 5,
      group: "Leave",
      showWhen: (v) => v.mode === "leave",
    },
    {
      key: "unpaidWeeks",
      label: "Unpaid leave weeks",
      type: "number",
      value: 4,
      min: 0,
      max: 52,
      group: "Leave",
      showWhen: (v) => v.mode === "leave",
    },
    {
      key: "monthlyExpenses",
      label: "Monthly household expenses",
      type: "money",
      value: 5500,
      min: 0,
      step: 100,
      group: "Leave",
      showWhen: (v) => v.mode === "leave",
    },
    {
      key: "savings",
      label: "Savings available",
      type: "money",
      value: 20000,
      min: 0,
      step: 1000,
      group: "Leave",
      showWhen: (v) => v.mode === "leave",
    },
    {
      key: "currentSalary",
      label: "Current salary",
      type: "money",
      value: 90000,
      min: 0,
      step: 1000,
      group: "Career change",
      showWhen: (v) => v.mode === "career",
    },
    {
      key: "newSalary",
      label: "New salary",
      type: "money",
      value: 105000,
      min: 0,
      step: 1000,
      group: "Career change",
      showWhen: (v) => v.mode === "career",
    },
    {
      key: "gapMonths",
      label: "Months without income",
      type: "number",
      value: 3,
      min: 0,
      max: 36,
      group: "Career change",
      showWhen: (v) => v.mode === "career",
    },
    {
      key: "retrainingCost",
      label: "Retraining or certification cost",
      type: "money",
      value: 8000,
      min: 0,
      step: 500,
      group: "Career change",
      showWhen: (v) => v.mode === "career",
    },
    {
      key: "extraMonthlyCosts",
      label: "Extra monthly costs during the change",
      type: "money",
      value: 200,
      min: 0,
      step: 25,
      group: "Career change",
      showWhen: (v) => v.mode === "career",
    },
    {
      key: "incomeA",
      label: "Income A",
      type: "money",
      value: 90000,
      min: 0,
      step: 1000,
      group: "Single income",
      showWhen: (v) => v.mode === "single-income",
    },
    {
      key: "incomeB",
      label: "Income B",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      group: "Single income",
      showWhen: (v) => v.mode === "single-income",
    },
    {
      key: "annualExpenses",
      label: "Annual household expenses",
      type: "money",
      value: 90000,
      min: 0,
      step: 1000,
      group: "Single income",
      showWhen: (v) => v.mode === "single-income",
    },
    {
      key: "singleSavings",
      label: "Savings available",
      type: "money",
      value: 30000,
      min: 0,
      step: 1000,
      group: "Single income",
      showWhen: (v) => v.mode === "single-income",
    },
  ],

  compute(v) {
    const mode = ["leave", "career", "single-income"].includes(v.mode) ? v.mode : "leave";

    if (mode === "career") {
      const current = positive(v.currentSalary);
      const next = positive(v.newSalary);
      const gap = Math.max(0, Math.round(Number(v.gapMonths) || 0));
      const retraining = positive(v.retrainingCost);
      const extra = positive(v.extraMonthlyCosts);
      const lostSalary = (current / 12) * gap;
      const transitionCost = lostSalary + retraining + extra * gap;
      const annualGain = next - current;
      const monthlyGain = annualGain / 12;
      const breakeven = monthlyGain > 0 ? transitionCost / monthlyGain : null;
      const fiveYear = annualGain * 5 - transitionCost;
      const labels = ["Now"];
      const cumulative = [-transitionCost];
      for (let month = 1; month <= 36; month += 1) {
        labels.push(`Mo ${month}`);
        cumulative.push(-transitionCost + monthlyGain * month);
      }

      return {
        hero: {
          label: "Payback period for the career change",
          value: breakeven === null ? "No payback" : monthsLabel(breakeven),
          note:
            breakeven === null
              ? "The new salary is not higher than the current one, so the transition cost is not recovered from salary alone."
              : `${money(transitionCost)} of transition cost, recovered at ${money(monthlyGain)} a month.`,
        },
        kpis: [
          { label: "Transition cost", value: money(transitionCost), note: `${gap} months without income` },
          { label: "Annual salary change", value: `${annualGain >= 0 ? "+" : "−"}${money(Math.abs(annualGain))}`, note: "Before tax" },
          { label: "Monthly salary change", value: `${monthlyGain >= 0 ? "+" : "−"}${money(Math.abs(monthlyGain))}`, note: "Before tax" },
          { label: "5-year net", value: money(fiveYear), note: "After transition cost" },
        ],
        rows: [
          { label: "Current salary", value: money(current) },
          { label: "New salary", value: money(next) },
          { label: "Lost salary during the gap", value: money(lostSalary) },
          { label: "Retraining cost", value: money(retraining) },
          { label: "Extra monthly costs", value: money(extra * gap) },
          { label: "Total transition cost", value: money(transitionCost), total: true },
          { label: "Annual salary gain", value: money(annualGain) },
          { label: "Payback period", value: breakeven === null ? "No payback" : monthsLabel(breakeven) },
          { label: "3-year net", value: money(annualGain * 3 - transitionCost) },
          { label: "5-year net", value: money(fiveYear), total: true },
        ],
        breakdownTitle: "The cost of changing course",
        warnings:
          breakeven !== null && breakeven > 36
            ? ["The payback is longer than three years. Consider whether the new role offers growth, benefits or quality-of-life gains that the salary alone does not capture."]
            : [],
        charts: [
          {
            type: "line",
            title: "Cumulative net gain from the change",
            subtitle: "Starts with the transition cost and recovers at the monthly salary difference.",
            labels,
            fmt: "money",
            series: [{ name: "Cumulative net", values: cumulative, fill: true }],
          },
        ],
        table: {
          title: "Net gain by year",
          columns: ["Year", "Cumulative net"],
          rows: [1, 2, 3, 5].map((year) => [`Year ${year}`, money(annualGain * year - transitionCost)]),
        },
        notes: [
          "Lost salary is counted at the current salary during the gap. A severance payment, unused vacation or unemployment benefits would reduce the transition cost.",
          "The comparison is pre-tax. A higher salary is taxed at the margin, so the after-tax gain is smaller than the gross difference shown.",
          "Retraining, certification, moving and a temporary drop in benefits all belong in the transition cost. Add them to the retraining field if they are not separate.",
          "A career change can be worthwhile even when the simple payback is long. Growth, stability, benefits and satisfaction are not in this calculation.",
        ],
        links: [
          { label: "Take-home pay", description: "See what the new salary leaves after tax.", href: "#/federal-tax" },
          { label: "Emergency fund", description: "A cash buffer makes a career gap much safer.", href: "#/emergency-fund" },
          { label: "Budget", description: "Rebuild the monthly plan around the new income.", href: "#/budget" },
        ],
      };
    }

    if (mode === "single-income") {
      const a = positive(v.incomeA);
      const b = positive(v.incomeB);
      const expenses = positive(v.annualExpenses);
      const savings = positive(v.singleSavings);
      const combined = a + b;
      const remaining = a;
      const surplus = remaining - expenses;
      const shortfall = Math.max(0, -surplus);
      const runway = shortfall > 0 ? savings / (shortfall / 12) : null;
      const requiredCut = shortfall;
      const labels = ["Both incomes", "One income"];
      const incomeValues = [combined, remaining];
      const expenseValues = [expenses, expenses];

      return {
        hero: {
          label: "Can one income carry the household?",
          value: surplus >= 0 ? "Yes" : "Not without cuts",
          note:
            surplus >= 0
              ? `Income A covers expenses with ${money(surplus)} a year left over.`
              : `Income A leaves a ${money(shortfall)} annual shortfall; savings cover about ${runway === null ? "—" : monthsLabel(runway)}.`,
        },
        kpis: [
          { label: "Combined income", value: money(combined), note: "Before tax" },
          { label: "One income", value: money(remaining), note: "Income A only" },
          { label: "Annual surplus", value: money(surplus), note: surplus >= 0 ? "Before tax" : "Shortfall" },
          { label: "Runway", value: runway === null ? "Indefinite" : monthsLabel(runway), note: "Savings at the shortfall rate" },
        ],
        rows: [
          { label: "Income A", value: money(a) },
          { label: "Income B", value: money(b) },
          { label: "Combined income", value: money(combined) },
          { label: "Annual expenses", value: money(expenses) },
          { label: "Surplus with both incomes", value: money(combined - expenses) },
          { label: "Surplus with one income", value: money(surplus), total: true },
          { label: "Annual shortfall", value: money(shortfall) },
          { label: "Savings available", value: money(savings) },
          { label: "Runway on savings", value: runway === null ? "Indefinite" : monthsLabel(runway) },
          { label: "Required annual cut", value: money(requiredCut) },
        ],
        breakdownTitle: "Household income and expenses",
        warnings:
          surplus < 0
            ? [`Losing income B leaves a ${money(shortfall)} annual gap. Cut expenses, add income or use savings deliberately rather than drifting into debt.`]
            : [],
        charts: [
          {
            type: "bar",
            title: "Income vs. expenses",
            subtitle: "The second bar shows the household on Income A alone.",
            labels,
            fmt: "money",
            series: [
              { name: "Income", values: incomeValues, color: "var(--chart-1)" },
              { name: "Expenses", values: expenseValues, color: "var(--chart-3)" },
            ],
          },
        ],
        table: {
          title: "What changes when one income stops",
          columns: ["Item", "Both incomes", "One income"],
          rows: [
            ["Income", money(combined), money(remaining)],
            ["Expenses", money(expenses), money(expenses)],
            ["Surplus", money(combined - expenses), money(surplus)],
            ["Monthly surplus", money((combined - expenses) / 12), money(surplus / 12)],
          ],
        },
        notes: [
          "Both incomes are treated as gross. Taxes, retirement contributions and benefits can change when one income stops, so the after-tax gap may be different.",
          "The runway divides savings by the annual shortfall. It ignores investment returns, inflation and one-time costs, so treat it as a rough number of months.",
          "Health insurance is a common hidden cost when a partner leaves a job. Price COBRA or an ACA plan before deciding.",
          "A single-income household usually needs a larger emergency fund and more disability and life insurance than a dual-income one.",
        ],
        links: [
          { label: "Emergency fund", description: "How many months one income should cover.", href: "#/emergency-fund" },
          { label: "Health insurance checkup", description: "Price COBRA and an ACA plan before a coverage change.", href: "#/insurance-checkup" },
          { label: "Zero-based budget", description: "Rebuild the spending plan around one paycheck.", href: "#/zero-based-budget" },
        ],
      };
    }

    const salary = positive(v.annualSalary);
    const paidWeeks = Math.max(0, Math.min(52, Number(v.paidWeeks) || 0));
    const paidPercent = Math.max(0, Math.min(100, Number(v.paidPercent) || 0)) / 100;
    const unpaidWeeks = Math.max(0, Math.min(52, Number(v.unpaidWeeks) || 0));
    const expenses = positive(v.monthlyExpenses);
    const savings = positive(v.savings);
    const weekly = salary / 52;
    const totalWeeks = paidWeeks + unpaidWeeks;
    const leaveIncome = weekly * paidWeeks * paidPercent;
    const fullPay = weekly * totalWeeks;
    const lost = Math.max(0, fullPay - leaveIncome);
    const leaveExpenses = (expenses / 4.333) * totalWeeks;
    const draw = Math.max(0, leaveExpenses - leaveIncome);
    const remaining = Math.max(0, savings - draw);
    const runwayAfter = expenses > 0 ? remaining / expenses : null;
    const labels = ["Full pay", "Leave income", "Leave expenses"];
    const values = [fullPay, leaveIncome, leaveExpenses];

    return {
      hero: {
        label: "Income lost during leave",
        value: money(lost),
        note: `${totalWeeks} weeks of leave at ${money(weekly)} a week, with ${pct(paidPercent * 100, 0)} pay for ${paidWeeks} weeks.`,
      },
      kpis: [
        { label: "Leave income", value: money(leaveIncome), note: `${paidWeeks} paid weeks` },
        { label: "Savings draw", value: money(draw), note: "If expenses exceed leave pay" },
        { label: "Savings left", value: money(remaining), note: `${money(savings)} before leave` },
        { label: "Runway after leave", value: runwayAfter === null ? "—" : monthsLabel(runwayAfter), note: "At current expenses" },
      ],
      rows: [
        { label: "Annual salary", value: money(salary) },
        { label: "Weekly pay", value: money(weekly, 2) },
        { label: "Paid leave weeks", value: String(paidWeeks) },
        { label: "Unpaid leave weeks", value: String(unpaidWeeks) },
        { label: "Leave income", value: money(leaveIncome) },
        { label: "Full pay for the same weeks", value: money(fullPay) },
        { label: "Income lost", value: money(lost), total: true },
        { label: "Expenses during leave", value: money(leaveExpenses) },
        { label: "Savings needed", value: money(draw) },
        { label: "Savings remaining", value: money(remaining) },
        { label: "Months of expenses covered after leave", value: runwayAfter === null ? "—" : monthsLabel(runwayAfter) },
      ],
      breakdownTitle: "Leave cash flow",
      warnings:
        draw > savings
          ? ["The leave expenses exceed your savings. Plan a shorter leave, add paid weeks or arrange another income source before the leave starts."]
          : [],
      charts: [
        {
          type: "bar",
          title: "Full pay, leave pay and expenses",
          subtitle: "The gap between leave income and expenses is what savings must cover.",
          labels,
          fmt: "money",
          series: [{ name: "Amount", values, color: "var(--chart-2)" }],
        },
      ],
      table: {
        title: "Leave by the week",
        columns: ["Item", "Amount"],
        rows: [
          ["Weekly full pay", money(weekly, 2)],
          ["Weekly leave pay", money(paidWeeks > 0 ? leaveIncome / paidWeeks : 0, 2)],
          ["Weekly expenses", money(expenses / 4.333, 2)],
          ["Total leave weeks", String(totalWeeks)],
        ],
      },
      notes: [
        "Leave pay is modeled as a simple percentage of salary for the paid weeks. Employer policies, state paid-family-leave programs and short-term disability can stack in ways this page does not capture.",
        "Expenses are converted from monthly to weekly at 4.333 weeks per month. Health insurance premiums, childcare and commute changes can make leave expenses different from a normal month.",
        "Savings are assumed to be cash available for the leave, not retirement accounts. Keep the emergency fund separate if possible.",
        "The return to work may bring new costs such as childcare. Add them to the monthly expense figure if they start during the leave.",
      ],
      links: [
        { label: "Emergency fund", description: "Size the cash buffer before the leave.", href: "#/emergency-fund" },
        { label: "Life-event budget", description: "Plan the one-time costs around a new child.", href: "#/life-event-budget" },
        { label: "Childcare cost", description: "The next recurring cost after leave ends.", href: "#/childcare" },
      ],
    };
  },
};
