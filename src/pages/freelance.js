import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

const HOUR_SCENARIOS = [15, 20, 25, 30, 35, 40];

export default {
  id: "freelance",
  navTitle: "Freelance rate",
  title: "Freelance Rate & Break-Even Calculator",
  category: "planning",
  icon: "doc",
  blurb: "The hourly rate that actually pays your bills and taxes.",
  lede: "An hourly rate is not income. It has to cover slow months, software, insurance, self-employment tax and the hours you cannot bill. Start from the take-home pay you need, then work backward to a rate and a break-even revenue.",

  fields: [
    {
      key: "targetTakeHome",
      label: "Take-home pay you need",
      type: "money",
      value: 80000,
      min: 0,
      step: 1000,
      hint: "What you want left after business costs and tax, before personal income tax details.",
      group: "What you need",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "billableHours",
      label: "Billable hours per week",
      type: "number",
      value: 25,
      min: 0,
      max: 80,
      step: 1,
      suffix: "hrs",
      hint: "Only the hours you can invoice. Admin, sales and learning are not billable.",
      group: "What you need",
      slider: { min: 0, max: 50, step: 1 },
    },
    {
      key: "workingWeeks",
      label: "Working weeks per year",
      type: "number",
      value: 46,
      min: 1,
      max: 52,
      step: 1,
      suffix: "wks",
      hint: "Leave room for vacation, holidays and slow periods.",
      group: "What you need",
    },
    {
      key: "fixedMonthly",
      label: "Business fixed costs per month",
      type: "money",
      value: 1500,
      min: 0,
      step: 100,
      hint: "Software, insurance, accounting, workspace, hosting — costs that arrive whether or not you have clients.",
      group: "Costs",
    },
    {
      key: "annualExpenses",
      label: "Other annual business expenses",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      hint: "Contractors, equipment, travel, training and one-off costs.",
      group: "Costs",
    },
    {
      key: "variableCostPct",
      label: "Variable cost share of revenue",
      type: "percent",
      value: 10,
      min: 0,
      max: 95,
      step: 1,
      hint: "Costs that rise with each project, such as payment fees or subcontractors.",
      group: "Costs",
    },
    {
      key: "taxRate",
      label: "Tax rate on profit",
      type: "percent",
      value: 30,
      min: 0,
      max: 100,
      step: 1,
      hint: "A combined federal, state and self-employment estimate — not a filing rate.",
      group: "Taxes",
    },
  ],

  compute(v) {
    const target = nonNegative(v.targetTakeHome);
    const hours = Math.min(80, nonNegative(v.billableHours));
    const weeks = Math.min(52, Math.max(1, toNumber(v.workingWeeks) || 1));
    const fixedMonthly = nonNegative(v.fixedMonthly);
    const annualExpenses = nonNegative(v.annualExpenses);
    const rawTax = nonNegative(v.taxRate);
    const taxRate = Math.min(95, rawTax);
    const rawVariable = nonNegative(v.variableCostPct);
    const variable = Math.min(95, rawVariable);

    const annualHours = hours * weeks;
    const fixedAnnual = fixedMonthly * 12;
    const costBase = fixedAnnual + annualExpenses;

    const revenue =
      taxRate < 100
        ? (target / (1 - taxRate / 100) + costBase) / (1 - variable / 100)
        : 0;
    const variableCost = (revenue * variable) / 100;
    const totalCosts = costBase + variableCost;
    const profitBeforeTax = revenue - totalCosts;
    const taxReserve = (profitBeforeTax * taxRate) / 100;
    const takeHome = profitBeforeTax - taxReserve;
    const hourlyRate = annualHours > 0 ? revenue / annualHours : 0;
    const effectiveHourlyProfit = annualHours > 0 ? takeHome / annualHours : 0;
    const monthlyRevenue = revenue / 12;
    const quarterlyReserve = taxReserve / 4;
    const breakEvenRevenue = costBase / (1 - variable / 100);
    const breakEvenHours = hourlyRate > 0 ? breakEvenRevenue / hourlyRate : 0;
    const margin = revenue > 0 ? (profitBeforeTax / revenue) * 100 : 0;
    const takeHomeShare = revenue > 0 ? (takeHome / revenue) * 100 : 0;

    const warnings = [];
    if (target <= 0) {
      warnings.push("Enter the take-home pay you need above $0 to calculate a rate.");
    }
    if (hours <= 0) {
      warnings.push("Billable hours are 0, so there is no hourly rate to calculate. Add the hours you can invoice each week.");
    }
    if (rawTax >= 100) {
      warnings.push("A tax rate of 100% or more leaves nothing to take home; this page caps the rate at 95%.");
    } else if (taxRate >= 50) {
      warnings.push(
        `A ${pct(taxRate, 1)} tax rate is very high for a freelancer. It may include state tax, city tax and self-employment tax, but check the combined rate before using it.`
      );
    }
    if (rawVariable >= 100) {
      warnings.push("Variable costs cannot be 100% or more of revenue; this page caps them at 95%.");
    }
    if (annualHours > 0 && hourlyRate < 25) {
      warnings.push(
        `The required rate is ${money(hourlyRate, 2)} an hour. At that level, check that the billable-hours assumption is realistic and that the rate covers your time off and slow months.`
      );
    }

    const scenarios = HOUR_SCENARIOS.map((perWeek) => {
      const annual = perWeek * weeks;
      return {
        perWeek,
        rate: annual > 0 ? revenue / annual : 0,
        revenue,
        profitPerHour: annual > 0 ? takeHome / annual : 0,
      };
    });

    return {
      hero: {
        label: "Required annual revenue",
        value: money(revenue),
        note:
          annualHours > 0
            ? `${money(hourlyRate, 2)} an hour for ${num(annualHours)} billable hours. Set aside about ${money(
                quarterlyReserve
              )} a quarter for tax.`
            : "Add billable hours to turn the revenue target into an hourly rate.",
      },
      kpis: [
        {
          label: "Required hourly rate",
          value: money(hourlyRate, 2),
          note: `${num(hours)} billable hrs/week × ${num(weeks)} weeks`,
        },
        { label: "Monthly revenue", value: money(monthlyRevenue), note: "Average across the year" },
        {
          label: "Quarterly tax reserve",
          value: money(quarterlyReserve),
          note: `${pct(taxRate, 0)} of profit`,
        },
        {
          label: "Take-home per billable hour",
          value: money(effectiveHourlyProfit, 2),
          note: "After costs and tax",
        },
      ],
      rows: [
        { label: "Target take-home pay", value: money(target) },
        { label: "Tax rate on profit", value: pct(taxRate, 1) },
        { label: "Business fixed costs per year", value: money(fixedAnnual) },
        { label: "Other annual business expenses", value: money(annualExpenses) },
        { label: "Variable cost share", value: pct(variable, 1) },
        { label: "Required annual revenue", value: money(revenue), total: true },
        { label: "Variable costs at that revenue", value: money(variableCost) },
        { label: "Total business costs", value: money(totalCosts) },
        { label: "Profit before tax", value: money(profitBeforeTax) },
        { label: "Tax reserve", value: money(taxReserve) },
        { label: "Take-home after tax", value: money(takeHome) },
        { label: "Profit margin", value: pct(margin, 1) },
        { label: "Required hourly rate", value: money(hourlyRate, 2) },
        { label: "Billable hours per year", value: num(annualHours) },
        { label: "Break-even revenue", value: money(breakEvenRevenue) },
        {
          label: "Break-even billable hours",
          value: Number.isFinite(breakEvenHours) ? num(breakEvenHours, 0) : "—",
        },
        { label: "Take-home share of revenue", value: pct(takeHomeShare, 1) },
      ],
      breakdownTitle: "Building the rate",
      warnings,
      charts: [
        {
          type: "stacked",
          title: "Where the revenue goes",
          subtitle: "Fixed and variable costs, the tax reserve, and the take-home pay you are building toward.",
          labels: ["Required revenue"],
          fmt: "money",
          series: [
            { name: "Fixed & other costs", values: [costBase] },
            { name: "Variable costs", values: [variableCost], color: "var(--chart-2)" },
            { name: "Tax reserve", values: [taxReserve], color: "var(--chart-3)" },
            { name: "Take-home", values: [takeHome], color: "var(--chart-4)" },
          ],
        },
        {
          type: "line",
          title: "Profit at different billable loads",
          subtitle: "At the required hourly rate, with fixed costs unchanged. More billable hours mean more profit.",
          labels: HOUR_SCENARIOS.map((perWeek) => `${perWeek} hrs`),
          fmt: "money",
          series: [
            {
              name: "Profit before tax",
              values: HOUR_SCENARIOS.map(
                (perWeek) => hourlyRate * perWeek * weeks * (1 - variable / 100) - costBase
              ),
              fill: true,
            },
          ],
        },
      ],
      table: {
        title: "Rate needed at different billable loads",
        columns: ["Billable hours/week", "Required hourly rate", "Annual revenue", "Take-home per hour"],
        rows: scenarios.map((row) => [
          `${row.perWeek} hrs`,
          money(row.rate, 2),
          money(row.revenue),
          money(row.profitPerHour, 2),
        ]),
      },
      links: [
        {
          label: "Estimate income tax on the profit",
          description: "The tax page covers federal and state income tax; self-employment tax is separate.",
          href: "#/federal-tax",
        },
        {
          label: "Build a personal budget",
          description: "Turn the monthly take-home target into needs, wants and savings.",
          href: "#/budget",
        },
        {
          label: "Size an emergency fund",
          description: "Freelance income is uneven; a cash buffer matters more, not less.",
          href: "#/emergency-fund",
        },
      ],
      notes: [
        "The rate is built backward from the take-home pay you need. Revenue must cover fixed costs, variable costs and tax before it becomes your income; the calculation divides the target by (1 − tax rate) and adds costs before applying the variable-cost share.",
        "The tax rate is a single planning assumption, not a tax return. A sole proprietor pays 15.3% self-employment tax on 92.35% of net profit (Social Security applies only up to the wage base) plus ordinary income tax. A 25–35% combined rate is common, but it depends on profit, state and filing status.",
        "Quarterly estimated taxes are due four times a year. The reserve shown is a straight quarter of the annual estimate; safe-harbor rules can change the amount you must pay to avoid a penalty.",
        "Billable hours are not working hours. Admin, invoicing, marketing, sales, learning and unbilled client calls all come out of the same week. The 25-hour default assumes roughly 15–20 hours of unpaid work alongside it.",
        "Fixed costs are counted whether or not you have clients. The break-even revenue is the point where revenue covers fixed and variable costs and profit is zero — before your own pay.",
        "Health insurance, retirement contributions, equipment replacement and time off are not separate lines in this model. They need to fit inside the take-home target or be added to fixed costs.",
        "Revenue is assumed to arrive evenly through the year. Freelance work is lumpy; keep a cash buffer for late invoices and slow months, and check the client concentration behind the number.",
        "This is a planning estimate, not a quote or tax advice. Rates also depend on the market, the client and the scope of work.",
      ],
    };
  },
};
