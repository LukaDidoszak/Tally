import { loanPayment } from "../lib/finance.js";
import { money, num, pct } from "../lib/format.js";

const COMPOUNDING = [
  { value: 1, label: "Annually (1)" },
  { value: 2, label: "Semiannually (2)" },
  { value: 4, label: "Quarterly (4)" },
  { value: 12, label: "Monthly (12)" },
  { value: 365, label: "Daily (365)" },
];

const HISTORY = [
  { year: 1981, mortgage: 16.63, treasury: 13.91 },
  { year: 1991, mortgage: 9.25, treasury: 7.86 },
  { year: 2001, mortgage: 6.97, treasury: 5.02 },
  { year: 2011, mortgage: 4.45, treasury: 2.78 },
  { year: 2021, mortgage: 2.96, treasury: 1.45 },
  { year: 2024, mortgage: 6.72, treasury: 4.21 },
];

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function apyFromNominal(nominalPct, compounds) {
  const n = Math.max(1, Number(compounds) || 1);
  return (Math.pow(1 + nominalPct / 100 / n, n) - 1) * 100;
}

function loanAprWithFees({ amount, aprPct, years, fees }) {
  const months = Math.max(1, Math.round(years * 12));
  const payment = loanPayment(amount, aprPct, years);
  const netProceeds = Math.max(0, amount - fees);
  if (netProceeds <= 0 || payment <= 0) return aprPct;
  const pv = (monthlyRate) => {
    if (monthlyRate === 0) return payment * months;
    return (payment * (1 - Math.pow(1 + monthlyRate, -months))) / monthlyRate;
  };
  let low = 0;
  let high = 0.2;
  if (pv(low) < netProceeds) return 0;
  for (let index = 0; index < 200; index += 1) {
    const mid = (low + high) / 2;
    if (pv(mid) > netProceeds) low = mid;
    else high = mid;
  }
  return ((low + high) / 2) * 12 * 100;
}

export default {
  id: "rate-tools",
  navTitle: "APR & APY tools",
  title: "APR, APY and Real Return Converter",
  category: "saving",
  icon: "percent",
  blurb: "Turn a quoted rate into the number that actually matters.",
  lede: "A 5% rate can mean five different things depending on compounding, fees and inflation. This page converts between APR and APY, strips out inflation and tax to show real return, and calculates the true APR of a loan once fees are included.",

  sources: [
    {
      label: "Freddie Mac Primary Mortgage Market Survey",
      url: "https://www.freddiemac.com/pmms",
    },
    {
      label: "FRED 10-Year Treasury yield",
      url: "https://fred.stlouisfed.org/series/DGS10",
    },
  ],

  fields: [
    {
      key: "mode",
      label: "What do you want to convert?",
      type: "select",
      value: "apr-apy",
      cast: "string",
      options: [
        { value: "apr-apy", label: "APR to APY (compounding)" },
        { value: "real", label: "Real return after inflation and tax" },
        { value: "loan", label: "Loan APR with fees" },
      ],
      group: "Mode",
    },
    {
      key: "nominalRate",
      label: "Nominal annual rate (APR)",
      type: "percent",
      value: 5,
      min: 0,
      max: 40,
      step: 0.05,
      group: "APR to APY",
      showWhen: (v) => v.mode === "apr-apy",
      slider: { min: 0, max: 15, step: 0.05 },
    },
    {
      key: "compounds",
      label: "Compounding frequency",
      type: "select",
      value: 12,
      options: COMPOUNDING,
      group: "APR to APY",
      showWhen: (v) => v.mode === "apr-apy",
    },
    {
      key: "principal",
      label: "Starting balance",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      group: "APR to APY",
      showWhen: (v) => v.mode === "apr-apy",
    },
    {
      key: "years",
      label: "Years",
      type: "number",
      value: 10,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "APR to APY",
      showWhen: (v) => v.mode === "apr-apy",
    },
    {
      key: "realNominal",
      label: "Nominal investment return",
      type: "percent",
      value: 7,
      min: 0,
      max: 30,
      step: 0.1,
      group: "Real return",
      showWhen: (v) => v.mode === "real",
      slider: { min: 0, max: 15, step: 0.1 },
    },
    {
      key: "inflation",
      label: "Inflation rate",
      type: "percent",
      value: 3,
      min: 0,
      max: 20,
      step: 0.1,
      group: "Real return",
      showWhen: (v) => v.mode === "real",
      slider: { min: 0, max: 10, step: 0.1 },
    },
    {
      key: "taxRate",
      label: "Tax rate on the return",
      type: "percent",
      value: 22,
      min: 0,
      max: 55,
      step: 1,
      group: "Real return",
      showWhen: (v) => v.mode === "real",
    },
    {
      key: "realPrincipal",
      label: "Amount invested",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      group: "Real return",
      showWhen: (v) => v.mode === "real",
    },
    {
      key: "realYears",
      label: "Years",
      type: "number",
      value: 20,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Real return",
      showWhen: (v) => v.mode === "real",
    },
    {
      key: "loanAmount",
      label: "Loan amount",
      type: "money",
      value: 25000,
      min: 100,
      step: 500,
      group: "Loan APR",
      showWhen: (v) => v.mode === "loan",
    },
    {
      key: "loanApr",
      label: "Note rate",
      type: "percent",
      value: 8,
      min: 0,
      max: 40,
      step: 0.05,
      group: "Loan APR",
      showWhen: (v) => v.mode === "loan",
      slider: { min: 0, max: 20, step: 0.05 },
    },
    {
      key: "fees",
      label: "Upfront fees",
      type: "money",
      value: 500,
      min: 0,
      step: 25,
      hint: "Origination, closing, documentation or broker fees paid at closing.",
      group: "Loan APR",
      showWhen: (v) => v.mode === "loan",
    },
    {
      key: "loanYears",
      label: "Loan term",
      type: "select",
      value: 5,
      options: [
        { value: 3, label: "3 years" },
        { value: 5, label: "5 years" },
        { value: 7, label: "7 years" },
        { value: 10, label: "10 years" },
        { value: 15, label: "15 years" },
        { value: 30, label: "30 years" },
      ],
      group: "Loan APR",
      showWhen: (v) => v.mode === "loan",
    },
  ],

  compute(v) {
    if (v.mode === "real") return realResult(v);
    if (v.mode === "loan") return loanResult(v);
    return aprApyResult(v);
  },
};

