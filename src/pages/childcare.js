import childcare2025, {
  CHILDCARE_STATES,
  NATIONAL_CHILDCARE,
} from "../data/cost/childcare-2025.js";
import { money, pct } from "../lib/format.js";

const STATE_OPTIONS = CHILDCARE_STATES.map((state) => ({
  value: state.code,
  label: state.name,
}));

const AGE_LABELS = { infant: "Infant", preschool: "Preschool (4-year-old)" };

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function stateFor(code) {
  return CHILDCARE_STATES.find((state) => state.code === code) || CHILDCARE_STATES[0];
}

function annualFor(state, ageGroup, children) {
  const perChild = ageGroup === "preschool" ? state.preschool : state.infant;
  return perChild * children;
}

export default {
  id: "childcare",
  navTitle: "Childcare",
  title: "Childcare Cost Calculator",
  category: "budgeting",
  icon: "cap",
  blurb: "What care costs by state, age and number of children.",
  lede: "Childcare can rival a mortgage, and the price depends heavily on where you live and how old your child is. Compare your state's average center-based price, see the monthly and multi-year bill, and check it against the 7%-of-income affordability benchmark.",

  sources: [
    { label: "Child Care Aware 2025 Price & Supply", url: childcare2025.meta.sourceUrl },
    { label: "2025 state price table", url: childcare2025.meta.reportUrl },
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
      searchPlaceholder: `Search ${CHILDCARE_STATES.length} states…`,
      hint: "State averages. Local prices can be much higher or lower.",
      group: "Your care",
    },
    {
      key: "ageGroup",
      label: "Child's age",
      type: "select",
      value: "infant",
      cast: "string",
      options: [
        { value: "infant", label: "Infant (under 1)" },
        { value: "preschool", label: "Preschool (4-year-old)" },
      ],
      hint: "Center-based, full-time care. Family child care homes are usually cheaper.",
      group: "Your care",
    },
    {
      key: "children",
      label: "Children in care",
      type: "number",
      value: 1,
      min: 1,
      max: 6,
      step: 1,
      suffix: "kids",
      hint: "Each child is priced at the same state average for the selected age.",
      group: "Your care",
    },
    {
      key: "annualIncome",
      label: "Annual household income",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      hint: "Used only for the share-of-income and 7% affordability checks.",
      group: "Your care",
      slider: { min: 0, max: 400000, step: 5000 },
    },
    {
      key: "years",
      label: "Years to project",
      type: "number",
      value: 5,
      min: 1,
      max: 18,
      step: 1,
      suffix: "yrs",
      hint: "The annual bill rises with the inflation rate below.",
      group: "The projection",
    },
    {
      key: "inflation",
      label: "Annual childcare inflation",
      type: "percent",
      value: 3,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "A planning assumption. Childcare prices have often grown near or above general inflation.",
      group: "The projection",
    },
  ],

  compute(v) {
    const state = stateFor(v.state);
    const ageGroup = v.ageGroup === "preschool" ? "preschool" : "infant";
    const children = clamp(Math.round(Number(v.children) || 1), 1, 6);
    const income = Math.max(0, Number(v.annualIncome) || 0);
    const years = clamp(Math.round(Number(v.years) || 5), 1, 18);
    const inflation = clamp(Number(v.inflation) || 0, 0, 15);

    const perChild = ageGroup === "preschool" ? state.preschool : state.infant;
    const annual = annualFor(state, ageGroup, children);
    const monthly = annual / 12;
    const share = income > 0 ? (annual / income) * 100 : 0;
    const affordable = income * 0.07;
    const gap = annual - affordable;

    const labels = ["Now"];
    const annualCosts = [annual];
    for (let year = 1; year <= years; year += 1) {
      labels.push(`Yr ${year}`);
      annualCosts.push(annual * Math.pow(1 + inflation / 100, year));
    }
    const multiYearCost = annualCosts.slice(1).reduce((sum, cost) => sum + cost, 0);

    const topStates = [...CHILDCARE_STATES]
      .sort((a, b) => {
        const aCost = ageGroup === "preschool" ? a.preschool : a.infant;
        const bCost = ageGroup === "preschool" ? b.preschool : b.infant;
        return bCost - aCost;
      })
      .slice(0, 10);

    const warnings = [];
    if (income <= 0) {
      warnings.push(
        "Enter household income above $0 to see childcare as a share of income and the 7% affordability gap."
      );
    } else if (share > 7) {
      warnings.push(
        `This bill is ${pct(share, 1)} of income, above the 7% affordability benchmark. That benchmark leaves ${money(
          Math.max(0, affordable)
        )} a year for care; the modeled cost is ${money(gap)} more.`
      );
    }
    if (children > 1) {
      warnings.push(
        `${children} children are priced at the same state average. Sibling discounts, different age rates and part-time schedules can change the total.`
      );
    }
    if (ageGroup === "infant") {
      warnings.push(
        "Infant care is usually the most expensive age group. Preschool and part-time care often cost less."
      );
    }

    const stateName = state.name;
    const ageLabel = AGE_LABELS[ageGroup];
    const nationalComparison =
      ageGroup === "infant" ? NATIONAL_CHILDCARE.infantCenterAverage : null;

    return {
      hero: {
        label: `Average annual ${ageLabel.toLowerCase()} care in ${stateName}`,
        value: money(annual),
        note: `${money(monthly)} a month for ${children} child${children === 1 ? "" : "ren"}${
          income > 0 ? `, or ${pct(share, 1)} of household income.` : "."
        }`,
      },
      kpis: [
        {
          label: "Monthly cost",
          value: money(monthly),
          note: `${money(perChild)} per child a year`,
        },
        {
          label: "Share of income",
          value: income > 0 ? pct(share, 1) : "—",
          note: income > 0 ? `7% benchmark is ${money(affordable)}` : "Enter income to compare",
        },
        {
          label: `${years}-year cost`,
          value: money(multiYearCost),
          note: `At ${pct(inflation, 1)} annual childcare inflation`,
        },
        {
          label: "Affordable at 7%",
          value: income > 0 ? money(affordable) : "—",
          note:
            income > 0
              ? gap > 0
                ? `Bill is ${money(gap)} above the benchmark`
                : `Bill is ${money(Math.abs(gap))} below the benchmark`
              : "Needs household income",
        },
      ],
      rows: [
        { label: "State", value: stateName },
        { label: "Age group", value: ageLabel },
        { label: "Children in care", value: String(children) },
        { label: "Average annual price per child", value: money(perChild) },
        { label: "Annual cost for all children", value: money(annual), total: true },
        { label: "Monthly cost", value: money(monthly) },
        {
          label: "Share of household income",
          value: income > 0 ? pct(share, 1) : "—",
        },
        {
          label: "7% affordability benchmark",
          value: income > 0 ? money(affordable) : "—",
        },
        {
          label: gap > 0 ? "Annual amount above benchmark" : "Annual room below benchmark",
          value: income > 0 ? money(Math.abs(gap)) : "—",
        },
        {
          label: `${years}-year projected cost`,
          value: money(multiYearCost),
        },
        {
          label: "National average, all settings",
          value: money(NATIONAL_CHILDCARE.averageAnnual),
        },
        ...(nationalComparison !== null
          ? [
              {
                label: "Average of 47 state infant center prices",
                value: money(nationalComparison),
              },
            ]
          : []),
      ],
      breakdownTitle: "The care bill",
      warnings,
      charts: [
        {
          type: "line",
          title: `Annual childcare cost over ${years} years`,
          subtitle: `Today's ${money(annual)} bill rising at ${pct(inflation, 1)} a year.`,
          labels,
          fmt: "money",
          series: [{ name: "Annual cost", values: annualCosts, fill: true }],
        },
      ],
      table: {
        title: `Most expensive states for ${ageLabel.toLowerCase()} care`,
        columns: ["State", "Annual per child", "Monthly per child", "Share of your income"],
        rows: topStates.map((item) => {
          const cost = ageGroup === "preschool" ? item.preschool : item.infant;
          return [
            item.name,
            money(cost),
            money(cost / 12),
            income > 0 ? pct((cost * children / income) * 100, 1) : "—",
          ];
        }),
      },
      notes: [
        "Prices are average annual rates for full-time, center-based care. Family child care homes, part-time schedules, nannies and au pairs can cost very different amounts.",
        "State figures are 2025 price-year averages from Child Care Aware of America's 2025 Price & Supply report, Table 1. The national average of $13,184 blends infant and preschool care across center and home settings; the unweighted average of the 47 state infant center prices is about $15,629.",
        "Colorado, New Mexico, South Carolina and the District of Columbia did not report 2025 price data to Child Care Aware, so they are not in the state menu. The table covers the 47 states that reported.",
        "Local prices vary by city, provider quality, accreditation, hours and age. Use the state average as a starting point, then call providers for actual rates.",
        "The projection assumes the selected inflation rate every year. Childcare prices have risen near or above general inflation over the past five years, but no rate is guaranteed.",
        "The 7% benchmark comes from the U.S. Department of Health and Human Services affordability guideline. It is a policy benchmark, not a rule for every family; subsidies, employer benefits, tax credits and flexible work can change what you actually pay.",
        "The calculation does not include registration fees, supplies, meals, late-pickup fees or the cost of a backup sitter when a child is sick or a provider closes.",
        "Income is used only for the affordability ratios. It does not change the state price table or the projected bill.",
        "This is a planning estimate, not a quote. Licensing rules, waiting lists and provider availability can matter as much as price.",
      ],
      links: [
        {
          label: "Build a monthly budget",
          description: "Put the childcare bill alongside housing, food and savings.",
          href: "#/budget",
        },
        {
          label: "Compare two cities",
          description: "See how housing and other costs change with a move.",
          href: "#/cost-of-living",
        },
        {
          label: "Size an emergency fund",
          description: "A deposit or a provider closing can be an unexpected bill.",
          href: "#/emergency-fund",
        },
      ],
    };
  },
};
