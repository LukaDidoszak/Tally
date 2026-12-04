import { effectiveApy } from "../lib/finance.js";
import { money, pct, signedMoney } from "../lib/format.js";

const COMPOUNDING_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "annual", label: "Annually" },
  { value: "continuous", label: "Continuous" },
  { value: "simple", label: "Simple interest (no compounding)" },
];

const TIMING_OPTIONS = [
  { value: "end", label: "End of each month" },
  { value: "beginning", label: "Beginning of each month" },
];

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function positive(value) {
  return Math.max(0, toNumber(value));
}

/** Convert a nominal annual rate to an equivalent monthly rate. */
function monthlyRate(aprPct, mode) {
  const apr = positive(aprPct) / 100;
  if (mode === "quarterly") return Math.pow(1 + apr / 4, 1 / 3) - 1;
  if (mode === "annual") return Math.pow(1 + apr, 1 / 12) - 1;
  if (mode === "continuous") return Math.exp(apr / 12) - 1;
  return apr / 12;
}

function effectiveAnnualRate(aprPct, mode) {
  const apr = positive(aprPct);
  if (mode === "simple") return apr;
  if (mode === "continuous") return (Math.exp(apr / 100) - 1) * 100;
  const periods = mode === "quarterly" ? 4 : mode === "annual" ? 1 : 12;
  return effectiveApy(apr, periods);
}

function futureValue({ present, monthly, ratePct, years, mode, timing }) {
  const months = Math.max(0, Math.round(years * 12));
  const start = positive(present);
  const contribution = positive(monthly);

  if (mode === "simple") {
    // Simple interest applies to the lump sum only; contributions earn nothing.
    return start * (1 + (positive(ratePct) / 100) * years) + contribution * months;
  }

  const r = monthlyRate(ratePct, mode);
  const growth = Math.pow(1 + r, months);
  const annuity = r === 0 ? contribution * months : (contribution * (growth - 1)) / r;
  const timingFactor = timing === "beginning" ? 1 + r : 1;
  return start * growth + annuity * timingFactor;
}

function presentValueOfTarget(target, ratePct, years, mode) {
  const amount = positive(target);
  if (mode === "simple") {
    return amount / (1 + (positive(ratePct) / 100) * years);
  }
  const months = Math.max(0, Math.round(years * 12));
  const r = monthlyRate(ratePct, mode);
  return amount / Math.pow(1 + r, months);
}

function requiredMonthly({ present, target, ratePct, years, mode, timing }) {
  const months = Math.max(1, Math.round(years * 12));
  const start = positive(present);
  const goal = positive(target);
  if (goal <= start) return 0;

  if (mode === "simple") {
    const base = start * (1 + (positive(ratePct) / 100) * years);
    return Math.max(0, (goal - base) / months);
  }

  const r = monthlyRate(ratePct, mode);
  const growth = Math.pow(1 + r, months);
  const base = start * growth;
  if (goal <= base) return 0;
  if (r === 0) return (goal - base) / months;
  const annuity = (growth - 1) / r;
  const timingFactor = timing === "beginning" ? 1 + r : 1;
  return (goal - base) / (annuity * timingFactor);
}

