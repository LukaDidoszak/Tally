import { meta as IRS_META } from "../data/limits/irs-2026.js";
import { IRS_2026, grow } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "hsa-fsa",
  navTitle: "HSA & FSA",
  title: "HSA & FSA Contribution Calculator",
  category: "budgeting",
  icon: "shield",
  blurb: "2026 account limits, tax savings and what an unused health FSA costs.",
  lede: "A health savings account can roll over and invest; a flexible spending account usually has to be spent. Compare the 2026 limits, the tax savings at your marginal rate, and what happens to money you do not use.",

  sources: [
    { label: "IRS 2026 limits", url: IRS_META.sourceUrl },
  ],

  fields: [
    {
      key: "coverage",
      label: "Health plan coverage",
      type: "select",
      value: "self",
      cast: "string",
      options: [
        { value: "self", label: "Self-only" },
        { value: "family", label: "Family" },
      ],
      hint: "HSA limits depend on the coverage tier, not the number of people on the plan.",
      group: "The plan",
    },
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 40,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "At 55 or older, an extra $1,000 HSA catch-up contribution is allowed.",
      group: "The plan",
    },
    {
      key: "medicareEnrolled",
      label: "Enrolled in Medicare",
      type: "toggle",
      value: false,
      hint: "HSA contributions must stop once you enroll in Medicare.",
      group: "The plan",
    },
    {
      key: "hsaContribution",
      label: "Your HSA contribution",
      type: "money",
      value: 4400,
      min: 0,
      step: 100,
      hint: "Employee contributions, before any employer money.",
      group: "HSA",
      slider: { min: 0, max: 10000, step: 100 },
    },
    {
      key: "employerHsa",
      label: "Employer HSA contribution",
      type: "money",
      value: 0,
      min: 0,
      step: 100,
      hint: "Employer money counts toward the same annual limit.",
      group: "HSA",
    },
    {
      key: "fsaContribution",
      label: "Health FSA contribution",
      type: "money",
      value: 0,
      min: 0,
      step: 100,
      hint: "A general-purpose health FSA usually cannot be combined with an HSA.",
      group: "FSA",
    },
    {
      key: "dependentCare",
      label: "Dependent care FSA",
      type: "money",
      value: 0,
      min: 0,
      step: 100,
      hint: "For child care or care of a disabled dependent so you can work.",
      group: "FSA",
    },
    {
      key: "taxRate",
      label: "Marginal tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 60,
      step: 1,
      hint: "Federal plus state, for the tax-savings estimate. Payroll taxes are not included.",
      group: "Taxes",
    },
    {
      key: "expectedMedical",
      label: "Expected annual medical spending",
      type: "money",
      value: 3000,
      min: 0,
      step: 250,
      hint: "Used to estimate how much of a health FSA you might not spend.",
      group: "Taxes",
    },
    {
      key: "years",
      label: "Years to project",
      type: "number",
      value: 5,
      min: 1,
      max: 30,
      step: 1,
      suffix: "yrs",
      hint: "For the HSA balance and unused FSA comparison.",
      group: "Projection",
    },
    {
      key: "returnPct",
      label: "HSA investment return",
      type: "percent",
      value: 5,
      min: 0,
      max: 12,
      step: 0.1,
      hint: "After fees. An HSA can be invested once the cash balance is above the plan's threshold.",
      group: "Projection",
    },
  ],

  compute(v) {
    const coverage = v.coverage === "family" ? "family" : "self";
    const age = clamp(Math.round(toNumber(v.age)), 18, 100);
    const medicareEnrolled = v.medicareEnrolled === true || v.medicareEnrolled === "true";
    const employeeHsa = Math.max(0, toNumber(v.hsaContribution));
    const employerHsa = Math.max(0, toNumber(v.employerHsa));
    const fsaElection = Math.max(0, toNumber(v.fsaContribution));
    const dependentElection = Math.max(0, toNumber(v.dependentCare));
    const taxRate = clamp(toNumber(v.taxRate), 0, 60);
    const expectedMedical = Math.max(0, toNumber(v.expectedMedical));
    const years = clamp(Math.round(toNumber(v.years)), 1, 30);
    const returnPct = clamp(toNumber(v.returnPct), 0, 12);

    const fsaLimit = IRS_2026.fsaHealth;
    const fsaAllowed = Math.min(fsaElection, fsaLimit);
    const fsaExcess = Math.max(0, fsaElection - fsaLimit);
    const fsaTaxSavings = fsaAllowed * (taxRate / 100);

    const hsaBase = coverage === "family" ? IRS_2026.hsaFamily : IRS_2026.hsaSelf;
    const totalHsa = employeeHsa + employerHsa;
    const hsaBlockedByFsa = fsaAllowed > 0;
    const hsaEligible = !medicareEnrolled && !hsaBlockedByFsa;
    const hsaCatchUp =
      age >= 55 && hsaEligible ? IRS_2026.hsaCatchUp : 0;
    const hsaLimit = hsaBase + hsaCatchUp;
    const hsaAllowed = hsaEligible ? Math.min(totalHsa, hsaLimit) : 0;
    const hsaExcess = hsaEligible ? Math.max(0, totalHsa - hsaLimit) : totalHsa;
    const employeeHsaRoom = hsaEligible ? Math.max(0, hsaLimit - employerHsa) : 0;
    const employeeHsaAllowed = hsaEligible
      ? Math.min(employeeHsa, employeeHsaRoom)
      : 0;
    const hsaTaxSavings = employeeHsaAllowed * (taxRate / 100);

    const dependentLimit = IRS_2026.fsaDependentCare;
    const dependentAllowed = Math.min(dependentElection, dependentLimit);
    const dependentExcess = Math.max(0, dependentElection - dependentLimit);
    const dependentTaxSavings = dependentAllowed * (taxRate / 100);

    const totalTaxSavings = hsaTaxSavings + fsaTaxSavings + dependentTaxSavings;
    const afterTaxCost =
      employeeHsa + fsaElection + dependentElection - totalTaxSavings;
    const hsaAnnualContribution = hsaAllowed;
    const projection = grow({
      initial: 0,
      monthly: hsaAnnualContribution / 12,
      annualReturn: returnPct,
      years,
    });
    const hsaBalance = projection.balance;
    // Dependent-care FSA money is for care, not medical spending, so it is not
    // compared with expectedMedical.
    const fsaUnspent = Math.max(0, fsaAllowed - expectedMedical);
    const fsaForfeited = fsaUnspent * years;

    const warnings = [];
    if (medicareEnrolled) {
      warnings.push(
        "Once you enroll in Medicare, you cannot contribute to an HSA. The HSA election is shown with no tax savings and no eligible balance."
      );
    }
    if (hsaBlockedByFsa) {
      warnings.push(
        "A general-purpose health FSA makes you ineligible to contribute to an HSA. The HSA election is shown with no tax savings; use an HSA-compatible plan or a limited-purpose FSA if you want both."
      );
    }
    if (hsaExcess > 0) {
      warnings.push(
        hsaEligible
          ? `The HSA election is ${money(hsaExcess)} above the ${money(
              hsaLimit
            )} limit. Excess contributions are not tax-advantaged and can face a 6% excise tax each year until corrected.`
          : `None of the ${money(
              totalHsa
            )} HSA election is allowed while you are ineligible; it does not reduce taxable income.`
      );
    }
    if (employerHsa > 0) {
      warnings.push(
        `The employer's ${money(
          employerHsa
        )} uses part of the HSA limit. Your own contribution room is ${money(
          employeeHsaRoom
        )}, not the full ${money(hsaLimit)}.`
      );
    }
    if (fsaExcess > 0) {
      warnings.push(
        `The health FSA election is ${money(fsaExcess)} above the ${money(
          fsaLimit
        )} 2026 limit. The excess is not tax-advantaged.`
      );
    }
    if (dependentExcess > 0) {
      warnings.push(
        `The dependent care FSA election is ${money(dependentExcess)} above the ${money(
          dependentLimit
        )} 2026 limit. The excess is not tax-advantaged.`
      );
    }
    if (fsaAllowed > expectedMedical) {
      warnings.push(
        `At ${money(expectedMedical)} of expected medical spending, about ${money(
          fsaUnspent
        )} of the health FSA could be unused this year. Many plans allow a $680 carryover or a grace period, but not both, and the rest is forfeited.`
      );
    }
    if (hsaCatchUp > 0) {
      warnings.push(
        `The ${money(
          IRS_2026.hsaCatchUp
        )} HSA catch-up is included because you are 55 or older. It is per person, so a married couple can each add it to their own HSA.`
      );
    }
    if (taxRate === 0) {
      warnings.push(
        "At a 0% marginal tax rate there is no income-tax saving from these accounts. Payroll-tax savings on an employer HSA through a cafeteria plan may still apply."
      );
    }
    if (expectedMedical === 0 && fsaElection > 0) {
      warnings.push(
        "With no expected medical spending, a health FSA is likely to be forfeited unless the plan offers a carryover or grace period."
      );
    }

    const hsaChartLabels = projection.series.map((point) =>
      point.year === 0 ? "Now" : `Year ${point.year}`
    );
    const fsaChart = [0];
    for (let year = 1; year <= years; year += 1) fsaChart.push(fsaUnspent * year);

    return {
      hero: {
        label: "Annual tax savings",
        value: money(totalTaxSavings),
        note: totalTaxSavings > 0
          ? `On ${money(
              employeeHsaAllowed + fsaAllowed + dependentAllowed
            )} of tax-advantaged contributions at a ${pct(taxRate, 0)} marginal rate.`
          : hsaEligible
            ? "No tax-advantaged contributions at the current inputs."
            : "The HSA election is not tax-advantaged while you are ineligible.",
      },
      kpis: [
        {
          label: "HSA limit",
          value: money(hsaLimit),
          note: `${money(hsaBase)} ${coverage === "family" ? "family" : "self-only"} + ${money(
            hsaCatchUp
          )} catch-up`,
        },
        {
          label: "HSA tax savings",
          value: money(hsaTaxSavings),
          note: `${money(employeeHsaAllowed)} of your contribution is within the limit`,
        },
        {
          label: "FSA tax savings",
          value: money(fsaTaxSavings + dependentTaxSavings),
          note: `${money(fsaAllowed)} health + ${money(dependentAllowed)} dependent care`,
        },
        {
          label: "After-tax cost",
          value: money(afterTaxCost),
          note: `On ${money(employeeHsa + fsaElection + dependentElection)} of elections`,
        },
        {
          label: `HSA after ${years} years`,
          value: money(hsaBalance),
          note: `${pct(returnPct, 1)} assumed return on ${money(hsaAnnualContribution)} a year`,
        },
      ],
      rows: [
        { label: "Coverage", value: coverage === "family" ? "Family" : "Self-only" },
        { label: "Age", value: `${age}` },
        { label: "Medicare enrollment", value: medicareEnrolled ? "Yes" : "No" },
        { label: "HSA eligible", value: hsaEligible ? "Yes" : "No" },
        { label: "HSA base limit", value: money(hsaBase) },
        { label: "HSA catch-up", value: money(hsaCatchUp) },
        { label: "HSA limit", value: money(hsaLimit), total: true },
        { label: "Your HSA contribution", value: money(employeeHsa) },
        { label: "Employer HSA contribution", value: money(employerHsa) },
        { label: "HSA within the limit", value: money(hsaAllowed) },
        { label: "HSA not allowed / over limit", value: money(hsaExcess) },
        { label: "HSA tax savings", value: money(hsaTaxSavings) },
        { label: "Health FSA limit", value: money(fsaLimit) },
        { label: "Health FSA election", value: money(fsaElection) },
        { label: "Health FSA tax savings", value: money(fsaTaxSavings) },
        { label: "Dependent care FSA limit", value: money(dependentLimit) },
        { label: "Dependent care FSA election", value: money(dependentElection) },
        { label: "Dependent care tax savings", value: money(dependentTaxSavings) },
        { label: "Total tax savings", value: money(totalTaxSavings), total: true },
        { label: "After-tax cost of the elections", value: money(afterTaxCost) },
        { label: `HSA balance after ${years} years`, value: money(hsaBalance) },
        { label: "Unused health FSA per year", value: money(fsaUnspent) },
        {
          label: `Unused health FSA over ${years} years`,
          value: money(fsaForfeited),
        },
      ],
      breakdownTitle: "Limits, elections and tax savings",
      warnings,
      charts: [
        {
          type: "bar",
          title: "2026 limits vs. your election",
          subtitle: "Employer HSA money counts toward the HSA limit.",
          labels: ["HSA", "Health FSA", "Dependent care"],
          fmt: "money",
          series: [
            { name: "2026 limit", values: [hsaLimit, fsaLimit, dependentLimit] },
            {
              name: "Your election",
              values: [totalHsa, fsaElection, dependentElection],
              color: "var(--chart-2)",
            },
          ],
        },
        {
          type: "line",
          title: "HSA balance vs. unused health FSA",
          subtitle:
            "The HSA rolls over and can grow. The FSA line is the cumulative amount that could be forfeited if it is not spent.",
          labels: hsaChartLabels,
          fmt: "money",
          series: [
            {
              name: "HSA balance",
              values: projection.series.map((point) => point.balance),
              fill: true,
            },
            {
              name: "Cumulative unused health FSA",
              values: fsaChart,
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
      ],
      table: {
        title: "2026 account limits",
        columns: ["Account", "2026 limit", "Your election", "Tax savings"],
        rows: [
          ["HSA", money(hsaLimit), money(totalHsa), money(hsaTaxSavings)],
          ["Health FSA", money(fsaLimit), money(fsaElection), money(fsaTaxSavings)],
          [
            "Dependent care FSA",
            money(dependentLimit),
            money(dependentElection),
            money(dependentTaxSavings),
          ],
        ],
      },
      notes: [
        `An HSA requires a qualifying high-deductible health plan. For 2026 the self-only limit is ${money(
          IRS_2026.hsaSelf
        )} and the family limit is ${money(
          IRS_2026.hsaFamily
        )}, plus a ${money(IRS_2026.hsaCatchUp)} catch-up at age 55 or older. Employer contributions count toward the same limit.`,
        "HSA money is triple tax-advantaged when used for qualified medical expenses: contributions can be pre-tax or deductible, growth is tax-free, and withdrawals for qualified care are tax-free. The account rolls over and can be invested.",
        `A general-purpose health FSA usually cannot be combined with an HSA, and HSA contributions must stop once you enroll in Medicare. A limited-purpose FSA for dental and vision may be allowed. The 2026 health FSA limit is ${money(
          IRS_2026.fsaHealth
        )}; plans may offer a carryover of up to ${money(
          IRS_2026.fsaCarryover
        )} or a grace period, but not both.`,
        `A dependent care FSA is for child care or care of a disabled dependent so you can work. The 2026 exclusion is ${money(
          IRS_2026.fsaDependentCare
        )} (${money(
          IRS_2026.fsaDependentCare / 2
        )} married filing separately). It is separate from the health FSA limit and has its own eligibility rules.`,
        "The tax savings shown are contributions times your marginal income-tax rate. They do not include payroll-tax savings, state tax differences, or the dependent care credit, which can be worth more than the FSA for some families.",
        "An unused health FSA is usually forfeited. The projection multiplies one year's unused health FSA amount by the number of years to show the cumulative exposure; it is not a prediction that you will leave the money unspent every year. Dependent-care FSA money is separate and is not compared with medical spending.",
        "HSA investment returns are not guaranteed. Fees, cash-balance thresholds and investment risk can reduce the balance. The projection assumes contributions at the end of each month and a constant return.",
        "This is a planning estimate, not tax or benefits advice. Check your plan documents, the IRS instructions and your payroll department before electing an amount.",
      ],
      links: [
        {
          label: "Compare health plans",
          description: "See how the deductible and out-of-pocket maximum change the math.",
          href: "#/health-plan",
        },
        {
          label: "Estimate your tax bracket",
          description: "The marginal rate is the biggest driver of the tax savings.",
          href: "#/federal-tax",
        },
        {
          label: "Build a monthly budget",
          description: "Put the premiums and expected care costs into a household budget.",
          href: "#/budget",
        },
      ],
    };
  },
};
