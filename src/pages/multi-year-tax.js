import { IRS_2026 } from "../lib/finance.js";
import { meta as FEDERAL_META } from "../data/tax/federal-2026.js";
import { STATES } from "../lib/state-tax.js";
import { estimateTakeHome } from "../lib/take-home.js";
import { money, pct } from "../lib/format.js";

const STATE_OPTIONS = [
  { value: "none", label: "No state income tax" },
  ...STATES.map((state) => ({ value: state.code, label: state.name })),
];

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "multi-year-tax",
  navTitle: "Multi-year tax",
  title: "Multi-Year Tax Projection",
  category: "planning",
  icon: "doc",
  blurb: "A real-dollar salary and tax path using today's federal and state rules.",
  lede: "A raise does not automatically mean more purchasing power. This projects salary, pre-tax 401(k) contributions and taxes year by year, then restates the result in today's dollars so you can see whether take-home pay is actually keeping up with inflation. It holds the 2026 tax rules constant; it does not predict future law.",

  sources: [
    { label: "IRS Rev. Proc. 2025-32 (2026 brackets)", url: FEDERAL_META.sourceUrl },
    { label: "State revenue departments", url: "https://www.irs.gov/businesses/small-businesses-self-employed/state-government-websites" },
  ],

  fields: [
    {
      key: "currentIncome",
      label: "Current gross salary",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      hint: "Today's salary, before pre-tax contributions and taxes.",
      group: "Your income",
      slider: { min: 20000, max: 500000, step: 1000 },
    },
    {
      key: "incomeGrowth",
      label: "Annual salary growth",
      type: "percent",
      value: 3,
      min: -20,
      max: 20,
      step: 0.1,
      hint: "Nominal raises, including inflation. The projection also shows real growth.",
      group: "Your income",
    },
    {
      key: "years",
      label: "Years to project",
      type: "number",
      value: 10,
      min: 1,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Your income",
      slider: { min: 1, max: 30, step: 1 },
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: [
        { value: "single", label: "Single" },
        { value: "married", label: "Married filing jointly" },
        { value: "hoh", label: "Head of household" },
      ],
      group: "Your income",
    },
    {
      key: "state",
      label: "State",
      type: "select",
      value: "CA",
      cast: "string",
      options: STATE_OPTIONS,
      hint: "One resident state; local city taxes are not modeled.",
      group: "Taxes",
    },
    {
      key: "preTaxPct",
      label: "Pre-tax 401(k) contribution",
      type: "percent",
      value: 10,
      min: 0,
      max: 50,
      step: 0.5,
      hint: "Share of salary. The 2026 employee limit is not enforced here; check the 401(k) max-out page.",
      group: "Taxes",
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Deflates each year's nominal result back to today's dollars.",
      group: "Taxes",
    },
    {
      key: "includeFica",
      label: "Include FICA",
      type: "toggle",
      value: true,
      hint: "Social Security and Medicare, employee share.",
      group: "Taxes",
    },
  ],

  compute(v) {
    const currentIncome = Math.max(0, toNumber(v.currentIncome));
    const nominalGrowth = clamp(toNumber(v.incomeGrowth), -20, 20) / 100;
    const years = Math.round(clamp(toNumber(v.years), 1, 40));
    const inflation = clamp(toNumber(v.inflation), 0, 10) / 100;
    const preTaxPct = clamp(toNumber(v.preTaxPct), 0, 50) / 100;
    const filingStatus = String(v.filingStatus || "single");
    const state = String(v.state || "none");
    const includeFica = Boolean(v.includeFica);

    const rows = [];
    let totalFederal = 0;
    let totalState = 0;
    let totalFica = 0;
    let totalTakeHome = 0;
    let totalGross = 0;
    let nominalPreTaxOverLimit = false;
    let nominalFinalGross = currentIncome;

    for (let year = 1; year <= years; year += 1) {
      const nominalGross = currentIncome * Math.pow(1 + nominalGrowth, year - 1);
      const nominalPreTax = nominalGross * preTaxPct;
      if (nominalPreTax > IRS_2026.deferral401k + 0.5) {
        nominalPreTaxOverLimit = true;
      }
      const tax = estimateTakeHome({
        gross: nominalGross,
        state,
        status: filingStatus,
        includeFica,
        preTax: nominalPreTax,
      });
      const deflator = Math.pow(1 + inflation, year - 1);
      const realGross = nominalGross / deflator;
      const realPreTax = nominalPreTax / deflator;
      const realFederal = tax.federal.tax / deflator;
      const realState = tax.state.tax / deflator;
      const realFica = tax.fica / deflator;
      const realTakeHome = tax.takeHome / deflator;
      const effectiveRate = nominalGross > 0 ? tax.totalTax / nominalGross : 0;

      totalGross += realGross;
      totalFederal += realFederal;
      totalState += realState;
      totalFica += realFica;
      totalTakeHome += realTakeHome;
      nominalFinalGross = nominalGross;
      rows.push({
        year,
        nominalGross,
        realGross,
        realPreTax,
        realFederal,
        realState,
        realFica,
        realTakeHome,
        effectiveRate,
        takeHomeRate: realGross > 0 ? realTakeHome / realGross : 0,
      });
    }

    const first = rows[0];
    const last = rows.at(-1);
    const realGrowth =
      (1 + nominalGrowth) / (1 + inflation) - 1;
    const totalTaxes = totalFederal + totalState + totalFica;
    const averageTaxRate = totalGross > 0 ? totalTaxes / totalGross : 0;
    const firstTax = first.realFederal + first.realState + first.realFica;
    const finalTax = last.realFederal + last.realState + last.realFica;

    const warnings = [];
    if (currentIncome <= 0) {
      warnings.push("Add a salary above $0 to project taxes and take-home pay.");
    }
    if (years <= 1) {
      warnings.push(
        "A single-year projection uses the 2026 rules once. Add years to see the effect of raises and bracket creep."
      );
    }
    if (realGrowth < 0) {
      warnings.push(
        `Salary growth of ${pct(nominalGrowth * 100, 1)} is below ${pct(
          inflation * 100,
          1
        )} inflation, so real purchasing power falls over the projection.`
      );
    }
    if (nominalPreTaxOverLimit) {
      warnings.push(
        `At least one year's 401(k) contribution exceeds the 2026 employee limit of ${money(
          IRS_2026.deferral401k
        )} (plus catch-up if eligible). The tax estimate uses the full contribution, so cap it at the limit before relying on the result.`
      );
    }
    if (finalTax > firstTax) {
      warnings.push(
        "Taxes rise in real terms even if take-home pay looks flat. That is bracket creep: the 2026 thresholds are held fixed while nominal salary grows."
      );
    }
    if (includeFica && rows.some((row) => row.nominalGross > 184500)) {
      warnings.push(
        "The Social Security wage base is fixed at $184,500 in this projection. In a long nominal projection, the real value of that cap changes with inflation and wage growth."
      );
    }

    return {
      hero: {
        label: `Take-home in year ${years} (today's dollars)`,
        value: money(last.realTakeHome),
        note: `${money(last.realGross)} gross and ${money(
          finalTax
        )} of federal, state and FICA taxes. First-year take-home is ${money(
          first.realTakeHome
        )}.`,
      },
      kpis: [
        {
          label: "First-year take-home",
          value: money(first.realTakeHome),
          note: `${money(first.realGross)} gross in today's dollars`,
        },
        {
          label: "Final-year take-home",
          value: money(last.realTakeHome),
          note: `${money(last.realGross)} gross in today's dollars`,
        },
        {
          label: "Total taxes",
          value: money(totalTaxes),
          note: `${pct(averageTaxRate * 100, 1)} of total real gross pay`,
        },
        {
          label: "Real salary growth",
          value: pct(realGrowth * 100, 2),
          note: `${pct(nominalGrowth * 100, 1)} nominal − ${pct(inflation * 100, 1)} inflation`,
        },
      ],
      rows: [
        { label: "Current gross salary", value: money(currentIncome) },
        { label: "Nominal salary growth", value: pct(nominalGrowth * 100, 1) },
        { label: "Inflation", value: pct(inflation * 100, 1) },
        { label: "Real salary growth", value: pct(realGrowth * 100, 2) },
        { label: "Years projected", value: `${years}` },
        { label: "First-year gross (today's $)", value: money(first.realGross) },
        { label: "Final-year gross (today's $)", value: money(last.realGross) },
        { label: "Final nominal salary", value: money(nominalFinalGross) },
        { label: "First-year take-home", value: money(first.realTakeHome) },
        { label: "Final-year take-home", value: money(last.realTakeHome) },
        { label: "First-year taxes", value: money(firstTax) },
        { label: "Final-year taxes", value: money(finalTax) },
        { label: "Total real gross", value: money(totalGross) },
        { label: "Total real taxes", value: money(totalTaxes), total: true },
        { label: "Total real take-home", value: money(totalTakeHome) },
      ],
      breakdownTitle: "The real-dollar path",
      warnings,
      charts: [
        {
          type: "line",
          title: "Gross pay and take-home in today's dollars",
          subtitle:
            "Nominal salary grows at the entered rate, then each year is deflated by the inflation assumption.",
          labels: rows.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [
            { name: "Gross pay", values: rows.map((row) => row.realGross) },
            {
              name: "Take-home",
              values: rows.map((row) => row.realTakeHome),
              color: "var(--chart-2)",
              fill: true,
            },
          ],
        },
        {
          type: "stacked",
          title: "Where the pay goes",
          subtitle: "Real federal, state, FICA and take-home amounts each year.",
          labels: rows.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [
            { name: "Federal", values: rows.map((row) => row.realFederal) },
            { name: "State", values: rows.map((row) => row.realState), color: "var(--chart-2)" },
            { name: "FICA", values: rows.map((row) => row.realFica), color: "var(--chart-3)" },
            { name: "Take-home", values: rows.map((row) => row.realTakeHome), color: "var(--chart-4)" },
          ],
        },
      ],
      table: {
        title: "Real-dollar projection",
        columns: [
          "Year",
          "Gross",
          "401(k)",
          "Federal",
          "State",
          "FICA",
          "Take-home",
          "Effective tax",
        ],
        rows: rows.map((row) => [
          `Yr ${row.year}`,
          money(row.realGross),
          money(row.realPreTax),
          money(row.realFederal),
          money(row.realState),
          money(row.realFica),
          money(row.realTakeHome),
          pct(row.effectiveRate * 100, 1),
        ]),
      },
      notes: [
        "The projection starts with today's salary and grows it at the nominal rate you enter. Each year's gross, tax and take-home figures are divided by the inflation factor, so the table is in today's purchasing power.",
        "Federal and state brackets, standard deductions and FICA thresholds are held at 2026 levels for every year. That is a deliberate 'rules frozen' assumption, not a forecast. In reality brackets are indexed and legislation changes.",
        "Because the 2026 brackets are not indexed inside the model, a nominal raise can push more of the salary into a higher bracket. That bracket creep is visible in the rising real tax line. A projection that indexed the brackets would show lower future taxes.",
        "Only one resident state is modeled. Local and city income taxes, reciprocity agreements, state credits and retirement-income exclusions are not included.",
        "The model uses the standard deduction only. Itemized deductions, the child tax credit, EITC, saver's credit, student-loan interest, AMT and other phase-outs are not modeled.",
        "The 401(k) input is a percentage of salary and is not capped at the annual employee deferral limit. If the row exceeds the 2026 limit, reduce it before using the result. Catch-up contributions by age are not modeled here.",
        "FICA uses 2026 rates and the $184,500 Social Security wage base. The additional 0.9% Medicare tax above $200,000 single or $250,000 married is included by the shared take-home helper.",
        "This is a planning projection, not a tax return, a withholding calculation or a promise about future tax law. Change the growth, inflation and state assumptions to see a range.",
      ],
      links: [
        {
          label: "Check this year's tax",
          description: "Use the full federal and state estimator with pre-tax deductions.",
          href: "#/federal-tax",
        },
        {
          label: "Max out the 401(k)",
          description: "Translate the annual deferral into a paycheck percentage.",
          href: "#/k401-max",
        },
        {
          label: "Plan retirement income",
          description: "Project the accounts and the tax-aware withdrawal order.",
          href: "#/retirement-income",
        },
      ],
    };
  },
};
