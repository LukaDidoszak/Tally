import {
  LATEST_NET_WORTH_DATASET,
  datasetBadge,
  monthLabel,
} from "../data/index.js";
import {
  PERCENTILE_KEYS,
  ageBandFor,
  ordinal,
  percentileFor,
  topPercent,
} from "../data/percentiles/net-worth.js";
import { clampAge, money, signedMoney } from "../lib/format.js";

const dataset = LATEST_NET_WORTH_DATASET;

/** Build the page output from one explicit dataset, so a refresh cannot mix vintages. */
export function computeComparison(v, source = dataset) {
  const age = clampAge(v.age);
  const netWorth = Number.isFinite(Number(v.netWorth)) ? Number(v.netWorth) : 0;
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
  const rank = percentileFor(netWorth, band);
  const top = topPercent(rank);
  const median = band.median;
  const difference = netWorth - median;
  const relation =
    difference >= 0
      ? `${money(Math.abs(difference))} above`
      : `${money(Math.abs(difference))} below`;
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
      "Your net worth is below the 10th-percentile anchor for this age band. The bottom decile is wide and includes negative net worth; treat this as a range, not a precise score."
    );
  }
  if (rank.capped === "above") {
    warnings.push(
      "Your net worth is above the 99th-percentile anchor for this age band. The top tail is very wide; treat this as top 1%, not a precise rank."
    );
  }
  if (netWorth < 0) {
    warnings.push(
      "Negative net worth means debts exceed assets. That is common for younger families and after a large purchase; the percentile still compares you with other families."
    );
  }

  const chartAnchors = PERCENTILE_KEYS.map((percentile) => ({
    percentile,
    value: band.percentiles[`p${percentile}`],
  }));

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
      note: `The median for this age band is ${money(median)}; you are ${relation} it.${bandNote}`,
    },
    kpis: [
      {
        label: "Age band",
        value: band.label,
        note: `${band.families.toLocaleString("en-US")} families`,
      },
      {
        label: "Median net worth",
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
      { label: "Your net worth", value: money(netWorth) },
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
        title: "Net worth at each percentile",
        subtitle: `Families headed by someone ${band.label.toLowerCase()}, ${source.meta.year} SCF. The dashed line is your net worth.`,
        labels: chartAnchors.map((anchor) => ordinal(anchor.percentile)),
        allLabels: true,
        referenceOnTop: true,
        fmt: "money",
        reference: { value: netWorth, label: "You" },
        series: [
          {
            name: "Net worth",
            values: chartAnchors.map((anchor) => anchor.value),
          },
        ],
      },
    ],
    table: {
      title: `Net worth by age band, ${source.meta.year}`,
      columns: ["Age band", "25th percentile", "Median", "75th percentile", "90th percentile"],
      rows: tableRows,
    },
    links: [
      {
        label: "Build your net worth from assets and debts",
        description: "Add up the accounts, property and loans behind this number.",
        href: "#/net-worth",
      },
      {
        label: "Project your savings forward",
        description: "See how steady contributions could change the balance over time.",
        href: "#/investing",
      },
    ],
    notes: [
      `Data: ${datasetBadge(source)}.`,
      `Source: <a href="${source.meta.sourceUrl}" target="_blank" rel="noopener">Federal Reserve ${source.meta.year} Survey of Consumer Finances</a>; <a href="${source.meta.reportUrl}" target="_blank" rel="noopener">release report</a>; <a href="${source.meta.extractUrl}" target="_blank" rel="noopener">summary extract</a>.`,
      `Net worth is assets minus liabilities. The SCF includes a family's home, vehicles, financial accounts, retirement accounts and debts; it is a family-level measure, not an individual one. Two adults in one family are one observation.`,
      `Age is the age of the family's reference person. The bands follow the Fed's published groups: under 35, 35–44, 45–54, 55–64, 65–74 and 75 or older.`,
      `The ${source.meta.year} survey interviewed ${surveyFamilies.toLocaleString("en-US")} families; the public summary extract used here has ${source.data.families.toLocaleString("en-US")} families with usable net worth and age data. Each family appears ${source.data.implicates} times because of multiple imputation; the WGT variable is applied across all rows.`,
      `Medians and means are the Fed's published Table 2 values. The 10th, 25th, 75th, 90th, 95th and 99th percentile anchors are weighted estimates from the public summary extract, aligned to the published median at the 50th percentile. Small differences from the Fed's rounded table are expected.`,
      `Method: ${source.meta.method}`,
      `Percentiles are interpolated linearly between anchors. They are not a forecast, a score or a financial recommendation. Sampling error is larger near the tails, and the SCF's complex design means a simple confidence interval would understate uncertainty. The chart uses a linear scale, so the top 1% bar compresses the lower bars; the table has the exact anchors.`,
      `All dollar figures are in ${source.meta.basis}. The survey is triennial; the next survey is expected in ${nextSurveyYear}, with release expected in ${source.meta.nextExpected}. A new release should arrive as a new data module, not a code rewrite.`,
      `The comparison ignores cost of living, home equity composition, taxes, dependents and age within a band. A ${money(300000)} net worth means something different at 34 than at 74, which is why the page compares within age groups.`,
    ],
  };
}

export default {
  id: "net-worth-percentile",
  navTitle: "Net worth percentile",
  title: "Net Worth Percentile by Age",
  category: "planning",
  icon: "percent",
  blurb: "Where your net worth sits among families your age.",
  lede: `A median tells you what the middle family has. A percentile tells you where you sit. Enter your age and net worth to compare with the Federal Reserve's ${dataset.meta.year} Survey of Consumer Finances, a detailed public picture of US household wealth.`,

  fields: [
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 40,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "Use the age of the family's reference person if you are comparing a household.",
      group: "You",
      slider: { min: 18, max: 100, step: 1 },
    },
    {
      key: "netWorth",
      label: "Your net worth",
      type: "money",
      value: 156000,
      min: -1000000,
      step: 1000,
      hint: "Assets minus debts. Negative values are allowed; many younger families have them.",
      group: "You",
    },
  ],

  compute(v) {
    return computeComparison(v, dataset);
  },
};
