import { savingsAfter } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const positive = (value) => Math.max(0, toNumber(value));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function balanceAt(current, monthly, annualReturn, years) {
  return savingsAfter({
    current,
    monthly,
    apy: annualReturn,
    months: years * 12,
  });
}

function requiredMonthly(target, current, annualReturn, years) {
  const months = Math.round(years * 12);
  if (months <= 0) return null;
  if (target <= 0) return 0;
  const rate = annualReturn / 100 / 12;
  const growth = Math.pow(1 + rate, months);
  const futureCurrent = current * growth;
  if (futureCurrent >= target) return 0;
  if (rate === 0) return (target - current) / months;
  return ((target - futureCurrent) * rate) / (growth - 1);
}

function yearsMoneyLasts(portfolio, annualWithdrawal, realReturn) {
  if (annualWithdrawal <= 0) return Infinity;
  let balance = Math.max(0, portfolio);
  let years = 0;
  while (balance > 0 && years < 100) {
    balance -= annualWithdrawal;
    years += 1;
    if (balance <= 0) break;
    balance *= 1 + realReturn;
  }
  return years;
}

function agePoints(currentAge, retirementAge) {
  const years = Math.max(0, retirementAge - currentAge);
  const step = years > 45 ? Math.ceil(years / 45) : 1;
  const points = [];
  for (let year = 0; year <= years; year += step) points.push(year);
  if (points[points.length - 1] !== years) points.push(years);
  return points;
}

