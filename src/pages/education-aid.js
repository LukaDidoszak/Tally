import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Monthly deposit that reaches a target after compounding monthly. */
function monthlyForTarget(target, years, annualReturnPct) {
  const goal = Math.max(0, target);
  const months = Math.max(0, Math.round(years * 12));
  if (goal <= 0) return 0;
  if (months === 0) return goal;
  const rate = Math.max(0, annualReturnPct) / 100 / 12;
  if (rate === 0) return goal / months;
  const growth = Math.pow(1 + rate, months);
  return goal / ((growth - 1) / rate);
}

export default {
  id: "education-aid",
  navTitle: "Aid gap planner",
  title: "College Aid Gap & Multi-Child Planner",
  category: "planning",
  icon: "cap",
  blurb: "What grants, loans and savings leave uncovered — for one student or several.",
  lede: "A financial aid offer mixes grants, loans, work-study and your Student Aid Index. Only the grants are free money. This page turns the offer into the actual amount you must cover each year, projects the four-year gap, and shows what to save before enrollment.",

  fields: [
    {
      key: "costOfAttendance",
      label: "Cost of attendance, year 1",
      type: "money",
      value: 55000,
      min: 0,
      step: 1000,
      hint: "Tuition, fees, housing, food, books, travel and personal costs in the school's budget.",
      group: "The bill",
      slider: { min: 5000, max: 100000, step: 1000 },
    },
    {
      key: "years",
      label: "Years of school",
      type: "number",
      value: 4,
      min: 1,
      max: 6,
      step: 1,
      suffix: "yrs",
      group: "The bill",
    },
    {
      key: "costInflation",
      label: "Annual cost increase",
      type: "percent",
      value: 4,
      min: 0,
      max: 12,
      step: 0.1,
      group: "The bill",
    },
    {
      key: "grants",
      label: "Grants and scholarships per year",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      hint: "Pell, state grants, institutional need-based aid and merit scholarships. This is the free money.",
      group: "The aid offer",
    },
    {
      key: "loansOffered",
      label: "Loans offered per year",
      type: "money",
      value: 5500,
      min: 0,
      step: 500,
      hint: "Subsidized, unsubsidized and PLUS loans. These must be repaid with interest.",
      group: "The aid offer",
    },
    {
      key: "workStudy",
      label: "Work-study per year",
      type: "money",
      value: 3000,
      min: 0,
      step: 250,
      hint: "Money earned through a campus job, not applied to the bill upfront.",
      group: "The aid offer",
    },
    {
      key: "studentAidIndex",
      label: "Student Aid Index (SAI)",
      type: "money",
      value: 15000,
      min: 0,
      step: 500,
      hint: "The FAFSA's measure of what your family can contribute. It replaced the EFC.",
      group: "Your resources",
    },
    {
      key: "familySavings",
      label: "Savings available per year",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      hint: "The amount you can draw from savings or income each year, not the total balance.",
      group: "Your resources",
    },
    {
      key: "yearsUntilCollege",
      label: "Years until enrollment",
      type: "number",
      value: 1,
      min: 0,
      max: 18,
      step: 1,
      suffix: "yrs",
      group: "Your plan",
      slider: { min: 0, max: 18, step: 1 },
    },
    {
      key: "savingsReturn",
      label: "Expected return on savings",
      type: "percent",
      value: 4,
      min: 0,
      max: 12,
      step: 0.1,
      group: "Your plan",
    },
    {
      key: "children",
      label: "Children you are planning for",
      type: "number",
      value: 1,
      min: 1,
      max: 3,
      step: 1,
      suffix: "kids",
      hint: "The multi-child table assumes the same per-student gap for each child.",
      group: "Your plan",
    },
  ],

  compute(v) {
    const costOfAttendance = Math.max(0, toNumber(v.costOfAttendance));
    const years = clamp(Math.round(toNumber(v.years) || 4), 1, 6);
    const inflation = clamp(toNumber(v.costInflation), 0, 12);
    const grants = Math.max(0, toNumber(v.grants));
    const loansOffered = Math.max(0, toNumber(v.loansOffered));
    const workStudy = Math.max(0, toNumber(v.workStudy));
    const sai = Math.max(0, toNumber(v.studentAidIndex));
    const annualSavings = Math.max(0, toNumber(v.familySavings));
    const yearsUntilCollege = clamp(Math.round(toNumber(v.yearsUntilCollege)), 0, 18);
    const savingsReturn = clamp(toNumber(v.savingsReturn), 0, 12);
    const children = clamp(Math.round(toNumber(v.children) || 1), 1, 3);

    const freeAid = grants;
    const resources = grants + loansOffered + workStudy + sai + annualSavings;
    const gapYear1 = Math.max(0, costOfAttendance - resources);
    const surplusYear1 = Math.max(0, resources - costOfAttendance);
    const coveredShare = costOfAttendance > 0 ? (Math.min(resources, costOfAttendance) / costOfAttendance) * 100 : 0;

    const costs = Array.from({ length: years }, (_, index) =>
      costOfAttendance * Math.pow(1 + inflation / 100, index)
    );
    const coveredYearly = costs.map((cost) => Math.min(resources, cost));
    const gaps = costs.map((cost) => Math.max(0, cost - resources));
    const totalCost = costs.reduce((sum, cost) => sum + cost, 0);
    const totalCovered = coveredYearly.reduce((sum, value) => sum + value, 0);
    const totalGap = gaps.reduce((sum, value) => sum + value, 0);
    const totalGapPct = totalCost > 0 ? (totalGap / totalCost) * 100 : 0;
    const monthlyNeeded = monthlyForTarget(totalGap, yearsUntilCollege, savingsReturn);
    const loanShare = resources > 0 ? (loansOffered / resources) * 100 : 0;

    const chartLabels = costs.map((_, index) => `Year ${index + 1}`);

    const childRows = [1, 2, 3].map((count) => [
      `${count} ${count === 1 ? "child" : "children"}`,
      money(gapYear1),
      money(gapYear1 * count),
      money(totalGap * count),
    ]);

    const warnings = [];
    if (gapYear1 > 0) {
      warnings.push(
        `The aid package and your resources leave ${money(
          gapYear1
        )} uncovered in year 1 — ${pct(
          costOfAttendance > 0 ? (gapYear1 / costOfAttendance) * 100 : 0,
          1
        )} of the cost of attendance. You will need more savings, more aid, a cheaper school or additional borrowing.`
      );
    }
    if (loansOffered > 0) {
      warnings.push(
        `Loans make up ${money(loansOffered)} of the package each year. They are not free aid: the balance accrues interest and must be repaid after graduation.`
      );
    }
    if (resources > costOfAttendance) {
      warnings.push(
        `The package exceeds the billed cost by ${money(
          surplusYear1
        )} in year 1. Aid above the bill can be limited, taxed or returned depending on the source.`
      );
    }
    if (gapYear1 > 0 && yearsUntilCollege <= 1) {
      warnings.push(
        `With ${yearsUntilCollege === 0 ? "no time" : "one year"} before enrollment, the gap must come mostly from current income, savings or loans. The monthly savings figure is a short-notice target, not a long-term plan.`
      );
    }
    if (gapYear1 > 0 && yearsUntilCollege >= 2 && savingsReturn > 6) {
      warnings.push(
        "A high assumed return close to enrollment adds risk: a market decline in the final year could leave the savings short."
      );
    }
    if (children > 1) {
      warnings.push(
        "When more than one child is in college at the same time, the FAFSA splits the parent contribution across them. The multi-child table holds the per-student gap constant, so it overstates the total if the overlap lowers each student's SAI."
      );
    }
    if (freeAid === 0 && costOfAttendance > 0) {
      warnings.push(
        "No grants are entered. File the FAFSA and any institutional aid applications; grants and scholarships are the only part of the package that does not have to be repaid or earned."
      );
    }
    if (annualSavings > 0 && sai > 0 && yearsUntilCollege > 0) {
      warnings.push(
        "The Student Aid Index already represents what the formula expects you to contribute. Counting a separate savings draw on top of it can double-count the same dollars."
      );
    }
    if (costOfAttendance === 0) {
      warnings.push("Enter a cost of attendance above zero to see the aid gap.");
    }

    return {
      hero:
        gapYear1 > 0
          ? {
              label: "Unmet need in year 1",
              value: money(gapYear1),
              note: `The ${money(costOfAttendance)} bill is covered by ${money(
                Math.min(resources, costOfAttendance)
              )} of aid and resources.`,
            }
          : {
              label: "The aid package covers year 1",
              value: "Fully covered",
              note:
                surplusYear1 > 0
                  ? `Resources exceed the bill by ${money(surplusYear1)}.`
                  : `Grants, loans, work-study, SAI and savings match the ${money(
                      costOfAttendance
                    )} bill.`,
            },
      kpis: [
        {
          label: "Unmet need per year",
          value: money(gapYear1),
          note: `${pct(100 - coveredShare, 1)} of the cost of attendance`,
        },
        {
          label: `${years}-year unmet need`,
          value: money(totalGap),
          note: `After ${pct(inflation, 1)} annual cost growth`,
        },
        {
          label: "Package covered by grants",
          value: pct(resources > 0 ? (freeAid / resources) * 100 : 0, 1),
          note: "The rest is loans, work or your own money",
        },
        {
          label: "Monthly savings needed",
          value: money(monthlyNeeded),
          note:
            yearsUntilCollege === 0
              ? "Lump sum needed now"
              : `For ${yearsUntilCollege} years at ${pct(savingsReturn, 1)}`,
        },
      ],
      rows: [
        { label: "Cost of attendance, year 1", value: money(costOfAttendance) },
        { label: "Grants and scholarships", value: money(grants) },
        { label: "Loans offered", value: money(loansOffered) },
        { label: "Work-study", value: money(workStudy) },
        { label: "Student Aid Index", value: money(sai) },
        { label: "Savings available per year", value: money(annualSavings) },
        { label: "Total aid and resources", value: money(resources), total: true },
        { label: "Unmet need in year 1", value: money(gapYear1) },
        { label: "Share of year 1 covered", value: pct(coveredShare, 1) },
        { label: `${years}-year cost of attendance`, value: money(totalCost) },
        {
          label: `${years}-year unmet need`,
          value: money(totalGap),
          total: true,
        },
        { label: "Share of the four-year bill uncovered", value: pct(totalGapPct, 1) },
        {
          label: "Monthly savings needed to close the gap",
          value: money(monthlyNeeded),
        },
        { label: "Loans as a share of the package", value: pct(loanShare, 1) },
        { label: "Children in the plan", value: num(children) },
        { label: "Annual gap for all children", value: money(gapYear1 * children) },
        { label: "Four-year gap for all children", value: money(totalGap * children) },
      ],
      breakdownTitle: "What the package really covers",
      warnings,
      charts: [
        {
          type: "stacked",
          title: "Covered vs. uncovered cost by year",
          subtitle: `Aid and resources are held flat while the cost of attendance rises ${pct(
            inflation,
            1
          )} a year.`,
          labels: chartLabels,
          fmt: "money",
          series: [
            { name: "Covered by aid and resources", values: coveredYearly },
            { name: "Unmet need", values: gaps, color: "var(--chart-2)" },
          ],
        },
      ],
      tables: [
        {
          title: "One student or several",
          columns: ["Household", "Gap per student", "Annual family gap", "Four-year family gap"],
          rows: childRows,
        },
      ],
      notes: [
        "The Student Aid Index (SAI) is not a bill and it is not a promise of aid. It is the FAFSA's measure of what your family can contribute; the school decides how much need-based aid to offer.",
        "Grants and scholarships are free money. Loans, including subsidized loans, must be repaid; work-study must be earned through a qualifying job. A large package can look generous while still leaving a real gap.",
        "The model holds grants, loans, work-study, SAI and savings flat in dollar terms while the cost of attendance rises. In practice aid may rise, fall or be renewed year by year, and the SAI is recalculated annually.",
        "When multiple children are in college at the same time, the parent contribution is divided among them. This can lower each student's SAI, but it does not necessarily lower the family's total bill; the multi-child table is a constant-gap illustration, not a FAFSA calculation.",
        "The monthly savings figure assumes a constant return with deposits at the end of each month. It covers the full multi-year gap by enrollment; in practice you may save during the school years too.",
        "The cost of attendance includes indirect costs such as travel and personal expenses. You can sometimes lower the billed cost by choosing different housing, a meal plan or a less expensive school, but the school's budget is the starting point for aid.",
        "Appeal the aid offer if your family's finances have changed: job loss, a medical bill, a business loss or a divorce can justify a professional judgment review. Ask the financial aid office for the process.",
        "This is not financial aid advice. File the FAFSA, compare net-price calculators and read each award letter's terms before borrowing or committing.",
      ],
      links: [
        {
          label: "Compare college costs",
          description: "Published prices by school type and the four-year bill.",
          href: "#/college-cost",
        },
        {
          label: "Project 529 savings",
          description: "Turn the gap into a monthly savings target.",
          href: "#/college-savings",
        },
        {
          label: "Check education credits",
          description: "The AOTC and LLC can reduce the tax cost of the uncovered bill.",
          href: "#/education-credits",
        },
        {
          label: "Weigh the degree's ROI",
          description: "Compare the cost with the earnings the degree is expected to add.",
          href: "#/college-roi",
        },
        {
          label: "Price student loans",
          description: "See the monthly payment and total interest on the uncovered amount.",
          href: "#/student-loan",
        },
      ],
    };
  },
};