function aprApyResult(v) {
  const nominal = Math.max(0, Number(v.nominalRate) || 0);
  const compounds = Math.max(1, Number(v.compounds) || 1);
  const principal = positive(v.principal);
  const years = Math.max(1, Math.min(60, Number(v.years) || 1));
  const apy = apyFromNominal(nominal, compounds);
  const periodic = nominal / compounds;
  const compoundBalance = principal * Math.pow(1 + apy / 100, years);
  const simpleBalance = principal * (1 + (nominal / 100) * years);
  const difference = compoundBalance - simpleBalance;
  const doubling = apy > 0 ? Math.log(2) / Math.log(1 + apy / 100) : null;

  const labels = [];
  const simpleSeries = [];
  const compoundSeries = [];
  for (let year = 0; year <= years; year += 1) {
    labels.push(year === 0 ? "Now" : `Yr ${year}`);
    simpleSeries.push(principal * (1 + (nominal / 100) * year));
    compoundSeries.push(principal * Math.pow(1 + apy / 100, year));
  }

  const frequencyRows = COMPOUNDING.map((option) => {
    const frequencyApy = apyFromNominal(nominal, option.value);
    return [
      option.label,
      pct(frequencyApy, 4),
      money(principal * Math.pow(1 + frequencyApy / 100, years)),
      pct(frequencyApy - nominal, 4),
    ];
  });

  const warnings = [];
  if (compounds === 1) {
    warnings.push("With annual compounding, APR and APY are the same number.");
  }
  if (nominal === 0) {
    warnings.push("A 0% nominal rate earns nothing regardless of compounding.");
  }

  return {
    hero: {
      label: "Annual percentage yield (APY)",
      value: pct(apy, 3),
      note: `${pct(nominal, 2)} APR compounded ${num(compounds)} times a year. That is ${pct(
        apy - nominal,
        3
      )} of extra yield from compounding.`,
    },
    kpis: [
      { label: "Nominal APR", value: pct(nominal, 3), note: "The quoted rate" },
      {
        label: "Periodic rate",
        value: pct(periodic, 4),
        note: `Each of ${num(compounds)} periods`,
      },
      {
        label: "Balance after the term",
        value: money(compoundBalance),
        note: `${money(principal)} at ${pct(apy, 3)}`,
      },
      {
        label: "Years to double",
        value: doubling === null ? "—" : `${doubling.toFixed(1)} yrs`,
        note: "Exact, not the Rule of 72",
      },
    ],
    rows: [
      { label: "Starting balance", value: money(principal) },
      { label: "Nominal annual rate", value: pct(nominal, 3) },
      { label: "Compounding periods per year", value: num(compounds) },
      { label: "Periodic rate", value: pct(periodic, 4) },
      { label: "APY", value: pct(apy, 3), total: true },
      { label: "Yield advantage over simple interest", value: pct(apy - nominal, 3) },
      { label: "Balance with compound growth", value: money(compoundBalance) },
      { label: "Balance with simple interest", value: money(simpleBalance) },
      { label: "Compounding bonus", value: money(difference) },
      {
        label: "Rule of 72 estimate",
        value: apy > 0 ? `${(72 / apy).toFixed(1)} yrs` : "—",
      },
      {
        label: "Exact doubling time",
        value: doubling === null ? "—" : `${doubling.toFixed(1)} yrs`,
      },
      { label: "Years", value: num(years) },
    ],
    breakdownTitle: "The compounding gap",
    warnings,
    charts: [
      {
        type: "line",
        title: "Simple interest vs. APY compounding",
        subtitle: "The gap widens with time and with more frequent compounding.",
        labels,
        fmt: "money",
        series: [
          { name: "APY compounding", values: compoundSeries, fill: true },
          { name: "Simple interest", values: simpleSeries, color: "var(--chart-2)" },
        ],
      },
    ],
    tables: [
      {
        title: "Same nominal rate, different compounding",
        columns: ["Frequency", "APY", `Balance after ${years} yrs`, "Yield advantage"],
        rows: frequencyRows,
      },
      {
        title: "Historical rate context",
        columns: ["Year", "30-year mortgage", "10-year Treasury"],
        rows: HISTORY.map((row) => [
          String(row.year),
          pct(row.mortgage, 2),
          pct(row.treasury, 2),
        ]),
      },
    ],
    notes: [
      "APR is the nominal annual rate before compounding. APY converts that rate into the effective annual return after compounding, so it is the number to compare across savings accounts and CDs with different compounding schedules.",
      "More frequent compounding raises APY, but the effect shrinks as the frequency rises. Daily compounding is only slightly better than monthly at the same nominal rate; the bigger differences come from the rate itself and from fees.",
      "The Rule of 72 is a quick approximation: 72 divided by the annual return gives the years to double. The exact calculation uses natural logarithms and is shown next to it.",
      "The historical table uses rounded annual averages from Freddie Mac's mortgage survey and FRED's 10-year Treasury series for context, not current quotes. Today's rates can be very different.",
      "Taxes are not applied in APR-to-APY mode. Interest in a taxable account is usually taxed as ordinary income each year, which lowers the after-tax compounding rate.",
    ],
    links: [
      { label: "CD calculator", description: "Apply an APY to a fixed term and see the maturity value.", href: "#/cd" },
      { label: "High-yield savings", description: "Compare a savings goal at different APYs.", href: "#/savings-goal" },
      { label: "Bond yield", description: "Bond yields use a different compounding convention.", href: "#/bond" },
    ],
  };
}