export default {
  id: "retirement-savings",
  navTitle: "Retirement savings",
  title: "Retirement Savings Calculator",
  category: "investing",
  icon: "withdraw",
  blurb: "The nest egg you need, the gap you have, and the monthly amount that closes it.",
  lede: "Retirement planning has two numbers: what you need and what you are on track to have. Enter your savings, contributions and income goal to see the projected nest egg at retirement, the shortfall or surplus, and the monthly contribution that would close the gap.",

  fields: [
    {
      key: "currentAge",
      label: "Your age",
      type: "number",
      value: 35,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      group: "About you",
    },
    {
      key: "retirementAge",
      label: "Retirement age",
      type: "number",
      value: 65,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      group: "About you",
    },
    {
      key: "currentSavings",
      label: "Current retirement savings",
      type: "money",
      value: 80000,
      min: 0,
      step: 5000,
      hint: "401(k), IRA, pension and other invested retirement accounts.",
      group: "Where you are",
      slider: { min: 0, max: 2000000, step: 5000 },
    },
    {
      key: "monthlyContribution",
      label: "Monthly contribution",
      type: "money",
      value: 800,
      min: 0,
      step: 50,
      hint: "Include your contribution and any employer match you expect to keep.",
      group: "Where you are",
      slider: { min: 0, max: 5000, step: 50 },
    },
    {
      key: "annualReturn",
      label: "Expected annual return",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "After fees, before inflation.",
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "incomeGoal",
      label: "Desired annual retirement income",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      hint: "In today's dollars, before tax. Include the spending you want the portfolio to fund.",
      group: "The goal",
      slider: { min: 10000, max: 250000, step: 1000 },
    },
    {
      key: "withdrawalRate",
      label: "Withdrawal rate",
      type: "percent",
      value: 4,
      min: 0.5,
      max: 10,
      step: 0.1,
      hint: "The first-year withdrawal as a share of the nest egg.",
      group: "The goal",
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Raises both the income goal and the nest egg needed at retirement.",
      group: "Assumptions",
    },
    {
      key: "yearsInRetirement",
      label: "Years in retirement",
      type: "number",
      value: 25,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Assumptions",
    },
  ],

  compute(v) {
    const currentAge = clamp(Math.round(toNumber(v.currentAge)), 18, 100);
    const retirementAge = clamp(Math.round(toNumber(v.retirementAge)), 18, 100);
    const years = Math.max(0, retirementAge - currentAge);
    const current = positive(v.currentSavings);
    const monthly = positive(v.monthlyContribution);
    const returnPct = clamp(toNumber(v.annualReturn), 0, 20);
    const incomeGoal = positive(v.incomeGoal);
    const swrPct = clamp(toNumber(v.withdrawalRate) || 4, 0.5, 20);
    const swr = swrPct / 100;
    const inflationPct = clamp(toNumber(v.inflation), 0, 15);
    const inflation = inflationPct / 100;
    const yearsRetired = clamp(Math.round(toNumber(v.yearsInRetirement) || 25), 1, 60);

    const futureIncome = incomeGoal * Math.pow(1 + inflation, years);
    const needed = futureIncome / swr;
    const projected = balanceAt(current, monthly, returnPct, years);
    const gap = Math.max(0, needed - projected);
    const surplus = Math.max(0, projected - needed);
    const required = requiredMonthly(needed, current, returnPct, years);
    const requiredExtra = required === null ? null : Math.max(0, required - monthly);

    const projectedFirstYear = projected * swr;
    const inflationFactor = Math.pow(1 + inflation, years);
    const projectedFirstYearToday = projectedFirstYear / inflationFactor;
    const realPortfolio = projected / inflationFactor;
    const realReturn = (1 + returnPct / 100) / (1 + inflation) - 1;
    const lasting = incomeGoal > 0 ? yearsMoneyLasts(realPortfolio, incomeGoal, realReturn) : Infinity;
    const lastingLabel =
      lasting === Infinity
        ? "Indefinitely"
        : lasting >= 100
          ? "100+ yrs"
          : lasting === 0
            ? "Less than a year"
            : `${lasting} yrs`;

    const points = agePoints(currentAge, retirementAge);
    const labels = points.map((year) => `Age ${currentAge + year}`);
    const balances = points.map((year) => balanceAt(current, monthly, returnPct, year));

    const scenarioLabels = ["Your plan"];
    const scenarioValues = [projected];
    if (required === null) {
      scenarioLabels.push("Add $250 a month");
      scenarioValues.push(balanceAt(current, monthly + 250, returnPct, years));
    } else {
      scenarioLabels.push("Add $250 a month", "Required contribution");
      scenarioValues.push(balanceAt(current, monthly + 250, returnPct, years));
      scenarioValues.push(balanceAt(current, required, returnPct, years));
    }

    const warnings = [];
    if (retirementAge <= currentAge) {
      warnings.push(
        "Set a retirement age after your current age. With no years left, there is no time for contributions to compound."
      );
    }
    if (incomeGoal <= 0) {
      warnings.push(
        "Add the annual income you want the portfolio to provide. Without a goal there is no nest egg to measure against."
      );
    }
    if (incomeGoal > 0 && gap > 0) {
      warnings.push(
        `At this pace you project ${money(gap)} short of the ${money(needed)} needed. ${
          required === null
            ? "Move the retirement age later to leave room for contributions."
            : `Raising the monthly contribution to about ${money(required)} would close the gap.`
        }`
      );
    }
    if (required !== null && monthly > 0 && required > monthly * 3) {
      warnings.push(
        `The required contribution, ${money(required)} a month, is more than triple what you are saving now. Treat it as a target to work toward, not a number you must hit next month.`
      );
    }
    if (returnPct > 10) {
      warnings.push(
        `A ${pct(returnPct, 1)} annual return is optimistic for a diversified portfolio over decades. Try 5–7% after fees to see a more cautious path.`
      );
    }
    if (incomeGoal > 0 && lasting < yearsRetired) {
      warnings.push(
        `At your ${money(incomeGoal)} income goal, the projected nest egg lasts about ${lastingLabel} in today's dollars, less than the ${yearsRetired} years you plan for.`
      );
    }

    return {
      hero: {
        label: `Projected nest egg at ${retirementAge}`,
        value: money(projected),
        note:
          incomeGoal <= 0
            ? "Add a retirement income goal to see the target this balance needs to reach."
            : gap > 0
              ? `${money(gap)} short of the ${money(needed)} needed for ${money(incomeGoal)} a year in today's dollars.`
              : `${money(surplus)} above the ${money(needed)} needed for ${money(incomeGoal)} a year in today's dollars.`,
      },
      kpis: [
        {
          label: "Nest egg needed",
          value: money(needed),
          note: `${pct(swrPct, 1)} withdrawal rate`,
        },
        {
          label: "Gap at retirement",
          value: gap > 0 ? money(gap) : "No gap",
          note: gap > 0 ? "Projected shortfall" : "The plan covers the goal",
        },
        {
          label: "Required monthly",
          value: required === null ? "—" : money(required),
          note:
            required === null
              ? "Add years before retirement"
              : requiredExtra > 0
                ? `${money(requiredExtra)} more than now`
                : "Your current pace covers it",
        },
        {
          label: "Money lasts",
          value: lastingLabel,
          note: `At ${money(incomeGoal)} a year in today's dollars`,
        },
      ],
      rows: [
        { label: "Current age", value: String(currentAge) },
        { label: "Retirement age", value: String(retirementAge) },
        { label: "Years to retirement", value: String(years) },
        { label: "Current savings", value: money(current) },
        { label: "Monthly contribution", value: money(monthly) },
        { label: "Expected annual return", value: pct(returnPct, 1) },
        { label: "Inflation", value: pct(inflationPct, 1) },
        { label: "Income goal in today's dollars", value: money(incomeGoal) },
        { label: "Income goal at retirement", value: money(futureIncome) },
        { label: "Nest egg needed", value: money(needed), total: true },
        { label: "Projected nest egg", value: money(projected) },
        {
          label: gap > 0 ? "Shortfall" : "Surplus",
          value: money(gap > 0 ? gap : surplus),
        },
        {
          label: "Required monthly contribution",
          value: required === null ? "—" : money(required),
        },
        {
          label: "Additional monthly savings",
          value: requiredExtra === null ? "—" : money(requiredExtra),
        },
        { label: "Projected first-year income", value: money(projectedFirstYear) },
        { label: "That income in today's dollars", value: money(projectedFirstYearToday) },
        { label: "Money lasts", value: lastingLabel },
      ],
      breakdownTitle: "What the plan produces",
      warnings,
      charts: [
        {
          type: "line",
          title: "Projected balance vs. nest egg needed",
          subtitle:
            "Contributions are added at month end and grow at the assumed return. The target is the inflated nest egg needed at retirement.",
          labels,
          fmt: "money",
          series: [
            { name: "Projected balance", values: balances, fill: true },
            {
              name: "Nest egg needed",
              values: labels.map(() => needed),
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
        {
          type: "bar",
          title: "Contribution scenarios",
          subtitle:
            "Balance at retirement under your current pace, a $250 monthly increase, and the contribution that reaches the goal.",
          labels: scenarioLabels,
          fmt: "money",
          series: [{ name: "Projected nest egg", values: scenarioValues }],
        },
      ],
      table: {
        title: "Balance by age",
        columns: ["Age", "Contributed", "Projected balance", "Target at retirement", "Gap"],
        rows: points.map((year) => {
          const balance = balanceAt(current, monthly, returnPct, year);
          return [
            `Age ${currentAge + year}`,
            money(current + monthly * 12 * year),
            money(balance),
            money(needed),
            money(Math.max(0, needed - balance)),
          ];
        }),
      },
      links: [
        {
          label: "See your FIRE number",
          description: "Translate the same savings plan into full, Lean, Fat and Coast targets.",
          href: "#/fire",
        },
        {
          label: "Test the withdrawal plan",
          description: "Check how long the projected nest egg lasts once withdrawals start.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Check the 401(k) limit",
          description: "Make sure the monthly contribution fits the 2026 employee deferral limit.",
          href: "#/k401-max",
        },
      ],
      notes: [
        "The nest egg needed is the retirement income goal, inflated to retirement, divided by the withdrawal rate. At a 4% rate, $60,000 of income needs $1.5 million in today's dollars.",
        "The projection assumes a constant annual return, monthly contributions at the end of each month, and no taxes or fees. A real portfolio will not deliver the same return every year.",
        "Sequence-of-returns risk matters: a bad market in the first years of retirement hurts more than the same loss later. A constant-return model cannot show that.",
        "The required contribution is the level monthly amount that reaches the target from your current savings. It does not account for rising contributions, a changing employer match or raises.",
        "Inflation is applied to the income goal and to the target, so the comparison stays in the same dollars. The 'today's dollars' rows divide the future figures back by the same inflation factor.",
        "Social Security, pensions, annuities, part-time work and home equity are not included. They can reduce the portfolio you need, but they are not guaranteed.",
        "Taxes are not modeled. Traditional 401(k) and IRA withdrawals are taxable as ordinary income; Roth withdrawals are generally tax-free. Healthcare costs often rise faster than general inflation.",
        "The 4% withdrawal rule is a planning convention, not a promise. A longer retirement, high fees or a conservative portfolio may call for a lower rate.",
      ],
    };
  },
};
