import { amortize } from "../lib/finance.js";
import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "rental-property",
  navTitle: "Rental property",
  title: "Rental Property Cash Flow & Returns",
  category: "home",
  icon: "home",
  blurb: "NOI, cap rate, cash-on-cash and the cash flow a rental really produces.",
  lede: "A rental is a business with a mortgage attached. Enter the rent, vacancy, operating expenses and loan terms to see net operating income, cap rate, cash-on-cash return and whether the rent actually covers the debt.",

  fields: [
    {
      key: "price",
      label: "Purchase price",
      type: "money",
      value: 350000,
      min: 0,
      step: 5000,
      group: "The property",
      slider: { min: 50000, max: 1500000, step: 5000 },
    },
    {
      key: "downPct",
      label: "Down payment",
      type: "percent",
      value: 25,
      min: 0,
      max: 100,
      step: 1,
      hint: "Investment-property loans often require 20–25% down.",
      group: "The property",
      slider: { min: 0, max: 50, step: 1 },
    },
    {
      key: "rate",
      label: "Mortgage rate",
      type: "percent",
      value: 7,
      min: 0,
      max: 20,
      step: 0.05,
      group: "The loan",
      slider: { min: 0, max: 12, step: 0.05 },
    },
    {
      key: "term",
      label: "Loan term",
      type: "number",
      value: 30,
      min: 1,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "The loan",
    },
    {
      key: "rent",
      label: "Monthly rent",
      type: "money",
      value: 2400,
      min: 0,
      step: 50,
      group: "Income",
      slider: { min: 0, max: 8000, step: 50 },
    },
    {
      key: "vacancyPct",
      label: "Vacancy allowance",
      type: "percent",
      value: 5,
      min: 0,
      max: 30,
      step: 0.5,
      hint: "Share of the year the unit is expected to be empty or unpaid.",
      group: "Income",
    },
    {
      key: "taxes",
      label: "Property tax",
      type: "money",
      value: 4200,
      min: 0,
      step: 100,
      hint: "Per year.",
      group: "Operating expenses",
    },
    {
      key: "insurance",
      label: "Landlord insurance",
      type: "money",
      value: 1800,
      min: 0,
      step: 100,
      hint: "Per year. Flood or earthquake coverage is separate.",
      group: "Operating expenses",
    },
    {
      key: "maintenancePct",
      label: "Maintenance & repairs",
      type: "percent",
      value: 5,
      min: 0,
      max: 30,
      step: 0.5,
      hint: "Share of gross rent set aside for repairs and turnover.",
      group: "Operating expenses",
    },
    {
      key: "managementPct",
      label: "Property management",
      type: "percent",
      value: 8,
      min: 0,
      max: 30,
      step: 0.5,
      hint: "Share of gross rent. Use 0 if you manage it yourself.",
      group: "Operating expenses",
    },
    {
      key: "otherMonthly",
      label: "Other monthly costs",
      type: "money",
      value: 100,
      min: 0,
      step: 25,
      hint: "HOA dues, utilities you pay, landscaping or licensing.",
      group: "Operating expenses",
    },
    {
      key: "appreciation",
      label: "Annual appreciation",
      type: "percent",
      value: 3,
      min: -10,
      max: 15,
      step: 0.1,
      group: "Projection",
    },
    {
      key: "rentGrowth",
      label: "Annual rent growth",
      type: "percent",
      value: 3,
      min: -10,
      max: 15,
      step: 0.1,
      group: "Projection",
    },
  ],

  compute(v) {
    const price = Math.max(0, toNumber(v.price));
    const downPct = clamp(toNumber(v.downPct), 0, 100);
    const rate = Math.max(0, toNumber(v.rate));
    const term = Math.max(1, Math.round(toNumber(v.term)));
    const monthlyRent = Math.max(0, toNumber(v.rent));
    const vacancyPct = clamp(toNumber(v.vacancyPct), 0, 100);
    const taxes = Math.max(0, toNumber(v.taxes));
    const insurance = Math.max(0, toNumber(v.insurance));
    const maintenancePct = Math.max(0, toNumber(v.maintenancePct));
    const managementPct = Math.max(0, toNumber(v.managementPct));
    const otherMonthly = Math.max(0, toNumber(v.otherMonthly));
    const appreciation = toNumber(v.appreciation);
    const rentGrowth = toNumber(v.rentGrowth);

    const down = (price * downPct) / 100;
    const loan = Math.max(0, price - down);
    const mortgage = amortize({ principal: loan, annualRate: rate, years: term });
    const monthlyPI = mortgage.payment;
    const annualDebt = monthlyPI * 12;

    const grossRent = monthlyRent * 12;
    const vacancyLoss = (grossRent * vacancyPct) / 100;
    const effectiveIncome = grossRent - vacancyLoss;
    const maintenance = (grossRent * maintenancePct) / 100;
    const management = (grossRent * managementPct) / 100;
    const other = otherMonthly * 12;
    const operatingExpenses = taxes + insurance + maintenance + management + other;

    const noi = effectiveIncome - operatingExpenses;
    const annualCashFlow = noi - annualDebt;
    const monthlyCashFlow = annualCashFlow / 12;

    const capRate = price > 0 ? (noi / price) * 100 : null;
    const cashOnCash = down > 0 ? (annualCashFlow / down) * 100 : null;
    const grm = price > 0 && grossRent > 0 ? price / grossRent : null;
    const dscr = annualDebt > 0 ? noi / annualDebt : null;

    const projection = [];
    let cumulativeCashFlow = 0;
    for (let year = 1; year <= 5; year += 1) {
      const factor = Math.pow(1 + rentGrowth / 100, year - 1);
      const rent = grossRent * factor;
      const vacancy = (rent * vacancyPct) / 100;
      const effective = rent - vacancy;
      const expenses = operatingExpenses * factor;
      const yearNoi = effective - expenses;
      const debt = year <= term ? annualDebt : 0;
      const cashFlow = yearNoi - debt;
      cumulativeCashFlow += cashFlow;
      const value = price * Math.pow(1 + appreciation / 100, year);
      const balance = mortgage.yearly[year - 1]?.balance ?? 0;
      projection.push({
        year,
        rent,
        effective,
        expenses,
        noi: yearNoi,
        debt,
        cashFlow,
        cumulative: cumulativeCashFlow,
        value,
        balance,
      });
    }

    const last = projection[projection.length - 1];
    const appreciationGain = last.value - price;
    const principalPaid = Math.max(0, loan - last.balance);
    const totalWealth = appreciationGain + principalPaid + cumulativeCashFlow;

    const pctLabel = (value) => (value === null ? "—" : pct(value, 1));
    const grmLabel = grm === null ? "—" : `${num(grm, 1)}×`;
    const dscrLabel = dscr === null ? "—" : `${num(dscr, 2)}×`;

    const warnings = [];
    if (price <= 0) {
      warnings.push("Enter a purchase price above $0 to calculate the returns.");
    }
    if (monthlyRent <= 0) {
      warnings.push("Add monthly rent. With no rental income, every operating cost and mortgage payment is a loss.");
    }
    if (annualCashFlow < 0) {
      warnings.push(
        `The property loses ${money(Math.abs(annualCashFlow))} a year after debt service. You would need to cover ${money(
          Math.abs(monthlyCashFlow)
        )} a month from other income.`
      );
    }
    if (dscr !== null && dscr < 1.2) {
      warnings.push(
        `The debt-service coverage ratio is ${dscrLabel}. Lenders often look for 1.2× or higher, and a ratio below 1 means the rent does not cover the mortgage.`
      );
    }
    if (capRate !== null && capRate < 4) {
      warnings.push(
        `A ${pct(capRate, 1)} cap rate is thin. It leaves little room for vacancy, repairs or a rise in rates, and it may reflect a bet on appreciation rather than income.`
      );
    }
    if (vacancyPct === 0) {
      warnings.push(
        "A 0% vacancy allowance assumes the unit is rented every day of the year. Even a strong rental has turnover and collection risk."
      );
    }
    if (maintenancePct < 3) {
      warnings.push(
        "Maintenance below 3% of gross rent is optimistic for an older property. Roofs, HVAC, appliances and turnover add up."
      );
    }
    if (downPct < 20 && price > 0) {
      warnings.push(
        "A down payment under 20% on an investment property usually adds mortgage insurance or a higher rate. PMI is not modeled here."
      );
    }

    return {
      hero: {
        label: "Annual cash flow after debt service",
        value: money(annualCashFlow),
        note:
          price > 0
            ? `${money(monthlyCashFlow)} a month on ${money(effectiveIncome)} of effective rent, after ${money(
                annualDebt
              )} of mortgage payments.`
            : "Enter a purchase price, rent and expenses to see the cash flow.",
      },
      kpis: [
        { label: "Cap rate", value: pctLabel(capRate), note: "NOI ÷ purchase price" },
        { label: "Cash-on-cash", value: pctLabel(cashOnCash), note: "Cash flow ÷ down payment" },
        { label: "Net operating income", value: money(noi), note: "Before the mortgage" },
        { label: "DSCR", value: dscrLabel, note: "NOI ÷ annual debt service" },
      ],
      rows: [
        { label: "Purchase price", value: money(price) },
        { label: `Down payment (${pct(downPct, 0)})`, value: money(down) },
        { label: "Loan amount", value: money(loan) },
        { label: "Monthly mortgage P&I", value: money(monthlyPI) },
        { label: "Gross scheduled rent", value: money(grossRent) },
        { label: "Vacancy loss", value: money(vacancyLoss) },
        { label: "Effective rental income", value: money(effectiveIncome) },
        { label: "Operating expenses", value: money(operatingExpenses) },
        { label: "Net operating income", value: money(noi) },
        { label: "Annual debt service", value: money(annualDebt) },
        { label: "Annual cash flow", value: money(annualCashFlow), total: true },
        { label: "Monthly cash flow", value: money(monthlyCashFlow) },
        { label: "Cap rate", value: pctLabel(capRate) },
        { label: "Cash-on-cash return", value: pctLabel(cashOnCash) },
        { label: "Gross rent multiplier", value: grmLabel },
        { label: "Debt-service coverage", value: dscrLabel },
      ],
      breakdownTitle: "Income, expenses and the loan",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Cash flow by year",
          subtitle: "Rent and expenses grow at the assumed rate; the mortgage payment stays fixed.",
          labels: projection.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [{ name: "Cash flow", values: projection.map((row) => row.cashFlow) }],
        },
        {
          type: "bar",
          title: "Where the five-year return comes from",
          subtitle: "Appreciation and principal paydown are paper gains until you sell or borrow; cash flow is spendable.",
          labels: ["Appreciation", "Principal paid", "Cash flow", "Total"],
          fmt: "money",
          series: [
            {
              name: "Five-year gain",
              values: [appreciationGain, principalPaid, cumulativeCashFlow, totalWealth],
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "Five-year projection",
        columns: ["Year", "Effective rent", "Operating expenses", "NOI", "Debt service", "Cash flow", "Property value", "Loan balance"],
        rows: projection.map((row) => [
          `Year ${row.year}`,
          money(row.effective),
          money(row.expenses),
          money(row.noi),
          money(row.debt),
          money(row.cashFlow),
          money(row.value),
          money(row.balance),
        ]),
      },
      links: [
        {
          label: "Compare buying with renting a home",
          description: "See how a primary residence's costs and equity compare over time.",
          href: "#/rent-vs-buy",
        },
        {
          label: "Check the mortgage payment",
          description: "Add taxes, insurance and extra principal to the loan.",
          href: "#/mortgage",
        },
      ],
      notes: [
        "Net operating income is effective rental income minus operating expenses, before the mortgage. Cap rate is NOI divided by purchase price; it ignores how the purchase is financed.",
        "Cash-on-cash return divides annual cash flow by the cash invested. Here the cash invested is the down payment only; closing costs, reserves and initial repairs would lower the return.",
        "The gross rent multiplier is price divided by gross annual rent. It is a quick screening tool; it ignores vacancy, expenses and the mortgage.",
        "DSCR is NOI divided by annual debt service. A ratio below 1 means the property does not cover its mortgage from operations; lenders often want 1.2× or more.",
        "Vacancy, maintenance and management are assumptions. A 5% vacancy and 5% maintenance allowance are planning starting points, not guarantees; older properties and weak markets can be much worse.",
        "The projection grows rent and operating expenses at the same rate and keeps the mortgage payment fixed for the full loan term. Property taxes and insurance often rise unevenly, and a variable-rate loan would change the debt service.",
        "Appreciation is not cash flow. A paper gain only becomes money when you sell, refinance or borrow against it, and selling costs can take a large bite. Capital gains, depreciation recapture and income taxes are not modeled.",
        "This is a screening estimate, not investment, tax or legal advice. Verify rents, expenses and loan terms with the seller, a local property manager and a lender.",
      ],
    };
  },
};
