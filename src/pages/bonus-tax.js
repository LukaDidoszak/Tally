import federal2026 from "../data/tax/federal-2026.js";
import { FICA_2026, federalTax, STD_DEDUCTION } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married filing jointly" },
  { value: "hoh", label: "Head of household" },
];

const STATUS_LABEL = {
  single: "Single",
  married: "Married filing jointly",
  hoh: "Head of household",
};

const BONUS_POINTS = [5000, 10000, 20000, 50000, 100000];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function bonusMath({ bonus, regularWages, status, stateRate, ytdSupplemental, includeFica }) {
  const amount = Math.max(0, Number(bonus) || 0);
  const regular = Math.max(0, Number(regularWages) || 0);
  const ytd = Math.max(0, Number(ytdSupplemental) || 0);
  const statePct = clamp(Number(stateRate) || 0, 0, 30);
  const safeStatus = STATUS_OPTIONS.some((option) => option.value === status) ? status : "single";

  const twentyTwoRoom = Math.max(0, 1000000 - ytd);
  const atTwentyTwo = Math.min(amount, twentyTwoRoom);
  const atThirtySeven = Math.max(0, amount - twentyTwoRoom);
  const federalWithholding = atTwentyTwo * 0.22 + atThirtySeven * 0.37;

  // Both regular pay and supplemental pay already paid this year count toward
  // the Social Security wage base and the additional Medicare threshold.
  const wagesBeforeBonus = regular + ytd;
  const socialSecurity = includeFica
    ? Math.min(
        amount,
        Math.max(0, FICA_2026.socialSecurityWageBase - wagesBeforeBonus)
      ) * FICA_2026.socialSecurityRate
    : 0;
  const medicare = includeFica ? amount * FICA_2026.medicareRate : 0;
  const additionalThreshold =
    FICA_2026.additionalMedicareThreshold[safeStatus] ??
    FICA_2026.additionalMedicareThreshold.single;
  const additionalMedicare = includeFica
    ? Math.max(0, wagesBeforeBonus + amount - additionalThreshold) *
      FICA_2026.additionalMedicareRate
    : 0;
  const fica = socialSecurity + medicare + additionalMedicare;
  const state = amount * (statePct / 100);
  const totalWithheld = federalWithholding + fica + state;
  const net = Math.max(0, amount - totalWithheld);

  const standardDeduction = STD_DEDUCTION[safeStatus];
  const regularTaxable = Math.max(0, wagesBeforeBonus - standardDeduction);
  const regularTax = federalTax(regularTaxable, safeStatus).tax;
  const withBonusTax = federalTax(
    Math.max(0, wagesBeforeBonus + amount - standardDeduction),
    safeStatus
  ).tax;
  const actualFederal = withBonusTax - regularTax;
  const difference = actualFederal - federalWithholding;

  return {
    amount,
    regular,
    ytd,
    wagesBeforeBonus,
    statePct,
    status: safeStatus,
    standardDeduction,
    federalWithholding,
    atTwentyTwo,
    atThirtySeven,
    socialSecurity,
    medicare,
    additionalMedicare,
    fica,
    state,
    totalWithheld,
    net,
    actualFederal,
    difference,
  };
}

