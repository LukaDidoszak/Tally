import { RETIREMENT_PLANS_2026 } from "../data/limits/retirement-plans-2026.js";
import { money, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

/** Annual contribution at the end of each year, compounded annually. */
function project(annual, years, ratePct) {
  const r = (Number(ratePct) || 0) / 100;
  const n = Math.max(0, Math.round(Number(years) || 0));
  if (n === 0) return 0;
  if (Math.abs(r) < 1e-9) return annual * n;
  return annual * ((Math.pow(1 + r, n) - 1) / r);
}

function catchUp(age) {
  if (age >= RETIREMENT_PLANS_2026.superCatchUpAges.min && age <= RETIREMENT_PLANS_2026.superCatchUpAges.max) {
    return RETIREMENT_PLANS_2026.superCatchUp401k;
  }
  if (age >= 50) return RETIREMENT_PLANS_2026.catchUp401k;
  return 0;
}

function simpleCatchUp(age) {
  if (
    age >= RETIREMENT_PLANS_2026.simpleSuperCatchUpAges.min &&
    age <= RETIREMENT_PLANS_2026.simpleSuperCatchUpAges.max
  ) {
    return RETIREMENT_PLANS_2026.simpleSuperCatchUp;
  }
  if (age >= 50) return RETIREMENT_PLANS_2026.simpleCatchUp;
  return 0;
}

export default {
  id: "self-employed-retirement",
  navTitle: "Self-employed retirement",
  title: "Self-Employed Retirement Plans: SEP, SIMPLE or Solo 401(k)",
  category: "investing",
  icon: "briefcase",
  blurb: "Compare the three main plans and the contribution each one allows.",
  lede: "When you work for yourself, the plan you choose sets both the contribution ceiling and the paperwork. This compares a SEP IRA, a SIMPLE IRA and a solo 401(k) on the same net profit, including the 2026 limits and catch-ups, so you can see which one lets you set aside the most.",

  fields: [
    {
      key: "netProfit",
      label: "Net self-employment profit",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      hint: "Schedule C profit after business expenses, before the self-employment tax deduction.",
      group: "Your business",
      slider: { min: 10000, max: 500000, step: 1000 },
    },
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 45,
      min: 18,
      max: 90,
      step: 1,
      hint: "Age 50+ adds the catch-up; ages 60–63 add the larger super catch-up where the plan allows it.",
      group: "Your business",
    },
    {
      key: "marginalTaxRate",
      label: "Marginal tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 0.5,
      hint: "Federal plus state rate on the next dollar of deductible income.",
      group: "Your business",
    },
    {
      key: "deferralAmount",
      label: "Employee deferral you can afford",
      type: "money",
      value: RETIREMENT_PLANS_2026.deferral401k,
      min: 0,
      step: 500,
      hint: "Used for the solo 401(k) and SIMPLE. The SEP has no employee deferral.",
      group: "Your contribution",
    },
    {
      key: "growthRate",
      label: "Expected annual return",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Used only for the projection to retirement.",
      group: "Projection",
    },
    {
      key: "retirementAge",
      label: "Retirement age",
      type: "number",
      value: 65,
      min: 40,
      max: 90,
      step: 1,
      suffix: "yrs",
      group: "Projection",
    },
  ],

  compute(v) {
    const profit = positive(v.netProfit);
    const age = Math.max(18, Math.min(90, Math.round(Number(v.age) || 45)));
    const taxRate = Math.min(60, Math.max(0, Number(v.marginalTaxRate) || 0));
    const retirementAge = Math.max(40, Math.min(90, Math.round(Number(v.retirementAge) || 65)));
    const years = Math.max(1, retirementAge - age);
    const growth = Math.max(0, Number(v.growthRate) || 0);

    // Net profit less the deductible half of self-employment tax. The exact
    // deduction depends on the Social Security wage base; 7.065% of profit is
    // a close, conservative approximation for a single-member business.
    const compensation = profit * 0.92935;
    const contributableComp = Math.min(compensation, RETIREMENT_PLANS_2026.sepCompensationCap);

    const sep = Math.min(
      RETIREMENT_PLANS_2026.sepMax,
      contributableComp * (RETIREMENT_PLANS_2026.sepNetEarningsPct / 100)
    );

    const employeeLimit = RETIREMENT_PLANS_2026.deferral401k + catchUp(age);
    const soloEmployee = Math.min(positive(v.deferralAmount), employeeLimit, contributableComp);
    // IRC 415(c) limits annual additions to the lesser of 100% of compensation
    // or the annual additions cap, so the employer piece gets only the room left.
    const soloRoom = Math.max(0, Math.min(RETIREMENT_PLANS_2026.totalAnnualAdditions, contributableComp) - soloEmployee);
    const soloEmployer = Math.min(
      soloRoom,
      contributableComp * (RETIREMENT_PLANS_2026.soloNetEarningsPct / 100)
    );
    const solo = soloEmployee + soloEmployer;

    const simpleEmployeeLimit =
      RETIREMENT_PLANS_2026.simpleDeferral + simpleCatchUp(age);
    const simpleEmployee = Math.min(
      positive(v.deferralAmount),
      simpleEmployeeLimit,
      contributableComp
    );
    const simpleEmployer = simpleEmployee > 0
      ? Math.min(
          contributableComp * (RETIREMENT_PLANS_2026.simpleEmployerMatchPct / 100),
          Math.max(0, contributableComp - simpleEmployee)
        )
      : 0;
    const simple = simpleEmployee + simpleEmployer;

    const plans = [
      {
        id: "sep",
        name: "SEP IRA",
        employee: 0,
        employer: sep,
        total: sep,
        note: "Employer contribution only; up to 25% of compensation (20% of net earnings after the half-SE-tax adjustment) or the $72,000 cap.",
      },
      {
        id: "solo",
        name: "Solo 401(k)",
        employee: soloEmployee,
        employer: soloEmployer,
        total: solo,
        note: "Employee deferral plus an employer contribution of up to 25% of compensation (20% of net earnings), up to $72,000 total.",
      },
      {
        id: "simple",
        name: "SIMPLE IRA",
        employee: simpleEmployee,
        employer: simpleEmployer,
        total: simple,
        note: "Lower deferral limit; the 3% employer match is modeled here.",
      },
    ];
    const best = plans.reduce((winner, plan) => (plan.total > winner.total ? plan : winner), plans[0]);
    const bestProjection = project(best.total, years, growth);
    const taxSavings = best.total * (taxRate / 100);

    const labels = [];
    const balances = [];
    for (let year = 0; year <= years; year += 1) {
      labels.push(`Age ${age + year}`);
      balances.push(project(best.total, year, growth));
    }

    const rows = plans.map((plan) => [
      plan.name,
      money(plan.employee),
      money(plan.employer),
      money(plan.total),
      money(plan.total * (taxRate / 100)),
      money(project(plan.total, years, growth)),
    ]);

    const warnings = [];
    if (profit <= 0) {
      warnings.push(
        "Enter a positive net profit. A business with no profit cannot make an employer contribution, and only earned income supports a personal deferral."
      );
    }
    if (profit > 0 && contributableComp < 1000) {
      warnings.push(
        "Profit is small, so the deductible contribution is limited. The SIMPLE plan's employee deferral may still work if you have other wages."
      );
    }
    if (best.total >= RETIREMENT_PLANS_2026.totalAnnualAdditions - 1) {
      warnings.push(
        `This plan reaches the ${money(
          RETIREMENT_PLANS_2026.totalAnnualAdditions
        )} annual additions limit for 2026. Employer contributions cannot push the total above it.`
      );
    }
    if (age >= 60 && age <= 63) {
      warnings.push(
        `The ${money(
          RETIREMENT_PLANS_2026.superCatchUp401k
        )} super catch-up applies at ages 60–63, but only if the plan document permits it.`
      );
    } else if (age >= 50) {
      warnings.push(
        `The ${money(
          RETIREMENT_PLANS_2026.catchUp401k
        )} catch-up is included at age 50+. A SEP has no catch-up because it is employer-funded.`
      );
    }
    if (age > retirementAge) {
      warnings.push("You are already past the retirement age entered, so the projection uses one year.");
    }

    return {
      hero: {
        label: "Largest 2026 contribution",
        value: money(best.total),
        note:
          profit > 0
            ? `${best.name} allows ${money(best.total)} on ${money(
                profit
              )} of profit — about ${pct((best.total / profit) * 100, 1)} of net profit.`
            : "Add a net profit to compare the plans.",
      },
      kpis: [
        { label: "Best plan", value: best.name, note: "Largest deductible contribution" },
        {
          label: "Tax deferred this year",
          value: money(taxSavings),
          note: `At a ${pct(taxRate, 1)} marginal rate`,
        },
        {
          label: `Balance at ${retirementAge}`,
          value: money(bestProjection),
          note: `${years} years at ${pct(growth, 1)}`,
        },
        {
          label: "SEP vs. solo 401(k)",
          value: money(Math.abs(solo - sep)),
          note: solo >= sep ? "Solo 401(k) is ahead" : "SEP is ahead",
        },
      ],
      rows: [
        { label: "Net self-employment profit", value: money(profit) },
        { label: "Compensation after half SE tax", value: money(compensation) },
        { label: "Compensation cap", value: money(RETIREMENT_PLANS_2026.sepCompensationCap) },
        { label: "SEP IRA contribution", value: money(sep) },
        { label: "Solo 401(k) employee deferral", value: money(soloEmployee) },
        { label: "Solo 401(k) employer contribution", value: money(soloEmployer) },
        { label: "Solo 401(k) total", value: money(solo) },
        { label: "SIMPLE employee deferral", value: money(simpleEmployee) },
        { label: "SIMPLE employer match", value: money(simpleEmployer) },
        { label: "SIMPLE total", value: money(simple) },
        { label: "Recommended plan", value: best.name, total: true },
        { label: "Contribution as share of profit", value: pct((best.total / Math.max(1, profit)) * 100, 1) },
        { label: "Tax saved this year", value: money(taxSavings) },
        { label: `Projected balance at ${retirementAge}`, value: money(bestProjection), total: true },
        { label: "Years of contributions", value: `${years}` },
      ],
      breakdownTitle: "Plan comparison",
      warnings,
      charts: [
        {
          type: "line",
          title: `Projected ${best.name} balance`,
          subtitle: `Contributing ${money(best.total)} a year at ${pct(growth, 1)} until age ${retirementAge}.`,
          labels,
          fmt: "money",
          series: [{ name: "Balance", values: balances, fill: true }],
        },
      ],
      table: {
        title: "What each 2026 plan allows",
        columns: ["Plan", "You contribute", "Employer adds", "Total", "Tax saved", `Balance at ${retirementAge}`],
        rows,
      },
      notes: [
        `The 2026 limits used here: ${money(RETIREMENT_PLANS_2026.deferral401k)} employee deferral, ${money(
          RETIREMENT_PLANS_2026.catchUp401k
        )} catch-up at 50+, ${money(RETIREMENT_PLANS_2026.superCatchUp401k)} at ages 60–63, and a ${money(
          RETIREMENT_PLANS_2026.totalAnnualAdditions
        )} total annual additions cap.`,
        "A SEP IRA is funded only by employer contributions. The plan rate is 25% of compensation, which works out to 20% of net earnings after the half-SE-tax adjustment. There is no employee deferral and no catch-up, but the paperwork is minimal.",
        "A solo 401(k) combines an employee deferral with an employer contribution. The employer piece is generally 25% of compensation, or 20% of net earnings after the half-SE-tax adjustment, and the total cannot exceed the annual additions cap.",
        "A SIMPLE IRA has a lower deferral limit and requires either a 3% matching contribution or a 2% nonelective contribution. This page models the 3% match and assumes the plan is available to a business with 100 or fewer employees.",
        "Compensation is approximated as net profit minus 7.065% for the deductible half of self-employment tax. The exact figure depends on the Social Security wage base, other wages and the plan's definition of compensation.",
        "The projection assumes the same contribution every year, a constant return and contributions at year-end. It ignores plan fees, vesting, taxes on withdrawal and changes in the law. A SEP or traditional solo 401(k) is taxable when withdrawn; Roth options are not modeled here.",
        "Solo 401(k) plans with more than $250,000 in assets generally file Form 5500-EZ each year. SEP and SIMPLE plans have their own filing and notice rules.",
      ],
      links: [
        {
          label: "Self-employment tax",
          description: "See the SE tax and QBI math behind the compensation figure.",
          href: "#/self-employment",
        },
        {
          label: "Max out a 401(k)",
          description: "Translate an annual limit into a paycheck percentage.",
          href: "#/k401-max",
        },
        {
          label: "Roth vs. traditional",
          description: "Decide whether to take the deduction now or pay tax later.",
          href: "#/roth-vs-traditional",
        },
        {
          label: "Retirement savings gap",
          description: "Check whether this contribution is enough for your goal.",
          href: "#/retirement-savings",
        },
        {
          label: "Backdoor Roth",
          description: "Add tax-free savings on top of a workplace or SEP plan.",
          href: "#/backdoor-roth",
        },
      ],
    };
  },
};
