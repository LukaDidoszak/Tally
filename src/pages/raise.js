import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

export default {
  id: "raise",
  navTitle: "Raise & real wage",
  title: "Raise & Real Wage Calculator",
  category: "planning",
  icon: "percent",
  blurb: "What a raise is worth after inflation takes its cut.",
  lede: "A 5% raise sounds better than it feels when prices rise 3%. Enter your salary, the raise and an inflation assumption to see the nominal increase, the real increase, and what the new salary buys over time.",

  fields: [
    {
      key: "currentSalary",
      label: "Current annual salary",
      type: "money",
      value: 70000,
      min: 0,
      step: 1000,
      group: "The raise",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "raisePct",
      label: "Raise",
      type: "percent",
      value: 5,
      min: 0,
      max: 100,
      step: 0.1,
      hint: "The increase over your current salary.",
      group: "The raise",
      slider: { min: 0, max: 20, step: 0.1 },
    },
    {
      key: "inflation",
      label: "Expected inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "A long-run planning assumption, not a forecast. The CPI is a national average.",
      group: "Assumptions",
    },
    {
      key: "years",
      label: "Years to look ahead",
      type: "number",
      value: 3,
      min: 1,
      max: 40,
      step: 1,
      suffix: "yrs",
      hint: "Used to show what the new salary buys after several years of inflation.",
      group: "Assumptions",
      slider: { min: 1, max: 20, step: 1 },
    },
  ],

  compute(v) {
    const current = nonNegative(v.currentSalary);
    const raisePct = Math.min(100, nonNegative(v.raisePct));
    const inflation = Math.min(20, nonNegative(v.inflation));
    const years = Math.min(40, Math.max(1, Math.round(toNumber(v.years))));

    const raiseAmount = (current * raisePct) / 100;
    const newSalary = current + raiseAmount;
    const inflationFactor = 1 + inflation / 100;
    const realRaisePct = ((1 + raisePct / 100) / inflationFactor - 1) * 100;
    const keepPace = current * inflationFactor;
    const inflationShare = keepPace - current;
    const realShare = raiseAmount - inflationShare;
    const firstYearRealGain = newSalary - keepPace;
    const newMonthly = newSalary / 12;
    const newBiweekly = newSalary / 26;
    const raisePerBiweekly = raiseAmount / 26;
    const valueAfterYears = newSalary / Math.pow(inflationFactor, years);
    const keepPaceAfterYears = current * Math.pow(inflationFactor, years);
    const cumulativeNominal = raiseAmount * years;
    const shortfallAfterYears = Math.max(0, keepPaceAfterYears - newSalary);

    const warnings = [];
    if (current <= 0) {
      warnings.push("Enter a current salary above $0 to calculate a raise.");
    }
    if (raisePct === 0) {
      warnings.push("The raise is 0%, so nominal pay does not change. Inflation still reduces what it buys.");
    }
    if (realRaisePct < 0) {
      warnings.push(
        `The raise is below the ${pct(inflation, 1)} inflation assumption. Real pay falls by ${pct(
          Math.abs(realRaisePct),
          1
        )}, even though the paycheck is larger.`
      );
    }
    if (shortfallAfterYears > 0) {
      warnings.push(
        `A one-time raise does not keep pace with ${num(years)} years of inflation. The new salary buys about ${money(
          valueAfterYears
        )} in today's dollars, and keeping pace would take ${money(keepPaceAfterYears)} by year ${num(years)}.`
      );
    }

    const yearly = Array.from({ length: years }, (_, index) => {
      const year = index + 1;
      return {
        year,
        nominal: newSalary,
        real: newSalary / Math.pow(inflationFactor, year),
        cumulative: raiseAmount * year,
        keepPace: current * Math.pow(inflationFactor, year),
      };
    });

    return {
      hero: {
        label: "New salary",
        value: money(newSalary),
        note:
          current > 0
            ? `A ${pct(raisePct, 1)} raise adds ${money(raiseAmount)} a year. After ${pct(
                inflation,
                1
              )} inflation, the first-year real raise is ${pct(realRaisePct, 1)}.`
            : "Add a current salary to see the new salary and the real change.",
      },
      kpis: [
        { label: "Raise amount", value: money(raiseAmount), note: `${pct(raisePct, 1)} of current pay` },
        {
          label: "Real raise",
          value: pct(realRaisePct, 1),
          note: `After ${pct(inflation, 1)} inflation`,
        },
        { label: "New monthly pay", value: money(newMonthly), note: "Gross, before tax" },
        {
          label: `Value after ${num(years)} yrs`,
          value: money(valueAfterYears),
          note: "New salary in today's dollars",
        },
      ],
      rows: [
        { label: "Current salary", value: money(current) },
        { label: "Raise", value: pct(raisePct, 1) },
        { label: "Raise amount", value: money(raiseAmount) },
        { label: "New salary", value: money(newSalary), total: true },
        { label: "Inflation assumption", value: pct(inflation, 1) },
        { label: "Salary needed to keep pace this year", value: money(keepPace) },
        { label: "Inflation's share of the raise", value: money(inflationShare) },
        { label: "Real share of the raise", value: money(realShare) },
        { label: "First-year real gain", value: money(firstYearRealGain) },
        { label: "Real raise", value: pct(realRaisePct, 1) },
        { label: "New monthly pay", value: money(newMonthly) },
        { label: "New biweekly pay", value: money(newBiweekly) },
        { label: "Extra per biweekly paycheck", value: money(raisePerBiweekly) },
        { label: `Value after ${num(years)} years in today's dollars`, value: money(valueAfterYears) },
        { label: `Salary needed after ${num(years)} years to keep pace`, value: money(keepPaceAfterYears) },
        { label: "Cumulative raises (simple, not compounded)", value: money(cumulativeNominal) },
      ],
      breakdownTitle: "The raise, piece by piece",
      warnings,
      charts: [
        {
          type: "line",
          title: "Nominal pay vs. buying power",
          subtitle:
            "The raise happens once, so nominal pay is flat in this view. Real pay falls as prices rise each year.",
          labels: ["Now", ...yearly.map((row) => `Yr ${row.year}`)],
          fmt: "money",
          series: [
            {
              name: "Nominal salary",
              values: [newSalary, ...yearly.map((row) => row.nominal)],
            },
            {
              name: "In today's dollars",
              values: [newSalary, ...yearly.map((row) => row.real)],
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
        {
          type: "bar",
          title: "How the raise splits",
          subtitle: "The part that only covers inflation, and the part that actually raises your standard of living.",
          labels: ["Inflation portion", "Real portion"],
          fmt: "money",
          series: [
            {
              name: "Raise",
              values: [inflationShare, realShare],
            },
          ],
        },
      ],
      table: {
        title: `Buying power over ${years} ${years === 1 ? "year" : "years"}`,
        columns: ["Year", "Nominal salary", "In today's dollars", "Cumulative raises"],
        rows: yearly.map((row) => [
          `Year ${row.year}`,
          money(row.nominal),
          money(row.real),
          money(row.cumulative),
        ]),
      },
      links: [
        {
          label: "Estimate the tax on the new salary",
          description: "A raise can move part of your income into a higher bracket.",
          href: "#/federal-tax",
        },
        {
          label: "Put part of the raise to work",
          description: "See what a higher monthly contribution could grow into.",
          href: "#/investing",
        },
      ],
      notes: [
        "Real pay is nominal pay divided by a price index. This page uses the inflation rate you enter, applied every year; the actual CPI varies by category and by region, and your own basket may look different.",
        "A one-time raise does not compound. If prices rise 2.5% a year, a 5% raise keeps you ahead in year one and falls behind over time unless you receive further raises. The yearly table shows that gap.",
        "Employers often split a raise into a cost-of-living adjustment and a merit increase. Only the part above inflation raises purchasing power; the rest protects the status quo.",
        "Gross pay is shown. Taxes, payroll deductions and benefit contributions reduce the amount that reaches your bank account, and a raise can change your marginal tax rate without reducing your take-home pay.",
        "Cumulative raises in the table are simple addition, not compounding. Repeated percentage raises on a growing base would produce a larger nominal total.",
        "CPI is a national average. Housing, food, health care and education have inflation rates of their own, and they can diverge sharply from the headline number.",
        "This is a planning estimate. It does not account for promotion timing, bonuses, equity refreshes, or a change in hours.",
      ],
    };
  },
};
