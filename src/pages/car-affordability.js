import { loanPayment, loanPrincipal } from "../lib/finance.js";
import { money, moneyCompact, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "car-affordability",
  navTitle: "Car affordability",
  title: "How Much Car Can I Afford?",
  category: "home",
  icon: "car",
  blurb: "A payment you can live with, plus insurance, fuel and maintenance.",
  lede: "A car payment is only part of the cost. This page applies the 20/4/10 guideline — 20% down, a four-year loan and no more than 10% of gross income on all car costs — then folds in insurance, fuel and repairs to show the price that actually fits your budget.",

  fields: [
    {
      key: "income",
      label: "Gross annual income",
      type: "money",
      value: 95000,
      min: 0,
      step: 1000,
      group: "Your budget",
      slider: { min: 20000, max: 300000, step: 1000 },
    },
    {
      key: "debts",
      label: "Other monthly debt payments",
      type: "money",
      value: 450,
      min: 0,
      step: 25,
      hint: "Rent or mortgage, student loans, credit cards and other minimum payments.",
      group: "Your budget",
    },
    {
      key: "targetShare",
      label: "Car budget share of gross income",
      type: "percent",
      value: 15,
      min: 5,
      max: 30,
      step: 1,
      hint: "The 20/4/10 rule uses 10% for the payment, insurance and running costs combined. 15% is a looser ceiling.",
      group: "Your budget",
      slider: { min: 5, max: 25, step: 1 },
    },
    {
      key: "down",
      label: "Down payment",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      group: "The deal",
    },
    {
      key: "tradeIn",
      label: "Trade-in value",
      type: "money",
      value: 3000,
      min: 0,
      step: 500,
      hint: "If you owe more than the trade-in is worth, enter zero here and add the negative equity to the price.",
      group: "The deal",
    },
    {
      key: "price",
      label: "Vehicle price you are considering",
      type: "money",
      value: 38000,
      min: 0,
      step: 500,
      group: "The deal",
      slider: { min: 5000, max: 100000, step: 500 },
    },
    {
      key: "salesTax",
      label: "Sales tax",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Many states tax the price after the trade-in credit; a few do not. Check your state's rule.",
      group: "Financing",
    },
    {
      key: "apr",
      label: "Loan APR",
      type: "percent",
      value: 6.9,
      min: 0,
      max: 30,
      step: 0.1,
      group: "Financing",
      slider: { min: 0, max: 15, step: 0.1 },
    },
    {
      key: "termYears",
      label: "Loan term",
      type: "select",
      value: 5,
      options: [
        { value: 3, label: "3 years (36 months)" },
        { value: 4, label: "4 years (48 months)" },
        { value: 5, label: "5 years (60 months)" },
        { value: 6, label: "6 years (72 months)" },
        { value: 7, label: "7 years (84 months)" },
      ],
      group: "Financing",
    },
    {
      key: "fees",
      label: "Title, registration and dealer fees",
      type: "money",
      value: 450,
      min: 0,
      step: 25,
      group: "Financing",
    },
    {
      key: "insurance",
      label: "Insurance per month",
      type: "money",
      value: 160,
      min: 0,
      step: 5,
      group: "Running costs",
    },
    {
      key: "fuel",
      label: "Fuel per month",
      type: "money",
      value: 150,
      min: 0,
      step: 10,
      group: "Running costs",
    },
    {
      key: "maintenance",
      label: "Maintenance and repairs per month",
      type: "money",
      value: 75,
      min: 0,
      step: 5,
      hint: "A rough sinking fund for tires, brakes, oil changes and unexpected repairs.",
      group: "Running costs",
    },
  ],

  compute(v) {
    const income = positive(v.income);
    const monthlyIncome = income / 12;
    const debts = positive(v.debts);
    const share = Math.min(50, Math.max(1, Number(v.targetShare) || 10));
    const down = positive(v.down);
    const tradeIn = positive(v.tradeIn);
    const price = positive(v.price);
    const taxRate = Math.max(0, Number(v.salesTax) || 0) / 100;
    const apr = positive(v.apr);
    const termYears = Math.max(1, Math.round(Number(v.termYears) || 5));
    const termMonths = termYears * 12;
    const fees = positive(v.fees);
    const insurance = positive(v.insurance);
    const fuel = positive(v.fuel);
    const maintenance = positive(v.maintenance);
    const operating = insurance + fuel + maintenance;

    const budget = monthlyIncome * (share / 100);
    const maxPayment = Math.max(0, budget - operating);
    const maxFinanced = loanPrincipal(maxPayment, apr, termYears);
    const maxPrice = Math.max(
      0,
      (maxFinanced + down + tradeIn * (1 + taxRate) - fees) / (1 + taxRate)
    );

    const taxable = Math.max(0, price - tradeIn);
    const tax = taxable * taxRate;
    const financed = Math.max(0, price + tax + fees - down - tradeIn);
    const payment = loanPayment(financed, apr, termYears);
    const allIn = payment + operating;
    const shareOfIncome = monthlyIncome > 0 ? (allIn / monthlyIncome) * 100 : 0;
    const totalInterest = Math.max(0, payment * termMonths - financed);
    const totalOutlay = down + price + tax + fees - tradeIn + totalInterest;
    const grossCarCost = payment * termMonths + operating * termMonths;

    const gap = maxPrice - price;
    const downPct = price > 0 ? (down / price) * 100 : 0;
    const ruleTarget = monthlyIncome * 0.1;
    const rulePrice = (() => {
      const paymentRoom = Math.max(0, ruleTarget - operating);
      const financedRoom = loanPrincipal(paymentRoom, apr, 4);
      // The guideline assumes a 20% down payment. With a trade-in, the loan is
      // 80% of the price plus tax on the taxable amount, less the trade credit.
      return Math.max(
        0,
        (financedRoom + tradeIn * (1 + taxRate) - fees) / (0.8 + taxRate)
      );
    })();

    const chartLabels = [];
    const chartPayments = [];
    const chartAllIn = [];
    const top = Math.max(60000, Math.ceil((Math.max(price, maxPrice) * 1.4) / 10000) * 10000);
    for (let value = 10000; value <= top; value += 10000) {
      const taxed = Math.max(0, value - tradeIn) * taxRate;
      const loan = Math.max(0, value + taxed + fees - down - tradeIn);
      const monthly = loanPayment(loan, apr, termYears);
      chartLabels.push(moneyCompact(value));
      chartPayments.push(monthly);
      chartAllIn.push(monthly + operating);
    }

    const termRows = [3, 4, 5, 6, 7].map((years) => {
      const monthly = loanPayment(financed, apr, years);
      const interest = Math.max(0, monthly * years * 12 - financed);
      return [
        `${years} years`,
        money(monthly),
        money(monthly + operating),
        money(interest),
        money(down + monthly * years * 12 + operating * years * 12),
      ];
    });

    const warnings = [];
    if (price > maxPrice + 1) {
      warnings.push(
        `At ${pct(share, 0)} of gross income, the most car this budget supports is about ${money(
          maxPrice
        )}. The ${money(price)} vehicle is ${money(price - maxPrice)} over that line.`
      );
    }
    if (shareOfIncome > 15) {
      warnings.push(
        `All-in car costs are ${pct(shareOfIncome, 1)} of gross income. Above roughly 15%, the car starts crowding out retirement savings and emergencies.`
      );
    }
    if (termYears > 4) {
      warnings.push(
        `A ${termYears}-year loan stretches the payments but adds ${money(
          totalInterest
        )} of interest and leaves you owing more than the car is worth for longer. The 20/4/10 rule uses four years.`
      );
    }
    if (downPct < 20 && price > 0) {
      warnings.push(
        `The down payment is ${pct(downPct, 0)} of the price. Below 20%, the loan is underwater from the first mile and usually needs gap insurance.`
      );
    }
    if (monthlyIncome > 0 && (debts + allIn) / monthlyIncome > 0.36) {
      warnings.push(
        `Car costs plus other debts would be ${pct(((debts + allIn) / monthlyIncome) * 100, 1)} of gross income. Many lenders cap total DTI near 36–43%, so approval may be harder.`
      );
    }
    if (financed === 0 && price > 0) {
      warnings.push("The down payment and trade-in cover the whole purchase, so there is no loan to repay.");
    }

    return {
      hero: {
        label: "Car price that fits your budget",
        value: money(maxPrice),
        note: `At ${pct(share, 0)} of ${money(monthlyIncome)} gross monthly income, after ${money(
          operating
        )} of insurance and running costs.`,
      },
      kpis: [
        {
          label: "Monthly payment",
          value: money(payment),
          note: `${money(financed)} financed over ${termYears} years`,
        },
        {
          label: "All-in monthly cost",
          value: money(allIn),
          note: `${pct(shareOfIncome, 1)} of gross income`,
        },
        {
          label: "Interest over the loan",
          value: money(totalInterest),
          note: `${pct(apr, 2)} APR for ${termMonths} months`,
        },
        {
          label: "20/4/10 guideline",
          value: money(rulePrice),
          note: "10% of gross, 4-year loan, 20% down payment",
        },
      ],
      rows: [
        { label: "Gross monthly income", value: money(monthlyIncome) },
        { label: "Car budget at your target share", value: money(budget) },
        { label: "Insurance, fuel and maintenance", value: money(operating) },
        { label: "Room for a loan payment", value: money(maxPayment) },
        { label: "Amount you can finance", value: money(maxFinanced) },
        { label: "Maximum vehicle price", value: money(maxPrice), total: true },
        { label: "Price you are considering", value: money(price) },
        {
          label: gap >= 0 ? "Room left under the ceiling" : "Over the ceiling by",
          value: money(Math.abs(gap)),
        },
        { label: "Sales tax", value: money(tax) },
        { label: "Amount financed", value: money(financed) },
        { label: "Monthly loan payment", value: money(payment) },
        { label: "All-in monthly cost", value: money(allIn), total: true },
        { label: "Total interest", value: money(totalInterest) },
        { label: "Total paid over the loan", value: money(totalOutlay) },
        {
          label: `Payment + running costs over ${termYears} years`,
          value: money(grossCarCost),
        },
        { label: "Down payment share", value: pct(downPct, 1) },
      ],
      breakdownTitle: "What fits and what it costs",
      warnings,
      charts: [
        {
          type: "line",
          title: "Monthly cost by vehicle price",
          subtitle: `A ${termYears}-year loan at ${pct(apr, 2)} APR, including insurance, fuel and maintenance.`,
          labels: chartLabels,
          fmt: "money",
          reference: { value: budget, label: "Your car budget" },
          series: [
            { name: "Loan payment", values: chartPayments, fill: true },
            { name: "All-in monthly", values: chartAllIn, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "What a longer loan does at this price",
        columns: ["Term", "Payment", "All-in monthly", "Total interest", "Total outlay"],
        rows: termRows,
      },
      notes: [
        "The 20/4/10 guideline is a rule of thumb, not a lending standard: 20% down, no more than a four-year loan, and no more than 10% of gross income on the payment, insurance and running costs. The guideline KPI assumes a 20% down payment regardless of the down payment you entered; the main budget result uses your actual numbers and income share.",
        "Insurance, fuel and maintenance are entered as flat monthly amounts. They vary with the vehicle, your location, your driving and your record; a sports car or a long commute can easily double them.",
        "Sales tax is applied to the price after the trade-in in this model. Some states tax the full price, some tax the difference, and some give a private-party sale no credit at all.",
        "The loan is a fixed-rate, fully amortizing installment loan with no prepayment penalty. A dealer's promotional rate, a balloon payment or a lease would change the math.",
        "Negative equity from an existing loan is not detected automatically. If you owe more than the trade-in value, enter zero for the trade-in and add the shortfall to the vehicle price.",
        "Registration, inspection, gap insurance, extended warranties and parking are not included. Check the total cost of ownership before choosing a vehicle.",
      ],
      links: [
        {
          label: "Price the auto loan",
          description: "See the full amortization schedule and the effect of extra principal.",
          href: "#/auto-loan",
        },
        {
          label: "Lease vs. buy",
          description: "A lease can have a lower payment but no equity at the end.",
          href: "#/auto-lease",
        },
        {
          label: "Total cost of ownership",
          description: "Depreciation is usually the largest cost of a new car.",
          href: "#/vehicle-cost",
        },
        {
          label: "Check the monthly budget",
          description: "Make sure the payment leaves room for everything else.",
          href: "#/budget",
        },
      ],
    };
  },
};