function requiredRate({ present, monthly, target, years, mode, timing }) {
  const goal = positive(target);
  if (goal <= 0) return 0;
  if (positive(present) === 0 && positive(monthly) === 0) return null;

  const atZero = futureValue({ present, monthly, ratePct: 0, years, mode, timing });
  if (goal <= atZero) return 0;

  const atMax = futureValue({ present, monthly, ratePct: 50, years, mode, timing });
  if (atMax < goal) return null;

  let low = 0;
  let high = 50;
  for (let index = 0; index < 100; index += 1) {
    const mid = (low + high) / 2;
    if (futureValue({ present, monthly, ratePct: mid, years, mode, timing }) < goal) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function requiredYears({ present, monthly, target, ratePct, mode, timing }) {
  const goal = positive(target);
  if (goal <= positive(present)) return 0;

  const atMax = futureValue({ present, monthly, ratePct, years: 100, mode, timing });
  if (atMax < goal) return null;

  let low = 0;
  let high = 100;
  for (let index = 0; index < 100; index += 1) {
    const mid = (low + high) / 2;
    if (futureValue({ present, monthly, ratePct, years: mid, mode, timing }) < goal) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export default {
  id: "tvm",
  navTitle: "TVM workbench",
  title: "Time Value of Money Workbench",
  category: "investing",
  icon: "chart",
  blurb: "One input set, every time-value answer: FV, PV, payment, rate and years.",
  lede: "Money today is worth more than the same money later. Enter a starting balance, a monthly contribution and a target, then see the future value, the present value of the goal, and the payment, rate or time needed to get there.",

  fields: [
    {
      key: "present",
      label: "Starting amount",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      hint: "A lump sum invested today.",
      group: "Your plan",
      slider: { min: 0, max: 100000, step: 500 },
    },
    {
      key: "monthly",
      label: "Monthly contribution",
      type: "money",
      value: 500,
      min: 0,
      step: 25,
      group: "Your plan",
      slider: { min: 0, max: 3000, step: 25 },
    },
    {
      key: "target",
      label: "Target future value",
      type: "money",
      value: 500000,
      min: 0,
      step: 5000,
      hint: "The number you are trying to reach.",
      group: "Your plan",
    },
    {
      key: "rate",
      label: "Nominal annual rate",
      type: "percent",
      value: 7,
      min: 0,
      max: 20,
      step: 0.1,
      hint: "Before fees and taxes. The compounding choice converts it to an effective yield.",
      group: "Assumptions",
      slider: { min: 0, max: 15, step: 0.1 },
    },
    {
      key: "years",
      label: "Years",
      type: "number",
      value: 25,
      min: 1,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Assumptions",
      slider: { min: 1, max: 50, step: 1 },
    },
    {
      key: "compounding",
      label: "Compounding",
      type: "select",
      value: "monthly",
      cast: "string",
      options: COMPOUNDING_OPTIONS,
      hint: "Continuous compounding uses e^(rate × time); simple interest does not compound at all.",
      group: "Assumptions",
    },
    {
      key: "timing",
      label: "Contribution timing",
      type: "select",
      value: "end",
      cast: "string",
      options: TIMING_OPTIONS,
      group: "Assumptions",
    },
  ],

  compute(v) {
    const present = positive(v.present);
    const monthly = positive(v.monthly);
    const target = positive(v.target);
    const ratePct = Math.max(0, Math.min(20, toNumber(v.rate)));
    const years = Math.max(1, Math.min(60, Math.round(toNumber(v.years) || 1)));
    const mode = ["monthly", "quarterly", "annual", "continuous", "simple"].includes(v.compounding)
      ? v.compounding
      : "monthly";
    const timing = v.timing === "beginning" ? "beginning" : "end";

    const fv = futureValue({ present, monthly, ratePct, years, mode, timing });
    const months = years * 12;
    const contributed = present + monthly * months;
    const growth = fv - contributed;
    const apy = effectiveAnnualRate(ratePct, mode);
    const gap = apy - ratePct;
    const ruleOf72 = ratePct > 0 ? 72 / ratePct : Infinity;
    const targetPv = presentValueOfTarget(target, ratePct, years, mode);
    const neededMonthly = requiredMonthly({ present, target, ratePct, years, mode, timing });
    const neededRate = requiredRate({ present, monthly, target, years, mode, timing });
    const neededYears = requiredYears({ present, monthly, target, ratePct, mode, timing });
    const shortfall = Math.max(0, target - fv);
    const surplus = Math.max(0, fv - target);

    const labels = ["Now"];
    const balances = [present];
    for (let year = 1; year <= years; year += 1) {
      labels.push(`Yr ${year}`);
      balances.push(futureValue({ present, monthly, ratePct, years: year, mode, timing }));
    }

    const warnings = [];
    if (target > 0 && shortfall > 1) {
      warnings.push(
        `The plan is ${money(shortfall)} short of the ${money(target)} target. Raise the monthly contribution, the rate or the horizon to close the gap.`
      );
    }
    if (ratePct === 0 && monthly > 0) {
      warnings.push(
        "At a 0% rate the balance only grows by what you contribute. That is a useful stress test, but it ignores inflation."
      );
    }
    if (mode === "simple") {
      warnings.push(
        "Simple-interest mode pays no interest on interest and no interest on contributions, so it understates a real savings account. Use it only for comparison."
      );
    }
    if (months > 480) {
      warnings.push(
        "A horizon this long magnifies every assumption. Small changes in the rate or the contribution matter more than the exact starting balance."
      );
    }
    if (neededRate === null && target > fv) {
      warnings.push(
        "No rate up to 50% a year reaches this target with these contributions. The target needs more money or more time."
      );
    }

    const rateLabel =
      neededRate === null ? "Not reachable" : neededRate === 0 ? "Already on track" : pct(neededRate, 2);
    const yearsLabel =
      neededYears === null ? "Not reachable" : neededYears === 0 ? "Already reached" : `${neededYears.toFixed(1)} yrs`;

    return {
      hero: {
        label: `Projected balance after ${years} ${years === 1 ? "year" : "years"}`,
        value: money(fv),
        note: `${money(contributed)} contributed, ${money(Math.max(0, growth))} from growth at a ${pct(apy, 2)} effective annual yield.`,
      },
      kpis: [
        { label: "Effective APY", value: pct(apy, 2), note: `${pct(gap, 2)} above the nominal rate` },
        {
          label: "Rule of 72",
          value: Number.isFinite(ruleOf72) ? `${ruleOf72.toFixed(1)} yrs` : "—",
          note: "Years for a lump sum to double",
        },
        {
          label: "Monthly needed",
          value: target > 0 ? money(neededMonthly) : "—",
          note: target > 0 ? `To reach ${money(target)}` : "Add a target",
        },
        { label: "Rate needed", value: rateLabel, note: "To hit the target on time" },
      ],
      rows: [
        { label: "Starting amount", value: money(present) },
        { label: "Monthly contribution", value: money(monthly) },
        { label: "Contributions timed", value: timing === "beginning" ? "Start of month" : "End of month" },
        { label: "Compounding", value: COMPOUNDING_OPTIONS.find((option) => option.value === mode).label },
        { label: "Total contributed", value: money(contributed) },
        { label: "Investment growth", value: money(Math.max(0, growth)), tone: "positive" },
        { label: "Projected balance", value: money(fv), total: true },
        { label: "Target", value: target > 0 ? money(target) : "—" },
        {
          label: target > 0 ? (shortfall > 0 ? "Shortfall to target" : "Surplus over target") : "Gap to target",
          value: target > 0 ? (shortfall > 0 ? money(shortfall) : signedMoney(surplus)) : "—",
        },
        { label: "Present value of target", value: target > 0 ? money(targetPv) : "—" },
        { label: "Monthly contribution for target", value: target > 0 ? money(neededMonthly) : "—" },
        { label: "Annual rate for target", value: rateLabel },
        { label: "Years to target", value: yearsLabel },
        { label: "Effective APY", value: pct(apy, 2) },
        { label: "Rule of 72", value: Number.isFinite(ruleOf72) ? `${ruleOf72.toFixed(1)} years` : "—" },
      ],
      breakdownTitle: "The variables, solved",
      warnings,
      charts: [
        {
          type: "line",
          title: "Projected balance vs. target",
          subtitle:
            mode === "simple"
              ? "Simple interest: the lump sum grows linearly and contributions stay flat."
              : "Contributions and growth at the chosen compounding frequency.",
          labels,
          fmt: "money",
          reference: target > 0 ? { value: target, label: "Target" } : null,
          series: [{ name: "Projected balance", values: balances, fill: true }],
        },
        {
          type: "stacked",
          title: "What the ending balance is made of",
          subtitle: "Your contributions and the growth on top of them.",
          labels: [`Year ${years}`],
          fmt: "money",
          series: [
            { name: "Contributions", values: [contributed] },
            { name: "Growth", values: [Math.max(0, growth)], color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Year-by-year balance",
        columns: ["Year", "Contributed", "Balance", "Growth"],
        rows: Array.from({ length: years }, (_, index) => {
          const year = index + 1;
          const balance = futureValue({ present, monthly, ratePct, years: year, mode, timing });
          const putIn = present + monthly * year * 12;
          return [`Year ${year}`, money(putIn), money(balance), money(Math.max(0, balance - putIn))];
        }),
      },
      notes: [
        "The nominal rate is converted to an equivalent monthly rate before any monthly math. Quarterly and annual compounding therefore produce a higher effective APY than the same nominal rate compounded monthly; continuous compounding uses e^(rate × time).",
        "Contributions are level. They are added at the end of each month by default; choosing the beginning of the month makes each contribution earn one extra month and raises the ending balance.",
        "Simple-interest mode applies interest to the starting lump sum only. It pays nothing on the monthly contributions and never earns interest on interest. It is included for comparison, not as a savings-account model.",
        "The target solves are independent: the required monthly contribution holds the rate and years fixed, the required rate holds the contribution and years fixed, and the required years holds the rate and contribution fixed. Changing one assumption changes every answer.",
        "The present value of the target discounts it at the effective annual rate. It answers a different question from the future value: what a future goal is worth in today's dollars.",
        "Fees, fund expense ratios, taxes and inflation are not deducted. A 1% annual fee can remove a meaningful share of the growth over a long horizon.",
        "Returns are applied smoothly at a constant rate. Real investments fall and stall; this is a planning tool, not a forecast.",
      ],
      links: [
        {
          label: "Model a monthly investing habit",
          description: "The quick growth projection shows one plan's balance path in today's dollars without the solver modes.",
          href: "#/investing",
        },
        {
          label: "Compare a bank CD",
          description: "See how a fixed rate and a fixed term change the same compounding math.",
          href: "#/cd",
        },
        {
          label: "Check what inflation does",
          description: "Convert a future balance into today's purchasing power.",
          href: "#/inflation",
        },
      ],
    };
  },
};
