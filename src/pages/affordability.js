import { CITIES, REGIONS, monthlyBreakdown } from "../lib/city-costs.js";
import { money, pct } from "../lib/format.js";

const CITY_ROWS = CITIES.filter((city) => city.id !== "us-average");

function shortName(name) {
  return name.length > 18 ? `${name.slice(0, 17)}…` : name;
}

function gaps(row, targetLeftover, targetSavings) {
  return {
    leftover: Math.max(0, targetLeftover - row.leftover),
    savings: Math.max(0, targetSavings - row.savings),
  };
}

function distance(row, targetLeftover, targetSavings) {
  const gap = gaps(row, targetLeftover, targetSavings);
  const leftoverScore = targetLeftover > 0 ? gap.leftover / targetLeftover : 0;
  const savingsScore = targetSavings > 0 ? gap.savings / targetSavings : 0;
  return leftoverScore + savingsScore;
}

function shortfallText(row, targetLeftover, targetSavings) {
  const gap = gaps(row, targetLeftover, targetSavings);
  const parts = [];
  if (gap.leftover > 0) parts.push(`${money(gap.leftover)} a month short on leftover`);
  if (gap.savings > 0) parts.push(`${gap.savings.toFixed(1)} points short on savings`);
  return parts.length
    ? `The closest is ${row.city.name}: ${parts.join(" and ")}.`
    : `The closest is ${row.city.name}.`;
}

