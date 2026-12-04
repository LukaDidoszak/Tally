import { IRS_2026, remainingPayPeriods } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

const NOW = new Date();
const CURRENT_YEAR = NOW.getFullYear();
const TODAY = new Date(CURRENT_YEAR, NOW.getMonth(), NOW.getDate());
const TODAY_ISO = `${CURRENT_YEAR}-${String(NOW.getMonth() + 1).padStart(2, "0")}-${String(
  NOW.getDate()
).padStart(2, "0")}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default {
  id: "k401-max",
  navTitle: "401(k) max-out",
  title: "401(k) Max-Out Calculator",
  category: "investing",
  icon: "briefcase",
  blurb: "The paycheck percentage needed to hit the annual limit.",
  lede: "Starting contributions late in the year means a bigger bite from each remaining paycheck. Enter your salary, the date of your first contributing paycheck and your pay frequency to see the percentage that maxes out the 2026 deferral limit by December 31.",

  fields: [
    {
      key: "salary",
      label: "Annual salary",
      type: "money",
      value: 150000,
      min: 0,
      step: 1000,
      group: "Your pay",
      slider: { min: 20000, max: 500000, step: 1000 },
    },
    {
      key: "firstDate",
      label: "First contributing paycheck",
      type: "date",
      value: TODAY_ISO,
      hint: "The first payday on which the deferral starts.",
      group: "Your pay",
    },
    {
      key: "frequency",
      label: "Pay frequency",
      type: "select",
      value: 26,
      options: [
        { value: 52, label: "Weekly (52 paychecks)" },
        { value: 26, label: "Biweekly (26 paychecks)" },
        { value: 24, label: "Semimonthly (24 paychecks)" },
        { value: 12, label: "Monthly (12 paychecks)" },
      ],
      group: "Your pay",
    },
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 35,
      min: 16,
      max: 90,
      step: 1,
      hint: "50+ adds the catch-up; ages 60–63 add the larger super catch-up.",
      group: "Your pay",
    },
    {
      key: "ytd",
      label: "Already contributed this year",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      group: "The limit",
    },
    {
      key: "matchRate",
      label: "Employer match",
      type: "percent",
      value: 50,
      min: 0,
      max: 200,
      step: 5,
      hint: "Cents per dollar contributed, up to the cap below.",
      group: "Employer match",
    },
    {
      key: "matchCap",
      label: "Match cap",
      type: "percent",
      value: 6,
      min: 0,
      max: 25,
      step: 0.5,
      hint: "Share of salary the employer will match.",
      group: "Employer match",
    },
  ],

  compute(v) {
    const salary = Math.max(0, v.salary);
    const age = Math.max(16, Math.round(v.age));
    const catchUp =
      age >= 60 && age <= 63
        ? IRS_2026.superCatchUp401k
        : age >= 50
          ? IRS_2026.catchUp401k
          : 0;
    const limit = IRS_2026.deferral401k + catchUp;
    const already = Math.min(limit, Math.max(0, v.ytd));
    const remaining = Math.max(0, limit - already);
    const frequency = Number(v.frequency) || 26;
    const grossPerCheck = salary / frequency;

    const start = v.firstDate ? new Date(`${v.firstDate}T00:00:00`) : null;
    const yearEnd = new Date(CURRENT_YEAR, 11, 31);
    const validStart = start && !Number.isNaN(start.getTime()) && start <= yearEnd;
    const pastStart = validStart && start < TODAY;
    const countedFrom = validStart ? (start < TODAY ? TODAY : start) : null;
    const periods = validStart
      ? remainingPayPeriods(start, TODAY, yearEnd, frequency)
      : 0;
    const canPlan = validStart && periods > 0;
    const requiredPerCheck = periods > 0 ? remaining / periods : 0;
    const perCheck = Math.min(requiredPerCheck, grossPerCheck);
    const percentOfPay = grossPerCheck > 0 ? (perCheck / grossPerCheck) * 100 : 0;
    const annualEmployee = Math.min(limit, already + perCheck * periods);
    const shortfall = Math.max(0, limit - annualEmployee);
    const matchable = Math.min(annualEmployee, (salary * v.matchCap) / 100);
    const match = matchable * (v.matchRate / 100);
    const takeHome = Math.max(0, grossPerCheck - perCheck);
    const dateLabel = (date) =>
      date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const startLabel = validStart ? dateLabel(start) : "—";
    const countedLabel = countedFrom ? dateLabel(countedFrom) : "—";

    const monthly = [];
    if (countedFrom) {
      const startMonth = Math.min(11, Math.max(0, countedFrom.getMonth()));
      const monthCount = 12 - startMonth;
      const baseChecks = Math.floor(periods / monthCount);
      const extraChecks = periods % monthCount;
      let cumulative = already;
      for (let offset = 0; offset < monthCount; offset += 1) {
        const month = startMonth + offset;
        const checks = baseChecks + (offset >= monthCount - extraChecks ? 1 : 0);
        const contribution = Math.min(
          Math.max(0, annualEmployee - cumulative),
          perCheck * checks
        );
        cumulative = Math.min(limit, cumulative + contribution);
        monthly.push({
          month: MONTHS[month],
          checks,
          contribution,
          cumulative,
          left: Math.max(0, limit - cumulative),
        });
      }
    }

    const warnings = [];
    if (!validStart) {
      warnings.push(`The first contributing paycheck must fall on or before December 31, ${CURRENT_YEAR}.`);
    } else if (pastStart) {
      warnings.push(
        `That first paycheck date has passed. Only paychecks from today, ${countedLabel}, through December 31 are counted; enter anything already deferred in "Already contributed this year".`
      );
    }
    if (validStart && salary <= 0) {
      warnings.push("Enter an annual salary above $0 to calculate a deferral percentage.");
    }
    if (canPlan && salary > 0 && shortfall > 0.5) {
      warnings.push(
        `At 100% of gross pay, the most you can defer by December 31 is ${money(annualEmployee)} — ${money(shortfall)} short of the ${money(limit)} limit.`
      );
    } else if (remaining > 0 && percentOfPay > 50) {
      warnings.push(
        `A ${pct(percentOfPay, 1)} deferral is a large share of each paycheck. Check whether your plan caps the percentage and whether you can afford the reduced take-home pay.`
      );
    }
    if (already >= limit) {
      warnings.push("You have already reached the employee deferral limit for the year.");
    }
    if (catchUp > 0) {
      warnings.push(
        `Includes the ${money(catchUp)} catch-up contribution for your age. Make sure your plan allows it; not every plan does.`
      );
    }

    return {
      hero: {
        label: !validStart
          ? "Check the start date"
          : canPlan && shortfall > 0.5
            ? "Maximum per paycheck"
            : remaining > 0
              ? "Contribution per paycheck"
              : "Already at the limit",
        value: money(remaining > 0 ? perCheck : already),
        note: !validStart
          ? `Enter a first contributing paycheck on or before December 31, ${CURRENT_YEAR}.`
          : remaining <= 0
            ? `You have ${money(already)} of the ${money(limit)} limit recorded for ${CURRENT_YEAR}.`
            : salary <= 0
              ? "Add a salary to see the share of each paycheck needed to reach the limit."
              : canPlan && shortfall > 0.5
                ? `${money(grossPerCheck)} gross per paycheck. Even at a 100% deferral you can reach ${money(annualEmployee)} by December 31 — ${money(shortfall)} short of the ${money(limit)} limit.`
                : `${money(grossPerCheck)} gross per paycheck. Contribute ${pct(percentOfPay, 2)} to reach ${money(limit)} by December 31.`,
      },
      kpis: [
        {
          label: "Per paycheck",
          value: money(perCheck),
          note: grossPerCheck > 0 ? `${pct(percentOfPay, 1)} of gross` : "Add a salary",
        },
        { label: "Paychecks left", value: `${periods}`, note: validStart ? `From ${countedLabel}` : "Check the date" },
        {
          label: "Employee total",
          value: money(annualEmployee),
          note: canPlan && shortfall > 0.5 ? `${money(shortfall)} short of the limit` : `${money(remaining)} still to go`,
        },
        { label: "Employer match", value: money(match), note: `${pct(v.matchRate, 0)} up to ${pct(v.matchCap, 1)} of pay` },
      ],
      rows: [
        { label: "Annual salary", value: money(salary) },
        { label: "2026 employee limit", value: money(IRS_2026.deferral401k) },
        ...(catchUp > 0 ? [{ label: "Catch-up for your age", value: money(catchUp) }] : []),
        { label: "Total limit", value: money(limit) },
        { label: "Already contributed", value: money(already) },
        { label: "Remaining to contribute", value: money(remaining) },
        { label: "First contributing paycheck", value: startLabel },
        ...(pastStart ? [{ label: "Counting paychecks from", value: countedLabel }] : []),
        { label: "Pay frequency", value: `${frequency} per year` },
        { label: "Paychecks in the window", value: `${periods}` },
        { label: "Gross pay per paycheck", value: money(grossPerCheck) },
        ...(canPlan && shortfall > 0.5
          ? [
              { label: "Required before the 100% cap", value: money(requiredPerCheck) },
              { label: "Maximum achievable this year", value: money(annualEmployee) },
              { label: "Short of the limit", value: money(shortfall) },
            ]
          : []),
        { label: "Contribution per paycheck", value: money(perCheck) },
        { label: "Share of gross pay", value: pct(percentOfPay, 2) },
        { label: "Estimated take-home per paycheck", value: money(takeHome), total: true },
      ],
      breakdownTitle: "Getting to the limit",
      warnings,
      charts: monthly.length
        ? [
            {
              type: "line",
              title: "Cumulative contributions",
          subtitle: "The path from your first contributing paycheck to the annual limit.",
          labels: monthly.map((row) => row.month),
          fmt: "money",
          reference: { value: limit, label: "Annual limit" },
          series: [{ name: "Contributed", values: monthly.map((row) => row.cumulative), fill: true }],
        },
        {
          type: "bar",
          title: "Each paycheck",
          subtitle: "Gross pay, the deferral, and what is left before other deductions and taxes.",
          labels: ["Gross pay", "Deferral", "Take-home"],
          fmt: "money",
          series: [{ name: "Amount", values: [grossPerCheck, perCheck, takeHome] }],
        },
      ]
        : [],
      table: monthly.length
        ? {
            title: "Month-by-month contributions",
            columns: ["Month", "Paychecks", "Contribution", "Cumulative", "Remaining"],
            rows: monthly.map((row) => [
              row.month,
              `${row.checks}`,
              money(row.contribution),
              money(row.cumulative),
              money(row.left),
            ]),
          }
        : null,
      notes: [
        `The 2026 employee deferral limit is ${money(IRS_2026.deferral401k)}, with an ${money(IRS_2026.catchUp401k)} catch-up at age 50+ and ${money(IRS_2026.superCatchUp401k)} for ages 60–63. Employer contributions do not count toward the employee limit.`,
        "The number of paychecks is estimated from the later of your start date and today, using your pay frequency. The monthly schedule spreads whole paychecks evenly across the remaining months; actual paydays vary, so the last check may need a small adjustment.",
        "Contributions are made payroll by payroll. If you hit the limit early, your 401(k) deductions stop for the rest of the year — and if your employer matches per paycheck without a true-up, you can miss part of the match.",
        "The percentage shown is of gross pay. Other pre-tax deductions such as health insurance and HSA contributions come out separately and may affect the final paycheck.",
        "Plan rules can cap the percentage you may defer and may limit catch-up contributions. Check your plan document or ask payroll before changing your election.",
        "This ignores investment returns, vesting, plan fees and taxes. Traditional deferrals reduce taxable income now; Roth deferrals do not.",
      ],
    };
  },
};