function realResult(v) {
  const nominal = Math.max(0, Number(v.realNominal) || 0);
  const inflation = Math.max(0, Number(v.inflation) || 0);
  const taxRate = Math.max(0, Math.min(60, Number(v.taxRate) || 0));
  const principal = positive(v.realPrincipal);
  const years = Math.max(1, Math.min(60, Number(v.realYears) || 1));
  const afterTaxNominal = nominal * (1 - taxRate / 100);
  const real = (Math.pow(1 + nominal / 100, 1) / (1 + inflation / 100) - 1) * 100;
  const afterTaxReal =
    (Math.pow(1 + afterTaxNominal / 100, 1) / (1 + inflation / 100) - 1) * 100;
  const nominalBalance = principal * Math.pow(1 + nominal / 100, years);
  const afterTaxBalance = principal * Math.pow(1 + afterTaxNominal / 100, years);
  const realValue = nominalBalance / Math.pow(1 + inflation / 100, years);
  const afterTaxRealValue = afterTaxBalance / Math.pow(1 + inflation / 100, years);

  const labels = [];
  const nominalSeries = [];
  const afterTaxSeries = [];
  const realSeries = [];
  for (let year = 0; year <= years; year += 1) {
    labels.push(year === 0 ? "Now" : `Yr ${year}`);
    nominalSeries.push(principal * Math.pow(1 + nominal / 100, year));
    afterTaxSeries.push(principal * Math.pow(1 + afterTaxNominal / 100, year));
    realSeries.push(
      (principal * Math.pow(1 + nominal / 100, year)) /
        Math.pow(1 + inflation / 100, year)
    );
  }

  const warnings = [];
  if (afterTaxReal <= 0) {
    warnings.push(
      `After tax and inflation, the real return is ${pct(afterTaxReal, 2)}. The money is losing purchasing power.`
    );
  }
  if (inflation >= nominal) {
    warnings.push("Inflation is at or above the nominal return, so the nominal gain buys less than the original balance.");
  }

  return {
    hero: {
      label: "Real return after tax and inflation",
      value: pct(afterTaxReal, 2),
      note: `${pct(nominal, 2)} nominal, ${pct(afterTaxNominal, 2)} after tax, ${pct(
        inflation,
        2
      )} inflation.`,
    },
    kpis: [
      { label: "Real return (pre-tax)", value: pct(real, 2), note: "Fisher equation" },
      {
        label: "After-tax nominal",
        value: pct(afterTaxNominal, 2),
        note: `${pct(taxRate, 0)} tax on the return`,
      },
      {
        label: "After-tax real return",
        value: pct(afterTaxReal, 2),
        note: "The purchasing-power growth rate",
      },
      {
        label: "Balance after the term",
        value: money(afterTaxBalance),
        note: `${money(afterTaxRealValue)} in today's dollars`,
      },
    ],
    rows: [
      { label: "Amount invested", value: money(principal) },
      { label: "Nominal return", value: pct(nominal, 2) },
      { label: "Inflation", value: pct(inflation, 2) },
      { label: "Tax rate on return", value: pct(taxRate, 2) },
      { label: "Real return before tax", value: pct(real, 2), total: true },
      { label: "After-tax nominal return", value: pct(afterTaxNominal, 2) },
      { label: "After-tax real return", value: pct(afterTaxReal, 2), total: true },
      { label: "Years", value: num(years) },
      { label: "Nominal balance", value: money(nominalBalance) },
      { label: "After-tax balance", value: money(afterTaxBalance) },
      {
        label: "Nominal balance in today's dollars",
        value: money(realValue),
      },
      {
        label: "After-tax balance in today's dollars",
        value: money(afterTaxRealValue),
        total: true,
      },
      {
        label: "Purchasing power gained or lost",
        value: money(afterTaxRealValue - principal),
      },
    ],
    breakdownTitle: "Nominal, after-tax and real",
    warnings,
    charts: [
      {
        type: "line",
        title: "Three ways to measure the same investment",
        subtitle: "The real line restates the nominal balance in today's purchasing power.",
        labels,
        fmt: "money",
        series: [
          { name: "Nominal", values: nominalSeries, color: "var(--chart-2)" },
          { name: "After tax", values: afterTaxSeries },
          { name: "Real (pre-tax)", values: realSeries, fill: true },
        ],
      },
    ],
    notes: [
      "The Fisher equation approximates the real return as the nominal return minus inflation. The exact version divides (1 + nominal) by (1 + inflation); the page uses the exact version, which matters more when inflation is high.",
      "Taxes are applied to the nominal return, not to the real return. That is why a 7% nominal return with 3% inflation and a 22% tax rate leaves only about 2.4% of real growth, not 4%.",
      "The 'today's dollars' figures divide the future balance by cumulative inflation. They answer the question: what would this money buy now?",
      "Tax drag depends on the account. A tax-deferred 401(k) or IRA is taxed on withdrawal, a Roth is not taxed on qualified withdrawals, and a taxable account may face annual tax on dividends and capital gains. A single flat rate is a simplification.",
      "Inflation varies by household. Housing, health care and education have often risen faster than the CPI, so your personal real return may be lower than the headline figure.",
    ],
    links: [
      { label: "Inflation calculator", description: "Restate any amount in another year's dollars.", href: "#/inflation" },
      { label: "Savings goal", description: "Set a target in today's dollars and project the balance.", href: "#/savings-goal" },
      { label: "Retirement withdrawal", description: "Keep withdrawals growing with inflation.", href: "#/retirement-withdrawal" },
    ],
  };
}

