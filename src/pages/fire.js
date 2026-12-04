import { savingsAfter } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const positive = (value) => Math.max(0, toNumber(value));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function balanceAfter(portfolio, monthly, annualReturn, years) {
  return savingsAfter({
    current: portfolio,
    monthly,
    apy: annualReturn,
    months: years * 12,
  });
}

export default {
  id: "fire",
  navTitle: "FIRE",
  title: "FIRE Calculator",
  category: "investing",
  icon: "target",
  blurb: "The portfolio that buys your freedom, and how long it takes to get there.",
  lede: "FIRE — financial independence, retire early — starts with a number: the portfolio that covers your spending at a sustainable withdrawal rate. See your FIRE, Lean, Fat, Barista and Coast targets, then how many years of saving stand between you and the first one.",

  fields: [
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 35,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      group: "About you",
    },
    {
      key: "retirementAge",
      label: "Target retirement age",
      type: "number",
      value: 65,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "Used for the Coast FIRE discount, not for the years-to-FI projection.",
      group: "About you",
    },
    {
      key: "annualSpending",
      label: "Annual spending in retirement",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      hint: "In today's dollars. Include housing, health insurance, travel and taxes you expect to owe.",
      group: "The target",
      slider: { min: 20000, max: 200000, step: 1000 },
    },
    {
      key: "partTimeIncome",
      label: "Part-time income in retirement",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Barista FIRE uses this to shrink the portfolio the investments must cover.",
      group: "The target",
    },
    {
      key: "portfolio",
      label: "Current portfolio",
      type: "money",
      value: 150000,
      min: 0,
      step: 5000,
      hint: "Invested assets, not home equity or cash you would spend this year.",
      group: "Where you are",
      slider: { min: 0, max: 2000000, step: 5000 },
    },
    {
      key: "monthlySavings",
      label: "Monthly savings",
      type: "money",
      value: 2000,
      min: 0,
      step: 100,
      hint: "The amount added to the portfolio each month.",
      group: "Where you are",
      slider: { min: 0, max: 10000, step: 100 },
    },
    {
      key: "annualReturn",
      label: "Expected real return",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "After inflation and fees. A constant real return, not a straight line.",
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "withdrawalRate",
      label: "Safe withdrawal rate",
      type: "percent",
      value: 4,
      min: 0.5,
      max: 10,
      step: 0.1,
      hint: "The share of the portfolio withdrawn in the first year. 4% is a common planning starting point.",
      group: "Assumptions",
    },
  ],

  compute(v) {
    const age = clamp(Math.round(toNumber(v.age)), 18, 100);
    const retirementAge = clamp(Math.round(toNumber(v.retirementAge)), 18, 100);
    const spending = positive(v.annualSpending);
    const partTime = positive(v.partTimeIncome);
    const portfolio = positive(v.portfolio);
    const monthly = positive(v.monthlySavings);
    const returnPct = clamp(toNumber(v.annualReturn), 0, 20);
    const swrPct = clamp(toNumber(v.withdrawalRate) || 4, 0.5, 20);
    const swr = swrPct / 100;
    const annualReturn = returnPct / 100;

    const fireNumber = spending / swr;
    const baristaNumber = Math.max(0, spending - partTime) / swr;
    const leanNumber = (spending * 0.7) / swr;
    const fatNumber = (spending * 1.5) / swr;
    const yearsToRetirement = Math.max(0, retirementAge - age);
    const coastNumber =
      annualReturn > 0
        ? fireNumber / Math.pow(1 + annualReturn, yearsToRetirement)
        : fireNumber;

    let monthsToFI = portfolio >= fireNumber ? 0 : null;
    let simulated = portfolio;
    if (monthsToFI === null) {
      const monthlyRate = annualReturn / 12;
      for (let month = 1; month <= 960; month += 1) {
        simulated = simulated * (1 + monthlyRate) + monthly;
        if (simulated >= fireNumber) {
          monthsToFI = month;
          break;
        }
      }
    }

    const yearsToFI = monthsToFI === null ? null : monthsToFI / 12;
    const fiAge = yearsToFI === null ? null : age + yearsToFI;
    const yearsLabel =
      monthsToFI === null ? "80+ yrs" : monthsToFI === 0 ? "Now" : monthsLabel(monthsToFI);
    const fiAgeLabel = fiAge === null ? "—" : String(Math.round(fiAge));
    const coastMet = portfolio >= coastNumber;
    const leanMet = portfolio >= leanNumber;
    const fatMet = portfolio >= fatNumber;

    const desiredYears =
      monthsToFI === null ? 40 : Math.min(50, Math.max(10, Math.ceil(yearsToFI) + 5));
    // Keep the FI date on the chart even when it falls past age 100.
    const chartYears = Math.max(1, desiredYears);
    const labels = [];
    const balances = [];
    for (let year = 0; year <= chartYears; year += 1) {
      labels.push(`Age ${age + year}`);
      balances.push(balanceAfter(portfolio, monthly, returnPct, year));
    }

    const variantLabels = ["Lean FIRE"];
    const variantValues = [leanNumber];
    if (partTime > 0) {
      variantLabels.push("Barista FIRE");
      variantValues.push(baristaNumber);
    }
    variantLabels.push("FIRE", "Fat FIRE", "Coast FIRE");
    variantValues.push(fireNumber, fatNumber, coastNumber);

    const warnings = [];
    if (spending <= 0) {
      warnings.push(
        "Annual spending is $0, so the FIRE number is also $0. Add the spending this portfolio is meant to replace."
      );
    }
    if (spending > 0 && monthly <= 0 && portfolio < fireNumber) {
      warnings.push(
        "With no monthly savings, the portfolio only grows from investment returns. Add a contribution to see a realistic path."
      );
    }
    if (spending > 0 && monthsToFI === null) {
      warnings.push(
        "Even with these savings and this return, the portfolio does not reach the FIRE number within 80 years. Raise the monthly savings, the return assumption or the withdrawal rate."
      );
    }
    if (swrPct > 6) {
      warnings.push(
        `A ${pct(swrPct, 1)} withdrawal rate is well above the 4% planning convention and is more likely to deplete the portfolio over a long retirement.`
      );
    }
    if (spending > 0 && partTime >= spending) {
      warnings.push(
        "Part-time income covers all of your planned spending. The Barista target is $0; the headline FIRE number still assumes the portfolio covers everything."
      );
    }
    if (retirementAge <= age) {
      warnings.push(
        "Your target retirement age is at or before your current age, so there is no time left to discount the Coast FIRE number."
      );
    }
    if (fiAge !== null && fiAge > 100) {
      warnings.push(
        "The projected FI age is past 100. The chart runs to that age so the date is visible, but treat a date that far out as directional rather than a promise."
      );
    }

    return {
      hero: {
        label: "Your FIRE number",
        value: money(fireNumber),
        note:
          spending > 0
            ? `${pct(swrPct, 1)} withdrawal rate on ${money(spending)} a year in today's dollars${
                partTime > 0 ? `, with ${money(partTime)} of part-time income` : ""
              }.`
            : "Add annual spending to calculate a FIRE number.",
      },
      kpis: [
        {
          label: "Years to FI",
          value: yearsLabel,
          note: monthly > 0 ? `At ${money(monthly)} a month` : "No monthly savings",
        },
        {
          label: "FI age",
          value: fiAgeLabel,
          note: yearsToFI === null ? "Beyond the 80-year cap" : "At this saving pace",
        },
        {
          label: "Coast FIRE",
          value: money(coastNumber),
          note: coastMet
            ? "Already met"
            : `${money(coastNumber - portfolio)} to go by age ${retirementAge}`,
        },
        {
          label: "Portfolio today",
          value: money(portfolio),
          note:
            fireNumber > 0
              ? `${pct(Math.min(100, (portfolio / fireNumber) * 100), 0)} of the FIRE number`
              : "The target is $0",
        },
      ],
      rows: [
        { label: "Annual spending (today's dollars)", value: money(spending) },
        { label: "Part-time income", value: money(partTime) },
        { label: "Withdrawal rate", value: pct(swrPct, 1) },
        { label: "FIRE number", value: money(fireNumber), total: true },
        { label: "Lean FIRE (70% of spending)", value: money(leanNumber) },
        { label: "Fat FIRE (150% of spending)", value: money(fatNumber) },
        {
          label: "Barista FIRE (after part-time income)",
          value: money(baristaNumber),
        },
        { label: `Coast FIRE at age ${retirementAge}`, value: money(coastNumber) },
        { label: "Current portfolio", value: money(portfolio) },
        { label: "Monthly savings", value: money(monthly) },
        { label: "Years to FI", value: yearsLabel },
        { label: "FI age", value: fiAgeLabel },
        {
          label: "Lean FIRE status",
          value: leanMet ? "Already met" : `${money(leanNumber - portfolio)} to go`,
        },
        {
          label: "Fat FIRE status",
          value: fatMet ? "Already met" : `${money(fatNumber - portfolio)} to go`,
        },
      ],
      breakdownTitle: "Your FIRE targets",
      warnings,
      charts: [
        {
          type: "line",
          title: "Portfolio vs. FIRE number",
          subtitle:
            "Monthly contributions at the end of each month, with a constant real return after inflation. All figures are in today's dollars.",
          labels,
          fmt: "money",
          series: [
            { name: "Projected portfolio", values: balances, fill: true },
            {
              name: "FIRE number",
              values: labels.map(() => fireNumber),
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
        {
          type: "bar",
          title: "The FIRE family",
          subtitle:
            "Lean and Fat scale your spending; Barista subtracts part-time income; Coast is the balance needed today to grow into FIRE by your target age.",
          labels: variantLabels,
          fmt: "money",
          series: [{ name: "Target portfolio", values: variantValues }],
        },
      ],
      table: {
        title: "Portfolio path by age",
        columns: ["Age", "Portfolio", "FIRE target", "Gap"],
        rows: labels.map((label, index) => [
          label,
          money(balances[index]),
          money(fireNumber),
          money(Math.max(0, fireNumber - balances[index])),
        ]),
      },
      links: [
        {
          label: "Work out the monthly savings",
          description: "Turn the gap into a monthly contribution with the retirement savings calculator.",
          href: "#/retirement-savings",
        },
        {
          label: "Test the withdrawal plan",
          description: "See how long a portfolio lasts once you start drawing from it.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Start from your net worth",
          description: "Add up assets and debts before deciding what counts toward FIRE.",
          href: "#/net-worth",
        },
      ],
      notes: [
        "The FIRE number is annual spending divided by the withdrawal rate. At a 4% rate, every $10,000 of spending needs $250,000 of portfolio.",
        "The 4% rule is a planning convention from historical US data, not a guarantee. It assumes a diversified portfolio and a roughly 30-year retirement; longer retirements usually need a lower rate.",
        "Lean FIRE uses 70% of your current spending and Fat FIRE uses 150%. Those multipliers are rules of thumb, not definitions; your own retirement budget matters more.",
        "Barista FIRE subtracts part-time income from the spending the portfolio must cover. The headline FIRE number still assumes investments cover all spending.",
        "Coast FIRE is the amount needed today to grow into the full FIRE number with no further contributions by your target retirement age. It does not mean you can stop saving for near-term goals.",
        `All targets and balances are in today's dollars, and the return is real: after inflation and fees. A ${pct(returnPct, 1)} real return is a planning assumption, not a forecast; small changes in the return move the FI date by years.`,
        "The projection assumes a constant real return, monthly contributions at the end of each month, and no taxes or market drops. Real returns arrive in a different order, which matters once you start withdrawing.",
        "Social Security, pensions, annuities, home equity and inheritance are not included. Any of them can lower the portfolio you need; none of them is guaranteed.",
        "Spending often changes in retirement. Housing, healthcare and travel can move in different directions, so rerun the numbers with more than one spending level.",
      ],
    };
  },
};
