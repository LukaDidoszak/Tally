import {
  LATEST_INCOME_DATASET,
  datasetBadge,
  monthLabel,
} from "../data/index.js";
import {
  PERCENTILE_KEYS,
  ageBandFor,
  ordinal,
  percentileFor,
  topPercent,
} from "../data/percentiles/scf.js";
import { clampAge, money, signedMoney } from "../lib/format.js";

const dataset = LATEST_INCOME_DATASET;
const DEFAULT_AGE = 40;
const DEFAULT_BAND = ageBandFor(DEFAULT_AGE, dataset);
const DEFAULT_INCOME = DEFAULT_BAND?.median ?? dataset.data.overall.median;

/** Build the page output from one explicit dataset, so a refresh cannot mix vintages. */
export function computeComparison(v, source = dataset) {
  const age = clampAge(v.age);
  const income = Number.isFinite(Number(v.income)) ? Number(v.income) : 0;
  const band = ageBandFor(age, source);
  if (!band) {
    return {
      hero: {
        label: `Age ${age}`,
        value: "Not available",
        note: "This dataset does not cover that age.",
      },
      kpis: [],
      rows: [],
      breakdownTitle: "Your comparison",
      warnings: [
        "The selected dataset does not cover this age. Try an age within its published bands.",
      ],
      charts: [],
      table: null,
      links: [],
      notes: [`Data: ${datasetBadge(source)}.`],
    };
  }
  const rank = percentileFor(income, band);
  const top = topPercent(rank);
  const median = band.median;
  const difference = income - median;
  const relation =
    difference === 0
      ? "exactly at the median"
      : `${money(Math.abs(difference))} ${difference > 0 ? "above" : "below"} the median`;
  const surveyFamilies = source.data.surveyFamilies ?? source.data.families;
  const nextSurveyYear = source.meta.nextSurveyYear ?? source.meta.year + 3;

  const bandNote =
    rank.capped === "below"
      ? ` That is below the 10th-percentile anchor of ${money(band.percentiles.p10)}.`
      : rank.capped === "above"
        ? ` That is above the 99th-percentile anchor of ${money(band.percentiles.p99)}.`
        : "";

  const warnings = [];
  if (rank.capped === "below") {
    warnings.push(
      "Your income is below the 10th-percentile anchor for this age band. The bottom decile is wide; treat this as a range, not a precise score."
    );
  }
  if (rank.capped === "above") {
    warnings.push(
      "Your income is above the 99th-percentile anchor for this age band. The top tail is very wide; treat this as top 1%, not a precise rank."
    );
  }
  if (income < 0) {
    warnings.push(
      "Negative income means business or investment losses exceeded other income. It is rare in the SCF; the percentile still compares you with other families."
    );
  }

  const chartAnchors = PERCENTILE_KEYS.map((percentile) => ({
    percentile,
    value: band.percentiles[`p${percentile}`],
  }));
  const referenceOutOfRange = income < 0 || income > band.percentiles.p99;
  const chartReferenceNote = referenceOutOfRange
    ? "Your income is outside the charted range; the table has the exact anchors."
    : "The dashed line is your annual income.";

  const tableRows = [
    ...source.data.ageBands.map((entry) => [
      entry.label,
      money(entry.percentiles.p25),
      money(entry.median),
      money(entry.percentiles.p75),
      money(entry.percentiles.p90),
    ]),
    [
      source.data.overall.label,
      money(source.data.overall.percentiles.p25),
      money(source.data.overall.median),
      money(source.data.overall.percentiles.p75),
      money(source.data.overall.percentiles.p90),
    ],
  ];

  return {
    hero: {
      label: `Age ${age} · ${band.label}`,
      value: rank.label,
      note: `The median for this age band is ${money(median)}; you are ${relation}.${bandNote}`,
    },
    kpis: [
      {
        label: "Age band",
        value: band.label,
        note: `${band.families.toLocaleString("en-US")} families`,
      },
      {
        label: "Median income",
        value: money(median),
        note: source.meta.basis,
      },
      {
        label: "Difference",
        value: signedMoney(difference),
        note: "vs. same-age median",
      },
      {
        label: "Top share",
        value: `Top ${top}%`,
        note: "of families this age",
      },
    ],
    rows: [
      { label: "Your annual income", value: money(income) },
      { label: "Your age", value: `${age}` },
      { label: "Age band", value: band.label },
      { label: "Estimated percentile", value: rank.label },
      { label: "Top share", value: `Top ${top}%` },
      { label: "Median for this band", value: money(median) },
      { label: "Difference from median", value: signedMoney(difference) },
      { label: "25th percentile", value: money(band.percentiles.p25) },
      { label: "75th percentile", value: money(band.percentiles.p75) },
      { label: "90th percentile", value: money(band.percentiles.p90) },
      { label: "Data vintage", value: `${source.meta.year} SCF` },
      { label: "Dollar basis", value: source.meta.basis },
      { label: "Next release expected", value: monthLabel(source.meta.nextExpected) },
    ],
    breakdownTitle: "Your comparison",
    warnings,
    charts: [
      {
        type: "bar",
        title: "Income at each percentile",
        subtitle: `Families headed by someone ${band.label.toLowerCase()}, ${source.meta.year} SCF. ${chartReferenceNote}`,
        labels: chartAnchors.map((anchor) => ordinal(anchor.percentile)),
        allLabels: true,
        referenceOnTop: true,
        fmt: "money",
        reference: { value: income, label: "You" },
        series: [
          {
            name: "Income",
            values: chartAnchors.map((anchor) => anchor.value),
          },
        ],
      },
    ],
    table: {
      title: `Income by age band, ${source.meta.year}`,
      columns: ["Age band", "25th percentile", "Median", "75th percentile", "90th percentile"],
      rows: tableRows,
    },
    links: [
      {
        label: "Compare your net worth percentile",
        description: "See where assets minus debts put you among families your age.",
        href: "#/net-worth-percentile",
      },
      {
        label: "Open the monthly budget calculator",
        description: "Use your take-home pay to build a monthly spending plan.",
        href: "#/budget",
      },
    ],
    notes: [
      `Data: ${datasetBadge(source)}.`,
      `Source: <a href="${source.meta.sourceUrl}" target="_blank" rel="noopener">Federal Reserve ${source.meta.year} Survey of Consumer Finances</a>; <a href="${source.meta.reportUrl}" target="_blank" rel="noopener">release report</a>; <a href="${source.meta.extractUrl}" target="_blank" rel="noopener">summary extract</a>.`,
      `Income is before-tax family income for the full calendar year before the survey. It includes wages, business and farm income, interest and dividends, capital gains, Social Security and retirement income, and transfers. It is a family-level measure, not an individual one.`,
      `Income can be volatile, especially at the top: capital gains and business income move with markets. A single year is not a permanent rank.`,
      `Age is the age of the family's reference person. The bands follow the Fed's published groups: under 35, 35–44, 45–54, 55–64, 65–74 and 75 or older.`,
      `The ${source.meta.year} survey interviewed ${surveyFamilies.toLocaleString("en-US")} families; the public summary extract used here has ${source.data.families.toLocaleString("en-US")} families with usable income and age data. Each family appears ${source.data.implicates} times because of multiple imputation; the WGT variable is applied across all rows.`,
      `Medians and means are the Fed's published Table 1 values. The 10th, 25th, 75th, 90th, 95th and 99th percentile anchors are weighted estimates from the public summary extract, aligned to the published median at the 50th percentile. Small differences from the Fed's rounded table are expected.`,
      `Method: ${source.meta.method}`,
      `Percentiles are interpolated linearly between anchors. They are not a forecast, a score or a financial recommendation. Sampling error is larger near the tails, and the SCF's complex design means a simple confidence interval would understate uncertainty. The chart uses a linear scale, so the top 1% bar compresses the lower bars; the table has the exact anchors.`,
      `All dollar figures are in ${source.meta.basis}. The survey is triennial; the next survey is expected in ${nextSurveyYear}, with release expected in ${monthLabel(source.meta.nextExpected)}. A new release should arrive as a new data module, not a code rewrite.`,
      `The comparison ignores household size, cost of living, taxes, benefits, wealth and age within a band. A ${money(source.data.overall.median)} income means something different for a one-person household than for a family of four.`,
    ],
  };
}

export default {
  id: "income-percentile",
  navTitle: "Income percentile",
  title: "Income Percentile by Age",
  category: "planning",
  icon: "percent",
  blurb: "Where your family income sits among families your age.",
  lede: `A median tells you what the middle family earns. A percentile tells you where you sit. Enter your age and before-tax family income to compare with the Federal Reserve's ${dataset.meta.year} Survey of Consumer Finances, a detailed public picture of US family income.`,

  fields: [
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: DEFAULT_AGE,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "Use the age of the family's reference person if you are comparing a household.",
      group: "You",
      slider: { min: 18, max: 100, step: 1 },
    },
    {
      key: "income",
      label: "Your annual income",
      type: "money",
      value: DEFAULT_INCOME,
      min: -1000000,
      step: 1000,
      hint: "Before-tax family income for the year. Count everyone in the household; negative values are allowed when losses exceed other income.",
      group: "You",
    },
  ],

  compute(v) {
    return computeComparison(v, dataset);
  },
};
