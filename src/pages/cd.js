import { compoundBalance, effectiveApy } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

export default {
  id: "cd",
  navTitle: "Bank CD",
  title: "CD Calculator",
  category: "investing",
  icon: "bank",
  blurb: "Maturity value, interest and effective APY for a certificate of deposit.",
  lede: "A certificate of deposit pays a fixed rate for a fixed term. Enter the rate and term to see the maturity value, the interest earned, and what compounding is actually worth.",

  fields: [
    {
      key: "deposit",
      label: "Deposit",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      group: "The CD",
      slider: { min: 500, max: 250000, step: 500 },
    },
    {
      key: "apr",
      label: "Interest rate (APR)",
      type: "percent",
      value: 4.3,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "The nominal annual rate the bank quotes.",
      group: "The CD",
      slider: { min: 0, max: 10, step: 0.05 },
    },
    {
      key: "years",
      label: "Term",
      type: "number",
      value: 3,
      min: 0.5,
      max: 10,
      step: 0.5,
      suffix: "yrs",
      group: "The CD",
      slider: { min: 0.5, max: 10, step: 0.5 },
    },
    {
      key: "compounding",
      label: "Compounding",
      type: "select",
      value: 12,
      options: [
        { value: 365, label: "Daily" },
        { value: 12, label: "Monthly" },
        { value: 4, label: "Quarterly" },
        { value: 1, label: "Annually" },
      ],
      group: "The CD",
    },
    {
      key: "penaltyMonths",
      label: "Early withdrawal penalty",
      type: "number",
      value: 6,
      min: 0,
      max: 24,
      step: 1,
      suffix: "mo",
      hint: "Months of interest, per the deposit agreement.",
      group: "If you cash out early",
    },
  ],

  compute(v) {
    const deposit = Math.max(0, v.deposit);
    const years = Math.max(0.5, v.years);
    const n = Number(v.compounding);
    const maturity = compoundBalance(deposit, v.apr, years, n);
    const interest = maturity - deposit;
    const apy = effectiveApy(v.apr, n);

    const firstYearInterest = compoundBalance(deposit, v.apr, 1, n) - deposit;
    const penalty = (deposit * (v.apr / 100) / 12) * v.penaltyMonths;
    const earlyExit = deposit + firstYearInterest - penalty;

    const labels = ["Now"];
    const balances = [deposit];
    const wholeYears = Math.floor(years);
    for (let year = 1; year <= wholeYears; year += 1) {
      labels.push(`Yr ${year}`);
      balances.push(compoundBalance(deposit, v.apr, year, n));
    }
    if (years % 1 !== 0) {
      labels.push(`Yr ${years}`);
      balances.push(maturity);
    }

    return {
      hero: {
        label: `Value at maturity in ${years} ${years === 1 ? "year" : "years"}`,
        value: money(maturity),
        note: `${money(interest)} of interest on a ${money(deposit)} deposit, at a ${pct(apy, 2)} effective annual yield.`,
      },
      kpis: [
        { label: "Interest earned", value: money(interest) },
        { label: "Effective APY", value: pct(apy, 2), note: "What compounding adds" },
        { label: "Average per month", value: money(interest / (years * 12)), note: "Simple average" },
        { label: "Early exit after 1 yr", value: money(earlyExit), note: `${money(penalty)} penalty` },
      ],
      rows: [
        { label: "Deposit", value: money(deposit) },
        { label: "Nominal APR", value: pct(v.apr, 2) },
        { label: "Compounding", value: `${n}× per year` },
        { label: "Effective APY", value: pct(apy, 2) },
        { label: "Interest earned", value: money(interest), tone: "positive" },
        { label: "Maturity value", value: money(maturity), total: true },
        { label: "Early withdrawal penalty", value: money(penalty) },
      ],
      breakdownTitle: "At a glance",
      warnings:
        deposit > 250000
          ? [
              `FDIC insurance covers up to $250,000 per depositor, per bank, per ownership category. ${money(deposit - 250000)} of this deposit would sit above that limit at one bank.`,
            ]
          : [],
      charts: [
        {
          type: "line",
          title: "CD growth",
          subtitle: "The balance steps up as interest compounds and is reinvested.",
          labels,
          fmt: "money",
          series: [{ name: "Balance", values: balances, fill: true }],
        },
      ],
      table: {
        title: "Yearly balance",
        columns: ["Year", "Balance", "Interest earned"],
        rows: Array.from({ length: Math.ceil(years) }, (_, index) => {
          const year = index + 1;
          const bal = compoundBalance(deposit, v.apr, Math.min(year, years), n);
          return [`Year ${year}`, money(bal), money(bal - deposit)];
        }),
      },
      notes: [
        "The APY shown accounts for compounding within the term. Banks often advertise the APY, which is usually slightly higher than the nominal APR.",
        "Interest is taxable as ordinary income in the year it is credited, even if you leave it in the CD. The model does not deduct taxes.",
        "Early withdrawal can wipe out months of interest or, in some cases, part of the principal. The penalty here is estimated as a number of months of simple interest.",
        "CD rates are fixed for the term. If rates rise, you are locked in; if rates fall, you are protected.",
        "This model assumes the CD is held to maturity with no additional deposits and that the rate does not change.",
      ],
    };
  },
};
