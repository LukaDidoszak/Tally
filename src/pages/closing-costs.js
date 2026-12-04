import { balanceAt, loanPayment } from "../lib/finance.js";
import { dateFromNow, money, monthsLabel, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** First month the balance falls to the PMI cancellation threshold. */
function monthsToThreshold(principal, annualRate, termMonths, threshold) {
  if (principal <= 0 || termMonths <= 0 || threshold <= 0) return 0;
  for (let month = 1; month <= termMonths; month += 1) {
    if (balanceAt(principal, annualRate, termMonths, month) <= threshold) return month;
  }
  return termMonths;
}

export default {
  id: "closing-costs",
  navTitle: "Closing costs",
  title: "Home Transaction Costs Calculator",
  category: "home",
  icon: "home",
  blurb: "Cash to close, PMI, points, 15-vs-30 and a HELOC payment.",
  lede: "The purchase price is only part of buying a home. Add the down payment, closing costs and discount points to see the cash you need at the table, then compare the loan term, the PMI cost and a home equity line.",

  fields: [
    {
      key: "price",
      label: "Home price",
      type: "money",
      value: 450000,
      min: 0,
      step: 5000,
      group: "The purchase",
      slider: { min: 100000, max: 1500000, step: 5000 },
    },
    {
      key: "downPct",
      label: "Down payment",
      type: "percent",
      value: 10,
      min: 0,
      max: 100,
      step: 0.5,
      hint: "20% usually avoids PMI on a conventional loan.",
      group: "The purchase",
      slider: { min: 0, max: 40, step: 1 },
    },
    {
      key: "closingPct",
      label: "Closing costs",
      type: "percent",
      value: 3,
      min: 0,
      max: 10,
      step: 0.1,
      hint: "Title, appraisal, lender, recording and other fees, as a share of price.",
      group: "The purchase",
      slider: { min: 0, max: 6, step: 0.1 },
    },
    {
      key: "pointsPct",
      label: "Discount points",
      type: "percent",
      value: 1,
      min: 0,
      max: 5,
      step: 0.125,
      hint: "Prepaid interest. One point costs 1% of the loan amount.",
      group: "The loan",
    },
    {
      key: "rate",
      label: "Loan rate with points",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 20,
      step: 0.05,
      group: "The loan",
      slider: { min: 0, max: 12, step: 0.05 },
    },
    {
      key: "rateNoPoints",
      label: "Rate without points",
      type: "percent",
      value: 6.75,
      min: 0,
      max: 20,
      step: 0.05,
      hint: "Used to work out what the points buy and when they pay back.",
      group: "The loan",
    },
    {
      key: "term",
      label: "Loan term",
      type: "number",
      value: 30,
      min: 5,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "The loan",
    },
    {
      key: "pmiRate",
      label: "PMI rate",
      type: "percent",
      value: 0.55,
      min: 0,
      max: 2,
      step: 0.05,
      hint: "Annual, on the original loan balance, while LTV is above 80%.",
      group: "The loan",
    },
    {
      key: "rate15",
      label: "15-year rate",
      type: "percent",
      value: 5.75,
      min: 0,
      max: 20,
      step: 0.05,
      group: "Compare terms",
    },
    {
      key: "helocAmount",
      label: "HELOC amount",
      type: "money",
      value: 50000,
      min: 0,
      step: 5000,
      group: "Home equity line",
    },
    {
      key: "helocRate",
      label: "HELOC rate",
      type: "percent",
      value: 8.5,
      min: 0,
      max: 25,
      step: 0.05,
      group: "Home equity line",
    },
    {
      key: "helocYears",
      label: "HELOC repayment term",
      type: "number",
      value: 15,
      min: 1,
      max: 30,
      step: 1,
      suffix: "yrs",
      group: "Home equity line",
    },
  ],

  compute(v) {
    const price = Math.max(0, toNumber(v.price));
    const downPct = clamp(toNumber(v.downPct), 0, 100);
    const closingPct = Math.max(0, toNumber(v.closingPct));
    const pointsPct = Math.max(0, toNumber(v.pointsPct));
    const rate = Math.max(0, toNumber(v.rate));
    const rateNoPoints = Math.max(0, toNumber(v.rateNoPoints));
    const term = Math.max(1, Math.round(toNumber(v.term)));
    const pmiRate = Math.max(0, toNumber(v.pmiRate));
    const rate15 = Math.max(0, toNumber(v.rate15));
    const helocAmount = Math.max(0, toNumber(v.helocAmount));
    const helocRate = Math.max(0, toNumber(v.helocRate));
    const helocYears = Math.max(1, Math.round(toNumber(v.helocYears)));

    const down = (price * downPct) / 100;
    const loan = Math.max(0, price - down);
    const closing = (price * closingPct) / 100;
    const points = (loan * pointsPct) / 100;
    const cashToClose = down + closing + points;
    const ltv = price > 0 ? (loan / price) * 100 : 0;

    const pmiMonthly = ltv > 80 ? (loan * pmiRate) / 100 / 12 : 0;
    const termMonths = term * 12;
    const pmiMonths =
      pmiMonthly > 0 ? monthsToThreshold(loan, rate, termMonths, price * 0.78) : 0;
    const pmiTotal = pmiMonthly * pmiMonths;

    const payment30 = loanPayment(loan, rate, term);
    const interest30 = Math.max(0, payment30 * termMonths - loan);
    const paymentNoPoints = loanPayment(loan, rateNoPoints, term);
    const interestNoPoints = Math.max(0, paymentNoPoints * termMonths - loan);

    const pointSavings = Math.max(0, paymentNoPoints - payment30);
    const pointBreakEven = points <= 0 ? 0 : pointSavings > 0 ? points / pointSavings : Infinity;

    const payment15 = loanPayment(loan, rate15, 15);
    const interest15 = Math.max(0, payment15 * 180 - loan);
    const monthly15Difference = payment15 - payment30;
    const interestSaved15 = interest30 - interest15;

    const helocPayment = loanPayment(helocAmount, helocRate, helocYears);
    const helocInterest = Math.max(0, helocPayment * helocYears * 12 - helocAmount);

    const pmiLabel = pmiMonthly > 0 ? money(pmiMonthly) : "$0";
    const breakEvenLabel = Number.isFinite(pointBreakEven)
      ? monthsLabel(pointBreakEven)
      : "Never";
    const breakEvenDate = Number.isFinite(pointBreakEven) ? dateFromNow(pointBreakEven) : "—";

    const warnings = [];
    if (pmiMonthly > 0) {
      warnings.push(
        `PMI adds ${money(pmiMonthly)} a month until the balance reaches 78% of the home price, about ${monthsLabel(
          pmiMonths
        )} at this rate. Lenders can use a different cancellation rule or an appraisal.`
      );
    }
    if (pointsPct > 0 && rateNoPoints <= rate) {
      warnings.push(
        "The rate without points is not higher than the rate with points, so the points never pay back on monthly savings alone."
      );
    } else if (Number.isFinite(pointBreakEven) && pointBreakEven > 60) {
      warnings.push(
        `The points take ${monthsLabel(
          pointBreakEven
        )} to pay back through the lower payment. If you sell or refinance sooner, you lose money on them.`
      );
    }
    if (term !== 15 && payment15 > payment30 * 1.25 && payment30 > 0) {
      warnings.push(
        `The 15-year payment is ${money(payment15 - payment30)} more a month than the ${term}-year payment. The lower total interest is real, but only if the higher payment fits your budget.`
      );
    }
    if (helocAmount > 0) {
      warnings.push(
        "HELOC rates are usually variable and many lines have an interest-only draw period. The payment here is a fully amortizing estimate over the repayment term."
      );
    }
    if (term === 15) {
      warnings.push(
        "The main loan and the 15-year comparison are both 15-year terms. The comparison only reflects the two rates you entered."
      );
    }
    if (price <= 0) {
      warnings.push("Enter a home price above $0 to calculate the cash needed to close.");
    }

    const charts = [
      {
        type: "stacked",
        title: "Cash needed to close",
        subtitle: "Down payment, closing costs and discount points. Prepaids and escrow are not included.",
        labels: ["Cash to close"],
        fmt: "money",
        series: [
          { name: "Down payment", values: [down] },
          { name: "Closing costs", values: [closing] },
          { name: "Points", values: [points] },
        ],
      },
      {
        type: "bar",
        title: "Interest over the term",
        subtitle:
          pmiMonthly > 0
            ? "The middle bar adds the PMI modeled while the loan is above 80% LTV."
            : term === 15
              ? "Both loans have 15-year terms; the comparison rate changes the interest bill."
              : "The 15-year loan pays much less interest, but requires a larger monthly payment.",
        labels:
          term === 15
            ? pmiMonthly > 0
              ? ["15-year interest (main)", "15-year + PMI", "15-year interest (comparison)"]
              : ["15-year interest (main)", "15-year interest (comparison)"]
            : pmiMonthly > 0
              ? [`${term}-year interest`, `${term}-year + PMI`, "15-year interest"]
              : [`${term}-year interest`, "15-year interest"],
        fmt: "money",
        series: [
          {
            name: "Cost",
            values:
              pmiMonthly > 0
                ? [interest30, interest30 + pmiTotal, interest15]
                : [interest30, interest15],
            color: "var(--chart-2)",
          },
        ],
      },
    ];

    return {
      hero: {
        label: "Cash needed to close",
        value: money(cashToClose),
        note:
          price > 0
            ? `${money(down)} down (${pct(downPct, 0)}), ${money(closing)} closing costs and ${money(
                points
              )} of points on a ${money(price)} home.`
            : "Enter a home price to see the down payment, closing costs and points.",
      },
      kpis: [
        { label: "Loan amount", value: money(loan) },
        {
          label: "Loan-to-value",
          value: price > 0 ? pct(ltv, 1) : "—",
          note: pmiMonthly > 0 ? "PMI applies above 80%" : "No PMI at this down payment",
        },
        {
          label: "PMI per month",
          value: pmiLabel,
          note: pmiMonthly > 0 ? `${monthsLabel(pmiMonths)} of payments` : "No PMI at this down payment",
        },
        { label: `${term}-year P&I`, value: money(payment30) },
        { label: term === 15 ? "15-year P&I (comparison)" : "15-year P&I", value: money(payment15) },
      ],
      rows: [
        { label: "Home price", value: money(price) },
        { label: `Down payment (${pct(downPct, 0)})`, value: money(down) },
        { label: "Loan amount", value: money(loan) },
        { label: "Closing costs", value: money(closing) },
        { label: "Discount points", value: money(points) },
        { label: "Cash to close", value: money(cashToClose), total: true },
        { label: "Loan-to-value", value: price > 0 ? pct(ltv, 1) : "—" },
        { label: "PMI per month", value: pmiLabel },
        { label: "PMI payments", value: pmiMonthly > 0 ? monthsLabel(pmiMonths) : "None" },
        { label: "PMI total", value: money(pmiTotal) },
        { label: `${term}-year principal & interest`, value: money(payment30) },
        { label: `${term}-year total interest`, value: money(interest30) },
        {
          label: term === 15 ? "15-year principal & interest (comparison)" : "15-year principal & interest",
          value: money(payment15),
        },
        {
          label: term === 15 ? "15-year total interest (comparison)" : "15-year total interest",
          value: money(interest15),
        },
        {
          label: term === 15 ? "Interest saved with the comparison rate" : "Interest saved with the 15-year",
          value: money(interestSaved15),
        },
        { label: "HELOC payment", value: money(helocPayment) },
      ],
      breakdownTitle: "The purchase and the loans",
      warnings,
      charts,
      tables: [
        {
          title: term === 15 ? "15-year rate comparison" : `15-year vs. ${term}-year`,
          columns: ["Term", "Rate", "Monthly P&I", "Total interest", "Total paid"],
          rows: [
            [
              term === 15 ? "15 years (main)" : `${term} years`,
              pct(rate, 2),
              money(payment30),
              money(interest30),
              money(loan + interest30),
            ],
            [
              term === 15 ? "15 years (comparison)" : "15 years",
              pct(rate15, 2),
              money(payment15),
              money(interest15),
              money(loan + interest15),
            ],
          ],
        },
        {
          title: "What the discount points buy",
          columns: ["Item", "Value"],
          rows: [
            ["Points cost", money(points)],
            ["Monthly savings", money(pointSavings)],
            ["Break-even", breakEvenLabel],
            ["Break-even date", breakEvenDate],
            ["Interest without points", money(interestNoPoints)],
          ],
        },
        {
          title: "Home equity line",
          columns: ["Amount", "Rate", "Term", "Monthly payment", "Total interest"],
          rows: [
            [
              money(helocAmount),
              pct(helocRate, 2),
              `${helocYears} yrs`,
              money(helocPayment),
              money(helocInterest),
            ],
          ],
        },
      ],
      links: [
        {
          label: "See the full mortgage payment",
          description: "Add property tax, insurance, HOA dues and extra principal.",
          href: "#/mortgage",
        },
        {
          label: "Check the equity you would start with",
          description: "Compare home value, loan balance and borrowing room.",
          href: "#/home-equity",
        },
      ],
      notes: [
        "Closing costs vary widely by state, lender and loan type. This page models them as a percentage of the purchase price; your Loan Estimate itemizes title, appraisal, recording, lender and other fees.",
        "Discount points are prepaid interest: you pay now for a lower rate. They only make sense if you keep the loan past the break-even point, and the break-even moves if you refinance or sell.",
        "PMI is modeled at the rate you enter on the original loan balance while the loan-to-value ratio is above 80%, and it stops when the balance reaches 78% of the original price. Lenders may cancel at 80% on request, use an appraisal, or have different rules for FHA and other loan types.",
        "The 15-year comparison uses the same loan amount and does not invest the monthly difference. A 30-year loan plus disciplined investing can beat a 15-year loan, but that requires actually investing the difference.",
        "A HELOC typically has a variable rate, a draw period and an interest-only option, then a repayment period. The payment shown is a fully amortizing estimate over the term you enter, not a quote.",
        "Cash to close here is the down payment plus closing costs and points. It does not include prepaid interest, property-tax and insurance escrow, moving costs, repairs or a reserve requirement.",
        "Property taxes, homeowners insurance, HOA dues and mortgage insurance are separate from principal and interest. Budget for them even when a lender does not escrow.",
        "This is a planning estimate, not a Loan Estimate or a commitment to lend. Compare offers from more than one lender.",
      ],
    };
  },
};
