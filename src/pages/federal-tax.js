import { FILING_STATUS } from "../lib/finance.js";
import { estimateTakeHome } from "../lib/take-home.js";
import { STATES } from "../lib/state-tax.js";
import { money, pct } from "../lib/format.js";

const STATE_OPTIONS = [
  { value: "none", label: "No state income tax" },
  ...STATES.map((state) => ({ value: state.code, label: state.name })),
];

function bracketTable(title, rows) {
  return {
    title,
    columns: ["Rate", "Income taxed", "Tax from bracket"],
    rows: rows.map((row) => [
      pct(row.rate * 100, 2),
      `${money(row.from)} – ${row.to === Infinity ? "up" : money(row.to)}`,
      money(row.tax),
    ]),
  };
}

export default {
  id: "federal-tax",
  navTitle: "Income tax",
  title: "Federal & State Income Tax Estimator",
  category: "planning",
  icon: "doc",
  blurb: "2026 federal brackets plus your state's own rates.",
  lede: "Estimate federal income tax from your gross pay, pre-tax contributions and filing status using the 2026 brackets, then pick your state to add its own brackets and standard deduction. See your marginal rate, effective rate and what actually reaches your bank account.",

  fields: [
    {
      key: "grossIncome",
      label: "Gross annual income",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      group: "Income",
      slider: { min: 0, max: 500000, step: 1000 },
    },
    {
      key: "status",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: [
        { value: "single", label: "Single" },
        { value: "married", label: "Married filing jointly" },
        { value: "hoh", label: "Head of household" },
      ],
      group: "Income",
    },
    {
      key: "k401",
      label: "401(k) contributions",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      hint: "Traditional pre-tax deferrals.",
      group: "Pre-tax deductions",
    },
    {
      key: "ira",
      label: "Traditional IRA",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      group: "Pre-tax deductions",
    },
    {
      key: "hsa",
      label: "HSA contributions",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      group: "Pre-tax deductions",
    },
    {
      key: "state",
      label: "State",
      type: "select",
      value: "CA",
      cast: "string",
      options: STATE_OPTIONS,
      hint: "Each state's own brackets and standard deduction.",
      group: "State tax",
    },
    {
      key: "includeFica",
      label: "Include FICA",
      type: "toggle",
      value: true,
      hint: "Social Security and Medicare, employee share.",
      group: "Other taxes",
    },
  ],

  compute(v) {
    const gross = Math.max(0, v.grossIncome);
    const contributions = Math.max(0, v.k401) + Math.max(0, v.ira) + Math.max(0, v.hsa);
    const tax = estimateTakeHome({
      gross,
      state: v.state,
      status: v.status,
      includeFica: v.includeFica,
      preTax: contributions,
    });
    const { agi, standardDeduction, federal, fica, state, stateDeduction, stateTaxable, takeHome, totalTax } = tax;
    const taxable = tax.federalTaxable;
    const stateName = state.name;
    const hasStateTax = state.rows.length > 0;

    const rows = [
      { label: "Gross income", value: money(gross) },
      { label: "Pre-tax contributions", value: money(contributions) },
      { label: "Adjusted gross income", value: money(agi) },
      {
        label: `Federal standard deduction (${FILING_STATUS[v.status] || "Single"})`,
        value: money(standardDeduction),
      },
      { label: "Federal taxable income", value: money(taxable) },
      { label: "Federal income tax", value: money(federal.tax) },
    ];

    if (hasStateTax && stateDeduction > 0) {
      rows.push({ label: `${stateName} standard deduction`, value: money(stateDeduction) });
    }
    if (hasStateTax) {
      rows.push({ label: `${stateName} taxable income`, value: money(stateTaxable) });
    }
    rows.push(
      { label: "State income tax", value: money(state.tax) },
      { label: "FICA", value: money(fica) },
      { label: "Take-home pay", value: money(takeHome), total: true }
    );

    const federalChart =
      federal.rows.length > 0
        ? [
            {
              type: "bar",
              title: "Federal tax by bracket",
              subtitle: "Each rate applies only to the income inside that bracket.",
              labels: federal.rows.map((row) => `${(row.rate * 100).toFixed(0)}%`),
              fmt: "money",
              series: [{ name: "Tax", values: federal.rows.map((row) => row.tax) }],
            },
          ]
        : [];

    const stateChart = hasStateTax
      ? [
          {
            type: "bar",
            title: `${stateName} tax by bracket`,
            subtitle: "State rates apply only to the income inside each bracket.",
            labels: state.rows.map((row) => `${(row.rate * 100).toFixed(2)}%`),
            fmt: "money",
            series: [
              { name: "Tax", values: state.rows.map((row) => row.tax), color: "var(--chart-2)" },
            ],
          },
        ]
      : [];

    const tables = [];
    if (federal.rows.length) tables.push(bracketTable("Federal bracket detail", federal.rows));
    if (hasStateTax) tables.push(bracketTable(`${stateName} bracket detail`, state.rows));

    const deductions = [
      "federal tax",
      ...(hasStateTax ? [`${stateName} state tax`] : []),
      ...(v.includeFica ? ["FICA"] : []),
      "pre-tax contributions",
    ];
    const deductionText = `${deductions.slice(0, -1).join(", ")} and ${deductions.at(-1)}`;

    return {
      hero: {
        label: "Estimated take-home pay",
        value: money(takeHome),
        note: `${money(takeHome / 12)} a month after ${deductionText}.`,
      },
      kpis: [
        {
          label: "Federal income tax",
          value: money(federal.tax),
          note: `${pct(federal.effective * 100, 1)} effective`,
        },
        {
          label: "State income tax",
          value: money(state.tax),
          note: hasStateTax
            ? `${stateName} · ${pct(state.marginal * 100, 2)} top rate`
            : "No wage income tax",
        },
        {
          label: "All taxes",
          value: money(totalTax),
          note: `${pct((totalTax / (gross || 1)) * 100, 1)} of gross`,
        },
        { label: "Marginal federal rate", value: pct(federal.marginal * 100, 0), note: "On the next dollar" },
      ],
      rows,
      breakdownTitle: "From gross to take-home",
      warnings:
        v.status === "single" && v.grossIncome > 200000
          ? ["At this income, the additional Medicare tax, itemized deductions and phase-outs may apply. This estimate is simplified."]
          : [],
      charts: [...federalChart, ...stateChart],
      tables,
      notes: [
        "Uses 2026 federal brackets and standard deductions from IRS Rev. Proc. 2025-32: $16,100 single, $32,200 married filing jointly, $24,150 head of household.",
        "State tax uses each state's own bracket schedule and standard deduction, applied to adjusted gross income. Married thresholds follow the state's joint schedule where it publishes one and are otherwise doubled from the single schedule. State schedules reflect the latest published figures and change most years.",
        "Nine states have no wage income tax: Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington and Wyoming. New Hampshire taxes interest and dividends only, and Washington taxes some capital gains.",
        "Local and city income taxes — New York City, Maryland counties, Ohio and Pennsylvania municipalities, for example — are not included, nor are state credits, subtractions, retirement-income exclusions or reciprocity agreements between states.",
        "Only the standard deduction is modeled. Itemized deductions, tax credits, the child tax credit, student loan interest, retirement saver's credit and alternative minimum tax are not included.",
        "FICA uses 2026 rules: 6.2% Social Security up to the $184,500 wage base, 1.45% Medicare on all wages, and the 0.9% additional Medicare tax above $200,000 single or $250,000 married. Pre-tax 401(k) contributions do not reduce FICA; HSA contributions made through payroll may.",
        "Traditional 401(k), IRA and HSA contributions reduce taxable income now, but withdrawals from traditional accounts are taxed later. Roth contributions do not reduce taxable income.",
        "This is an estimate for planning, not a tax return. Withholding, credits and life changes can move the final number significantly.",
      ],
    };
  },
};