export default {
  id: "bonus-tax",
  navTitle: "Bonus withholding",
  title: "Bonus & Supplemental Wage Tax Calculator",
  category: "planning",
  icon: "wallet",
  blurb: "What the 22% flat rate withholds, what FICA takes and what the bonus really nets.",
  lede: "A bonus is often withheld at a flat 22%, but your actual marginal rate may be higher or lower. Add FICA and state withholding, compare the flat rate with the real federal tax at the margin, and see the cash that actually lands.",

  sources: [
    { label: "IRS Rev. Proc. 2025-32", url: federal2026.meta.sourceUrl },
  ],

  fields: [
    {
      key: "bonus",
      label: "Bonus or supplemental pay",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      group: "The bonus",
      slider: { min: 0, max: 100000, step: 500 },
    },
    {
      key: "regularWages",
      label: "Regular annual wages",
      type: "money",
      value: 150000,
      min: 0,
      step: 1000,
      hint: "Used for the FICA wage-base room and your marginal federal rate.",
      group: "The bonus",
      slider: { min: 0, max: 400000, step: 1000 },
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: STATUS_OPTIONS,
      group: "The bonus",
    },
    {
      key: "ytdSupplemental",
      label: "Supplemental pay already paid this year",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "The 37% rate applies after $1 million of supplemental wages in the calendar year.",
      group: "Withholding",
    },
    {
      key: "stateRate",
      label: "State withholding rate",
      type: "percent",
      value: 5,
      min: 0,
      max: 30,
      step: 0.1,
      hint: "Enter your state's supplemental-wage rate. State rules vary widely; this is not a state table.",
      group: "Withholding",
    },
    {
      key: "includeFica",
      label: "Include FICA",
      type: "toggle",
      value: true,
      hint: "Social Security up to the wage base, Medicare on all wages and the additional Medicare tax.",
      group: "Withholding",
    },
  ],

  compute(v) {
    const result = bonusMath({ ...v, status: v.filingStatus });
    const {
      amount,
      regular,
      ytd,
      wagesBeforeBonus,
      statePct,
      status,
      standardDeduction,
      federalWithholding,
      atTwentyTwo,
      atThirtySeven,
      socialSecurity,
      medicare,
      additionalMedicare,
      fica,
      state,
      totalWithheld,
      net,
      actualFederal,
      difference,
    } = result;

    const points = BONUS_POINTS.map((point) => {
      const math = bonusMath({
        bonus: point,
        regularWages: regular,
        status,
        stateRate: statePct,
        ytdSupplemental: ytd,
        includeFica: v.includeFica,
      });
      return {
        bonus: point,
        federal: math.federalWithholding,
        fica: math.fica,
        state: math.state,
        net: math.net,
        actual: math.actualFederal,
        difference: math.difference,
      };
    });

    const rows = [
      { label: "Bonus or supplemental pay", value: money(amount) },
      { label: "Regular wages", value: money(regular) },
      { label: "Supplemental pay already paid", value: money(ytd) },
      { label: "Federal withholding", value: money(federalWithholding) },
      { label: "Social Security", value: money(socialSecurity) },
      { label: "Medicare", value: money(medicare) },
      { label: "Additional Medicare", value: money(additionalMedicare) },
      { label: "State withholding", value: money(state) },
      { label: "Total withheld", value: money(totalWithheld), total: true },
      { label: "Net bonus", value: money(net) },
      { label: "Actual federal tax at the margin", value: money(actualFederal) },
      {
        label: "Withheld vs. actual federal tax",
        value:
          Math.abs(difference) < 0.5
            ? "Even"
            : difference > 0
              ? `${money(difference)} underwithheld`
              : `${money(Math.abs(difference))} overwithheld`,
      },
    ];

    const warnings = [];
    if (amount === 0) {
      warnings.push("Enter a bonus to see the withholding and net pay.");
    }
    if (atThirtySeven > 0) {
      warnings.push(
        `${money(atThirtySeven)} of the bonus is withheld at 37% because supplemental wages cross the $1 million calendar-year threshold.`
      );
    }
    if (amount > 0 && wagesBeforeBonus + amount > FICA_2026.socialSecurityWageBase) {
      warnings.push(
        `Only ${money(
          Math.max(0, FICA_2026.socialSecurityWageBase - wagesBeforeBonus)
        )} of the bonus is subject to Social Security tax; the 2026 wage base is ${money(
          FICA_2026.socialSecurityWageBase
        )}.`
      );
    }
    if (additionalMedicare > 0) {
      warnings.push(
        "The 0.9% additional Medicare tax applies to wages above $200,000 single/head of household or $250,000 married filing jointly. Your employer may not withhold it from this bonus if the threshold is not visible in payroll yet."
      );
    }
    if (Math.abs(difference) >= 0.5 && amount > 0) {
      warnings.push(
        difference > 0
          ? `At a ${pct(
              (actualFederal / amount) * 100,
              1
            )} actual federal rate, the flat 22% withholding leaves you about ${money(
              difference
            )} short. You may owe that at filing.`
          : `The flat withholding is about ${money(
              Math.abs(difference)
            )} more than the actual federal tax at the margin, so you may get that back as a refund.`
      );
    }
    if (statePct === 0 && amount > 0) {
      warnings.push("State withholding is set to 0%. Enter your state's supplemental rate if it taxes bonuses.");
    }

    return {
      hero: {
        label: "Bonus after withholding",
        value: money(net),
        note:
          amount > 0
            ? `${money(totalWithheld)} withheld from a ${money(amount)} bonus: ${money(
                federalWithholding
              )} federal, ${money(fica)} FICA and ${money(state)} state.`
            : "Enter a bonus to see what lands.",
      },
      kpis: [
        {
          label: "Federal withheld",
          value: money(federalWithholding),
          note:
            atThirtySeven > 0
              ? `22% on ${money(atTwentyTwo)} + 37% on ${money(atThirtySeven)}`
              : "22% flat supplemental rate",
        },
        {
          label: "FICA",
          value: money(fica),
          note: v.includeFica ? `Social Security ${money(socialSecurity)} + Medicare ${money(medicare + additionalMedicare)}` : "Excluded",
        },
        {
          label: "State withheld",
          value: money(state),
          note: `${pct(statePct, 1)} of the bonus`,
        },
        {
          label: "Actual federal tax",
          value: money(actualFederal),
          note:
            Math.abs(difference) < 0.5
              ? "Matches the flat withholding"
              : difference > 0
                ? `${money(difference)} more than withheld`
                : `${money(Math.abs(difference))} less than withheld`,
        },
      ],
      rows,
      breakdownTitle: "From gross bonus to net",
      warnings,
      charts: [
        {
          type: "stacked",
          title: "Where the bonus goes",
          subtitle: "Federal withholding, FICA and state withholding on this bonus.",
          labels: ["Current bonus"],
          fmt: "money",
          series: [
            { name: "Federal", values: [federalWithholding] },
            { name: "Social Security", values: [socialSecurity], color: "var(--chart-2)" },
            { name: "Medicare", values: [medicare + additionalMedicare], color: "var(--chart-3)" },
            { name: "State", values: [state], color: "var(--chart-4)" },
          ],
        },
        {
          type: "bar",
          title: "Net bonus at different sizes",
          subtitle: "Using the same regular wages, filing status and state rate.",
          labels: points.map((point) => money(point.bonus)),
          fmt: "money",
          series: [{ name: "Net bonus", values: points.map((point) => point.net) }],
        },
      ],
      table: {
        title: "Bonus withholding at different sizes",
        columns: ["Bonus", "Federal", "FICA", "State", "Net", "Actual federal", "Difference"],
        rows: points.map((point) => [
          money(point.bonus),
          money(point.federal),
          money(point.fica),
          money(point.state),
          money(point.net),
          money(point.actual),
          Math.abs(point.difference) < 0.5
            ? "Even"
            : point.difference > 0
              ? `${money(point.difference)} short`
              : `${money(Math.abs(point.difference))} over`,
        ]),
      },
      notes: [
        "Federal withholding on supplemental wages is 22% up to $1 million of supplemental wages in the calendar year and 37% above that. The $1 million threshold is per employer and year, not per bonus.",
        "The flat rate is a withholding method, not your tax rate. The actual federal tax depends on your total income, filing status, deductions and credits, so a bonus can produce a refund or a balance due.",
        "FICA applies to bonuses: 6.2% Social Security up to the 2026 wage base of $184,500, 1.45% Medicare on all wages, and 0.9% additional Medicare above $200,000 single/head of household or $250,000 married filing jointly.",
        "State supplemental withholding varies widely. Some states use a flat rate, some use your regular withholding rate, some allow an aggregate method and some have no wage tax. The state rate here is a user-entered estimate, not a state table.",
        `The actual federal tax compares the tax on ${money(wagesBeforeBonus)} of wages already paid (regular plus supplemental) with the tax on ${money(
          wagesBeforeBonus + amount
        )}, using the ${STATUS_LABEL[status]} standard deduction of ${money(standardDeduction)}. It ignores other income, pre-tax deductions, credits and estimated payments.`,
        "Local city and county income taxes are not included. Nor are payroll deductions such as 401(k) deferrals, health premiums or garnishments.",
        "If you receive multiple bonuses from the same employer, aggregate them for the $1 million threshold. The field for supplemental pay already paid this year lets you model that.",
        "This is a planning estimate, not payroll advice. Your employer's payroll system and state rules control the actual withholding.",
      ],
      links: [
        {
          label: "Check your regular take-home pay",
          description: "See the full federal, state and FICA picture without the bonus.",
          href: "#/federal-tax",
        },
        {
          label: "See what a raise does",
          description: "Compare a permanent salary increase with a one-time bonus.",
          href: "#/raise",
        },
        {
          label: "Compare total compensation",
          description: "Put the bonus alongside salary, match, equity and benefits.",
          href: "#/total-compensation",
        },
      ],
    };
  },
};
