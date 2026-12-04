import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function ratio(value, decimals = 1) {
  return Number.isFinite(value) ? num(value, decimals) : "—";
}

export default {
  id: "business-economics",
  navTitle: "Unit economics",
  title: "Unit Economics, Break-Even & LTV/CAC",
  category: "planning",
  icon: "briefcase",
  blurb: "Contribution margin, break-even volume, profit at your current sales and customer economics.",
  lede: "Unit economics answers a simple question: does each sale make money after the cost of delivering it? This page finds the contribution margin, the break-even volume, the profit at your current sales, and whether the cost of acquiring a customer pays back.",

  fields: [
    {
      key: "pricePerUnit",
      label: "Price per unit",
      type: "money",
      value: 49,
      min: 0,
      step: 1,
      group: "Unit economics",
      slider: { min: 1, max: 500, step: 1 },
    },
    {
      key: "variableCostPerUnit",
      label: "Variable cost per unit",
      type: "money",
      value: 18,
      min: 0,
      step: 1,
      hint: "Materials, packaging, payment fees and direct labor that rise with each sale.",
      group: "Unit economics",
      slider: { min: 0, max: 400, step: 1 },
    },
    {
      key: "unitsSoldMonthly",
      label: "Units sold per month",
      type: "number",
      value: 600,
      min: 0,
      max: 100000,
      step: 10,
      suffix: "units",
      group: "Unit economics",
      slider: { min: 0, max: 3000, step: 10 },
    },
    {
      key: "fixedCostsMonthly",
      label: "Fixed costs per month",
      type: "money",
      value: 12000,
      min: 0,
      step: 250,
      hint: "Rent, salaried staff, insurance, software and other costs that do not change with volume.",
      group: "Fixed costs & targets",
    },
    {
      key: "targetMonthlyProfit",
      label: "Target monthly profit",
      type: "money",
      value: 5000,
      min: 0,
      step: 250,
      group: "Fixed costs & targets",
    },
    {
      key: "startupCosts",
      label: "Startup or launch costs",
      type: "money",
      value: 25000,
      min: 0,
      step: 500,
      hint: "One-time costs to reach the current run rate: build-out, equipment, launch marketing, legal.",
      group: "Fixed costs & targets",
    },
    {
      key: "marketingSpendMonthly",
      label: "Marketing and sales spend per month",
      type: "money",
      value: 3000,
      min: 0,
      step: 100,
      group: "Customers",
    },
    {
      key: "newCustomersMonthly",
      label: "New customers per month",
      type: "number",
      value: 40,
      min: 0,
      max: 100000,
      step: 1,
      suffix: "customers",
      group: "Customers",
    },
    {
      key: "cac",
      label: "Customer acquisition cost (CAC)",
      type: "money",
      value: 75,
      min: 0,
      step: 5,
      hint: "All sales and marketing spend divided by the customers acquired. The page also shows the implied CAC from the two fields above.",
      group: "Customers",
    },
    {
      key: "churnPct",
      label: "Monthly customer churn",
      type: "percent",
      value: 5,
      min: 0,
      max: 100,
      step: 0.5,
      hint: "The share of customers who leave each month. A 5% monthly churn implies about 20 months of average life.",
      group: "Customers",
      slider: { min: 0, max: 20, step: 0.5 },
    },
    {
      key: "customerLifetimeMonths",
      label: "Assumed customer lifetime",
      type: "number",
      value: 18,
      min: 1,
      max: 120,
      step: 1,
      suffix: "months",
      hint: "Used for lifetime value. Keep it consistent with churn or explain why it differs.",
      group: "Customers",
    },
  ],

  compute(v) {
    const price = nonNegative(v.pricePerUnit);
    const variable = nonNegative(v.variableCostPerUnit);
    const units = nonNegative(v.unitsSoldMonthly);
    const fixed = nonNegative(v.fixedCostsMonthly);
    const target = nonNegative(v.targetMonthlyProfit);
    const startup = nonNegative(v.startupCosts);
    const marketing = nonNegative(v.marketingSpendMonthly);
    const newCustomers = nonNegative(v.newCustomersMonthly);
    const cac = nonNegative(v.cac);
    const churn = Math.min(100, Math.max(0, toNumber(v.churnPct)));
    const lifetime = Math.max(1, Math.round(nonNegative(v.customerLifetimeMonths)));

    const contribution = price - variable;
    const marginPct = price > 0 ? (contribution / price) * 100 : 0;
    const breakEvenUnits = contribution > 0 ? fixed / contribution : Infinity;
    const breakEvenUnitsWhole = Number.isFinite(breakEvenUnits)
      ? Math.ceil(breakEvenUnits)
      : Infinity;
    const breakEvenRevenue = Number.isFinite(breakEvenUnits) ? breakEvenUnits * price : Infinity;
    const targetUnits =
      contribution > 0 ? (fixed + target) / contribution : Infinity;
    const targetUnitsWhole = Number.isFinite(targetUnits) ? Math.ceil(targetUnits) : Infinity;
    const profit = units * contribution - fixed;
    const revenue = units * price;
    const annualProfit = profit * 12;
    const marginOfSafety =
      units > 0 && Number.isFinite(breakEvenUnits)
        ? ((units - breakEvenUnits) / units) * 100
        : 0;

    const ltv = contribution * lifetime;
    const ltvCac = cac > 0 ? ltv / cac : 0;
    const paybackMonths = contribution > 0 ? cac / contribution : Infinity;
    const impliedLifetime = churn > 0 ? 100 / churn : Infinity;
    const impliedCac = newCustomers > 0 ? marketing / newCustomers : 0;
    const startupPaybackMonths = profit > 0 ? startup / profit : Infinity;

    const warnings = [];
    if (contribution <= 0) {
      warnings.push(
        "The price does not cover the variable cost of a unit. The business loses more money with every sale, so it can never break even by selling more. Raise the price or cut the variable cost first."
      );
    }
    if (contribution > 0 && units < breakEvenUnits) {
      warnings.push(
        `At ${num(units)} units a month, the business is below the ${num(
          breakEvenUnitsWhole,
          0
        )}-unit break-even point and loses ${money(Math.abs(profit))} a month.`
      );
    }
    if (ltvCac > 0 && ltvCac < 3) {
      warnings.push(
        `Lifetime value is ${ratio(ltvCac)}× CAC. A common rule of thumb is at least 3×; below that, acquisition can consume the margin before the customer pays back.`
      );
    }
    if (Number.isFinite(paybackMonths) && paybackMonths > 12) {
      warnings.push(
        `CAC takes ${num(paybackMonths, 1)} months to pay back from contribution margin. Cash gets tied up in acquisition for a long time; check that the balance sheet can fund it.`
      );
    }
    if (churn > 5) {
      warnings.push(
        `Monthly churn of ${pct(churn, 1)} implies an average customer life of about ${num(
          impliedLifetime,
          1
        )} months. High churn makes paid acquisition harder to justify.`
      );
    }
    if (Number.isFinite(startupPaybackMonths) && startupPaybackMonths > 24) {
      warnings.push(
        `Startup costs take about ${num(startupPaybackMonths, 1)} months to recover at the current profit. Revisit the launch budget or the volume assumption.`
      );
    }
    if (profit <= 0) {
      warnings.push(
        "The business is not profitable at the current volume. The volume table shows how many units are needed at this price and cost structure."
      );
    }
    if (marginOfSafety >= 0 && marginOfSafety < 20 && contribution > 0) {
      warnings.push(
        `The margin of safety is ${pct(marginOfSafety, 1)}. A modest drop in volume would push the business below break-even.`
      );
    }
    if (impliedCac > 0 && cac > 0 && Math.abs(impliedCac - cac) / cac > 0.2) {
      warnings.push(
        `The implied CAC from marketing spend and new customers is ${money(
          impliedCac
        )}, versus the ${money(cac)} CAC you entered. Use one consistent definition; the page uses the CAC field for LTV/CAC and payback.`
      );
    }

    const volumeMultipliers = [0.5, 0.75, 1, 1.25, 1.5];
    const volumeRows = volumeMultipliers.map((multiplier) => {
      const volume = Math.round(units * multiplier);
      const rowProfit = volume * contribution - fixed;
      return [
        `${num(multiplier * 100, 0)}%`,
        num(volume),
        money(volume * price),
        money(rowProfit),
      ];
    });

    const chartTop = Math.max(
      1,
      Math.ceil(Math.max(units * 1.5, Number.isFinite(breakEvenUnits) ? breakEvenUnits * 1.5 : 0) / 50) *
        50
    );
    const chartLabels = [];
    const chartProfit = [];
    const step = Math.max(1, Math.ceil(chartTop / 8));
    for (let volume = 0; volume <= chartTop; volume += step) {
      chartLabels.push(num(volume));
      chartProfit.push(volume * contribution - fixed);
    }

    return {
      hero: {
        label: "Break-even volume",
        value: Number.isFinite(breakEvenUnitsWhole)
          ? `${num(breakEvenUnitsWhole, 0)} units a month`
          : "Never at this margin",
        note: Number.isFinite(breakEvenRevenue)
          ? `${money(breakEvenRevenue)} of monthly revenue covers fixed costs. Profit at ${num(
              units
            )} units is ${money(profit)} a month.`
          : "The contribution margin is zero or negative, so selling more cannot cover fixed costs.",
      },
      kpis: [
        {
          label: "Contribution margin",
          value: money(contribution),
          note: `${pct(marginPct, 1)} of the ${money(price)} price`,
        },
        {
          label: "Break-even revenue",
          value: Number.isFinite(breakEvenRevenue) ? money(breakEvenRevenue) : "—",
          note: `${money(fixed)} fixed costs ÷ ${pct(marginPct, 1)} margin`,
        },
        {
          label: "Profit at current volume",
          value: money(profit),
          note: `${num(units)} units · ${money(revenue)} revenue`,
        },
        {
          label: "Lifetime value to CAC ratio",
          value: cac > 0 ? `${ratio(ltvCac)}×` : "—",
          note: `${money(ltv)} lifetime value vs ${money(cac)} CAC`,
        },
      ],
      rows: [
        { label: "Price per unit", value: money(price) },
        { label: "Variable cost per unit", value: money(variable) },
        { label: "Contribution margin", value: money(contribution) },
        { label: "Contribution margin %", value: pct(marginPct, 1) },
        { label: "Monthly fixed costs", value: money(fixed) },
        {
          label: "Break-even units",
          value: Number.isFinite(breakEvenUnitsWhole) ? num(breakEvenUnitsWhole, 0) : "Never",
        },
        {
          label: "Break-even revenue",
          value: Number.isFinite(breakEvenRevenue) ? money(breakEvenRevenue) : "—",
        },
        {
          label: "Units for target profit",
          value: Number.isFinite(targetUnitsWhole) ? num(targetUnitsWhole, 0) : "Never",
          note: `${money(target)} target profit`,
        },
        { label: "Units sold per month", value: num(units) },
        { label: "Monthly revenue", value: money(revenue) },
        { label: "Monthly profit", value: money(profit), total: true },
        { label: "Annual profit", value: money(annualProfit) },
        { label: "Margin of safety", value: pct(marginOfSafety, 1) },
        { label: "Customer lifetime value", value: money(ltv) },
        { label: "Customer acquisition cost", value: money(cac) },
        { label: "Lifetime value to CAC ratio", value: cac > 0 ? `${ratio(ltvCac)}×` : "—", total: true },
        {
          label: "CAC payback",
          value: Number.isFinite(paybackMonths) ? `${num(paybackMonths, 1)} months` : "Never",
        },
        {
          label: "Average life implied by churn",
          value: Number.isFinite(impliedLifetime)
            ? `${num(impliedLifetime, 1)} months`
            : "—",
        },
        {
          label: "Startup payback",
          value: Number.isFinite(startupPaybackMonths)
            ? `${num(startupPaybackMonths, 1)} months`
            : "Not at this profit",
        },
        {
          label: "Implied CAC from spend",
          value: newCustomers > 0 ? money(impliedCac) : "—",
        },
      ],
      breakdownTitle: "Unit and customer economics",
      warnings,
      charts: [
        {
          type: "line",
          title: "Monthly profit by volume",
          subtitle: "Revenue minus variable costs minus fixed costs at each volume.",
          labels: chartLabels,
          fmt: "money",
          reference: { value: 0, label: "Break-even" },
          series: [{ name: "Monthly profit", values: chartProfit, fill: true }],
        },
      ],
      table: {
        title: "Profit at different volumes",
        columns: ["Volume", "Units", "Revenue", "Monthly profit"],
        rows: volumeRows,
      },
      notes: [
        "Contribution margin is price minus variable cost. It is what each sale contributes toward fixed costs and profit; a negative contribution margin means more sales make the loss bigger.",
        "Break-even units divide fixed costs by contribution margin. Break-even revenue multiplies that volume by price. The calculation assumes the price and variable cost stay constant at every volume.",
        "The volume table holds price, variable cost and fixed costs constant. In reality, volume discounts, extra staff, overtime and capacity limits can change all three.",
        "Lifetime value uses contribution margin multiplied by the assumed customer lifetime, not revenue. If churn is 5% a month, the average life is about 20 months; use a lifetime consistent with the churn you expect.",
        "CAC should include all sales and marketing costs, including salaries, tools, ads and agency fees. The implied CAC above is a consistency check, not a second definition.",
        "A common LTV:CAC benchmark is 3× or better, with a CAC payback under 12 months. The right target depends on gross margin, churn, financing costs and how much cash the business can invest in growth.",
        "Startup costs are recovered from monthly profit before tax, interest, depreciation and owner compensation. Taxes, working capital and one-time launch costs can change the payback.",
        "This is a planning model, not a pricing or investment recommendation. Test the assumptions against actual cohort data before committing to a acquisition budget.",
      ],
      links: [
        {
          label: "Project the cash flow",
          description: "Profit is not cash; see how working capital and runway change.",
          href: "#/business-cash-flow",
        },
        {
          label: "Find business deductions",
          description: "Lower taxable profit without changing the unit economics.",
          href: "#/business-deductions",
        },
        {
          label: "Value the business",
          description: "Margins, growth and retention drive the multiple a buyer will pay.",
          href: "#/business-valuation",
        },
        {
          label: "Compare W-2 and 1099 income",
          description: "Put the owner's take-home pay on the same footing as a salary.",
          href: "#/self-employment",
        },
      ],
    };
  },
};
