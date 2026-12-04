import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

export default {
  id: "life-insurance",
  navTitle: "Life insurance",
  title: "Life & Disability Insurance Needs",
  category: "planning",
  icon: "shield",
  blurb: "How much coverage your household would actually need.",
  lede: "Insurance needs are a math problem before they are a product decision. Add up the income, debts and future costs your household would have to replace, subtract what is already saved and insured, then look at the separate gap a disability would create.",

  fields: [
    {
      key: "income",
      label: "Annual income to replace",
      type: "money",
      value: 80000,
      min: 0,
      step: 1000,
      hint: "The income your household relies on. Include your share if there are two earners.",
      group: "Life insurance",
      slider: { min: 0, max: 300000, step: 1000 },
    },
    {
      key: "years",
      label: "Years of income to replace",
      type: "number",
      value: 15,
      min: 0,
      max: 40,
      step: 1,
      suffix: "yrs",
      hint: "Until children are independent or a surviving partner can adjust.",
      group: "Life insurance",
      slider: { min: 0, max: 30, step: 1 },
    },
    {
      key: "debts",
      label: "Debts and mortgage",
      type: "money",
      value: 250000,
      min: 0,
      step: 5000,
      hint: "What would need to be paid off, not the monthly payment.",
      group: "Life insurance",
    },
    {
      key: "education",
      label: "Education fund",
      type: "money",
      value: 100000,
      min: 0,
      step: 5000,
      hint: "What you want set aside for children or a partner's retraining.",
      group: "Life insurance",
    },
    {
      key: "finalExpenses",
      label: "Final expenses",
      type: "money",
      value: 15000,
      min: 0,
      step: 1000,
      hint: "Funeral, medical bills and estate administration.",
      group: "Life insurance",
    },
    {
      key: "savings",
      label: "Savings available",
      type: "money",
      value: 50000,
      min: 0,
      step: 5000,
      hint: "Liquid savings the household could use. Retirement accounts may be taxed and are not fully liquid.",
      group: "Life insurance",
    },
    {
      key: "existingCoverage",
      label: "Existing life coverage",
      type: "money",
      value: 100000,
      min: 0,
      step: 5000,
      hint: "Group term at work, private policies and any coverage through a union or association.",
      group: "Life insurance",
    },
    {
      key: "monthlyExpenses",
      label: "Monthly household expenses",
      type: "money",
      value: 5000,
      min: 0,
      step: 100,
      hint: "Essentials plus the bills that would continue if you could not work.",
      group: "Disability",
    },
    {
      key: "disabilityIncome",
      label: "Monthly disability income",
      type: "money",
      value: 2000,
      min: 0,
      step: 100,
      hint: "What a policy would pay after the waiting period, net of offsets.",
      group: "Disability",
    },
    {
      key: "waitingMonths",
      label: "Waiting period",
      type: "number",
      value: 3,
      min: 0,
      max: 24,
      step: 1,
      suffix: "mo",
      hint: "How long benefits are delayed. You need cash to cover that gap.",
      group: "Disability",
    },
  ],

  compute(v) {
    const income = nonNegative(v.income);
    const years = Math.min(40, Math.max(0, Math.round(toNumber(v.years))));
    const debts = nonNegative(v.debts);
    const education = nonNegative(v.education);
    const finalExpenses = nonNegative(v.finalExpenses);
    const savings = nonNegative(v.savings);
    const existingCoverage = nonNegative(v.existingCoverage);
    const monthlyExpenses = nonNegative(v.monthlyExpenses);
    const disabilityIncome = nonNegative(v.disabilityIncome);
    const waitingMonths = Math.min(24, nonNegative(v.waitingMonths));

    const incomeReplacement = income * years;
    const grossNeed = incomeReplacement + debts + education + finalExpenses;
    const resources = savings + existingCoverage;
    const rawGap = grossNeed - resources;
    const need = Math.max(0, rawGap);
    const surplus = Math.max(0, -rawGap);
    const needMultiple = income > 0 ? need / income : 0;
    const existingMultiple = income > 0 ? existingCoverage / income : 0;
    const savingsMultiple = income > 0 ? savings / income : 0;
    const coverageShare = grossNeed > 0 ? Math.min(100, (resources / grossNeed) * 100) : 0;

    const disabilityGapMonthly = Math.max(0, monthlyExpenses - disabilityIncome);
    const disabilityGapAnnual = disabilityGapMonthly * 12;
    const disabilityCoverageRatio =
      monthlyExpenses > 0 ? (disabilityIncome / monthlyExpenses) * 100 : 0;
    const waitingReserve = monthlyExpenses * waitingMonths;
    const monthsCovered =
      disabilityGapMonthly > 0 && waitingReserve > 0
        ? waitingReserve / disabilityGapMonthly
        : 0;

    const warnings = [];
    if (income <= 0) {
      warnings.push(
        "Add the annual income your household relies on. Without it the coverage multiple cannot be calculated."
      );
    }
    if (grossNeed <= 0) {
      warnings.push("Add income, debts, education or final expenses to build a coverage estimate.");
    }
    if (need <= 0 && grossNeed > 0) {
      warnings.push(
        `Existing savings and coverage exceed the DIME estimate by ${money(
          surplus
        )}. Check that the coverage is still in force, that the beneficiary designations are current and that the assumptions still fit your household.`
      );
    }
    if (existingCoverage <= 0 && grossNeed > 0) {
      warnings.push(
        "No existing life coverage is entered. Employer group coverage often ends when the job does, so confirm what would actually be portable."
      );
    }
    if (disabilityGapMonthly > 0) {
      warnings.push(
        `Disability income falls ${money(disabilityGapMonthly)} short each month. Keep about ${money(
          waitingReserve
        )} available to cover the ${num(waitingMonths)}-month waiting period${
          monthsCovered > 0 ? ` — roughly ${num(monthsCovered, 1)} months of the gap` : ""
        }.`
      );
    } else if (monthlyExpenses > 0) {
      warnings.push(
        `Disability income covers ${pct(disabilityCoverageRatio, 0)} of monthly expenses in this estimate. Check the policy's definition of disability, benefit period, offsets and whether the benefit is taxable.`
      );
    }

    const componentRows = [
      ["Income replacement", money(incomeReplacement)],
      ["Debts and mortgage", money(debts)],
      ["Education fund", money(education)],
      ["Final expenses", money(finalExpenses)],
      ["Total need (DIME)", money(grossNeed)],
      ["Savings available", money(savings)],
      ["Existing life coverage", money(existingCoverage)],
      ["Total resources", money(resources)],
      ["Life insurance gap", money(need)],
    ];
    if (surplus > 0) componentRows.push(["Surplus over the estimate", money(surplus)]);
    componentRows.push(
      ["Coverage multiple of income", `${num(needMultiple, 1)}×`],
      ["Existing coverage multiple", `${num(existingMultiple, 1)}×`],
      ["Savings multiple of income", `${num(savingsMultiple, 1)}×`],
      ["Disability gap per month", money(disabilityGapMonthly)],
      ["Disability gap per year", money(disabilityGapAnnual)],
      ["Cash reserve for the waiting period", money(waitingReserve)]
    );

    return {
      hero: {
        label:
          grossNeed <= 0
            ? "Life insurance need"
            : need > 0
              ? "Life insurance gap"
              : "Life insurance need covered",
        value: money(need),
        note:
          grossNeed <= 0
            ? "Add your income, debts and future costs to see how much coverage the household would need."
            : need > 0
              ? `About ${num(needMultiple, 1)}× income. Existing coverage is ${num(
                  existingMultiple,
                  1
                )}×, and savings cover another ${num(savingsMultiple, 1)}×.`
              : `Your savings and coverage exceed the DIME estimate by ${money(
                  surplus
                )}. Recheck the inputs and the policy details before assuming you are done.`,
      },
      kpis: [
        { label: "Income replacement", value: money(incomeReplacement), note: `${num(years)} years of income` },
        { label: "Debts & education", value: money(debts + education), note: "Plus final expenses" },
        { label: "Existing resources", value: money(resources), note: "Savings and coverage" },
        {
          label: "Disability gap",
          value: money(disabilityGapMonthly),
          note: "Per month, after benefits",
        },
      ],
      rows: [
        { label: "Annual income to replace", value: money(income) },
        { label: "Years of income replacement", value: num(years) },
        { label: "Income replacement need", value: money(incomeReplacement) },
        { label: "Debts and mortgage", value: money(debts) },
        { label: "Education fund", value: money(education) },
        { label: "Final expenses", value: money(finalExpenses) },
        { label: "Total need (DIME)", value: money(grossNeed), total: true },
        { label: "Savings available", value: money(savings) },
        { label: "Existing life coverage", value: money(existingCoverage) },
        { label: "Total resources", value: money(resources) },
        { label: "Life insurance gap", value: money(need), total: true },
        { label: "Gap as a multiple of income", value: `${num(needMultiple, 1)}×` },
        { label: "Existing coverage as a multiple", value: `${num(existingMultiple, 1)}×` },
        { label: "Share of need already covered", value: pct(coverageShare, 1) },
        { label: "Monthly disability gap", value: money(disabilityGapMonthly) },
        { label: "Annual disability gap", value: money(disabilityGapAnnual) },
        { label: "Waiting-period reserve", value: money(waitingReserve) },
      ],
      breakdownTitle: "The coverage math",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Life insurance need vs. resources",
          subtitle: "The gap is what a policy would need to cover, before fees, taxes and underwriting.",
          labels: ["Total need", "Existing resources", "Gap"],
          fmt: "money",
          series: [{ name: "Amount", values: [grossNeed, resources, need] }],
        },
        {
          type: "bar",
          title: "Disability income vs. expenses",
          subtitle: "A disability policy replaces income, not the expenses themselves. Offsets and taxes reduce what arrives.",
          labels: ["Monthly expenses", "Disability income"],
          fmt: "money",
          series: [{ name: "Monthly", values: [monthlyExpenses, disabilityIncome] }],
        },
      ],
      table: {
        title: "Coverage components",
        columns: ["Item", "Amount"],
        rows: componentRows,
      },
      links: [
        {
          label: "Build an emergency fund",
          description: "A cash buffer covers the disability waiting period and unexpected costs.",
          href: "#/emergency-fund",
        },
        {
          label: "See the household budget",
          description: "Check the monthly expenses a policy would need to replace.",
          href: "#/budget",
        },
        {
          label: "Protect retirement savings",
          description: "See how long a portfolio could cover the household without new income.",
          href: "#/retirement-withdrawal",
        },
      ],
      notes: [
        "The life insurance estimate uses the DIME framework — Debt, Income, Mortgage and Education — plus final expenses, minus savings and existing coverage. It is a rule of thumb, not an analysis of your household's actual cash-flow needs.",
        "DIME assumes a lump sum invested to replace income for the number of years you enter. It does not model investment returns, inflation, taxes or the timing of expenses; those choices can change the right number by a lot.",
        "Group life insurance at work is often one or two times salary and usually ends when employment ends. Convert or supplement it if your household depends on the coverage. Check portability and conversion deadlines.",
        "Stay-at-home work has replacement value: childcare, transport, cooking, home maintenance and caregiving. Add those costs to the need if the household would have to pay for them.",
        "Term life insurance is usually the cheapest way to cover a temporary need. Permanent policies combine insurance with a savings component, cost more, and are worth comparing carefully with a term policy plus separate investing.",
        "The disability gap is separate from life insurance. Employer long-term disability often replaces 50–60% of base pay, has a waiting period and may be taxable if the employer pays the premium. Own-occupation definitions and offsets for Social Security or workers' compensation matter.",
        "The waiting-period reserve assumes expenses continue unchanged and no disability income arrives during the waiting period. In practice, savings, a partner's income and short-term disability may cover part of it.",
        "Inflation, investment returns and changing household needs are not modeled. Revisit coverage after a marriage, a child, a mortgage, a job change or a large change in income. This is not insurance, legal or tax advice.",
      ],
    };
  },
};
