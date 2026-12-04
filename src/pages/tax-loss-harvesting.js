import { money, pct } from "../lib/format.js";

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married filing jointly" },
  { value: "hoh", label: "Head of household" },
  { value: "mfs", label: "Married filing separately" },
];

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function statusKey(value) {
  return STATUS_OPTIONS.some((option) => option.value === value) ? value : "single";
}

export function lossOffset({
  shortTermLoss = 0,
  longTermLoss = 0,
  shortTermGain = 0,
  longTermGain = 0,
  status = "single",
  shortTermRate = 24,
  longTermRate = 15,
  ordinaryRate = 24,
} = {}) {
  const stLoss = nonNegative(shortTermLoss);
  const ltLoss = nonNegative(longTermLoss);
  const stGain = nonNegative(shortTermGain);
  const ltGain = nonNegative(longTermGain);
  const stRate = Math.min(60, Math.max(0, toNumber(shortTermRate)));
  const ltRate = Math.min(60, Math.max(0, toNumber(longTermRate)));
  const ordRate = Math.min(60, Math.max(0, toNumber(ordinaryRate)));
  const cap = status === "mfs" ? 1500 : 3000;

  let stNet = stGain - stLoss;
  let ltNet = ltGain - ltLoss;
  // A loss first offsets a gain of the same character. The net figures above
  // already include that offset; record the amount and its tax rate here.
  const shortSameUsed = Math.min(stLoss, stGain);
  const longSameUsed = Math.min(ltLoss, ltGain);
  let shortLossUsed = shortSameUsed;
  let longLossUsed = longSameUsed;
  let gainOffsetSavings =
    shortSameUsed * (stRate / 100) + longSameUsed * (ltRate / 100);

  if (stNet < 0 && ltNet > 0) {
    const offset = Math.min(-stNet, ltNet);
    shortLossUsed += offset;
    stNet += offset;
    ltNet -= offset;
    gainOffsetSavings += offset * (ltRate / 100);
  }
  if (ltNet < 0 && stNet > 0) {
    const offset = Math.min(-ltNet, stNet);
    longLossUsed += offset;
    ltNet += offset;
    stNet -= offset;
    gainOffsetSavings += offset * (stRate / 100);
  }

  const remainingNet = stNet + ltNet;
  const remainingLoss = Math.max(0, -remainingNet);
  const ordinaryOffset = Math.min(remainingLoss, cap);
  const carryforward = Math.max(0, remainingLoss - ordinaryOffset);
  const netCapitalGain = Math.max(0, remainingNet);
  const taxSavings = gainOffsetSavings + ordinaryOffset * (ordRate / 100);
  const totalLoss = stLoss + ltLoss;
  const totalGain = stGain + ltGain;
  const totalGainsOffset = shortLossUsed + longLossUsed;

  return {
    stLoss,
    ltLoss,
    stGain,
    ltGain,
    shortSameUsed,
    longSameUsed,
    stRate,
    ltRate,
    ordRate,
    cap,
    stNet,
    ltNet,
    remainingNet,
    remainingLoss,
    netCapitalGain,
    shortLossUsed,
    longLossUsed,
    totalGainsOffset,
    ordinaryOffset,
    carryforward,
    gainOffsetSavings,
    taxSavings,
    totalLoss,
    totalGain,
    effectiveRate: totalLoss > 0 ? (taxSavings / totalLoss) * 100 : 0,
  };
}

