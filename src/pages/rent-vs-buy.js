import { amortize } from "../lib/finance.js";
import { money, monthsLabel } from "../lib/format.js";

export default {
  id: "rent-vs-buy",
  navTitle: "Rent vs. buy",
  title: "Rent vs. Buy Calculator",
  category: "home",
  icon: "scale",
  blurb: "Compare the wealth you build renting against owning.",
  lede: "Buying builds equity but carries closing costs, maintenance and a mortgage. Renting can be cheaper — if the difference actually gets invested. This compares the two over time.",

  fields: [
    {
      key: "price",
      label: "Home price",
      type: "money",
      value: 450000,
      min: 0,
      step: 1000,
      group: "The home",
      slider: { min: 100000, max: 1500000, step: 5000 },
    },
    {
      key: "downPct",
      label: "Down payment",
      type: "percent",
      value: 20,
      min: 0,
      max: 100,
      step: 0.5,
      group: "The home",
      slider: { min: 0, max: 50, step: 1 },
    },
    {
      key: "appreciation",
      label: "Home appreciation",
      type: "percent",
      value: 3,
      min: -5,
      max: 12,
      step: 0.1,
      hint: "Annual change in home value.",
      group: "The home",
    },
    {
      key: "closingPct",
      label: "Closing costs",
      type: "percent",
      value: 3,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Paid up front when you buy.",
      group: "The home",
    },
    {
      key: "sellPct",
      label: "Selling costs",
      type: "percent",
      value: 6,
      min: 0,
      max: 12,
      step: 0.1,
      hint: "Agent fees and transfer costs when you sell.",
      group: "The home",
    },
    {
      key: "rate",
      label: "Mortgage rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 20,
      step: 0.05,
      group: "The loan",
      slider: { min: 0, max: 12, step: 0.05 },
    },
    {
      key: "term",
      label: "Loan term",
      type: "select",
      value: 30,
      options: [
        { value: 30, label: "30 years" },
        { value: 20, label: "20 years" },
        { value: 15, label: "15 years" },
      ],
      group: "The loan",
    },
    {
      key: "taxRate",
      label: "Property tax",
      type: "percent",
      value: 1.1,
      min: 0,
      max: 5,
      step: 0.05,
      hint: "Annual, on home value.",
      group: "Ownership costs",
    },
    {
      key: "insurance",
      label: "Home insurance",
      type: "money",
      value: 2200,
      min: 0,
      step: 100,
      hint: "Per year.",
      group: "Ownership costs",
    },
    {
      key: "maintenance",
      label: "Maintenance & repairs",
      type: "percent",
      value: 1,
      min: 0,
      max: 5,
      step: 0.1,
      hint: "Annual, on home value. The roof always knows.",
      group: "Ownership costs",
    },
    {
      key: "hoa",
      label: "HOA dues",
      type: "money",
      value: 0,
      min: 0,
      step: 10,
      hint: "Per month.",
      group: "Ownership costs",
    },
    {
      key: "costGrowth",
      label: "Cost inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Applied to insurance, maintenance and HOA.",
      group: "Ownership costs",
    },
    {
      key: "rent",
      label: "Monthly rent",
      type: "money",
      value: 2300,
      min: 0,
      step: 50,
      group: "Renting instead",
      slider: { min: 500, max: 8000, step: 50 },
    },
    {
      key: "rentGrowth",
      label: "Rent increase",
      type: "percent",
      value: 3,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Annual.",
      group: "Renting instead",
    },
    {
      key: "investReturn",
      label: "Return on invested cash",
      type: "percent",
      value: 7,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "What the renter earns on the down payment and any monthly savings.",
      group: "Renting instead",
    },
    {
      key: "years",
      label: "Years to compare",
      type: "select",
      value: 10,
      options: [
        { value: 5, label: "5 years" },
        { value: 7, label: "7 years" },
        { value: 10, label: "10 years" },
        { value: 15, label: "15 years" },
        { value: 20, label: "20 years" },
        { value: 30, label: "30 years" },
      ],
      group: "Timeframe",
    },
  ],

  compute(v) {
    const price = Math.max(0, v.price);
    const down = (price * Math.min(100, Math.max(0, v.downPct))) / 100;
    const loan = Math.max(0, price - down);
    const closing = (price * v.closingPct) / 100;
    const years = Math.max(1, v.years);

    const loanData = amortize({ principal: loan, annualRate: v.rate, years: v.term });

    let renter = down + closing;
    let homeValue = price;
    let totalBuyCost = 0;
    let totalRentCost = 0;
    let breakEvenYear = null;
    const rows = [];

    for (let year = 1; year <= years; year += 1) {
      const valueAtStart = homeValue;
      const monthsThisYear = Math.max(0, Math.min(12, loanData.months - (year - 1) * 12));
      const mortgagePaid = loanData.payment * monthsThisYear;

      const growthFactor = Math.pow(1 + v.costGrowth / 100, year - 1);
      const tax = (valueAtStart * v.taxRate) / 100;
      const insurance = v.insurance * growthFactor;
      const maintenance = (valueAtStart * v.maintenance) / 100;
      const hoa = v.hoa * 12 * growthFactor;
      const buyCost = mortgagePaid + tax + insurance + maintenance + hoa;

      const rentCost = v.rent * 12 * Math.pow(1 + v.rentGrowth / 100, year - 1);

      totalBuyCost += buyCost;
      totalRentCost += rentCost;

      // The renter invests what they did not spend on ownership.
      renter = renter * (1 + v.investReturn / 100) + (buyCost - rentCost);

      homeValue = valueAtStart * (1 + v.appreciation / 100);
      const paidMonths = Math.min(loanData.months, year * 12);
      const balance =
        paidMonths >= loanData.months
          ? 0
          : loanData.schedule[paidMonths - 1]?.balance ?? 0;

      const sellingCosts = (homeValue * v.sellPct) / 100;
      const proceeds = homeValue - sellingCosts - balance;

      rows.push({
        year,
        buyCost,
        rentCost,
        homeValue,
        balance,
        proceeds,
        renter,
      });

      if (breakEvenYear === null && proceeds >= renter) breakEvenYear = year;
    }

    const last = rows[rows.length - 1];
    const difference = last.proceeds - last.renter;
    const buyerAhead = difference >= 0;

    const kpis = [
      { label: "Monthly ownership", value: money(last.buyCost / 12), note: "Year 1 total" },
      { label: "Monthly rent", value: money(v.rent), note: "Year 1" },
      {
        label: "Break-even",
        value: breakEvenYear ? `Year ${breakEvenYear}` : "Not yet",
        note: breakEvenYear ? "Buying pulls ahead" : `Within ${years} years`,
      },
      {
        label: "Home equity",
        value: money(last.homeValue - last.balance),
        note: `Year ${years}`,
      },
    ];

    return {
      hero: {
        label: `${buyerAhead ? "Buying" : "Renting"} ahead after ${years} years`,
        value: money(Math.abs(difference)),
        note: breakEvenYear
          ? `Buying overtakes renting in year ${breakEvenYear} under these assumptions.`
          : `Renting stays ahead for the full ${years}-year window.`,
      },
      kpis,
      rows: [
        { label: "Down payment", value: money(down) },
        { label: "Closing costs", value: money(closing) },
        { label: "Total ownership cost", value: money(totalBuyCost) },
        { label: "Total rent paid", value: money(totalRentCost) },
        { label: "Home value at end", value: money(last.homeValue) },
        { label: "Mortgage balance at end", value: money(last.balance) },
        { label: "Net sale proceeds", value: money(last.proceeds) },
        {
          label: buyerAhead ? "Buyer advantage" : "Renter advantage",
          value: money(Math.abs(difference)),
          total: true,
          tone: "positive",
        },
      ],
      breakdownTitle: `After ${years} years`,
      charts: [
        {
          type: "line",
          title: "Net worth: buying vs. renting",
          subtitle: "Buying is home value minus selling costs and the mortgage. Renting is the invested down payment and savings.",
          labels: rows.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [
            { name: "Buyer", values: rows.map((row) => row.proceeds), fill: true },
            { name: "Renter", values: rows.map((row) => row.renter), color: "var(--chart-2)" },
          ],
        },
        {
          type: "bar",
          title: "Yearly cost of each path",
          subtitle: "Mortgage, tax, insurance, maintenance and HOA vs. rent.",
          labels: rows.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [
            { name: "Own", values: rows.map((row) => row.buyCost) },
            { name: "Rent", values: rows.map((row) => row.rentCost), color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Year-by-year comparison",
        columns: ["Year", "Own cost", "Rent cost", "Home value", "Mortgage", "Buyer net", "Renter net"],
        rows: rows.map((row) => [
          `Year ${row.year}`,
          money(row.buyCost),
          money(row.rentCost),
          money(row.homeValue),
          money(row.balance),
          money(row.proceeds),
          money(row.renter),
        ]),
      },
      notes: [
        "The renter is assumed to invest the down payment, closing costs, and any month where renting costs less than owning. If renting costs more, that difference is drawn from the portfolio.",
        "The comparison ignores the mortgage interest and property tax deductions, which favor buying for some households.",
        "Home appreciation and investment returns are smooth annual averages; real markets do not cooperate that neatly.",
        "Selling costs are deducted at the end, which matters a lot for short timeframes. Closing costs and moving costs are paid up front.",
        "A home is also a place to live. This compares money, not the value of a fixed rent payment or the freedom to renovate.",
      ],
    };
  },
};