function loanResult(v) {
  const amount = Math.max(100, positive(v.loanAmount));
  const noteRate = Math.max(0, Number(v.loanApr) || 0);
  const fees = positive(v.fees);
  const years = Math.max(1, Math.min(40, Number(v.loanYears) || 5));
  const months = years * 12;
  const payment = loanPayment(amount, noteRate, years);
  const totalInterest = Math.max(0, payment * months - amount);
  const financeCharge = totalInterest + fees;
  const trueApr = loanAprWithFees({ amount, aprPct: noteRate, years, fees });
  const costPerHundred = (financeCharge / amount) * 100;
  const netProceeds = Math.max(0, amount - fees);

  const labels = [];
  const balances = [];
  let balance = amount;
  const monthlyRate = noteRate / 100 / 12;
  for (let year = 0; year <= years; year += 1) {
    labels.push(year === 0 ? "Now" : `Yr ${year}`);
    balances.push(Math.max(0, balance));
    for (let month = 0; month < 12 && year < years; month += 1) {
      const interest = balance * monthlyRate;
      balance = Math.max(0, balance + interest - payment);
    }
  }

  const warnings = [];
  if (fees > 0 && trueApr > noteRate + 0.25) {
    warnings.push(
      `Fees raise the true APR from ${pct(noteRate, 2)} to ${pct(trueApr, 2)}. The note rate understates the cost of the money.`
    );
  }
  if (fees > amount * 0.1) {
    warnings.push("Upfront fees are more than 10% of the loan. That is expensive; compare another lender or a smaller loan.");
  }
  if (netProceeds < amount * 0.5) {
    warnings.push("Fees consume more than half of the proceeds. This loan may not be worth taking.");
  }

  return {
    hero: {
      label: "True APR including fees",
      value: pct(trueApr, 3),
      note: `On a ${money(amount)} ${years}-year loan at a ${pct(noteRate, 2)} note rate with ${money(
        fees
      )} of upfront fees.`,
    },
    kpis: [
      { label: "Monthly payment", value: money(payment), note: `${num(months)} payments` },
      {
        label: "Total interest",
        value: money(totalInterest),
        note: "Over the full term",
      },
      {
        label: "Finance charge",
        value: money(financeCharge),
        note: "Interest plus fees",
      },
      {
        label: "Cost per $100 borrowed",
        value: money(costPerHundred, 2),
        note: "All-in, over the term",
      },
    ],
    rows: [
      { label: "Loan amount", value: money(amount) },
      { label: "Note rate", value: pct(noteRate, 3) },
      { label: "Term", value: `${years} years` },
      { label: "Payments", value: num(months) },
      { label: "Monthly payment", value: money(payment) },
      { label: "Total interest", value: money(totalInterest) },
      { label: "Upfront fees", value: money(fees) },
      { label: "Finance charge", value: money(financeCharge), total: true },
      { label: "Net proceeds", value: money(netProceeds) },
      { label: "True APR with fees", value: pct(trueApr, 3), total: true },
      { label: "APR increase from fees", value: pct(trueApr - noteRate, 3) },
      { label: "Total paid", value: money(payment * months + fees) },
      { label: "Cost per $100 borrowed", value: money(costPerHundred, 2) },
    ],
    breakdownTitle: "The real cost of the loan",
    warnings,
    charts: [
      {
        type: "line",
        title: "Balance over the loan term",
        subtitle: "The note rate drives the amortization; fees are paid upfront and lower the net proceeds.",
        labels,
        fmt: "money",
        series: [{ name: "Balance", values: balances, fill: true }],
      },
    ],
    table: {
      title: "Historical rate context",
      columns: ["Year", "30-year mortgage", "10-year Treasury"],
      rows: HISTORY.map((row) => [
        String(row.year),
        pct(row.mortgage, 2),
        pct(row.treasury, 2),
      ]),
    },
    notes: [
      "The note rate is the interest rate quoted on the loan. The APR includes upfront fees, so it is the rate that makes the present value of the payments equal the money you actually receive. Comparing APRs is the right way to shop for a loan with different fee structures.",
      "This page assumes the fees are paid from the proceeds, so net proceeds are the loan amount minus fees. If you pay fees out of pocket, the APR calculation is different but the total cost is similar.",
      "A longer term lowers the payment but usually raises the total interest and the finance charge. The APR can look lower on a longer loan even when the total cost is higher, so compare both.",
      "Mortgage APRs also include points, lender fees and some closing costs, and the required disclosure follows its own rules. Use this page as an estimate and compare the official Loan Estimate.",
      "The historical table is rounded annual averages from Freddie Mac and FRED for context, not a current quote or a prediction.",
    ],
    links: [
      { label: "Loan comparison", description: "Put two loan offers side by side.", href: "#/loan-comparison" },
      { label: "Personal loan", description: "See how fees and term change the payment.", href: "#/personal-loan" },
      { label: "Mortgage refinance", description: "Compare a refi rate with closing costs.", href: "#/mortgage-refinance" },
    ],
  };
}