export default {
  id: "tax-loss-harvesting",
  navTitle: "Tax-loss harvesting",
  title: "Tax-Loss Harvesting & Carryforward",
  category: "planning",
  icon: "percent",
  blurb: "What a capital loss offsets now — and what carries forward.",
  lede: "A realized capital loss first offsets capital gains, then up to $3,000 of ordinary income ($1,500 if married filing separately); the rest carries forward. Estimate the tax value, see the wash-sale catch, and do not mistake a deferred loss for free money.",

  sources: [
    {
      label: "IRS Topic 409: capital losses",
      url: "https://www.irs.gov/taxtopics/tc409",
    },
    {
      label: "IRS wash-sale rule",
      url: "https://www.irs.gov/publications/p550",
    },
  ],

  fields: [
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: STATUS_OPTIONS,
      hint: "The ordinary-income offset is $3,000, or $1,500 for married filing separately.",
      group: "Your situation",
    },
    {
      key: "shortTermLoss",
      label: "Short-term capital loss",
      type: "money",
      value: 8000,
      min: 0,
      step: 100,
      hint: "Assets held one year or less.",
      group: "Losses",
    },
    {
      key: "longTermLoss",
      label: "Long-term capital loss",
      type: "money",
      value: 0,
      min: 0,
      step: 100,
      hint: "Assets held more than one year.",
      group: "Losses",
    },
    {
      key: "shortTermGain",
      label: "Short-term capital gain",
      type: "money",
      value: 2000,
      min: 0,
      step: 100,
      hint: "Gains realized in the same tax year.",
      group: "Gains",
    },
    {
      key: "longTermGain",
      label: "Long-term capital gain",
      type: "money",
      value: 1000,
      min: 0,
      step: 100,
      group: "Gains",
    },
    {
      key: "ordinaryRate",
      label: "Ordinary income tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 60,
      step: 1,
      hint: "The rate saved by the $3,000 ordinary-income offset.",
      group: "Tax rates",
    },
    {
      key: "shortTermRate",
      label: "Short-term gain tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 60,
      step: 1,
      group: "Tax rates",
    },
    {
      key: "longTermRate",
      label: "Long-term gain tax rate",
      type: "percent",
      value: 15,
      min: 0,
      max: 60,
      step: 1,
      hint: "Your 0%, 15% or 20% federal rate, plus any state rate you want to include.",
      group: "Tax rates",
    },
  ],

  compute(v) {
    const status = statusKey(v.filingStatus);
    const result = lossOffset({
      shortTermLoss: v.shortTermLoss,
      longTermLoss: v.longTermLoss,
      shortTermGain: v.shortTermGain,
      longTermGain: v.longTermGain,
      status,
      shortTermRate: v.shortTermRate,
      longTermRate: v.longTermRate,
      ordinaryRate: v.ordinaryRate,
    });

    const warnings = [];
    if (result.totalLoss === 0) {
      warnings.push(
        "No capital losses are entered. Tax-loss harvesting only applies after a position is sold at a loss."
      );
    }
    if (result.totalLoss > 0 && result.totalGain === 0) {
      warnings.push(
        "With no capital gains, only the $3,000/$1,500 ordinary-income offset is currently usable; the rest carries forward."
      );
    }
    if (result.carryforward > 0) {
      warnings.push(
        `${money(result.carryforward)} of loss carries forward to a future tax year. It does not disappear, but its tax value is deferred and depends on future gains, income and rates.`
      );
    }
    if (result.totalLoss > 0) {
      warnings.push(
        "Wash-sale rule: if you buy a substantially identical security within 30 days before or after the sale, the loss is disallowed. The window also catches purchases in an IRA and some related accounts. This page does not track lots, dates or wash sales."
      );
    }
    if (result.taxSavings === 0 && result.totalLoss > 0) {
      warnings.push(
        "The estimate shows no immediate tax savings because the losses did not offset a gain or the ordinary-income allowance; check the carryforward and your full return."
      );
    }
    if (status === "mfs") {
      warnings.push(
        "Married filing separately uses the $1,500 ordinary-loss limit. Capital gains and losses generally cannot be netted across spouses' separate returns."
      );
    }

    const rows = [
      { label: "Short-term capital loss", value: money(result.stLoss) },
      { label: "Long-term capital loss", value: money(result.ltLoss) },
      { label: "Short-term capital gain", value: money(result.stGain) },
      { label: "Long-term capital gain", value: money(result.ltGain) },
      { label: "Short-term loss used against gains", value: money(result.shortLossUsed) },
      { label: "Long-term loss used against gains", value: money(result.longLossUsed) },
      { label: "Total capital gains offset", value: money(result.totalGainsOffset) },
      { label: "Ordinary-income offset", value: money(result.ordinaryOffset) },
      {
        label: "Capital loss carryforward",
        value: money(result.carryforward),
        total: true,
      },
      { label: "Tax savings from gain offsets", value: money(result.gainOffsetSavings) },
      {
        label: "Tax savings from ordinary offset",
        value: money(result.ordinaryOffset * (result.ordRate / 100)),
      },
      {
        label: "Estimated tax savings",
        value: money(result.taxSavings),
        total: true,
        tone: "positive",
      },
      { label: "Effective savings rate on losses", value: pct(result.effectiveRate, 1) },
    ];

    return {
      hero: {
        label: result.totalLoss > 0 ? "Estimated tax savings" : "No loss entered",
        value: money(result.taxSavings),
        note:
          result.totalLoss > 0
            ? `${money(result.ordinaryOffset)} offsets ordinary income and ${money(
                result.carryforward
              )} carries forward.`
            : "Add a realized loss to see what it can offset this year.",
      },
      kpis: [
        {
          label: "Losses realized",
          value: money(result.totalLoss),
          note: `${money(result.stLoss)} short-term + ${money(result.ltLoss)} long-term`,
        },
        {
          label: "Gains offset",
          value: money(result.totalGainsOffset),
          note: `Against ${money(result.totalGain)} of gains`,
        },
        {
          label: "Ordinary offset",
          value: money(result.ordinaryOffset),
          note: `${money(result.cap)} annual limit`,
        },
        {
          label: "Carryforward",
          value: money(result.carryforward),
          note: "Available in future years",
        },
      ],
      rows,
      breakdownTitle: "How the loss is used",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Losses, offsets and carryforward",
          subtitle:
            "The current-year benefit is the gain offset plus the ordinary-income offset; the remainder carries forward.",
          labels: ["Losses", "Gains offset", "Ordinary offset", "Carryforward"],
          fmt: "money",
          series: [
            {
              name: "Amount",
              values: [
                result.totalLoss,
                result.totalGainsOffset,
                result.ordinaryOffset,
                result.carryforward,
              ],
            },
          ],
        },
        {
          type: "stacked",
          title: "Where the tax savings comes from",
          subtitle: "Tax savings are estimated at the rate entered for each kind of offset.",
          labels: ["Estimated savings"],
          fmt: "money",
          series: [
            {
              name: "Gain offsets",
              values: [result.gainOffsetSavings],
            },
            {
              name: "Ordinary offset",
              values: [result.ordinaryOffset * (result.ordRate / 100)],
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "Loss offset detail",
        columns: ["Item", "Amount"],
        rows: [
          ["Short-term losses", money(result.stLoss)],
          ["Long-term losses", money(result.ltLoss)],
          ["Short-term gains", money(result.stGain)],
          ["Long-term gains", money(result.ltGain)],
          ["Short-term loss used against gains", money(result.shortLossUsed)],
          ["Long-term loss used against gains", money(result.longLossUsed)],
          ["Ordinary-income offset", money(result.ordinaryOffset)],
          ["Carryforward", money(result.carryforward)],
          ["Tax savings from gains", money(result.gainOffsetSavings)],
          ["Tax savings from ordinary offset", money(result.ordinaryOffset * (result.ordRate / 100))],
          ["Total estimated tax savings", money(result.taxSavings)],
        ],
      },
      notes: [
        "The order is simplified: current short-term and long-term losses first offset the opposite gain, then any remaining net loss offsets up to $3,000 of ordinary income ($1,500 married filing separately) and the rest carries forward. Real Schedule D netting and carryforward tracking can differ.",
        "Tax savings are estimated as the offset amount times the rate you enter. The actual value depends on your marginal rate, the character of the gain, state tax, the 3.8% net investment income tax and other income on the return.",
        "A capital loss is not a free subsidy: it reduces the cost basis of the replacement position or defers a gain. Frequent harvesting can add trading costs, tracking complexity and a larger future tax bill.",
        "Wash-sale rules disallow a loss when you acquire substantially identical securities within 30 days before or after the sale. The disallowed loss adjusts the basis of the replacement shares. IRA purchases and purchases by a spouse can also trigger the rule; this page does not perform wash-sale compliance.",
        "Only realized losses count. An unrealized decline in a taxable account is not a deduction until you sell, and losses in tax-advantaged accounts generally cannot be harvested.",
        "Do not harvest a loss you do not intend to realize, and do not let the tax tail wag the investment dog. This is a planning estimate, not tax or investment advice.",
      ],
      links: [
        {
          label: "Price the capital gain",
          description: "See how short-term and long-term gains are taxed before harvesting.",
          href: "#/capital-gains",
        },
        {
          label: "Check your federal bracket",
          description: "The ordinary-offset value depends on your marginal rate.",
          href: "#/federal-tax",
        },
        {
          label: "Compare a taxable account with retirement",
          description: "Put the after-tax cost of investing in context.",
          href: "#/roth-vs-traditional",
        },
      ],
    };
  },
};
