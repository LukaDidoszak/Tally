import college2026, {
  COLLEGE_529_RULES,
  COLLEGE_SECTORS,
} from "../data/cost/college-2026.js";
import { grow } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function sectorFor(id) {
  return COLLEGE_SECTORS.find((sector) => sector.id === id) || COLLEGE_SECTORS[1];
}

/** Monthly deposit needed to reach a target with a starting balance. */
function monthlyForTarget(target, current, annualReturn, years) {
  const goal = Math.max(0, target);
  const start = Math.max(0, current);
  const months = Math.max(0, Math.round(years * 12));
  if (goal <= start) return 0;
  if (months === 0) return Math.max(0, goal - start);
  const r = Math.max(0, annualReturn) / 100 / 12;
  if (r === 0) return Math.max(0, (goal - start) / months);
  const growth = Math.pow(1 + r, months);
  const annuity = (growth - 1) / r;
  return Math.max(0, (goal - start * growth) / annuity);
}

export default {
  id: "college-cost",
  navTitle: "College cost",
  title: "College Cost & 529 Rules",
  category: "budgeting",
  icon: "cap",
  blurb: "Published prices by school type, the four-year bill, and 529 rules.",
  lede: "The sticker price depends heavily on the school, and the bill arrives years from now. Compare the average published cost by sector, inflate it to enrollment, and see how a 529 balance and monthly savings change the gap.",

  sources: [
    { label: "College Board Trends 2026", url: college2026.meta.reportUrl },
    { label: "IRS 529 guidance", url: "https://www.irs.gov/taxtopics/tc313" },
  ],

  fields: [
    {
      key: "schoolType",
      label: "School type",
      type: "select",
      value: "public-four-in",
      cast: "string",
      options: COLLEGE_SECTORS.map((sector) => ({ value: sector.id, label: sector.label })),
      hint: "Average published prices for full-time undergraduates, 2026–27.",
      group: "The school",
    },
    {
      key: "yearsUntilEnroll",
      label: "Years until enrollment",
      type: "number",
      value: 15,
      min: 0,
      max: 25,
      step: 1,
      suffix: "yrs",
      hint: "Use 0 if the first bill is due now.",
      group: "The school",
      slider: { min: 0, max: 25, step: 1 },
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
      group: "The school",
    },
    {
      key: "inflation",
      label: "College cost inflation",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Published prices have often risen faster than general inflation.",
      group: "The school",
    },
    {
      key: "grantsPerYear",
      label: "Grants and scholarships",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      hint: "Per year, in today's dollars. These reduce the net bill.",
      group: "The school",
    },
    {
      key: "currentSavings",
      label: "Current 529 balance",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      group: "The 529 plan",
      slider: { min: 0, max: 150000, step: 500 },
    },
    {
      key: "monthly",
      label: "Monthly contribution",
      type: "money",
      value: 300,
      min: 0,
      step: 25,
      group: "The 529 plan",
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
      group: "The 529 plan",
    },
    {
      key: "stateBenefit",
      label: "State tax benefit rate",
      type: "percent",
      value: 0,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Some states offer a deduction or credit. Leave at 0 if yours does not.",
      group: "The 529 plan",
    },
  ],

  compute(v) {
    const sector = sectorFor(v.schoolType);
    const yearsUntilEnroll = clamp(Math.round(toNumber(v.yearsUntilEnroll)), 0, 25);
    const schoolYears = clamp(Math.round(toNumber(v.schoolYears)), 1, 6);
    const inflation = clamp(toNumber(v.inflation), 0, 15);
    const grantsPerYear = Math.max(0, toNumber(v.grantsPerYear));
    const currentSavings = Math.max(0, toNumber(v.currentSavings));
    const monthly = Math.max(0, toNumber(v.monthly));
    const returnPct = clamp(toNumber(v.returnPct), 0, 12);
    const stateBenefit = clamp(toNumber(v.stateBenefit), 0, 15);

    const currentAnnual = sector.total;
    const factor = Math.pow(1 + inflation / 100, yearsUntilEnroll);
    const firstYearCost = currentAnnual * factor;
    const schoolCosts = Array.from({ length: schoolYears }, (_, index) =>
      firstYearCost * Math.pow(1 + inflation / 100, index)
    );
    const totalCost = schoolCosts.reduce((sum, cost) => sum + cost, 0);
    const grantCosts = schoolCosts.map((_, index) =>
      grantsPerYear * factor * Math.pow(1 + inflation / 100, index)
    );
    const totalGrants = grantCosts.reduce((sum, grant) => sum + grant, 0);
    const netCost = Math.max(0, totalCost - totalGrants);

    const projection = grow({
      initial: currentSavings,
      monthly,
      annualReturn: returnPct,
      years: yearsUntilEnroll,
    });
    const balance = projection.balance;
    const gap = netCost - balance;
    const neededMonthly = monthlyForTarget(netCost, currentSavings, returnPct, yearsUntilEnroll);
    const todayCost = Math.max(0, (currentAnnual - grantsPerYear) * schoolYears);
    const stateBenefitValue = monthly * 12 * (stateBenefit / 100) * yearsUntilEnroll;
    const neededLabel = yearsUntilEnroll === 0 ? "Needed now" : "Monthly needed";
    const covered = Math.abs(gap) <= 0.5;
    const shortfall = gap > 0.5;

    const warnings = [];
    if (shortfall) {
      warnings.push(
        `The projected 529 balance is ${money(gap)} short of the ${money(netCost)} net bill. Raise the monthly contribution, lower the cost assumption, or plan for aid, work or loans.`
      );
    }
    if (shortfall && monthly === 0) {
      warnings.push("With no monthly contribution, the 529 relies entirely on the starting balance and investment returns.");
    }
    if (grantsPerYear > 0) {
      warnings.push(
        "Grants and scholarships are assumed to rise with college costs. Real aid can be fixed, reduced or renewed year by year, so treat the net bill as optimistic."
      );
    }
    if (yearsUntilEnroll === 0) {
      warnings.push("The first bill is due now. There is no time for the 529 balance to compound before enrollment.");
    }
    if (yearsUntilEnroll <= 3 && returnPct > 5) {
      warnings.push(
        "With enrollment only a few years away, a high assumed return carries real risk: a market drop right before the first bill leaves little time to recover."
      );
    }
    if (stateBenefit > 0) {
      warnings.push(
        "The state tax benefit is a simple contribution times rate times years estimate. State deductions and credits have annual caps, residency rules and recapture if you move or withdraw for non-qualified expenses."
      );
    }
    if (currentAnnual <= 0) {
      warnings.push("Choose a school type with a published cost above $0 to see a meaningful bill.");
    }

    const projectionLabels = ["Now", ...Array.from({ length: yearsUntilEnroll }, (_, index) => `Yr ${index + 1}`)];
    const balances = projection.series.map((point) => point.balance);
    const annualCosts = Array.from({ length: yearsUntilEnroll + 1 }, (_, index) =>
      currentAnnual * Math.pow(1 + inflation / 100, index)
    );

    return {
      hero: covered
        ? {
            label: "Projected cost is covered",
            value: "Fully covered",
            note: `The projected ${money(balance)} balance matches the ${money(netCost)} net bill within a dollar.`,
          }
        : shortfall
          ? {
              label: "Projected shortfall",
              value: money(gap),
              note: `${money(balance)} projected at enrollment against ${money(netCost)} for ${schoolYears} years at ${sector.label.toLowerCase()}.`,
            }
          : {
              label: "Projected surplus",
              value: money(Math.abs(gap)),
              note: `${money(balance)} projected at enrollment against ${money(netCost)} for ${schoolYears} years at ${sector.label.toLowerCase()}.`,
            },
      kpis: [
        {
          label: "First-year sticker price",
          value: money(firstYearCost),
          note: `${money(currentAnnual)} today, inflated ${pct(inflation, 1)} a year`,
        },
        {
          label: `${schoolYears}-year net bill`,
          value: money(netCost),
          note: totalGrants > 0 ? `${money(totalGrants)} of grants removed` : "No grants entered",
        },
        {
          label: "Projected 529 balance",
          value: money(balance),
          note: `${money(currentSavings)} today plus ${money(monthly)} a month`,
        },
        {
          label: neededLabel,
          value: money(neededMonthly),
          note: yearsUntilEnroll === 0 ? "Lump sum needed today" : "To cover the full net bill",
        },
      ],
      rows: [
        { label: "School type", value: sector.label },
        { label: "Current annual published cost", value: money(currentAnnual) },
        { label: "Years until enrollment", value: `${yearsUntilEnroll}` },
        { label: "First-year cost at enrollment", value: money(firstYearCost) },
        { label: `${schoolYears}-year published cost`, value: money(totalCost) },
        {
          label: "Grants and scholarships",
          value: totalGrants > 0 ? `-${money(totalGrants)}` : "None entered",
        },
        { label: `${schoolYears}-year net bill`, value: money(netCost), total: true },
        { label: "Projected 529 balance", value: money(balance) },
        {
          label: shortfall ? "Projected shortfall" : "Projected surplus",
          value: money(Math.abs(gap)),
        },
        { label: `${neededLabel} to cover the net bill`, value: money(neededMonthly) },
        { label: "Net bill in today's dollars", value: money(todayCost) },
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
          labels: projectionLabels,
          fmt: "money",
          series: [
            { name: "Projected 529 balance", values: balances, fill: true },
            { name: "Annual cost", values: annualCosts, color: "var(--chart-2)", dash: true },
          ],
        },
        {
          type: "bar",
          title: "Cost by school year",
          subtitle: `Each year's published price, inflated at ${pct(inflation, 1)} while the student is enrolled.`,
          labels: schoolCosts.map((_, index) => `Year ${index + 1}`),
          fmt: "money",
          series: [{ name: "Published cost", values: schoolCosts }],
        },
      ],
      tables: [
        {
          title: "Published prices by school type, 2026–27",
          columns: ["School type", "Tuition & fees", "Housing & food", "Other budget", "Total"],
          rows: COLLEGE_SECTORS.map((item) => [
            item.label,
            money(item.tuition),
            money(item.housing),
            money(item.other),
            money(item.total),
          ]),
        },
        {
          title: "529 rules and gift limits",
          columns: ["Rule", "2026 amount or treatment"],
          rows: [
            ["Annual gift-tax exclusion", `${money(COLLEGE_529_RULES.annualGiftExclusion)} per recipient`],
            ["Five-year 529 election", `${money(COLLEGE_529_RULES.fiveYearElection)} per recipient`],
            ["Non-qualified withdrawal penalty", `${pct(COLLEGE_529_RULES.nonQualifiedPenalty * 100, 0)} on earnings, plus tax`],
            ["Qualified expenses", "Tuition, fees, books, supplies, required equipment, and room and board for at least half-time students"],
            [
              "K–12 qualified expenses",
              `Up to ${money(COLLEGE_529_RULES.k12AnnualLimit)} per beneficiary per year`,
            ],
          ],
        },
      ],
      links: [
        {
          label: "Build the monthly 529 plan",
          description: "Project contributions, returns and the full four-year gap in more detail.",
          href: "#/college-savings",
        },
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
      ],
      notes: [
        "Prices are College Board's average published tuition and fees, housing and food, and other budget components for full-time undergraduates in 2026–27. They are sticker prices, not net prices after grants.",
        "The model inflates the published price from today to enrollment and then for each year of school. A 5% assumption is a planning input, not a forecast; college cost increases have varied widely by sector and year.",
        "Grants and scholarships are entered in today's dollars and assumed to rise with the published price. Real aid can be fixed, need-based, merit-based or renewed annually, so the net bill here is only an estimate.",
        "529 withdrawals are tax-free only for qualified education expenses. Non-qualified withdrawals are taxable and may face a 10% federal penalty on earnings, plus state recapture.",
        "Contributions above the annual gift-tax exclusion can use the five-year election, spreading five years of gifts over one year. 529 plans also have aggregate contribution limits set by the plan.",
        "State tax benefits vary widely. Some states cap the deduction, some offer a credit, some require the state's own plan, and some recapture the benefit if you move or withdraw for non-qualified expenses.",
        "The projection assumes a constant annual return with monthly contributions at the end of each month. The comparison stops contributions at enrollment and treats the entire four-year net bill as prepaid; it does not grow the balance or add contributions during the school years. Adding those would lower the monthly amount needed.",
        "This page does not model the FAFSA, the federal aid formula, merit aid, tuition discounts, loan interest, or the tax treatment of scholarships. Compare net-price calculators from the schools on your list.",
      ],
    };
  },
};
