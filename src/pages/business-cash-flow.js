import { money, monthsLabel, num, pct, signedMoney } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function runwayLabel(months) {
  if (!Number.isFinite(months)) return "Cash-flow positive";
  return monthsLabel(months);
}

export default {
  id: "business-cash-flow",
  navTitle: "Business cash flow",
  title: "Business Cash Flow, Runway & Working Capital",
  category: "planning",
  icon: "briefcase",
  blurb: "Turn profit into cash timing: runway, the cash conversion cycle and a 12-month projection.",
  lede: "A profitable business can still run out of cash. This page separates revenue from collections, adds the cash conversion cycle, and projects the bank balance forward so you can see the runway before it becomes urgent.",

  fields: [
    {
      key: "monthlyRevenue",
      label: "Monthly revenue",
      type: "money",
      value: 80000,
      min: 0,
      step: 1000,
      group: "Revenue & costs",
      slider: { min: 0, max: 500000, step: 1000 },
    },
    {
      key: "cogsPct",
      label: "Cost of goods sold",
      type: "percent",
      value: 35,
      min: 0,
      max: 100,
      step: 1,
      hint: "Materials, inventory, payment processing and direct labor tied to each sale.",
      group: "Revenue & costs",
      slider: { min: 0, max: 90, step: 1 },
    },
    {
      key: "monthlyOperatingExpenses",
      label: "Monthly operating expenses",
      type: "money",
      value: 28000,
      min: 0,
      step: 500,
      hint: "Rent, payroll not in COGS, software, marketing, insurance and administration.",
      group: "Revenue & costs",
      slider: { min: 0, max: 200000, step: 500 },
    },
    {
      key: "monthlyDebtPayments",
      label: "Monthly debt payments",
      type: "money",
      value: 2500,
      min: 0,
      step: 100,
      group: "Revenue & costs",
    },
    {
      key: "ownerDraw",
      label: "Owner draw per month",
      type: "money",
      value: 8000,
      min: 0,
      step: 500,
      hint: "Cash taken out of the business, separate from payroll. A draw is not an expense on the income statement but it is cash out.",
      group: "Revenue & costs",
    },
    {
      key: "accountsReceivableDays",
      label: "Accounts receivable days",
      type: "number",
      value: 45,
      min: 0,
      max: 365,
      step: 1,
      suffix: "days",
      hint: "Average time from invoice to cash. A cash business is near zero.",
      group: "Working capital",
      slider: { min: 0, max: 120, step: 1 },
    },
    {
      key: "inventoryDays",
      label: "Inventory days",
      type: "number",
      value: 60,
      min: 0,
      max: 365,
      step: 1,
      suffix: "days",
      hint: "Average time inventory sits before it is sold. A service business is near zero.",
      group: "Working capital",
    },
    {
      key: "accountsPayableDays",
      label: "Accounts payable days",
      type: "number",
      value: 30,
      min: 0,
      max: 365,
      step: 1,
      suffix: "days",
      hint: "Average time you take to pay suppliers. Longer payables free up cash.",
      group: "Working capital",
    },
    {
      key: "cashBalance",
      label: "Cash balance today",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      group: "Cash & runway",
      slider: { min: 0, max: 1000000, step: 5000 },
    },
    {
      key: "annualGrowthPct",
      label: "Expected annual revenue growth",
      type: "percent",
      value: 0,
      min: -50,
      max: 100,
      step: 1,
      hint: "Used only for the 12-month projection. Growth usually consumes working capital before it produces cash.",
      group: "Cash & runway",
    },
  ],

  compute(v) {
    const revenue = nonNegative(v.monthlyRevenue);
    const cogsPct = Math.min(100, Math.max(0, toNumber(v.cogsPct)));
    const opex = nonNegative(v.monthlyOperatingExpenses);
    const debt = nonNegative(v.monthlyDebtPayments);
    const draw = nonNegative(v.ownerDraw);
    const arDays = Math.max(0, toNumber(v.accountsReceivableDays));
    const inventoryDays = Math.max(0, toNumber(v.inventoryDays));
    const apDays = Math.max(0, toNumber(v.accountsPayableDays));
    const cash = nonNegative(v.cashBalance);
    const growthPct = Math.max(-90, toNumber(v.annualGrowthPct));

    const cogs = revenue * (cogsPct / 100);
    const grossProfit = revenue - cogs;
    const operatingProfit = grossProfit - opex;
    const netCashFlow = operatingProfit - debt - draw;
    const grossMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
    const operatingMargin = revenue > 0 ? (operatingProfit / revenue) * 100 : 0;
    const netMargin = revenue > 0 ? (netCashFlow / revenue) * 100 : 0;

    const cashConversionCycle = arDays + inventoryDays - apDays;
    const dailyRevenue = revenue / 30;
    const workingCapital = dailyRevenue * cashConversionCycle;
    const runwayMonths = netCashFlow < -0.005 ? cash / -netCashFlow : Infinity;
    const annualRevenue = revenue * 12;
    const annualCashFlow = netCashFlow * 12;

    const monthlyGrowth = Math.pow(1 + growthPct / 100, 1 / 12) - 1;
    const labels = ["Now"];
    const balances = [cash];
    const monthlyFlows = [0];
    const tableRows = [];
    let projectedCash = cash;
    for (let month = 1; month <= 12; month += 1) {
      const monthRevenue = revenue * Math.pow(1 + monthlyGrowth, month);
      const monthCash =
        monthRevenue * (1 - cogsPct / 100) - opex - debt - draw;
      projectedCash += monthCash;
      labels.push(`M${month}`);
      balances.push(projectedCash);
      monthlyFlows.push(monthCash);
      tableRows.push([
        `Month ${month}`,
        money(monthRevenue),
        money(monthCash),
        money(projectedCash),
      ]);
    }

    const warnings = [];
    if (revenue === 0) {
      warnings.push(
        "Revenue is $0, so every operating cost and owner draw is a cash outflow. Enter a realistic monthly revenue before using the runway."
      );
    }
    if (netCashFlow < 0) {
      warnings.push(
        `The business is burning ${money(Math.abs(netCashFlow))} a month before any growth investment. At the current cash balance, the runway is ${runwayLabel(
          runwayMonths
        )}.`
      );
    }
    if (Number.isFinite(runwayMonths) && runwayMonths < 6) {
      warnings.push(
        `Less than six months of runway. Line up a credit facility, speed up collections, delay non-critical spending or raise cash before the balance gets tight.`
      );
    }
    if (cashConversionCycle > 60) {
      warnings.push(
        `The cash conversion cycle is ${num(cashConversionCycle)} days. Roughly ${money(
          Math.max(0, workingCapital)
        )} is tied up in receivables and inventory net of payables.`
      );
    }
    if (arDays > 60) {
      warnings.push(
        `Receivables are outstanding for ${num(arDays)} days on average. Slow collections are often the fastest source of cash; tighten credit terms and follow up on overdue invoices.`
      );
    }
    if (draw > Math.max(0, operatingProfit)) {
      warnings.push(
        "The owner draw is larger than operating profit. The difference is being funded from cash or debt rather than current earnings."
      );
    }
    if (workingCapital > cash && workingCapital > 0) {
      warnings.push(
        `Working capital of ${money(workingCapital)} exceeds the cash balance. A single slow month can force a short-term borrowing need.`
      );
    }
    if (growthPct > 20) {
      warnings.push(
        "Fast growth consumes cash: receivables and inventory grow before the extra profit arrives. The projection holds margins and collection days constant, which understates the cash strain of rapid growth."
      );
    }

    const cycleText =
      cashConversionCycle >= 0
        ? `${num(cashConversionCycle)} days`
        : `${num(Math.abs(cashConversionCycle))} days (negative)`;

    return {
      hero: {
        label: "Net monthly cash flow",
        value: signedMoney(netCashFlow),
        note: `${money(operatingProfit)} operating profit minus ${money(
          debt
        )} debt payments and ${money(draw)} owner draw. Runway: ${runwayLabel(
          runwayMonths
        )}.`,
      },
      kpis: [
        {
          label: "Gross margin",
          value: pct(grossMargin, 1),
          note: `${money(grossProfit)} gross profit`,
        },
        {
          label: "Operating margin",
          value: pct(operatingMargin, 1),
          note: `${money(operatingProfit)} before debt and draws`,
        },
        {
          label: "Cash conversion cycle",
          value: cycleText,
          note: `${num(arDays)} receivable + ${num(inventoryDays)} inventory − ${num(
            apDays
          )} payable days`,
        },
        {
          label: "Cash runway",
          value: runwayLabel(runwayMonths),
          note: Number.isFinite(runwayMonths)
            ? `${money(cash)} ÷ ${money(Math.abs(netCashFlow))} monthly burn`
            : "Cash flow covers current operations",
        },
      ],
      rows: [
        { label: "Monthly revenue", value: money(revenue) },
        { label: "Cost of goods sold", value: money(cogs) },
        { label: "Gross profit", value: money(grossProfit) },
        { label: "Gross margin", value: pct(grossMargin, 1) },
        { label: "Operating expenses", value: money(opex) },
        { label: "Operating profit", value: money(operatingProfit) },
        { label: "Operating margin", value: pct(operatingMargin, 1) },
        { label: "Debt payments", value: money(debt) },
        { label: "Owner draw", value: money(draw) },
        { label: "Net monthly cash flow", value: signedMoney(netCashFlow), total: true },
        { label: "Net margin", value: pct(netMargin, 1) },
        { label: "Receivable days", value: `${num(arDays)} days` },
        { label: "Inventory days", value: `${num(inventoryDays)} days` },
        { label: "Payable days", value: `${num(apDays)} days` },
        { label: "Cash conversion cycle", value: cycleText, total: true },
        {
          label: "Cash tied up in working capital",
          value: `${workingCapital >= 0 ? "" : "−"}${money(Math.abs(workingCapital))}`,
        },
        { label: "Cash balance today", value: money(cash) },
        { label: "Runway at the current burn", value: runwayLabel(runwayMonths) },
        { label: "Annual revenue", value: money(annualRevenue) },
        { label: "Annual cash flow", value: signedMoney(annualCashFlow) },
      ],
      breakdownTitle: "From profit to cash",
      warnings,
      charts: [
        {
          type: "line",
          title: "Projected cash balance",
          subtitle:
            "Holds margins, collection days and owner draws constant; revenue grows at the annual rate entered.",
          labels,
          fmt: "money",
          series: [{ name: "Cash balance", values: balances, fill: true }],
        },
      ],
      table: {
        title: "12-month cash projection",
        columns: ["Month", "Revenue", "Monthly cash flow", "Cash balance"],
        rows: tableRows,
      },
      notes: [
        "The cash conversion cycle is receivable days plus inventory days minus payable days. A positive cycle means the business funds its customers and inventory; a negative cycle means suppliers and customers fund the business.",
        "Revenue is recognized when earned, but cash arrives when the customer pays. The projection uses the average collection and payment days you enter, not a specific invoice schedule.",
        "The page does not calculate income tax, sales tax, payroll taxes or estimated payments. Set aside the tax reserve separately; a cash balance that looks healthy before taxes can be much smaller after them.",
        "An owner draw is not the same as wages. It is a distribution of cash and is not deducted on the income statement, but it still leaves the bank account and still matters for runway.",
        "Growth consumes working capital: receivables and inventory rise before the extra profit is collected. The projection holds the cycle constant, so a fast-growing business may need more cash than this line shows.",
        "The cash balance is a single pool. Restrictions, minimum operating balances, debt covenants and seasonal swings can make the usable cash lower than the balance on the statement.",
        "A line of credit is not included. If the runway is short, model the draw, the interest and the repayment schedule before relying on it.",
      ],
      links: [
        {
          label: "Check unit economics",
          description: "A healthy margin is the source of long-run cash flow.",
          href: "#/business-economics",
        },
        {
          label: "Find business deductions",
          description: "Reduce taxable profit without confusing it with cash timing.",
          href: "#/business-deductions",
        },
        {
          label: "Value the business",
          description: "Cash flow and growth assumptions drive a valuation multiple.",
          href: "#/business-valuation",
        },
        {
          label: "Run the household budget",
          description: "Keep the owner draw aligned with personal spending.",
          href: "#/budget",
        },
      ],
    };
  },
};
