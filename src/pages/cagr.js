import { money, pct, signedMoney } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function positive(value) {
  return Math.max(0, toNumber(value));
}

export default {
  id: "cagr",
  navTitle: "CAGR & returns",
  title: "CAGR, ROI & Fee Impact Calculator",
  category: "investing",
  icon: "chart",
  blurb: "Turn a beginning and ending value into a real annual return.",
  lede: "A total return tells you how much an investment gained; CAGR tells you how fast it grew per year. Enter what you put in, what it is worth now and how long you held it to see the annualized return, the real return after inflation, and what an annual fee quietly costs.",

  fields: [
    {
      key: "start",
      label: "Starting value",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      hint: "What you invested at the beginning.",
      group: "The investment",
      slider: { min: 0, max: 100000, step: 500 },
    },
    {
      key: "end",
      label: "Ending value",
      type: "money",
      value: 25000,
      min: 0,
      step: 500,
      hint: "What it is worth now, before any withdrawal.",
      group: "The investment",
      slider: { min: 0, max: 250000, step: 500 },
    },
    {
      key: "years",
      label: "Years held",
      type: "number",
      value: 10,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "The investment",
      slider: { min: 1, max: 40, step: 1 },
    },
    {
      key: "fee",
      label: "Annual fee",
      type: "percent",
      value: 0.5,
      min: 0,
      max: 5,
      step: 0.05,
      hint: "Expense ratio or advisory fee, charged on the balance each year.",
      group: "Assumptions",
      slider: { min: 0, max: 3, step: 0.05 },
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Used to convert the nominal return into a real return.",
      group: "Assumptions",
    },
  ],

  compute(v) {
    const start = positive(v.start);
    const end = positive(v.end);
    const years = Math.max(1, Math.min(60, Math.round(toNumber(v.years) || 1)));
    const fee = Math.max(0, Math.min(5, toNumber(v.fee)));
    const inflation = Math.max(0, Math.min(15, toNumber(v.inflation)));

    const defined = start > 0;
    const roi = defined ? (end / start - 1) * 100 : null;
    const cagr = defined ? (Math.pow(end / start, 1 / years) - 1) * 100 : null;
    const realCagr =
      cagr === null ? null : ((1 + cagr / 100) / (1 + inflation / 100) - 1) * 100;
    const gain = end - start;

    const feeFactor = 1 - fee / 100;
    const grossFactor = cagr === null || feeFactor <= 0 ? null : (1 + cagr / 100) / feeFactor;
    const grossCagr = grossFactor === null ? null : (grossFactor - 1) * 100;
    const noFeeEnd = grossFactor === null ? null : start * Math.pow(grossFactor, years);
    const feeDrag = noFeeEnd === null ? null : Math.max(0, noFeeEnd - end);

    const doubling = cagr !== null && cagr > 0 ? Math.log(2) / Math.log(1 + cagr / 100) : Infinity;
    const doubleRate = (Math.pow(2, 1 / years) - 1) * 100;

    const labels = ["Now"];
    const netPath = [start];
    const grossPath = [start];
    for (let year = 1; year <= years; year += 1) {
      labels.push(`Yr ${year}`);
      netPath.push(cagr === null ? start : start * Math.pow(1 + cagr / 100, year));
      grossPath.push(grossFactor === null ? start : start * Math.pow(grossFactor, year));
    }

    const warnings = [];
    if (!defined) {
      warnings.push("Enter a starting value above $0. CAGR and ROI are undefined when the starting value is zero.");
    }
    if (defined && end === 0) {
      warnings.push("An ending value of $0 is a total loss. The annualized return is −100%, not an ongoing rate.");
    }
    if (defined && cagr !== null && cagr < 0) {
      warnings.push(
        "The investment lost money over this period. A negative CAGR is a historical result, not a forecast of the future."
      );
    }
    if (fee > 0 && feeDrag !== null) {
      warnings.push(
        `The ${pct(fee, 2)} annual fee is estimated to cost ${money(feeDrag)} over ${years} years. The drag compounds, so it grows faster than the fee rate suggests.`
      );
    }

    const heroValue = cagr === null ? "—" : pct(cagr, 2);
    const heroNote =
      cagr === null
        ? "Add a starting value to calculate an annualized return."
        : `${money(start)} became ${money(end)}, a ${pct(roi, 1)} total return over ${years} ${years === 1 ? "year" : "years"}.`;

    return {
      hero: {
        label: `CAGR over ${years} ${years === 1 ? "year" : "years"}`,
        value: heroValue,
        note: heroNote,
      },
      kpis: [
        { label: "Total ROI", value: roi === null ? "—" : pct(roi, 1), note: "End versus start, not annualized" },
        {
          label: "Real CAGR",
          value: realCagr === null ? "—" : pct(realCagr, 2),
          note: `After ${pct(inflation, 1)} inflation`,
        },
        {
          label: "Fee drag",
          value: feeDrag === null ? "—" : money(feeDrag),
          note: `${pct(fee, 2)} a year over ${years} years`,
        },
        {
          label: "Years to double",
          value: Number.isFinite(doubling) ? `${doubling.toFixed(1)} yrs` : "—",
          note: "At this CAGR",
        },
      ],
      rows: [
        { label: "Starting value", value: money(start) },
        { label: "Ending value", value: money(end) },
        { label: "Total gain", value: signedMoney(gain), tone: gain >= 0 ? "positive" : "" },
        { label: "Total ROI", value: roi === null ? "—" : pct(roi, 2) },
        { label: "CAGR", value: cagr === null ? "—" : pct(cagr, 2), total: true },
        { label: "Real CAGR after inflation", value: realCagr === null ? "—" : pct(realCagr, 2) },
        { label: "Annual return to double in this time", value: pct(doubleRate, 2) },
        { label: "Years to double at this CAGR", value: Number.isFinite(doubling) ? `${doubling.toFixed(1)} years` : "—" },
        { label: "Ending value with no fee", value: noFeeEnd === null ? "—" : money(noFeeEnd) },
        { label: "Gross return before the fee", value: grossCagr === null ? "—" : pct(grossCagr, 2) },
        { label: "Estimated fee drag", value: feeDrag === null ? "—" : money(feeDrag) },
      ],
      breakdownTitle: "Return, annualized",
      warnings,
      charts:
        cagr === null
          ? []
          : [
              {
                type: "line",
                title: "Growth at the annualized rate",
                subtitle: "A smooth CAGR path from the starting value to the ending value.",
                labels,
                fmt: "money",
                series: [{ name: "Value at CAGR", values: netPath, fill: true }],
              },
              {
                type: "bar",
                title: "What the fee costs",
                subtitle: "Ending value with the fee you entered versus the same gross return without it.",
                labels: ["Ending value"],
                fmt: "money",
                series: [
                  { name: "With the fee", values: [end] },
                  { name: "Without the fee", values: [noFeeEnd], color: "var(--chart-2)" },
                ],
              },
            ],
      table:
        cagr === null
          ? null
          : {
              title: "Value by year",
              columns: ["Year", "With the fee", "Without the fee", "Fee drag"],
              rows: Array.from({ length: years }, (_, index) => {
                const year = index + 1;
                const net = start * Math.pow(1 + cagr / 100, year);
                const gross = grossFactor === null ? start : start * Math.pow(grossFactor, year);
                return [`Year ${year}`, money(net), money(gross), money(Math.max(0, gross - net))];
              }),
            },
      notes: [
        "CAGR is the constant annual rate that turns the starting value into the ending value. It ignores the path in between: a smooth 9.6% a year and a boom-bust ride can have the same CAGR.",
        "The ending value is treated as net of whatever fees were actually charged. The fee comparison asks a separate question: what would the same net return have produced if the annual fee had not been deducted?",
        "The fee is modeled as a percentage of the balance removed once a year. A fund expense ratio is deducted inside the fund and compounds the same way, though the timing within the year differs slightly.",
        "The real CAGR divides the nominal growth factor by the inflation factor. It answers what the investment gained in purchasing power, not in dollars.",
        "CAGR assumes no contributions or withdrawals during the period. If you added money along the way, use a money-weighted return instead; this page will overstate or understate your personal result.",
        "Taxes are not deducted. A taxable account can lose a meaningful share of the return to capital-gains tax, especially with short holding periods.",
        "The years-to-double figure uses the exact logarithm, not the Rule of 72. The two agree closely at moderate rates and diverge at high ones.",
      ],
      links: [
        {
          label: "Project a balance with contributions",
          description: "The compound growth page handles monthly deposits and shows the path in today's dollars.",
          href: "#/investing",
        },
        {
          label: "Compare a fixed-rate CD",
          description: "A CD quotes a known APY, which is a useful sanity check on a historical return.",
          href: "#/cd",
        },
        {
          label: "Check purchasing power",
          description: "See what inflation does to a dollar over the same period.",
          href: "#/inflation",
        },
      ],
    };
  },
};
