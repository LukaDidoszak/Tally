import cpi2026, { ANNUAL_CPI, PROVISIONAL_2026 } from "../data/cpi/cpi-u.js";
import { money, pct } from "../lib/format.js";

const YEARS = ANNUAL_CPI.map((entry) => entry.year);
const YEAR_OPTIONS = ANNUAL_CPI.map((entry) => ({
  value: entry.year,
  label: String(entry.year),
}));
const CPI_BY_YEAR = new Map(ANNUAL_CPI.map((entry) => [entry.year, entry.value]));
const FIRST_YEAR = YEARS[0];
const LAST_YEAR = YEARS[YEARS.length - 1];

function yearValue(year) {
  return CPI_BY_YEAR.get(Number(year)) ?? CPI_BY_YEAR.get(LAST_YEAR);
}

function inflationRate(year) {
  const index = YEARS.indexOf(year);
  if (index <= 0) return null;
  const prior = CPI_BY_YEAR.get(YEARS[index - 1]);
  const current = CPI_BY_YEAR.get(year);
  return ((current / prior) - 1) * 100;
}

export default {
  id: "cpi-explorer",
  navTitle: "CPI explorer",
  title: "Historical Inflation & CPI Explorer",
  category: "planning",
  icon: "inflation",
  blurb: "What a dollar bought in any two years since 1990.",
  lede: "The CPI is the country's inflation yardstick. Pick two years and an amount to see the equivalent cost, the loss of purchasing power and the average annual inflation between them, plus the full CPI history since 1990.",

  sources: [
    { label: "BLS CPI-U series CUUR0000SA0", url: cpi2026.meta.sourceUrl },
  ],

  fields: [
    {
      key: "amount",
      label: "Amount",
      type: "money",
      value: 100,
      min: 0,
      step: 10,
      hint: "A price, a salary or any dollar amount.",
      group: "The comparison",
      slider: { min: 0, max: 100000, step: 100 },
    },
    {
      key: "fromYear",
      label: "From year",
      type: "select",
      value: 2000,
      options: YEAR_OPTIONS,
      hint: "CPI-U annual average.",
      group: "The comparison",
    },
    {
      key: "toYear",
      label: "To year",
      type: "select",
      value: 2025,
      options: YEAR_OPTIONS,
      group: "The comparison",
    },
    {
      key: "mode",
      label: "Show me",
      type: "select",
      value: "equivalent",
      cast: "string",
      options: [
        { value: "equivalent", label: "Equivalent cost in the later year" },
        { value: "purchasing", label: "Purchasing power in the later year" },
      ],
      group: "The comparison",
    },
  ],

  compute(v) {
    const amount = Math.max(0, Number(v.amount) || 0);
    let fromYear = Math.round(Number(v.fromYear) || 2000);
    let toYear = Math.round(Number(v.toYear) || LAST_YEAR);
    fromYear = Math.min(LAST_YEAR, Math.max(FIRST_YEAR, fromYear));
    toYear = Math.min(LAST_YEAR, Math.max(FIRST_YEAR, toYear));

    const swapped = toYear < fromYear;
    if (swapped) [fromYear, toYear] = [toYear, fromYear];

    const fromCpi = yearValue(fromYear);
    const toCpi = yearValue(toYear);
    const ratio = fromCpi > 0 ? toCpi / fromCpi : 1;
    const years = toYear - fromYear;
    const equivalent = amount * ratio;
    const purchasing = ratio > 0 ? amount / ratio : amount;
    const totalInflation = (ratio - 1) * 100;
    const cagr = years > 0 && ratio > 0 ? (Math.pow(ratio, 1 / years) - 1) * 100 : 0;

    const labels = ANNUAL_CPI.map((entry) => String(entry.year));
    const cpiValues = ANNUAL_CPI.map((entry) => entry.value);
    const inflationLabels = [];
    const inflationValues = [];
    for (const entry of ANNUAL_CPI.slice(1)) {
      inflationLabels.push(String(entry.year));
      inflationValues.push(inflationRate(entry.year));
    }

    const checkpointYears = new Set([fromYear, toYear]);
    for (const year of YEARS) {
      if (year >= fromYear && year <= toYear && year % 5 === 0) checkpointYears.add(year);
    }
    const tableYears = [...checkpointYears].sort((a, b) => a - b);
    const tableRows = tableYears.map((year) => {
      const rate = inflationRate(year);
      const cumulative = ((yearValue(year) / fromCpi) - 1) * 100;
      return [
        String(year),
        yearValue(year).toFixed(3),
        rate === null ? "—" : pct(rate, 1),
        pct(cumulative, 1),
        money(amount * (yearValue(year) / fromCpi), 2),
      ];
    });

    const isEquivalent = v.mode === "equivalent";
    const heroValue = isEquivalent ? money(equivalent, 2) : money(purchasing, 2);

    const warnings = [];
    if (swapped) {
      warnings.push(
        `The years were entered in reverse, so the comparison runs from ${fromYear} to ${toYear}.`
      );
    }
    if (years === 0) {
      warnings.push("The same year is selected on both sides, so there is no inflation to measure.");
    }
    if (amount <= 0) {
      warnings.push("Enter an amount above $0 to compare what it buys across years.");
    }

    return {
      hero: {
        label: isEquivalent
          ? `${money(amount, 2)} in ${fromYear} costs this much in ${toYear}`
          : `${money(amount, 2)} in ${toYear} buys what this much bought in ${fromYear}`,
        value: heroValue,
        note:
          years > 0
            ? `CPI-U rose ${pct(totalInflation, 1)} over ${years} years, or ${pct(cagr, 1)} a year on average.`
            : "The two years have the same annual average CPI.",
      },
      kpis: [
        {
          label: "Total inflation",
          value: pct(totalInflation, 1),
          note: `${fromYear} to ${toYear}`,
        },
        {
          label: "Average annual rate",
          value: pct(cagr, 2),
          note: years > 0 ? `Compounded over ${years} years` : "No elapsed years",
        },
        {
          label: "Equivalent cost",
          value: money(equivalent, 2),
          note: `${money(amount, 2)} at the ${fromYear} price level`,
        },
        {
          label: "Purchasing power",
          value: money(purchasing, 2),
          note: `What ${money(amount, 2)} in ${toYear} buys in ${fromYear} dollars`,
        },
      ],
      rows: [
        { label: "Amount", value: money(amount, 2) },
        { label: `${fromYear} CPI-U`, value: fromCpi.toFixed(3) },
        { label: `${toYear} CPI-U`, value: toCpi.toFixed(3) },
        { label: "CPI ratio", value: ratio.toFixed(4) },
        { label: "Years between", value: String(years) },
        { label: "Total inflation", value: pct(totalInflation, 1) },
        { label: "Average annual inflation", value: pct(cagr, 2) },
        { label: `Equivalent cost in ${toYear}`, value: money(equivalent, 2), total: true },
        { label: `Purchasing power in ${fromYear}`, value: money(purchasing, 2) },
      ],
      breakdownTitle: "The comparison",
      warnings,
      charts: [
        {
          type: "line",
          title: "CPI-U, annual average",
          subtitle: "1982–84 = 100. The index level, not the annual inflation rate.",
          labels,
          fmt: "number",
          series: [{ name: "CPI-U", values: cpiValues, fill: true }],
        },
        {
          type: "bar",
          title: "Annual inflation rate",
          subtitle: "Year-over-year change in the annual average CPI-U.",
          labels: inflationLabels,
          fmt: "percent",
          series: [
            { name: "Inflation", values: inflationValues, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: `${fromYear}–${toYear} CPI checkpoints`,
        columns: ["Year", "CPI-U", "Annual inflation", "Cumulative since " + fromYear, `${money(amount, 2)} then`],
        rows: tableRows,
      },
      notes: [
        "CPI-U is the Consumer Price Index for All Urban Consumers, U.S. city average, series CUUR0000SA0, with 1982–84 = 100. It is not seasonally adjusted.",
        `Annual averages run through 2025. The 2026 figure is a January–October year-to-date average of ${PROVISIONAL_2026.average} and is not used as a completed annual value here; ${PROVISIONAL_2026.note}`,
        "Your personal inflation rate depends on what you buy, where you live and how your spending changes. Housing, food, healthcare and tuition do not move in lockstep with the national CPI.",
        "The comparison uses annual averages, so it ignores the month within a year. A price at a specific date can differ from the annual average.",
        "The CPI measures prices, not wages, taxes, investment returns or the cost of financing. A salary that keeps pace with CPI before tax may not keep pace after tax.",
        "October 2025 is unavailable in the underlying monthly BLS series because of the 2025 lapse in appropriations. The annual average for 2025 is published and is what this page uses.",
      ],
      links: [
        {
          label: "Project inflation forward",
          description: "See what a future cost or a fixed balance is worth at an assumed rate.",
          href: "#/inflation",
        },
        {
          label: "Check a raise against inflation",
          description: "Compare a salary increase with the change in prices.",
          href: "#/raise",
        },
        {
          label: "Set a savings goal",
          description: "Turn a future price into a monthly amount.",
          href: "#/savings-goal",
        },
      ],
    };
  },
};
