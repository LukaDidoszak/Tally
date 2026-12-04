import { futureValueOfMonthly } from "../lib/finance.js";
import { money, num, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function realReturn(returnPct, inflationPct) {
  return ((1 + returnPct / 100) / (1 + inflationPct / 100) - 1) * 100;
}

export default {
  id: "household-retirement",
  navTitle: "Household retirement",
  title: "Household Retirement Readiness",
  category: "investing",
  icon: "target",
  blurb: "Project savings, Social Security and spending to one household number.",
  lede: "Retirement is a household balance sheet, not a single account. Combine current savings, monthly contributions, an employer match, Social Security and any pension, then compare the sustainable income with what you want to spend. Everything is shown in today's dollars so the gap is easy to read.",

  fields: [
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 45,
      min: 18,
      max: 90,
      step: 1,
      suffix: "yrs",
      group: "Timeline",
      slider: { min: 18, max: 80, step: 1 },
    },
    {
      key: "retirementAge",
      label: "Retirement age",
      type: "number",
      value: 67,
      min: 40,
      max: 95,
      step: 1,
      suffix: "yrs",
      group: "Timeline",
      slider: { min: 45, max: 80, step: 1 },
    },
    {
      key: "currentSavings",
      label: "Current retirement savings",
      type: "money",
      value: 250000,
      min: 0,
      step: 1000,
      group: "Savings",
      slider: { min: 0, max: 2000000, step: 5000 },
    },
    {
      key: "monthlyContribution",
      label: "Your monthly contribution",
      type: "money",
      value: 1200,
      min: 0,
      step: 50,
      group: "Savings",
      slider: { min: 0, max: 5000, step: 50 },
    },
    {
      key: "salary",
      label: "Gross salary",
      type: "money",
      value: 110000,
      min: 0,
      step: 1000,
      group: "Savings",
    },
    {
      key: "employerMatchPct",
      label: "Employer match",
      type: "percent",
      value: 4,
      min: 0,
      max: 20,
      step: 0.5,
      hint: "Percent of salary contributed by the employer. The match is assumed to vest and stay invested.",
      group: "Savings",
    },
    {
      key: "returnPct",
      label: "Expected annual return",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 15,
      step: 0.1,
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "inflationPct",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      group: "Assumptions",
    },
    {
      key: "desiredSpending",
      label: "Desired annual spending",
      type: "money",
      value: 75000,
      min: 0,
      step: 1000,
      hint: "In today's dollars, before tax. Include housing, health care and everything else.",
      group: "Retirement income",
      slider: { min: 20000, max: 250000, step: 1000 },
    },
    {
      key: "ssMonthly",
      label: "Social Security per month",
      type: "money",
      value: 2600,
      min: 0,
      step: 50,
      hint: "The household benefit at the planned claiming age, in today's dollars.",
      group: "Retirement income",
    },
    {
      key: "pensionMonthly",
      label: "Pension per month",
      type: "money",
      value: 0,
      min: 0,
      step: 50,
      group: "Retirement income",
    },
    {
      key: "otherMonthly",
      label: "Other guaranteed income",
      type: "money",
      value: 0,
      min: 0,
      step: 50,
      hint: "Annuity, rental income or part-time work you expect to continue.",
      group: "Retirement income",
    },
  ],

  compute(v) {
    const age = Math.min(90, Math.max(18, Math.round(Number(v.age) || 45)));
    const retirementAge = Math.min(95, Math.max(age + 1, Math.round(Number(v.retirementAge) || 67)));
    const years = retirementAge - age;
    const current = positive(v.currentSavings);
    const monthly = positive(v.monthlyContribution);
    const salary = positive(v.salary);
    const matchPct = Math.min(20, positive(v.employerMatchPct));
    const returnPct = Math.min(15, positive(v.returnPct));
    const inflationPct = Math.min(10, positive(v.inflationPct));
    const desired = positive(v.desiredSpending);
    const ss = positive(v.ssMonthly) * 12;
    const pension = positive(v.pensionMonthly) * 12;
    const other = positive(v.otherMonthly) * 12;

    const real = realReturn(returnPct, inflationPct);
    const monthlyMatch = (salary * matchPct) / 100 / 12;
    const monthlyTotal = monthly + monthlyMatch;

    const growthFactor = Math.pow(1 + real / 100, years);
    const nestEgg = current * growthFactor + futureValueOfMonthly(monthlyTotal, real, years);
    const sustainable = nestEgg * 0.04;
    const guaranteed = ss + pension + other;
    const totalIncome = sustainable + guaranteed;
    const gap = desired - totalIncome;
    const desiredNestEgg = desired > 0 ? desired / 0.04 : 0;

    const contributionFactor = futureValueOfMonthly(1, real, years);
    const requiredMonthly = gap > 0 && contributionFactor > 0 ? gap / 0.04 / contributionFactor : 0;
    const replacement = salary > 0 ? (totalIncome / salary) * 100 : 0;
    const savingsRate = salary > 0 ? (monthlyTotal * 12) / salary * 100 : 0;
    const projectedAtRetirement = totalIncome;

    const chartLabels = [];
    const chartValues = [];
    const step = Math.max(1, Math.ceil(years / 10));
    for (let offset = 0; offset <= years; offset += step) {
      chartLabels.push(`Age ${age + offset}`);
      chartValues.push(
        current * Math.pow(1 + real / 100, offset) +
          futureValueOfMonthly(monthlyTotal, real, offset)
      );
    }
    if (chartLabels[chartLabels.length - 1] !== `Age ${retirementAge}`) {
      chartLabels.push(`Age ${retirementAge}`);
      chartValues.push(nestEgg);
    }

    const rows = [];
    for (let offset = 0; offset <= years; offset += Math.max(1, Math.ceil(years / 6))) {
      const balance =
        current * Math.pow(1 + real / 100, offset) +
        futureValueOfMonthly(monthlyTotal, real, offset);
      rows.push([
        `Age ${age + offset}`,
        money(balance),
        money(balance * 0.04),
        money(balance * 0.04 + guaranteed),
      ]);
    }
    if (rows[rows.length - 1]?.[0] !== `Age ${retirementAge}`) {
      rows.push([`Age ${retirementAge}`, money(nestEgg), money(sustainable), money(totalIncome)]);
    }

    const warnings = [];
    if (gap > 0) {
      warnings.push(
        `At a 4% withdrawal rate the household is about ${money(gap)} a year short of its ${money(
          desired
        )} spending goal. Closing that gap takes roughly ${money(requiredMonthly)} more saved each month.`
      );
    }
    if (replacement > 0 && replacement < 70) {
      warnings.push(
        `Projected income replaces ${pct(replacement, 0)} of gross salary. Many planners use 70–80% as a starting target, though spending often falls in retirement.`
      );
    }
    if (real <= 0) {
      warnings.push(
        "The expected return is at or below inflation, so the portfolio has no real growth in this projection."
      );
    }
    if (retirementAge !== Number(v.retirementAge)) {
      warnings.push("Retirement age was adjusted to at least one year after your current age.");
    }
    if (nestEgg > 0 && desiredNestEgg > 0 && nestEgg < desiredNestEgg) {
      warnings.push(
        `A 4% portfolio alone would need about ${money(
          desiredNestEgg
        )} to fund the full spending goal. Guaranteed income covers part of the difference.`
      );
    }
    if (matchPct === 0) {
      warnings.push("No employer match is included. If your employer offers one, add it; it is an immediate return on contributions.");
    }

    return {
      hero: {
        label: gap > 0 ? "Annual retirement shortfall" : "Annual retirement surplus",
        value: money(Math.abs(gap)),
        note: `${money(projectedAtRetirement)} of projected annual income against ${money(
          desired
        )} of desired spending, in today's dollars.`,
      },
      kpis: [
        {
          label: "Projected nest egg",
          value: money(nestEgg),
          note: `At ${pct(real, 2)} real return for ${years} years`,
        },
        {
          label: "Sustainable income",
          value: money(totalIncome),
          note: `${money(sustainable)} from the portfolio at 4%`,
        },
        {
          label: gap > 0 ? "Monthly saving to close the gap" : "Monthly surplus",
          value: money(gap > 0 ? requiredMonthly : Math.abs(gap) / 12),
          note: gap > 0 ? "Additional amount needed" : "Beyond the current plan",
        },
        {
          label: "Income replacement",
          value: pct(replacement, 0),
          note: "Projected income ÷ gross salary",
        },
      ],
      rows: [
        { label: "Years to retirement", value: num(years) },
        { label: "Real return after inflation", value: pct(real, 2) },
        { label: "Your monthly contribution", value: money(monthly) },
        { label: "Employer match per month", value: money(monthlyMatch) },
        { label: "Total saved per month", value: money(monthlyTotal) },
        { label: "Savings rate including match", value: pct(savingsRate, 1) },
        { label: "Current savings", value: money(current) },
        { label: "Projected nest egg at retirement", value: money(nestEgg), total: true },
        { label: "Portfolio income at 4%", value: money(sustainable) },
        { label: "Social Security", value: money(ss) },
        { label: "Pension", value: money(pension) },
        { label: "Other guaranteed income", value: money(other) },
        { label: "Total projected income", value: money(totalIncome), total: true },
        { label: "Desired spending", value: money(desired) },
        {
          label: gap > 0 ? "Annual shortfall" : "Annual surplus",
          value: money(Math.abs(gap)),
          total: true,
        },
        {
          label: gap > 0 ? "Extra monthly saving needed" : "Monthly cushion",
          value: money(gap > 0 ? requiredMonthly : Math.abs(gap) / 12),
        },
        { label: "Nest egg needed to fund spending alone", value: money(desiredNestEgg) },
      ],
      breakdownTitle: "The household retirement balance",
      warnings,
      charts: [
        {
          type: "line",
          title: "Projected nest egg by age",
          subtitle: "Today's dollars, including your contributions and the employer match.",
          labels: chartLabels,
          fmt: "money",
          reference: {
            value: desiredNestEgg,
            label: "Nest egg for full spending",
          },
          series: [{ name: "Projected savings", values: chartValues, fill: true }],
        },
      ],
      table: {
        title: "Milestones in today's dollars",
        columns: ["Age", "Projected nest egg", "4% portfolio income", "Total income"],
        rows,
      },
      notes: [
        "Everything is shown in today's dollars. The real return is (1 + expected return) ÷ (1 + inflation) − 1, so a 6.5% return with 2.5% inflation is about 3.9% of real growth.",
        "The 4% rule is a planning shortcut, not a promise. It assumes a diversified portfolio and a 30-year retirement; longer retirements, high fees, taxes or a bad sequence of returns can require a lower rate.",
        "The employer match is modeled as a percentage of salary added every month. Check your plan's vesting schedule and contribution limits; an unmatched contribution or a cap below your salary would change the result.",
        "Social Security and the pension are entered in today's dollars and assumed to start at retirement. Claiming earlier or later, cost-of-living adjustments and taxes on benefits are not modeled.",
        "The projection ignores taxes, investment fees, required minimum distributions and one-time expenses such as a home repair or long-term care. It also assumes steady returns rather than market swings.",
        "The required monthly saving figure assumes the extra money is invested at the same real return until retirement and then withdrawn at 4%.",
      ],
      links: [
        {
          label: "Test a withdrawal rate",
          description: "See how long a portfolio lasts under different spending paths.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Required retirement savings",
          description: "Work backward from a nest-egg target.",
          href: "#/retirement-savings",
        },
        {
          label: "Family Social Security",
          description: "Add spousal and child benefits to the household total.",
          href: "#/social-security-family",
        },
        {
          label: "Pension vs. lump sum",
          description: "Value a guaranteed pension against investing a lump sum.",
          href: "#/retirement-advanced",
        },
        {
          label: "Run a Monte Carlo",
          description: "Replace the single return assumption with a range of market paths.",
          href: "#/monte-carlo",
        },
      ],
    };
  },
};