export default {
  id: "affordability",
  navTitle: "Where to live",
  title: "Where Can I Afford to Live?",
  category: "budgeting",
  icon: "pin",
  blurb: "Turn a take-home income into a ranked shortlist of cities.",
  lede:
    "Most cost-of-living pages compare places you already chose. This works the other way: enter the take-home pay you want to live on, a target amount left over each month, and see which cities fit. The model is the same one used by the city comparison calculator.",

  fields: [
    {
      key: "income",
      label: "Annual take-home pay",
      type: "money",
      value: 90000,
      min: 0,
      step: 1000,
      normalizeOnChange: true,
      hint: "After tax, in today's dollars.",
      group: "Your budget",
      slider: { min: 20000, max: 400000, step: 1000 },
    },
    {
      key: "householdSize",
      label: "Household size",
      type: "select",
      value: 1,
      options: [
        { value: 1, label: "1 person" },
        { value: 2, label: "2 people" },
        { value: 3, label: "3 people" },
        { value: 4, label: "4 people" },
        { value: 5, label: "5 people" },
      ],
      group: "Your budget",
    },
    {
      key: "targetLeftover",
      label: "Minimum left over each month",
      type: "money",
      value: 500,
      min: 0,
      step: 50,
      normalizeOnChange: true,
      hint: "After the modeled monthly costs.",
      group: "Your target",
    },
    {
      key: "targetSavings",
      label: "Minimum savings rate",
      type: "percent",
      value: 10,
      min: 0,
      max: 100,
      step: 1,
      normalizeOnChange: true,
      hint: "Leftover as a share of take-home pay.",
      group: "Your target",
    },
    {
      key: "region",
      label: "Region",
      type: "select",
      value: "all",
      cast: "string",
      options: REGIONS.map((region) => ({ value: region.id, label: region.name })),
      group: "Narrow it down",
    },
    {
      key: "limit",
      label: "How many to show",
      type: "select",
      value: 10,
      cast: "string",
      options: [
        { value: 5, label: "Top 5" },
        { value: 10, label: "Top 10" },
        { value: 15, label: "Top 15" },
        { value: "all", label: "All that fit" },
      ],
      group: "Narrow it down",
    },
  ],

  compute(v) {
    const income = Math.max(0, v.income);
    const monthlyIncome = income / 12;
    const size = Number(v.householdSize) || 1;
    const targetLeftover = Math.max(0, v.targetLeftover);
    const targetSavings = Math.max(0, Math.min(100, v.targetSavings));
    const limit = v.limit === "all" ? Infinity : Math.max(1, Number(v.limit) || 10);
    const region = v.region || "all";

    const candidates = CITY_ROWS.filter(
      (city) => region === "all" || city.region === region
    ).map((city) => {
      const cost = monthlyBreakdown(city, size).total;
      const leftover = monthlyIncome - cost;
      const savings = monthlyIncome > 0 ? (leftover / monthlyIncome) * 100 : 0;
      return { city, cost, leftover, savings };
    });

    const ranked = [...candidates].sort((a, b) => b.leftover - a.leftover);
    const eligible = ranked.filter(
      (row) => row.leftover >= targetLeftover && row.savings >= targetSavings
    );
    const shown = eligible.slice(0, limit);
    const closest = [...candidates]
      .sort(
        (a, b) =>
          distance(a, targetLeftover, targetSavings) -
            distance(b, targetLeftover, targetSavings) || b.leftover - a.leftover
      )
      .slice(0, Math.min(5, candidates.length));
    const best = eligible[0] || closest[0] || null;
    const fits = eligible.length;
    const anything = fits > 0;
    const comparison =
      eligible.length >= 2
        ? eligible.slice(0, 2)
        : anything
          ? [eligible[0], ...ranked.filter((row) => row !== eligible[0]).slice(0, 1)]
          : closest.slice(0, 2);
    const compareParams = new URLSearchParams({
      income: String(Math.round(income)),
      householdSize: String(size),
    });
    if (comparison.length >= 2) {
      compareParams.set("currentCity", comparison[0].city.id);
      compareParams.set("newCity", comparison[1].city.id);
    }
    const compareHref = `#/cost-of-living?${compareParams.toString()}`;

    const chartRows = (anything ? shown : closest).slice(0, 10);
    const chartLabels = chartRows.map((row) => shortName(row.city.name));

    return {
      hero: {
        label: anything
          ? `${fits} of ${candidates.length} cities fit`
          : "No cities fit yet",
        value: anything ? String(fits) : "0",
        note: !best
          ? "Enter a take-home income to see where it goes furthest."
          : anything
            ? `The best fit is ${best.city.name}, with ${money(best.leftover)} left over each month.`
            : shortfallText(best, targetLeftover, targetSavings),
      },
      kpis: [
        {
          label: anything ? "Best fit" : "Closest",
          value: best ? best.city.name : "—",
          note: best
            ? anything
              ? `${money(best.leftover)}/mo left over`
              : `${money(best.leftover)}/mo · ${pct(best.savings, 1)} saved`
            : "No cities in this region",
        },
        {
          label: "Monthly cost there",
          value: best ? money(best.cost) : "—",
          note: best ? `Index ${best.city.overall}` : "",
        },
        {
          label: "Savings rate there",
          value: best ? pct(best.savings, 1) : "—",
          note: best ? "Leftover ÷ take-home" : "",
        },
        {
          label: "Your take-home",
          value: money(income),
          note: `${money(monthlyIncome)} a month`,
        },
      ],
      rows: [
        { label: "Annual take-home pay", value: money(income) },
        { label: "Monthly take-home pay", value: money(monthlyIncome) },
        { label: "Household size", value: String(size) },
        { label: "Target left over", value: `${money(targetLeftover)}/mo` },
        { label: "Target savings rate", value: pct(targetSavings, 1) },
        { label: "Cities considered", value: String(candidates.length) },
        { label: "Cities that fit", value: String(fits) },
        ...(best
          ? [
              { label: anything ? "Best fit" : "Closest fit", value: best.city.name },
              { label: "Left over there", value: money(best.leftover) },
              { label: "Savings rate there", value: pct(best.savings, 1) },
              { label: "Monthly cost there", value: money(best.cost) },
            ]
          : []),
      ],
      breakdownTitle: "The shortlist",
      warnings: [
        ...(income <= 0
          ? ["Enter take-home pay above $0 to rank cities."]
          : []),
        ...(income > 0 && !anything
          ? [
              `No city in ${region === "all" ? "the list" : "this region"} meets both targets. The table shows the closest cities and both gaps. Lower the leftover target, lower the savings rate, or choose a different region.`,
            ]
          : []),
        ...(candidates.length === 0
          ? ["No cities are available in this region yet. Choose another region."]
          : []),
      ],
      charts: chartRows.length
        ? [
            {
              type: "bar",
              title: "Monthly leftover by city",
              subtitle: anything
                ? "Cities that meet both targets, ranked by what is left after modeled costs."
                : "Closest cities, even though they miss the target.",
              labels: chartLabels,
              fmt: "money",
              series: [{ name: "Left over", values: chartRows.map((row) => row.leftover) }],
            },
          ]
        : [],
      table: {
        title: anything ? "Cities that fit your targets" : "Closest cities",
        columns: anything
          ? ["City", "Monthly cost", "Left over", "Savings rate", "Cost index"]
          : ["City", "Monthly cost", "Left over", "Savings rate", "Leftover gap", "Savings gap"],
        rows: (anything ? shown : closest).map((row) => {
          if (anything) {
            return [
              row.city.name,
              money(row.cost),
              money(row.leftover),
              pct(row.savings, 1),
              String(row.city.overall),
            ];
          }
          const gap = gaps(row, targetLeftover, targetSavings);
          return [
            row.city.name,
            money(row.cost),
            money(row.leftover),
            pct(row.savings, 1),
            money(gap.leftover),
            `${gap.savings.toFixed(1)} pts`,
          ];
        }),
      },
      links: [
        {
          label:
            comparison.length >= 2
              ? `Compare ${comparison[0].city.name} and ${comparison[1].city.name}`
              : "Compare two cities",
          description:
            comparison.length >= 2
              ? "Open the two-city comparison with this income, household size and both cities prefilled."
              : "Open the city comparison with this income and household size prefilled.",
          href: compareHref,
        },
      ],
      notes: [
        `The ranking uses ${CITY_ROWS.length} metro cost indices from the city comparison calculator, not a live listing service. Indices are approximate 2025–26 planning figures and can be wrong for a specific neighborhood.`,
        "The modeled basket starts from a single adult renting a modest apartment, with category-specific household-size factors. It is a starting point, not a family budget.",
        "Income is take-home pay. The model does not subtract income taxes, so enter the amount that actually reaches your bank account.",
        "The savings rate is leftover divided by take-home pay. A negative leftover means the modeled costs exceed income.",
        "The model does not include childcare, a car payment, student loans, debt, lifestyle preferences, weather, schools, safety, commute time or job availability. Use the two-city comparison to enter your own budget and moving costs.",
        "The city list is US-only and the ranking is not a recommendation. Visit the places, check actual rents and talk to people who live there before committing.",
      ],
    };
  },
};
