import { compoundBalance, savingsAfter } from "../lib/finance.js";
import { dateFromNow, money, pct } from "../lib/format.js";

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const positive = (value) => Math.max(0, toNumber(value));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default {
  id: "sinking-fund",
  navTitle: "Sinking fund & CDs",
  title: "Sinking Fund & CD Ladder Calculator",
  category: "saving",
  icon: "bank",
  blurb: "Save for a dated bill month by month — and build a CD ladder that matures in steps.",
  lede: "A sinking fund turns a future expense into a monthly habit; a CD ladder spreads a lump sum across maturities so cash becomes available every year. Enter a goal date to see the deposit you need, then size a ladder and compare the interest each rung earns.",

  fields: [
    {
      key: "goal",
      label: "Savings goal",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      hint: "The bill, trip or purchase you are saving for.",
      group: "Sinking fund",
      slider: { min: 500, max: 100000, step: 500 },
    },
    {
      key: "months",
      label: "Months until the money is needed",
      type: "number",
      value: 24,
      min: 1,
      max: 120,
      step: 1,
      suffix: "mo",
      group: "Sinking fund",
      slider: { min: 1, max: 60, step: 1 },
    },
    {
      key: "saved",
      label: "Already saved",
      type: "money",
      value: 1000,
      min: 0,
      step: 500,
      group: "Sinking fund",
    },
    {
      key: "apy",
      label: "Savings APY",
      type: "percent",
      value: 4,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "Interest compounds monthly at a fixed rate.",
      group: "Sinking fund",
      slider: { min: 0, max: 8, step: 0.05 },
    },
    {
      key: "ladderTotal",
      label: "Amount to ladder",
      type: "money",
      value: 30000,
      min: 0,
      step: 1000,
      hint: "Split equally across the rungs.",
      group: "CD ladder",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "rungs",
      label: "Number of rungs",
      type: "select",
      value: 5,
      options: [
        { value: 3, label: "3 rungs (1–3 years)" },
        { value: 4, label: "4 rungs (1–4 years)" },
        { value: 5, label: "5 rungs (1–5 years)" },
      ],
      group: "CD ladder",
    },
    {
      key: "ladderApy",
      label: "CD rate (APY)",
      type: "percent",
      value: 4.5,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "Applied to every rung; a real ladder can lock different rates at each step.",
      group: "CD ladder",
    },
  ],

  compute(v) {
    const goal = positive(v.goal);
    const months = clamp(Math.round(toNumber(v.months)), 0, 120);
    const saved = positive(v.saved);
    const apy = clamp(toNumber(v.apy), 0, 20);

    const alreadyFunded = saved >= goal || goal === 0;
    let monthlyNeeded = 0;
    if (!alreadyFunded) {
      if (months <= 0) {
        monthlyNeeded = null;
      } else {
        const rate = apy / 100 / 12;
        const growth = Math.pow(1 + rate, months);
        const futureSaved = saved * growth;
        if (futureSaved >= goal) {
          monthlyNeeded = 0;
        } else {
          monthlyNeeded =
            rate === 0
              ? (goal - saved) / months
              : ((goal - futureSaved) * rate) / (growth - 1);
        }
      }
    }

    const deposit = monthlyNeeded === null ? 0 : Math.max(0, monthlyNeeded);
    const finishMonths = alreadyFunded ? 0 : monthlyNeeded === null ? Infinity : months;
    const finalBalance = alreadyFunded
      ? saved
      : savingsAfter({ current: saved, monthly: deposit, apy, months });
    const totalDeposits = deposit * months;
    const interestEarned = Math.max(0, finalBalance - saved - totalDeposits);

    const horizonYears = months > 0 ? Math.ceil(months / 12) : 0;
    const fundLabels = ["Now"];
    const fundValues = [saved];
    for (let year = 1; year <= horizonYears; year += 1) {
      fundLabels.push(`Year ${year}`);
      fundValues.push(
        savingsAfter({
          current: saved,
          monthly: deposit,
          apy,
          months: Math.min(months, year * 12),
        })
      );
    }

    const ladderTotal = positive(v.ladderTotal);
    const rungs = clamp(Math.round(toNumber(v.rungs) || 5), 3, 5);
    const ladderApy = clamp(toNumber(v.ladderApy), 0, 20);
    const perRung = ladderTotal / rungs;
    const ladderRows = [];
    const ladderValues = [];
    let maturityTotal = 0;
    for (let term = 1; term <= rungs; term += 1) {
      const value = compoundBalance(perRung, ladderApy, term, 1);
      maturityTotal += value;
      ladderValues.push(value);
      ladderRows.push([
        `Rung ${term}`,
        `${term} ${term === 1 ? "year" : "years"}`,
        money(perRung),
        pct(ladderApy, 2),
        money(value),
        dateFromNow(term * 12),
      ]);
    }
    const ladderInterest = Math.max(0, maturityTotal - ladderTotal);
    const blendedRate = ladderTotal > 0 ? ladderApy : 0;

    const warnings = [];
    if (goal > 0 && months <= 0) {
      warnings.push(
        "The goal date is already here, so a monthly sinking fund has no time to build. Add at least one month, or fund the goal from cash."
      );
    }
    if (goal > 0 && deposit > 0 && deposit > goal / 2) {
      warnings.push(
        `A ${money(deposit)} monthly deposit is a large share of the ${money(goal)} goal. Check that the payment fits your budget.`
      );
    }
    if (goal > 0 && saved >= goal) {
      warnings.push("The goal is already funded. Leave the money in cash or short-term savings for the date you need it.");
    }
    if (ladderTotal > 250000) {
      warnings.push(
        `FDIC insurance covers up to $250,000 per depositor, per bank, per ownership category. ${money(ladderTotal - 250000)} of this ladder would sit above that limit at a single bank.`
      );
    }

    return {
      hero: {
        label: alreadyFunded ? "Already funded" : "Monthly deposit",
        value: money(deposit),
        note: alreadyFunded
          ? `The ${money(goal)} goal is already covered by ${money(saved)} on hand.`
          : months > 0
            ? `${money(goal)} by ${dateFromNow(months)}, with ${pct(apy, 2)} APY on the balance.`
            : "Add time before the goal date to calculate a monthly deposit.",
      },
      kpis: [
        { label: "Goal", value: money(goal) },
        {
          label: "Interest earned",
          value: money(interestEarned),
          note: "On top of your deposits",
        },
        {
          label: "Finish by",
          value: Number.isFinite(finishMonths) ? dateFromNow(finishMonths) : "—",
          note: Number.isFinite(finishMonths) ? `${months} months from now` : "No date set",
        },
        {
          label: "Ladder interest",
          value: money(ladderInterest),
          note: `${rungs} rungs at ${pct(blendedRate, 2)}`,
        },
      ],
      rows: [
        { label: "Goal", value: money(goal) },
        { label: "Already saved", value: money(saved) },
        { label: "Months until needed", value: String(months) },
        { label: "Savings APY", value: pct(apy, 2) },
        { label: "Monthly deposit", value: money(deposit) },
        { label: "Total deposits", value: money(totalDeposits) },
        { label: "Interest earned", value: money(interestEarned) },
        { label: "Balance at the goal date", value: money(finalBalance), total: true },
        { label: "Ladder amount", value: money(ladderTotal) },
        { label: "Amount per rung", value: money(perRung) },
        { label: "Ladder value at maturity", value: money(maturityTotal) },
        { label: "Ladder interest", value: money(ladderInterest) },
        { label: "Blended rung rate", value: pct(blendedRate, 2) },
      ],
      breakdownTitle: "The savings plan",
      warnings,
      charts: [
        {
          type: "line",
          title: "Sinking fund balance vs. goal",
          subtitle:
            "Monthly deposits with interest compounded at the assumed APY. The dashed line is the goal.",
          labels: fundLabels,
          fmt: "money",
          reference: { value: goal, label: "Goal" },
          series: [{ name: "Balance", values: fundValues, fill: true }],
        },
        {
          type: "bar",
          title: "CD ladder maturities",
          subtitle:
            "Each rung is an equal deposit held for a different term. Longer rungs earn more interest but stay locked up.",
          labels: ladderRows.map((row) => row[0]),
          fmt: "money",
          series: [{ name: "Value at maturity", values: ladderValues }],
        },
      ],
      tables: [
        {
          title: "Sinking fund by year",
          columns: ["Year", "Deposits so far", "Balance", "Still to save"],
          rows: fundLabels.map((label, index) => {
            const years = index;
            const deposited = Math.min(months, years * 12) * deposit;
            const balance = fundValues[index];
            return [label, money(deposited), money(balance), money(Math.max(0, goal - balance))];
          }),
        },
        {
          title: `CD ladder — ${rungs} rungs`,
          columns: ["Rung", "Term", "Deposit", "Rate", "Value at maturity", "Matures"],
          rows: ladderRows,
        },
      ],
      links: [
        {
          label: "Compare a single CD",
          description: "See the maturity value, APY and early-withdrawal penalty for one certificate.",
          href: "#/cd",
        },
        {
          label: "Build a high-yield savings plan",
          description: "Run the same goal with a monthly deposit and a variable APY.",
          href: "#/savings-goal",
        },
        {
          label: "Keep an emergency fund liquid",
          description: "Money you may need this year does not belong in a laddered CD.",
          href: "#/emergency-fund",
        },
      ],
      notes: [
        "The monthly deposit is solved so the balance reaches the goal at the end of the chosen month, with interest compounded monthly at the fixed APY.",
        "The goal date is approximate. Statement cycles, weekends and bank transfer times can shift the exact finish, so leave a small buffer.",
        "CD interest is taxable as ordinary income in the year it is credited, even if you leave it in the CD. No tax is deducted here.",
        "CD rates are fixed for the term. If rates rise, the ladder's early rungs miss the higher rates; if rates fall, those rungs are protected. That trade-off is the point of a ladder.",
        "Early withdrawal can cost several months of interest or part of the principal. Only ladder money you are confident you will not need before maturity.",
        "FDIC insurance covers up to $250,000 per depositor, per bank, per ownership category. A large ladder may need more than one bank, or a different ownership category, to stay fully insured.",
        "The ladder uses the same rate for every rung and annual compounding. A real ladder often locks a different rate at each step, which changes the blended return.",
        "This is a savings estimate, not a bank quote. Confirm the APY, term, minimum deposit and penalty with the institution before opening a CD.",
      ],
    };
  },
};
