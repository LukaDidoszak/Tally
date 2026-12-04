import { grow } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default {
  id: "college-savings",
  navTitle: "College savings",
  title: "College Savings & 529 Calculator",
  category: "budgeting",
  icon: "cap",
  blurb: "Project the bill, the balance and the monthly gap for school.",
  lede: "College costs rise faster than most prices, and the bill arrives years before the first tuition payment is due. Project a 529 balance, inflate the cost of school, and see the monthly amount that closes the gap.",

  fields: [
    {
      key: "current",
      label: "Current 529 balance",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      group: "The plan",
      slider: { min: 0, max: 100000, step: 500 },
    },
    {
      key: "monthly",
      label: "Monthly contribution",
      type: "money",
      value: 300,
      min: 0,
      step: 25,
      group: "The plan",
      slider: { min: 0, max: 2000, step: 25 },
    },
    {
      key: "returnPct",
      label: "Expected annual return",
      type: "percent",
      value: 5,
      min: 0,
      max: 12,
      step: 0.1,
      hint: "After fees. A 529 is invested, so returns are not guaranteed.",
      group: "The plan",
    },
    {
      key: "years",
      label: "Years until enrollment",
      type: "number",
      value: 15,
      min: 1,
      max: 25,
      step: 1,
      suffix: "yrs",
      group: "The plan",
    },
    {
      key: "annualCost",
      label: "Current annual cost",
      type: "money",
      value: 28000,
      min: 0,
      step: 1000,
      hint: "Published tuition, fees, housing and food for one year, today.",
      group: "School costs",
      slider: { min: 0, max: 90000, step: 1000 },
    },
    {
      key: "inflation",
      label: "Annual cost inflation",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "College costs have often risen faster than general inflation.",
      group: "School costs",
    },
    {
      key: "schoolYears",
      label: "Years of school",
      type: "number",
      value: 4,
      min: 1,
      max: 6,
      step: 1,
      suffix: "yrs",
      group: "School costs",
    },
    {
      key: "stateBenefit",
      label: "State tax benefit rate",
      type: "percent",
      value: 0,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Some states offer a deduction or credit for 529 contributions. Leave at 0 if yours does not.",
      group: "State tax benefit",
    },
  ],

  compute(v) {
    const current = Math.max(0, toNumber(v.current));
    const monthly = Math.max(0, toNumber(v.monthly));
    const returnPct = Math.min(20, Math.max(0, toNumber(v.returnPct)));
    const years = Math.min(25, Math.max(1, Math.round(toNumber(v.years))));
    const annualCost = Math.max(0, toNumber(v.annualCost));
    const inflation = Math.min(20, Math.max(0, toNumber(v.inflation)));
    const schoolYears = Math.min(6, Math.max(1, Math.round(toNumber(v.schoolYears))));
    const stateBenefit = Math.min(20, Math.max(0, toNumber(v.stateBenefit)));

    const projection = grow({ initial: current, monthly, annualReturn: returnPct, years });
    const balance = projection.balance;

    const inflationFactor = Math.pow(1 + inflation / 100, years);
    const firstYearCost = annualCost * inflationFactor;
    const schoolCosts = Array.from({ length: schoolYears }, (_, index) =>
      firstYearCost * Math.pow(1 + inflation / 100, index)
    );
    const totalCost = schoolCosts.reduce((sum, cost) => sum + cost, 0);
    const gap = totalCost - balance;

    const r = returnPct / 100 / 12;
    const months = years * 12;
    const growthFactor = Math.pow(1 + r, months);
    const annuity = r === 0 ? months : (growthFactor - 1) / r;
    const neededMonthly = Math.max(0, (totalCost - current * growthFactor) / annuity);
    const todayCost = totalCost / inflationFactor;

    const stateBenefitValue = monthly * 12 * (stateBenefit / 100) * years;

    const labels = ["Now", ...Array.from({ length: years }, (_, index) => `Yr ${index + 1}`)];
    const balances = projection.series.map((point) => point.balance);
    const annualCosts = Array.from({ length: years + 1 }, (_, index) =>
      annualCost * Math.pow(1 + inflation / 100, index)
    );

    const warnings = [];
    if (gap > 0.5) {
      warnings.push(
        `The projected balance is ${money(gap)} short of the projected ${schoolYears}-year bill. Raise the monthly contribution, lower the cost assumption, or plan for aid, work or loans.`
      );
    }
    if (gap > 0.5 && monthly === 0) {
      warnings.push("With no monthly contribution, the 529 relies entirely on the starting balance and investment returns.");
    }
    if (annualCost === 0) {
      warnings.push("Enter a current annual cost to project a meaningful college bill.");
    }
    if (years <= 3 && returnPct > 5) {
      warnings.push(
        "With enrollment only a few years away, a high assumed return carries real risk: a market drop right before the first bill leaves little time to recover."
      );
    }
    if (stateBenefit > 0) {
      warnings.push(
        "The state tax benefit is a simple contribution times rate times years estimate. State deductions and credits have annual caps, residency rules and recapture if you move or withdraw for non-qualified expenses."
      );
    }

    const covered = Math.abs(gap) <= 0.5;

    return {
      hero: covered
        ? {
            label: "Projected cost is covered",
            value: "Fully covered",
            note: `The projected ${money(balance)} balance matches the ${money(totalCost)} projected bill within a dollar.`,
          }
        : gap > 0
          ? {
              label: "Projected shortfall",
              value: money(gap),
              note: `${money(balance)} projected at enrollment against ${money(totalCost)} for ${schoolYears} years of school.`,
            }
          : {
              label: "Projected surplus",
              value: money(Math.abs(gap)),
              note: `${money(balance)} projected at enrollment against ${money(totalCost)} for ${schoolYears} years of school.`,
            },
      kpis: [
        {
          label: "Projected balance",
          value: money(balance),
          note: `${money(current)} today plus ${money(monthly)} a month`,
        },
        {
          label: `${schoolYears}-year cost`,
          value: money(totalCost),
          note: `Starting at ${money(firstYearCost)} a year`,
        },
        {
          label: "Monthly needed",
          value: money(neededMonthly),
          note: "To cover the full projected bill",
        },
        {
          label: "Cost in today's dollars",
          value: money(todayCost),
          note: `${pct(inflation, 1)} cost inflation removed`,
        },
      ],
      rows: [
        { label: "Current 529 balance", value: money(current) },
        { label: "Monthly contribution", value: money(monthly) },
        { label: "Assumed annual return", value: pct(returnPct, 1) },
        { label: "Years until enrollment", value: `${years}` },
        { label: "Projected balance at enrollment", value: money(balance) },
        { label: "Projected first-year cost", value: money(firstYearCost) },
        {
          label: `Projected ${schoolYears}-year cost`,
          value: money(totalCost),
          total: true,
        },
        {
          label: gap > 0 ? "Projected shortfall" : "Projected surplus",
          value: money(Math.abs(gap)),
        },
        { label: "Monthly needed to cover the bill", value: money(neededMonthly) },
        { label: "Projected bill in today's dollars", value: money(todayCost) },
        {
          label: "State tax benefit (simple)",
          value: stateBenefit > 0 ? money(stateBenefitValue) : "None entered",
        },
      ],
      breakdownTitle: "The college math",
      warnings,
      charts: [
        {
          type: "line",
          title: "Savings vs. annual cost",
          subtitle: "The cost line is one year of school at that time, not the whole bill.",
          labels,
          fmt: "money",
          series: [
            { name: "Projected balance", values: balances, fill: true },
            { name: "Annual cost", values: annualCosts, color: "var(--chart-2)", dash: true },
          ],
        },
        {
          type: "bar",
          title: "Cost by school year",
          subtitle: `Each year's bill, inflated at ${pct(inflation, 1)} while the student is enrolled.`,
          labels: schoolCosts.map((_, index) => `Year ${index + 1}`),
          fmt: "money",
          series: [{ name: "Cost", values: schoolCosts }],
        },
      ],
      table: {
        title: "Year-by-year projection",
        columns: ["Year", "Projected balance", "Annual cost"],
        rows: Array.from({ length: years }, (_, index) => {
          const year = index + 1;
          const point = projection.series[year];
          return [
            `Year ${year}`,
            money(point ? point.balance : balance),
            money(annualCost * Math.pow(1 + inflation / 100, year)),
          ];
        }),
      },
      notes: [
        "Published tuition is not the net price. Grants, scholarships, in-state discounts and tax benefits can lower the bill; fees, housing, food, books and travel can raise it.",
        "The projection assumes a constant annual return with monthly contributions at the end of each month. Investments can fall, especially in the years right before enrollment.",
        "The four-year cost inflates each school year separately. A five- or six-year path costs more; graduating early costs less.",
        "529 withdrawals are tax-free only when used for qualified education expenses. Non-qualified withdrawals are taxable and may face a 10% federal penalty on earnings, plus state recapture.",
        "State tax benefits vary widely. Some states cap the deduction, some offer a credit, some require the plan to be that state's plan, and some recapture the benefit if you leave.",
        "Contributions above the annual gift-tax exclusion may require a gift-tax return. 529 plans also have aggregate contribution limits set by the plan, not the IRS.",
        "The cost in today's dollars removes the assumed tuition inflation. It is a comparison tool, not a promise about what school will cost.",
        "This is a planning estimate, not financial aid advice. File the FAFSA and compare net-price calculators from the schools on your list before committing.",
      ],
      links: [
        {
          label: "Compare student loan costs",
          description: "If savings fall short, see what borrowing would cost after graduation.",
          href: "#/student-loan",
        },
        {
          label: "Check inflation's bite",
          description: "See how rising prices change what a dollar buys over time.",
          href: "#/inflation",
        },
        {
          label: "Build the monthly budget",
          description: "Make room for the contribution alongside your other goals.",
          href: "#/budget",
        },
      ],
    };
  },
};
