import { money, num } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "insurance-checkup",
  navTitle: "Insurance checkup",
  title: "Life, Disability, Umbrella & Health Insurance Checkup",
  category: "planning",
  icon: "shield",
  blurb: "Find the coverage gaps before a claim does.",
  lede: "Insurance is boring until it is the only thing standing between a bad year and a financial collapse. This checkup estimates life insurance with the DIME method, umbrella liability, an emergency reserve, disability income, the COBRA-versus-ACA bridge and a long-term-care gap.",

  fields: [
    {
      key: "annualIncome",
      label: "Annual income",
      type: "money",
      value: 95000,
      min: 0,
      step: 1000,
      group: "Household",
      slider: { min: 20000, max: 400000, step: 1000 },
    },
    {
      key: "debts",
      label: "Non-mortgage debts",
      type: "money",
      value: 25000,
      min: 0,
      step: 1000,
      group: "Household",
    },
    {
      key: "mortgage",
      label: "Mortgage balance",
      type: "money",
      value: 300000,
      min: 0,
      step: 5000,
      group: "Household",
    },
    {
      key: "educationCost",
      label: "Education fund needed",
      type: "money",
      value: 100000,
      min: 0,
      step: 5000,
      group: "Household",
    },
    {
      key: "existingLifeInsurance",
      label: "Existing life insurance",
      type: "money",
      value: 250000,
      min: 0,
      step: 10000,
      group: "Life insurance",
    },
    {
      key: "savings",
      label: "Savings and investments",
      type: "money",
      value: 50000,
      min: 0,
      step: 5000,
      group: "Life insurance",
    },
    {
      key: "dependents",
      label: "Dependents",
      type: "number",
      value: 2,
      min: 0,
      max: 10,
      group: "Life insurance",
    },
    {
      key: "netWorth",
      label: "Net worth",
      type: "money",
      value: 200000,
      min: 0,
      step: 5000,
      hint: "What you could lose in a lawsuit. Umbrella coverage sits above auto and home liability limits.",
      group: "Liability",
    },
    {
      key: "liabilityLimits",
      label: "Auto and home liability limits",
      type: "money",
      value: 300000,
      min: 0,
      step: 25000,
      group: "Liability",
    },
    {
      key: "umbrellaDeductible",
      label: "Umbrella deductible",
      type: "money",
      value: 1000,
      min: 0,
      step: 250,
      group: "Liability",
    },
    {
      key: "monthlyExpenses",
      label: "Monthly household expenses",
      type: "money",
      value: 5000,
      min: 0,
      step: 100,
      group: "Emergency fund",
    },
    {
      key: "emergencyMonths",
      label: "Months of expenses to hold",
      type: "number",
      value: 6,
      min: 1,
      max: 24,
      group: "Emergency fund",
    },
    {
      key: "disabilityIncomePct",
      label: "Disability coverage replacement",
      type: "percent",
      value: 60,
      min: 0,
      max: 100,
      step: 5,
      group: "Disability",
    },
    {
      key: "cobraMonthly",
      label: "COBRA premium per month",
      type: "money",
      value: 750,
      min: 0,
      step: 25,
      group: "Health coverage",
    },
    {
      key: "acaMonthly",
      label: "ACA plan premium per month",
      type: "money",
      value: 550,
      min: 0,
      step: 25,
      group: "Health coverage",
    },
    {
      key: "ltcAnnual",
      label: "Long-term care cost per year",
      type: "money",
      value: 90000,
      min: 0,
      step: 5000,
      group: "Long-term care",
    },
    {
      key: "ltcYears",
      label: "Years of care to plan for",
      type: "number",
      value: 3,
      min: 0,
      max: 10,
      step: 0.5,
      group: "Long-term care",
    },
  ],

  compute(v) {
    const income = positive(v.annualIncome);
    const debts = positive(v.debts);
    const mortgage = positive(v.mortgage);
    const education = positive(v.educationCost);
    const existingLife = positive(v.existingLifeInsurance);
    const savings = positive(v.savings);
    const dependents = Math.max(0, Math.round(Number(v.dependents) || 0));
    const netWorth = positive(v.netWorth);
    const liabilityLimits = positive(v.liabilityLimits);
    const umbrellaDeductible = positive(v.umbrellaDeductible);
    const monthlyExpenses = positive(v.monthlyExpenses);
    const emergencyMonths = Math.max(1, Math.round(Number(v.emergencyMonths) || 6));
    const disabilityPct = Math.max(0, Math.min(100, Number(v.disabilityIncomePct) || 0)) / 100;
    const cobra = positive(v.cobraMonthly);
    const aca = positive(v.acaMonthly);
    const ltcAnnual = positive(v.ltcAnnual);
    const ltcYears = Math.max(0, Number(v.ltcYears) || 0);

    const dime = debts + mortgage + education + income * 10;
    const lifeGap = Math.max(0, dime - savings - existingLife);
    const umbrella = Math.max(0, netWorth + income * 3 - liabilityLimits);
    const emergencyTarget = monthlyExpenses * emergencyMonths;
    const disabilityGap = income * (1 - disabilityPct);
    const cobra18 = cobra * 18;
    const aca18 = aca * 18;
    const healthGap = Math.max(0, cobra18 - aca18);
    const ltcGap = Math.max(0, ltcAnnual * ltcYears - savings);
    const totalGap = lifeGap + umbrella + emergencyTarget + ltcGap;

    const rows = [
      { label: "Dependents", value: num(dependents) },
      { label: "Life insurance need (DIME)", value: money(dime) },
      { label: "Existing life insurance", value: money(existingLife) },
      { label: "Savings available", value: money(savings) },
      { label: "Life insurance gap", value: money(lifeGap), total: true },
      { label: "Umbrella liability need", value: money(umbrella) },
      { label: "Umbrella deductible", value: money(umbrellaDeductible) },
      { label: "Emergency fund target", value: money(emergencyTarget) },
      { label: "Annual disability income gap", value: money(disabilityGap) },
      { label: "COBRA for 18 months", value: money(cobra18) },
      { label: "ACA plan for 18 months", value: money(aca18) },
      { label: "Health coverage difference", value: money(healthGap) },
      { label: "Long-term care gap", value: money(ltcGap) },
      { label: "Total protection gap", value: money(totalGap), total: true },
    ];

    const warnings = [];
    if (lifeGap > 0) {
      warnings.push(
        `Life insurance is short by about ${money(lifeGap)}. Term coverage is usually the cheapest way to close a temporary need while dependents are young.`
      );
    }
    if (umbrella > 0 && netWorth > 100000) {
      warnings.push(
        `An umbrella policy of about ${money(umbrella)} would sit above your ${money(liabilityLimits)} auto and home limits. It is often inexpensive relative to the exposure.`
      );
    }
    if (emergencyTarget > savings) {
      warnings.push(
        `The emergency fund target is ${money(emergencyTarget)} but savings are ${money(savings)}. Keep the reserve in cash before adding more long-term risk.`
      );
    }
    if (cobra > aca) {
      warnings.push(
        `COBRA costs ${money(cobra - aca)} more a month than this ACA plan. Compare networks, deductibles and subsidies before choosing.`
      );
    }
    if (ltcGap > 0) {
      warnings.push(
        `Self-funding ${ltcYears} years of long-term care leaves a ${money(ltcGap)} gap. Insurance, home equity or a larger dedicated reserve could cover it.`
      );
    }

    return {
      hero: {
        label: "Estimated protection gap",
        value: money(totalGap),
        note: `Life ${money(lifeGap)} + umbrella ${money(umbrella)} + emergency ${money(
          emergencyTarget
        )} + long-term care ${money(ltcGap)}.`,
      },
      kpis: [
        { label: "Life insurance gap", value: money(lifeGap), note: "DIME method" },
        { label: "Umbrella coverage", value: money(umbrella), note: "Above auto and home limits" },
        { label: "Emergency fund", value: money(emergencyTarget), note: `${emergencyMonths} months` },
        { label: "Disability gap", value: money(disabilityGap), note: "Income not replaced" },
      ],
      rows,
      breakdownTitle: "Coverage check",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Protection gaps",
          subtitle: "The amount not covered by existing insurance or savings.",
          labels: ["Life", "Umbrella", "Emergency", "Long-term care"],
          fmt: "money",
          series: [
            {
              name: "Gap",
              values: [lifeGap, umbrella, emergencyTarget, ltcGap],
              color: "var(--chart-3)",
            },
          ],
        },
      ],
      table: {
        title: "Need, existing coverage and gap",
        columns: ["Coverage", "Need", "Existing", "Gap"],
        rows: [
          ["Life insurance", money(dime), money(existingLife + savings), money(lifeGap)],
          ["Umbrella liability", money(netWorth + income * 3), money(liabilityLimits), money(umbrella)],
          ["Emergency fund", money(emergencyTarget), money(savings), money(Math.max(0, emergencyTarget - savings))],
          ["Long-term care", money(ltcAnnual * ltcYears), money(savings), money(ltcGap)],
        ],
      },
      notes: [
        "The DIME method adds debts, income replacement (10 years), mortgage and education costs, then subtracts savings and existing coverage. It is a starting point; a needs analysis should also consider a surviving spouse's income, childcare and final expenses.",
        "Umbrella liability is estimated as net worth plus three years of income, minus the auto and home liability limits. It protects future earnings as well as current assets.",
        "Disability coverage is compared on a gross income basis. Employer plans, Social Security disability and state programs may replace part of the gap, and benefits may be taxable.",
        "COBRA typically lasts 18 months and requires paying the full premium plus an administration fee. An ACA plan may be cheaper but can have different networks and deductibles; subsidies depend on income.",
        "Long-term care is modeled as a fixed annual cost for a fixed number of years. The probability and duration of care vary widely, and Medicaid is a last resort with strict rules.",
        "Premiums are not estimated here. Get quotes for term life, umbrella, disability and long-term care based on your age, health and state.",
      ],
      links: [
        { label: "Life insurance needs", description: "Go deeper on term vs. permanent coverage.", href: "#/life-insurance" },
        { label: "Health plan comparison", description: "Compare deductibles, premiums and HSAs.", href: "#/health-plan" },
        { label: "Emergency fund", description: "Set the cash reserve before investing more.", href: "#/emergency-fund" },
      ],
    };
  },
};
