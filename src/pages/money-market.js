import { grow } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

export default {
  id: "money-market",
  navTitle: "Money market fund",
  title: "Money Market Fund Calculator",
  category: "investing",
  icon: "coins",
  blurb: "After-tax income, real yield and a municipal comparison.",
  lede: "Money market funds pay a floating yield set by short-term interest rates. This estimates after-tax income, the real return after inflation, and how a tax-free municipal fund compares.",

  fields: [
    {
      key: "balance",
      label: "Current balance",
      type: "money",
      value: 25000,
      min: 0,
      step: 1000,
      group: "Your cash",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "monthly",
      label: "Monthly addition",
      type: "money",
      value: 250,
      min: 0,
      step: 25,
      group: "Your cash",
    },
    {
      key: "years",
      label: "Years",
      type: "number",
      value: 5,
      min: 1,
      max: 30,
      step: 1,
      suffix: "yrs",
      group: "Your cash",
      slider: { min: 1, max: 20, step: 1 },
    },
    {
      key: "yieldPct",
      label: "7-day SEC yield",
      type: "percent",
      value: 4.2,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "Already net of the fund's expense ratio.",
      group: "Yield & taxes",
      slider: { min: 0, max: 8, step: 0.05 },
    },
    {
      key: "fedTax",
      label: "Federal tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 0.5,
      group: "Yield & taxes",
    },
    {
      key: "stateTax",
      label: "State tax rate",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Most money market fund interest is state-taxable too.",
      group: "Yield & taxes",
    },
    {
      key: "inflation",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      group: "Yield & taxes",
    },
    {
      key: "muniYield",
      label: "Municipal fund yield",
      type: "percent",
      value: 3,
      min: 0,
      max: 10,
      step: 0.05,
      hint: "Optional tax-free comparison.",
      group: "Municipal comparison",
    },
  ],

  compute(v) {
    const totalTaxRate = Math.min(90, Math.max(0, v.fedTax + v.stateTax));
    const afterTaxYield = v.yieldPct * (1 - totalTaxRate / 100);
    const muniYield = Math.max(0, v.muniYield);
    const years = Math.max(1, v.years);

    const taxable = grow({
      initial: v.balance,
      monthly: v.monthly,
      annualReturn: afterTaxYield,
      years,
    });
    const muni = grow({
      initial: v.balance,
      monthly: v.monthly,
      annualReturn: muniYield,
      years,
    });

    const grossIncome = (v.balance * v.yieldPct) / 100;
    const afterTaxIncome = (v.balance * afterTaxYield) / 100;
    const realYield = afterTaxYield - v.inflation;
    const taxableEquivalent = totalTaxRate < 100 ? muniYield / (1 - totalTaxRate / 100) : muniYield;

    const labels = taxable.series.map((point) => (point.year === 0 ? "Now" : `Yr ${point.year}`));

    return {
      hero: {
        label: `Balance after ${years} years`,
        value: money(taxable.balance),
        note: `At a ${pct(afterTaxYield, 2)} after-tax yield, after ${money(taxable.growth)} of reinvested income.`,
      },
      kpis: [
        { label: "After-tax yield", value: pct(afterTaxYield, 2), note: `${pct(totalTaxRate, 1)} tax drag` },
        { label: "Income on today's balance", value: money(afterTaxIncome), note: "Per year, after tax" },
        { label: "Real yield", value: pct(realYield, 2), note: "After tax and inflation" },
        {
          label: "Muni equivalent yield",
          value: pct(taxableEquivalent, 2),
          note: `A ${pct(muniYield, 2)} muni matches this taxable yield`,
        },
      ],
      rows: [
        { label: "Gross SEC yield", value: pct(v.yieldPct, 2) },
        { label: "Federal + state tax", value: pct(totalTaxRate, 1) },
        { label: "After-tax yield", value: pct(afterTaxYield, 2) },
        { label: "Inflation", value: pct(v.inflation, 2) },
        { label: "Real after-tax yield", value: pct(realYield, 2), tone: realYield >= 0 ? "positive" : "" },
        { label: "Pre-tax income on balance", value: money(grossIncome) },
        { label: "After-tax income on balance", value: money(afterTaxIncome), total: true },
        { label: "Municipal fund balance", value: money(muni.balance), note: `${years} years at ${pct(muniYield, 2)}` },
      ],
      breakdownTitle: "Yield and taxes",
      warnings:
        realYield < 0
          ? [
              `After tax and inflation, this fund is losing purchasing power at about ${pct(Math.abs(realYield), 2)} a year.`,
            ]
          : [],
      charts: [
        {
          type: "line",
          title: "Taxable vs. municipal fund",
          subtitle: "Both reinvest income monthly; the municipal line assumes tax-free interest.",
          labels,
          fmt: "money",
          series: [
            { name: "Taxable MMF", values: taxable.series.map((point) => point.balance), fill: true },
            {
              name: "Municipal fund",
              values: muni.series.map((point) => point.balance),
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "Year-by-year balance",
        columns: ["Year", "Taxable MMF", "Municipal fund", "After-tax income"],
        rows: taxable.series
          .filter((point) => point.year > 0)
          .map((point) => [
            `Year ${point.year}`,
            money(point.balance),
            money(muni.series.find((m) => m.year === point.year)?.balance ?? 0),
            money((point.balance * afterTaxYield) / 100),
          ]),
      },
      notes: [
        "The 7-day SEC yield is an annualized snapshot of the fund's recent income, net of expenses. It changes as short-term rates change; it is not a locked rate.",
        "Money market funds are not FDIC insured. They aim to keep a $1.00 share price but can, in rare cases, fall below it. Treasury-only funds carry different risk than prime funds.",
        "Tax math is simplified: federal and state rates are applied to all interest. Treasury interest is generally exempt from state tax, and municipal interest is generally exempt from federal tax (and sometimes state tax).",
        "Taxable-equivalent yield shows the taxable yield a municipal fund would need to match. It is most useful if you are comparing funds of similar credit quality and duration.",
        "Fund expense ratios are already reflected in the SEC yield. Do not subtract them again.",
      ],
    };
  },
};
