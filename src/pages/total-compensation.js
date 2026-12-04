import { STATES } from "../lib/state-tax.js";
import { estimateTakeHome } from "../lib/take-home.js";
import { money, pct, signedMoney } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

const STATE_OPTIONS = [
  { value: "none", label: "No state income tax" },
  ...STATES.map((state) => ({ value: state.code, label: state.name })),
];

function stateName(code) {
  if (code === "none") return "No state income tax";
  return STATES.find((state) => state.code === code)?.name || code;
}

function offer(values) {
  const base = nonNegative(values.base);
  const bonusPct = Math.min(100, nonNegative(values.bonusPct));
  const bonus = (base * bonusPct) / 100;
  const equity = nonNegative(values.equity);
  const matchPct = Math.min(100, nonNegative(values.matchPct));
  const match = (base * matchPct) / 100;
  const benefits = nonNegative(values.benefits);
  const healthPremium = nonNegative(values.healthPremium);
  const costIndex = Math.min(250, Math.max(50, nonNegative(values.costIndex) || 100));
  const total = base + bonus + equity + match + benefits;
  const adjustedTotal = total / (costIndex / 100);
  const cashGross = base + bonus;
  const tax = estimateTakeHome({
    gross: cashGross,
    state: values.state,
    status: values.status,
    includeFica: values.includeFica,
  });
  const takeHome = tax.takeHome;
  const netCash = takeHome - healthPremium;

  return {
    base,
    bonusPct,
    bonus,
    equity,
    matchPct,
    match,
    benefits,
    healthPremium,
    costIndex,
    total,
    adjustedTotal,
    cashGross,
    federalTax: tax.federal.tax,
    stateTax: tax.state.tax,
    fica: tax.fica,
    totalTax: tax.totalTax,
    takeHome,
    netCash,
  };
}

