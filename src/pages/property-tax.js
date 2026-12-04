import property2026, { PROPERTY_STATES } from "../data/cost/property-2026.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const STATE_OPTIONS = PROPERTY_STATES.map((state) => ({
  value: state.code,
  label: state.name,
}));

const STATE_AVERAGE_RATE =
  PROPERTY_STATES.reduce((sum, state) => sum + state.rate, 0) / PROPERTY_STATES.length;

export default {
  id: "property-tax",
  navTitle: "Property tax",
  title: "Property Tax & Closing Costs by State",
  category: "home",
  icon: "home",
  blurb: "Annual property tax, closing costs and a state-by-state comparison.",
  lede: "Property taxes are local, but state averages show how much the same home costs to hold in different places. Pick a state, enter a home value, and see the annual tax, the cash needed to close and how the bill grows over time.",

  sources: [
    { label: "Tax Foundation property-tax table", url: property2026.meta.sourceUrl },
    { label: "LodeStar closing-cost report", url: property2026.meta.reportUrl },
  ],

  fields: [
    {
      key: "state",
      label: "State",
      type: "select",
      value: "CA",
      cast: "string",
      options: STATE_OPTIONS,
      searchable: true,
      searchPlaceholder: `Search ${PROPERTY_STATES.length} states…`,
      hint: "State average effective rate; your county and assessment differ.",
      group: "The property",
    },
    {
      key: "homeValue",
      label: "Home value",
      type: "money",
      value: 450000,
      min: 0,
      step: 5000,
      group: "The property",
      slider: { min: 50000, max: 2000000, step: 5000 },
    },
    {
      key: "years",
      label: "Years to project",
      type: "number",
      value: 10,
      min: 1,
      max: 30,
      step: 1,
      suffix: "yrs",
      group: "Assumptions",
    },
    {
      key: "taxGrowth",
      label: "Annual property-tax growth",
      type: "percent",
      value: 3,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Assumed increase in the tax bill, from assessments, rates or both.",
      group: "Assumptions",
    },
    {
      key: "closingOverridePct",
      label: "Closing-cost override",
      type: "percent",
      value: 0,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Leave at 0 to use the state average percentage. Enter a rate to model a quote.",
      group: "Closing costs",
    },
  ],

  compute(v) {
    const state =
      PROPERTY_STATES.find((item) => item.code === String(v.state)) ||
      PROPERTY_STATES.find((item) => item.code === "CA") ||
      PROPERTY_STATES[0];
    const value = Math.max(0, toNumber(v.homeValue));
    const years = clamp(Math.round(toNumber(v.years)), 1, 30);
    const growth = clamp(toNumber(v.taxGrowth), 0, 15);
    const override = clamp(toNumber(v.closingOverridePct), 0, 10);

    const annualTax = value * state.rate;
    const monthlyTax = annualTax / 12;
    const closingPct = override > 0 ? override / 100 : state.closingPct;
    const closingCosts = value * closingPct;
    const stateAverageClosing = state.closing;

    const taxByYear = Array.from({ length: years }, (_, index) =>
      annualTax * Math.pow(1 + growth / 100, index)
    );
    const totalTax = taxByYear.reduce((sum, amount) => sum + amount, 0);
    const averageAnnualTax = totalTax / years;
    const firstYearCash = annualTax + closingCosts;
    const rank =
      1 + PROPERTY_STATES.filter((item) => item.rate > state.rate).length;
    const rateDifference = (state.rate - STATE_AVERAGE_RATE) * 100;
    const closingDifference = closingCosts - stateAverageClosing;

    const topStates = [...PROPERTY_STATES]
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 10);

    const warnings = [];
    if (value === 0) {
      warnings.push("Enter a home value to estimate property tax and closing costs.");
    }
    if (override > 0) {
      warnings.push(
        `Closing costs use your ${pct(override, 2)} override instead of ${state.name}'s ${pct(
          state.closingPct * 100,
          2
        )} state average.`
      );
    }
    if (growth > 5) {
      warnings.push(
        "A high property-tax growth rate compounds quickly. Check whether local assessment caps or homestead exemptions would limit the increase."
      );
    }
    if (state.rate >= 0.015) {
      warnings.push(
        `${state.name} has one of the highest effective property-tax rates in the country. The actual bill still depends on the county, assessment ratio and exemptions.`
      );
    }
    if (state.rate <= 0.005) {
      warnings.push(
        `${state.name} has a low effective property-tax rate, but local assessments, fees and transfer taxes can still add to the cost of owning.`
      );
    }

    return {
      hero: {
        label: "Estimated annual property tax",
        value: money(annualTax),
        note: `${state.name} · ${pct(state.rate * 100, 2)} effective rate on ${money(
          value
        )}, or ${money(monthlyTax)} a month.`,
      },
      kpis: [
        {
          label: "Monthly property tax",
          value: money(monthlyTax),
          note: "Before escrow or lender adjustments",
        },
        {
          label: "Closing costs",
          value: money(closingCosts),
          note: `${pct(closingPct * 100, 2)} of the home value`,
        },
        {
          label: `${years}-year property tax`,
          value: money(totalTax),
          note: `${pct(growth, 1)} annual growth assumed`,
        },
        {
          label: "State rate rank",
          value: `#${rank} of ${PROPERTY_STATES.length}`,
          note: `${pct(state.rate * 100, 2)} effective rate`,
        },
      ],
      rows: [
        { label: "State", value: state.name },
        { label: "Home value", value: money(value) },
        { label: "Effective property-tax rate", value: pct(state.rate * 100, 2) },
        { label: "Annual property tax", value: money(annualTax) },
        { label: "Monthly property tax", value: money(monthlyTax) },
        { label: "Closing-cost rate", value: pct(closingPct * 100, 2) },
        { label: "Estimated closing costs", value: money(closingCosts) },
        {
          label: "State average closing cost",
          value: money(stateAverageClosing),
          note: `At the state's ${money(state.avgSalePrice)} average sale price`,
        },
        {
          label: "Closing vs. state average",
          value: `${closingDifference >= 0 ? "+" : "-"}${money(Math.abs(closingDifference))}`,
        },
        { label: `${years}-year property tax`, value: money(totalTax), total: true },
        { label: "Average annual tax", value: money(averageAnnualTax) },
        {
          label: "Rate vs. average of states",
          value: `${rateDifference >= 0 ? "+" : ""}${rateDifference.toFixed(2)} pts`,
        },
        { label: "First-year tax + closing", value: money(firstYearCash) },
      ],
      breakdownTitle: "The property-tax and closing math",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Highest effective property-tax states",
          subtitle: `Annual tax on a ${money(value)} home, using each state's average 2024 effective rate.`,
          labels: topStates.map((item) => item.code),
          fmt: "money",
          series: [
            {
              name: "Annual tax",
              values: topStates.map((item) => value * item.rate),
              color: "var(--chart-2)",
            },
          ],
        },
        {
          type: "line",
          title: "Property tax over time",
          subtitle: `Annual bill and cumulative payments at ${pct(growth, 1)} growth.`,
          labels: taxByYear.map((_, index) => `Yr ${index + 1}`),
          fmt: "money",
          series: [
            {
              name: "Annual tax",
              values: taxByYear,
              fill: true,
            },
            {
              name: "Cumulative tax",
              values: taxByYear.reduce((series, amount, index) => {
                series.push((series[index - 1] || 0) + amount);
                return series;
              }, []),
              color: "var(--chart-3)",
            },
          ],
        },
      ],
      table: {
        title: "Property tax and closing costs by state",
        columns: ["State", "Effective rate", "Annual tax", "Closing costs"],
        rows: PROPERTY_STATES.map((item) => [
          item.name,
          pct(item.rate * 100, 2),
          money(value * item.rate),
          money(value * item.closingPct),
        ]),
      },
      notes: [
        "Property-tax rates are Tax Foundation's 2024 effective rates on owner-occupied housing, calculated from Census ACS data. They are state averages; county, city and school-district rates can be much higher or lower.",
        "Assessments are not always at market value. Assessment ratios, caps, homestead exemptions, senior freezes and appeal results can change the bill. This page applies the state average effective rate directly to the home value.",
        "Closing costs are LodeStar's 2025 state averages as reported by The Mortgage Reports. They include title, settlement, recording and transfer charges but exclude lender fees and real-estate commissions.",
        "The closing-cost override lets you replace the state average with a quote or a custom percentage. Leave it at 0 to use the state average.",
        "Property-tax growth is a constant annual assumption. Real bills move with assessments, local budgets and ballot measures, and some states cap increases.",
        "The state average closing cost is shown at the state's average sale price. Your estimate scales the state's average percentage to the home value you enter, so it will usually differ from the dollar average.",
        "This is a planning estimate, not a tax bill or a Loan Estimate. Check the county assessor, the seller's tax bill and a lender's Loan Estimate before you commit.",
      ],
      links: [
        {
          label: "See the full closing costs",
          description: "Add down payment, points, PMI and a HELOC to the transaction.",
          href: "#/closing-costs",
        },
        {
          label: "Build the mortgage payment",
          description: "Put principal, interest, taxes and insurance together.",
          href: "#/mortgage",
        },
        {
          label: "Check what you can afford",
          description: "See how taxes and insurance fit the monthly budget.",
          href: "#/home-affordability",
        },
      ],
    };
  },
};