export default {
  id: "total-compensation",
  navTitle: "Total compensation",
  title: "Total Compensation & Offer Comparison",
  category: "planning",
  icon: "briefcase",
  blurb: "Compare offers on everything, not just the base salary.",
  lede: "A higher base salary is not always a better offer. Put two packages side by side — base, bonus, equity, retirement match, benefits and health premiums — and see the total value, the take-home difference and the base the new offer would need to match your current package.",

  fields: [
    {
      key: "currentBase",
      label: "Current base salary",
      type: "money",
      value: 95000,
      min: 0,
      step: 1000,
      group: "Current offer",
      slider: { min: 0, max: 300000, step: 1000 },
    },
    {
      key: "currentBonusPct",
      label: "Current bonus",
      type: "percent",
      value: 10,
      min: 0,
      max: 100,
      step: 1,
      hint: "Target bonus as a share of base. Bonuses are usually not guaranteed.",
      group: "Current offer",
    },
    {
      key: "currentEquity",
      label: "Current equity per year",
      type: "money",
      value: 10000,
      min: 0,
      step: 1000,
      hint: "Average annual grant value, before vesting and taxes.",
      group: "Current offer",
    },
    {
      key: "currentMatchPct",
      label: "Current 401(k) match",
      type: "percent",
      value: 4,
      min: 0,
      max: 100,
      step: 0.5,
      hint: "Employer contribution as a share of base, assuming you contribute enough to get it.",
      group: "Current offer",
    },
    {
      key: "currentBenefits",
      label: "Current employer benefits",
      type: "money",
      value: 6000,
      min: 0,
      step: 500,
      hint: "Employer-paid insurance, HSA contributions, stipends and other benefits. Not your own premiums.",
      group: "Current offer",
    },
    {
      key: "currentHealthPremium",
      label: "Current health premium you pay",
      type: "money",
      value: 2400,
      min: 0,
      step: 100,
      hint: "Annual payroll deduction for your share of the premium.",
      group: "Current offer",
    },
    {
      key: "newBase",
      label: "New base salary",
      type: "money",
      value: 110000,
      min: 0,
      step: 1000,
      group: "New offer",
      slider: { min: 0, max: 300000, step: 1000 },
    },
    {
      key: "newBonusPct",
      label: "New bonus",
      type: "percent",
      value: 10,
      min: 0,
      max: 100,
      step: 1,
      group: "New offer",
    },
    {
      key: "newEquity",
      label: "New equity per year",
      type: "money",
      value: 15000,
      min: 0,
      step: 1000,
      hint: "Average annual grant value. Startup equity is illiquid and may be worth less than the paper value.",
      group: "New offer",
    },
    {
      key: "newMatchPct",
      label: "New 401(k) match",
      type: "percent",
      value: 4,
      min: 0,
      max: 100,
      step: 0.5,
      group: "New offer",
    },
    {
      key: "newBenefits",
      label: "New employer benefits",
      type: "money",
      value: 6000,
      min: 0,
      step: 500,
      group: "New offer",
    },
    {
      key: "newHealthPremium",
      label: "New health premium you pay",
      type: "money",
      value: 3000,
      min: 0,
      step: 100,
      group: "New offer",
    },
    {
      key: "currentCostIndex",
      label: "Current local cost index",
      type: "number",
      value: 100,
      min: 50,
      max: 250,
      step: 1,
      hint: "100 = national average. Use the cost-of-living page to look up a metro.",
      group: "Location",
    },
    {
      key: "newCostIndex",
      label: "New local cost index",
      type: "number",
      value: 100,
      min: 50,
      max: 250,
      step: 1,
      hint: "The same index scale for the new location.",
      group: "Location",
    },
    {
      key: "currentState",
      label: "Current job's state",
      type: "select",
      value: "CA",
      cast: "string",
      options: STATE_OPTIONS,
      hint: "State income tax for the current offer.",
      group: "Tax estimates",
    },
    {
      key: "newState",
      label: "New job's state",
      type: "select",
      value: "CA",
      cast: "string",
      options: STATE_OPTIONS,
      hint: "State income tax for the new offer. Cost of living is separate.",
      group: "Tax estimates",
    },
    {
      key: "status",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: [
        { value: "single", label: "Single" },
        { value: "married", label: "Married filing jointly" },
        { value: "hoh", label: "Head of household" },
      ],
      group: "Tax estimates",
    },
    {
      key: "includeFica",
      label: "Include FICA",
      type: "toggle",
      value: true,
      hint: "Social Security up to the wage base, Medicare on all wages, and the additional Medicare tax above the threshold.",
      group: "Tax estimates",
    },
  ],

  compute(v) {
    const current = offer({
      base: v.currentBase,
      bonusPct: v.currentBonusPct,
      equity: v.currentEquity,
      matchPct: v.currentMatchPct,
      benefits: v.currentBenefits,
      healthPremium: v.currentHealthPremium,
      costIndex: v.currentCostIndex,
      state: v.currentState,
      status: v.status,
      includeFica: v.includeFica,
    });
    const next = offer({
      base: v.newBase,
      bonusPct: v.newBonusPct,
      equity: v.newEquity,
      matchPct: v.newMatchPct,
      benefits: v.newBenefits,
      healthPremium: v.newHealthPremium,
      costIndex: v.newCostIndex,
      state: v.newState,
      status: v.status,
      includeFica: v.includeFica,
    });

    const totalDiff = next.total - current.total;
    const totalDiffPct = current.total > 0 ? (totalDiff / current.total) * 100 : 0;
    const takeHomeDiff = next.takeHome - current.takeHome;
    const netDiff = next.netCash - current.netCash;
    const baseDiff = next.base - current.base;
    const adjustedDiff = next.adjustedTotal - current.adjustedTotal;

    const denominator = 1 + next.bonusPct / 100 + next.matchPct / 100;
    const baseToMatch = Math.max(
      0,
      denominator > 0 ? (current.total - next.equity - next.benefits) / denominator : 0
    );
    const baseToMatchDiff = baseToMatch - current.base;

    const warnings = [];
    if (current.base <= 0 && next.base <= 0) {
      warnings.push("Add at least one base salary to compare the offers.");
    }
    if (next.equity > 0 || current.equity > 0) {
      warnings.push(
        "Equity is counted at the annual grant value you enter. Vesting schedules, cliffs, dilution, liquidity and taxes at vest can make the real value much lower or later."
      );
    }
    if (next.bonusPct > 20 || current.bonusPct > 20) {
      warnings.push(
        "A large share of this package is variable pay. Bonuses can be cut, and they are usually taxed as ordinary income."
      );
    }
    if (next.healthPremium > next.takeHome && next.takeHome > 0) {
      warnings.push(
        "The new health premium is larger than the estimated take-home pay from cash compensation. Check the payroll deduction and the plan details."
      );
    }
    if (totalDiff < 0) {
      warnings.push(
        `The new offer's total compensation is ${money(Math.abs(totalDiff))} lower than the current package, even though the base salary is ${
          baseDiff >= 0 ? `higher by ${money(baseDiff)}` : `lower by ${money(Math.abs(baseDiff))}`
        }.`
      );
    }
    if (v.currentState === "none" || v.newState === "none") {
      warnings.push(
        "No state income tax is applied to at least one offer. Pick the state where each job is located if it taxes wages."
      );
    }
    if (v.currentState !== v.newState) {
      warnings.push(
        "The offers are in different states, so state income tax differs. Local taxes and state-specific benefits are not adjusted; compare housing, commuting and local taxes before deciding."
      );
    }
    if (current.costIndex !== next.costIndex) {
      warnings.push(
        `The locations have different cost indices (${current.costIndex} vs. ${next.costIndex}). The location-adjusted total divides each package by its index; it is a rough comparison, not a full budget for housing, childcare or commuting.`
      );
    }

    const rows = [
      { label: "Current total compensation", value: money(current.total) },
      { label: "New offer total compensation", value: money(next.total) },
      {
        label: "Total compensation change",
        value: `${signedMoney(totalDiff)} (${pct(totalDiffPct, 1)})`,
      },
      { label: "Current base salary", value: money(current.base) },
      { label: "New base salary", value: money(next.base) },
      { label: "Base salary change", value: signedMoney(baseDiff) },
      { label: "Current job's state", value: stateName(v.currentState) },
      { label: "New job's state", value: stateName(v.newState) },
      { label: "Current local cost index", value: String(current.costIndex) },
      { label: "New local cost index", value: String(next.costIndex) },
      { label: "Current location-adjusted total", value: money(current.adjustedTotal) },
      { label: "New location-adjusted total", value: money(next.adjustedTotal) },
      { label: "Location-adjusted change", value: signedMoney(adjustedDiff) },
      { label: "Current estimated take-home", value: money(current.takeHome) },
      { label: "New estimated take-home", value: money(next.takeHome) },
      { label: "Take-home change", value: signedMoney(takeHomeDiff) },
      { label: "Current net after health premium", value: money(current.netCash) },
      { label: "New net after health premium", value: money(next.netCash) },
      {
        label: "Base the new offer needs to match current total comp",
        value: money(baseToMatch),
        total: true,
      },
      {
        label: "Gap between that base and your current base",
        value: signedMoney(baseToMatchDiff),
      },
    ];

    const tableRows = [
      ["Base salary", money(current.base), money(next.base), signedMoney(baseDiff)],
      ["Bonus", money(current.bonus), money(next.bonus), signedMoney(next.bonus - current.bonus)],
      ["Equity per year", money(current.equity), money(next.equity), signedMoney(next.equity - current.equity)],
      ["401(k) match", money(current.match), money(next.match), signedMoney(next.match - current.match)],
      [
        "Employer benefits",
        money(current.benefits),
        money(next.benefits),
        signedMoney(next.benefits - current.benefits),
      ],
      ["Total compensation", money(current.total), money(next.total), signedMoney(totalDiff)],
      ["Gross cash pay", money(current.cashGross), money(next.cashGross), signedMoney(next.cashGross - current.cashGross)],
      [
        "Estimated federal income tax",
        money(current.federalTax),
        money(next.federalTax),
        signedMoney(next.federalTax - current.federalTax),
      ],
      [
        "Estimated state income tax",
        money(current.stateTax),
        money(next.stateTax),
        signedMoney(next.stateTax - current.stateTax),
      ],
      ["Estimated FICA", money(current.fica), money(next.fica), signedMoney(next.fica - current.fica)],
      ["Estimated take-home", money(current.takeHome), money(next.takeHome), signedMoney(takeHomeDiff)],
      [
        "Health premium you pay",
        money(current.healthPremium),
        money(next.healthPremium),
        signedMoney(next.healthPremium - current.healthPremium),
      ],
      [
        "Net after health premium",
        money(current.netCash),
        money(next.netCash),
        signedMoney(netDiff),
      ],
    ];

    return {
      hero: {
        label: "New offer total compensation",
        value: money(next.total),
        note:
          current.total > 0
            ? `${signedMoney(totalDiff)} (${pct(totalDiffPct, 1)}) versus the current package. Estimated take-home is ${
                takeHomeDiff > 0
                  ? `up ${money(takeHomeDiff)}`
                  : takeHomeDiff < 0
                    ? `down ${money(Math.abs(takeHomeDiff))}`
                    : "unchanged"
              }.`
            : "Add a current package to see the comparison.",
      },
      kpis: [
        {
          label: "Total comp change",
          value: signedMoney(totalDiff),
          note: `${pct(totalDiffPct, 1)} versus current`,
        },
        {
          label: "Take-home change",
          value: signedMoney(takeHomeDiff),
          note: "Estimated, after income tax and FICA",
        },
        {
          label: "Net after health",
          value: signedMoney(netDiff),
          note: "Take-home minus your health premium",
        },
        {
          label: "Base to match",
          value: money(baseToMatch),
          note: `With the new offer's bonus, equity and match`,
        },
        {
          label: "Location-adjusted change",
          value: signedMoney(adjustedDiff),
          note: `Cost index ${current.costIndex} vs. ${next.costIndex}`,
        },
      ],
      rows,
      breakdownTitle: "Offer comparison",
      warnings,
      charts: [
        {
          type: "stacked",
          title: "Where each package's value comes from",
          subtitle: "Base, bonus, equity, retirement match and employer benefits, added together.",
          labels: ["Current offer", "New offer"],
          fmt: "money",
          series: [
            { name: "Base", values: [current.base, next.base] },
            { name: "Bonus", values: [current.bonus, next.bonus], color: "var(--chart-2)" },
            { name: "Equity", values: [current.equity, next.equity], color: "var(--chart-3)" },
            { name: "401(k) match", values: [current.match, next.match], color: "var(--chart-4)" },
            { name: "Benefits", values: [current.benefits, next.benefits], color: "var(--chart-5)" },
          ],
        },
        {
          type: "bar",
          title: "Estimated take-home pay",
          subtitle: "Cash compensation after estimated 2026 federal and state income tax and FICA.",
          labels: ["Current offer", "New offer"],
          fmt: "money",
          series: [{ name: "Take-home", values: [current.takeHome, next.takeHome] }],
        },
      ],
      table: {
        title: "Line-by-line comparison",
        columns: ["Line", "Current offer", "New offer", "Change"],
        rows: tableRows,
      },
      links: [
        {
          label: "Check the tax estimate",
          description: "See the brackets and deductions behind these take-home figures.",
          href: "#/federal-tax",
        },
        {
          label: "Plan the retirement contribution",
          description: "Check the 2026 deferral limit and the paycheck percentage it takes.",
          href: "#/k401-max",
        },
        {
          label: "Turn take-home into a budget",
          description: "See how the new monthly pay covers needs, wants and savings.",
          href: "#/budget",
        },
        {
          label: "Compare the cost of living",
          description: "A lower salary can go further in a cheaper city. Check housing, food and transport before you compare offers.",
          href: "#/cost-of-living",
        },
      ],
      notes: [
        "Total compensation is base salary plus target bonus, annual equity value, the employer 401(k) match and the employer-paid benefits you enter. It is a valuation, not cash in your pocket.",
        "The take-home estimate applies 2026 federal and state income tax and FICA to base salary plus bonus only. Equity is left out because its tax treatment depends on grant type, vesting and sale; the employer match and benefits are also not taxed as current cash pay.",
        "Equity is valued at the average annual grant value you enter. Private-company equity can be illiquid, diluted or worth nothing, and public stock can fall before it vests. A four-year grant with a one-year cliff is not the same as cash.",
        "Bonuses are usually discretionary. A target bonus is not a promise, and the first year may be prorated. Commission and sign-on bonuses are not modeled unless you fold them into the bonus percentage.",
        "Employer benefits are counted at the value to the employer. A generous health plan may be worth more than the number you enter, while a stipend is worth less if you would not spend it.",
        "The health premium is your payroll share, not the full premium. It reduces cash flow but not the employee's taxable income in most cases.",
        "Tax figures are estimates using 2026 rules, with each offer using its own state. FICA includes Social Security up to the $184,500 wage base, Medicare on all wages, and the 0.9% additional Medicare tax above $200,000 single or $250,000 married. Local city taxes, itemized deductions, credits and pre-tax 401(k) contributions are not modeled.",
        "A state with no income tax can make a lower offer competitive, but sales, property and local taxes can offset it. The cost-of-living link compares housing and prices, not just tax.",
        "The local cost index is a rough multiplier: 100 is the national average, and a 130 area is assumed to need 30% more for the same lifestyle. The location-adjusted total divides total compensation by that index. It does not adjust each budget line separately, and it does not change the tax estimate.",
        "The base-to-match figure holds the new offer's other items fixed. It answers what base salary would make the two total packages equal, not what the employer will offer.",
      ],
    };
  },
};
