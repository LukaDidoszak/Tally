import { data as SS_DATA, meta as SS_META } from "../data/benefits/social-security-2026.js";
import { ageLabel, benefitProfile, breakEvenAge, cumulativeBenefit } from "../lib/social-security.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Parse one covered-earnings amount per line, accepting labels and currency marks. */
export function parseEarningsHistory(raw) {
  const values = [];
  for (const line of String(raw ?? "").split(/\r?\n/)) {
    const numbers = line.replace(/[$,_]/g, "").match(/\d+(?:\.\d+)?/g);
    if (!numbers?.length) continue;
    const value = Number(numbers[numbers.length - 1]);
    if (Number.isFinite(value) && value > 0) values.push(value);
  }
  return values;
}

export default {
  id: "social-security",
  navTitle: "Social Security",
  title: "Social Security Benefit & Claiming Calculator",
  category: "planning",
  icon: "withdraw",
  blurb: "Your benefit at 62, at full retirement age, or at 70 — and the break-even.",
  lede: "Social Security can start as early as 62 or grow until 70. Start with a quick salary estimate or paste your earnings history, then compare claiming ages and see how long each strategy takes to catch up.",

  sources: [
    { label: "SSA 2026 COLA fact sheet", url: SS_META.sourceUrl },
    { label: "SSA earnings statement", url: "https://www.ssa.gov/myaccount/" },
    { label: "CMS 2026 Medicare premiums", url: SS_META.extractUrl },
  ],

  fields: [
    {
      key: "birthYear",
      label: "Birth year",
      type: "number",
      value: 1965,
      min: 1930,
      max: 2010,
      step: 1,
      hint: "Full retirement age is 67 for people born in 1960 or later.",
      group: "You",
    },
    {
      key: "estimateMode",
      label: "How should we estimate your earnings?",
      type: "select",
      value: "quick",
      cast: "string",
      options: [
        { value: "quick", label: "Quick estimate from my current salary" },
        { value: "history", label: "Use my earnings history" },
      ],
      hint: "Quick is deliberately rough. History is closer if you have your SSA statement or old W-2s.",
      group: "Your earnings",
    },
    {
      key: "currentSalary",
      label: "Current covered salary",
      type: "money",
      value: 85000,
      min: 0,
      step: 1000,
      hint: `Treated as your covered earnings for each year worked. The 2026 wage base is ${money(
        SS_DATA.wageBase
      )}.`,
      group: "Your earnings",
      slider: { min: 0, max: 250000, step: 1000 },
      showWhen: (v) => v.estimateMode !== "history",
    },
    {
      key: "yearsWorked",
      label: "Years of covered work",
      type: "number",
      value: 35,
      min: 0,
      max: 35,
      step: 1,
      suffix: "yrs",
      hint: "Years with no covered earnings count as zero in the 35-year average.",
      group: "Your earnings",
      slider: { min: 0, max: 35, step: 1 },
      showWhen: (v) => v.estimateMode !== "history",
    },
    {
      key: "earningsHistory",
      label: "Covered earnings by year",
      type: "textarea",
      value: "",
      rows: 7,
      placeholder: "One amount per line, oldest first. Labels are fine:\n2014: 42000\n2015: 44500\n2016: 47000",
      hint: "Paste up to 35+ years. The estimate uses the highest 35 amounts, capped at the 2026 wage base; it does not wage-index older years the way SSA does.",
      group: "Your earnings",
      showWhen: (v) => v.estimateMode === "history",
    },
    {
      key: "claimAge",
      label: "Claiming age",
      type: "number",
      value: 67,
      min: 62,
      max: 70,
      step: 0.1,
      suffix: "yrs",
      hint: "Early claiming permanently reduces the benefit; delayed credits stop at 70.",
      group: "Your claim",
      slider: { min: 62, max: 70, step: 0.1 },
    },
    {
      key: "lifeExpectancy",
      label: "Life expectancy",
      type: "number",
      value: 90,
      min: 70,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "Used for the cumulative comparison, not a prediction.",
      group: "Your claim",
    },
  ],

  compute(v) {
    const birthYear = Math.round(clamp(toNumber(v.birthYear), 1930, 2010));
    const mode = v.estimateMode === "history" ? "history" : "quick";
    const salary = Math.max(0, toNumber(v.currentSalary));
    const yearsWorked = Math.round(clamp(toNumber(v.yearsWorked), 0, 35));
    const history = parseEarningsHistory(v.earningsHistory);
    const topHistory = history.slice().sort((a, b) => b - a).slice(0, 35);
    const coveredSalary = Math.min(salary, SS_DATA.wageBase);
    const historyCapped = topHistory.map((value) => Math.min(value, SS_DATA.wageBase));
    const earnings =
      mode === "history"
        ? historyCapped.reduce((sum, value) => sum + value, 0) / 35
        : (coveredSalary * yearsWorked) / 35;
    const claimAge = clamp(toNumber(v.claimAge), 62, 70);
    const lifeExpectancy = Math.round(clamp(toNumber(v.lifeExpectancy), 70, 100));
    const profile = benefitProfile({ birthYear, averageAnnualEarnings: earnings, claimAge });
    const fraAge = profile.fra.years + profile.fra.months / 12;

    const at62 = benefitProfile({ birthYear, averageAnnualEarnings: earnings, claimAge: 62 });
    const atFra = benefitProfile({ birthYear, averageAnnualEarnings: earnings, claimAge: fraAge });
    const at70 = benefitProfile({ birthYear, averageAnnualEarnings: earnings, claimAge: 70 });

    const breakEven62Fra = breakEvenAge(
      { monthly: at62.displayMonthly, startAge: 62 },
      { monthly: atFra.displayMonthly, startAge: fraAge }
    );
    const breakEvenFra70 = breakEvenAge(
      { monthly: atFra.displayMonthly, startAge: fraAge },
      { monthly: at70.displayMonthly, startAge: 70 }
    );
    const breakEven62_70 = breakEvenAge(
      { monthly: at62.displayMonthly, startAge: 62 },
      { monthly: at70.displayMonthly, startAge: 70 }
    );

    const ages = [];
    const cumulative62 = [];
    const cumulativeFra = [];
    const cumulative70 = [];
    for (let age = 62; age <= lifeExpectancy; age += 1) {
      ages.push(age);
      cumulative62.push(cumulativeBenefit(at62.displayMonthly, 62, age));
      cumulativeFra.push(cumulativeBenefit(atFra.displayMonthly, fraAge, age));
      cumulative70.push(cumulativeBenefit(at70.displayMonthly, 70, age));
    }

    const selectedTotal = cumulativeBenefit(profile.displayMonthly, claimAge, lifeExpectancy);
    const warnings = [];
    if (profile.capped) {
      warnings.push(
        `The PIA formula would produce ${money(profile.rawPia)} a month, above the 2026 maximum of ${money(
          profile.pia
        )} for a worker retiring at full retirement age. This estimate caps it there.`
      );
    }
    if (earnings === 0 && mode === "quick") {
      warnings.push("Enter a covered salary above $0 to estimate a benefit.");
    }
    if (mode === "quick" && yearsWorked < 35) {
      warnings.push(
        `Quick mode counts ${35 - yearsWorked} year${35 - yearsWorked === 1 ? "" : "s"} with no covered earnings. That is conservative; switch to earnings history if you worked earlier.`
      );
    }
    if (mode === "quick" && salary > SS_DATA.wageBase) {
      warnings.push(
        `Salary above the ${money(SS_DATA.wageBase)} 2026 wage base is capped; Social Security taxes only covered earnings up to that amount.`
      );
    }
    if (mode === "history" && history.length === 0) {
      warnings.push("Paste at least one year of covered earnings, one amount per line.");
    }
    if (mode === "history" && history.length > 0 && history.length < 35) {
      warnings.push(
        `You entered ${history.length} year${history.length === 1 ? "" : "s"}. The estimate divides by 35, so the remaining years count as zero. SSA uses your highest 35 indexed years.`
      );
    }
    if (mode === "history" && history.length > 35) {
      warnings.push(`Only the highest 35 of ${history.length} years entered are used.`);
    }
    if (mode === "history" && topHistory.some((value) => value > SS_DATA.wageBase)) {
      warnings.push(
        `Earnings above the ${money(SS_DATA.wageBase)} 2026 wage base are capped before averaging.`
      );
    }
    if (birthYear > 1964) {
      warnings.push(
        "This estimate applies the 2026 PIA bend points and maximum to every birth year. Someone first eligible after 2026 will use that year's bend points, wage base and maximum, so the result is a 2026-rule planning estimate."
      );
    }
    if (claimAge < fraAge) {
      warnings.push(
        `Claiming at ${claimAge.toFixed(1)} is ${profile.monthsEarly} months early and permanently reduces the monthly benefit by ${pct(
          Math.abs(profile.adjustmentPct),
          1
        )}.`
      );
    }
    if (claimAge > fraAge) {
      warnings.push(
        `Delayed retirement credits add ${pct(profile.adjustmentPct, 1)} by claiming at ${claimAge.toFixed(
          1
        )}. Credits stop at 70.`
      );
    }
    if (breakEven62Fra !== null && lifeExpectancy < breakEven62Fra) {
      warnings.push(
        `At a life expectancy of ${lifeExpectancy}, claiming at 62 stays ahead of full retirement age in this simple comparison.`
      );
    }
    if (breakEvenFra70 !== null && lifeExpectancy < breakEvenFra70) {
      warnings.push(
        `At a life expectancy of ${lifeExpectancy}, full retirement age stays ahead of claiming at 70 in this simple comparison.`
      );
    }

    const fraText = `${profile.fra.years}${profile.fra.months ? ` and ${profile.fra.months} months` : ""}`;
    const adjustmentText =
      profile.adjustmentPct === 0
        ? "None"
        : `${profile.adjustmentPct > 0 ? "+" : "−"}${pct(Math.abs(profile.adjustmentPct), 1)}`;
    const breakEvenText = (value) => (value === null ? "After age 100" : `Age ${ageLabel(value)}`);

    return {
      hero: {
        label: `Monthly benefit at ${claimAge.toFixed(claimAge % 1 === 0 ? 0 : 1)}`,
        value: money(profile.displayMonthly),
        note: `${money(profile.annual)} a year. Full retirement age is ${fraText}; the primary insurance amount is ${money(
          profile.pia,
          2
        )}.`,
      },
      kpis: [
        {
          label: "Primary insurance amount",
          value: money(profile.pia, 2),
          note: `At full retirement age (${fraText})`,
        },
        {
          label: "Claiming adjustment",
          value: adjustmentText,
          note:
            profile.adjustmentPct === 0
              ? "Claiming at full retirement age"
              : profile.adjustmentPct > 0
                ? `${profile.monthsLate} months of delayed credits`
                : `${profile.monthsEarly} months early`,
        },
        {
          label: "62 vs. FRA break-even",
          value: breakEvenText(breakEven62Fra),
          note: "Before this age, claiming at 62 wins",
        },
        {
          label: "Annual benefit",
          value: money(profile.annual),
          note: `${money(selectedTotal)} by age ${lifeExpectancy}`,
        },
      ],
      rows: [
        { label: "Birth year", value: `${birthYear}` },
        { label: "Full retirement age", value: fraText },
        {
          label: "Estimate method",
          value: mode === "history" ? "Earnings history" : "Quick salary estimate",
        },
        {
          label: "Covered earnings used",
          value:
            mode === "history"
              ? `${topHistory.length} highest year${topHistory.length === 1 ? "" : "s"} of ${history.length} entered`
              : `${money(coveredSalary)} for ${yearsWorked} of 35 years`,
        },
        { label: "Average annual covered earnings", value: money(earnings) },
        { label: "Average indexed monthly earnings (AIME)", value: money(profile.aime, 2) },
        { label: "Primary insurance amount (PIA)", value: money(profile.pia, 2) },
        { label: "Claiming age", value: `${claimAge.toFixed(claimAge % 1 === 0 ? 0 : 1)}` },
        { label: "Claiming adjustment", value: adjustmentText },
        { label: "Monthly benefit", value: money(profile.displayMonthly) },
        { label: "Annual benefit", value: money(profile.annual) },
        {
          label: `Cumulative benefit to age ${lifeExpectancy}`,
          value: money(selectedTotal),
          total: true,
        },
        { label: "Break-even: age 62 vs. FRA", value: breakEvenText(breakEven62Fra) },
        { label: "Break-even: FRA vs. age 70", value: breakEvenText(breakEvenFra70) },
        { label: "Break-even: age 62 vs. age 70", value: breakEvenText(breakEven62_70) },
      ],
      breakdownTitle: "How the benefit is built",
      warnings,
      charts: [
        {
          type: "line",
          title: "Cumulative benefits by claiming age",
          subtitle: "No cost-of-living adjustments or discounting; the lines cross at the break-even ages.",
          labels: ages.map((age) => `${age}`),
          fmt: "money",
          series: [
            { name: "Claim at 62", values: cumulative62, color: "var(--chart-2)" },
            { name: `Claim at FRA (${fraText})`, values: cumulativeFra, fill: true },
            { name: "Claim at 70", values: cumulative70, color: "var(--chart-3)", dash: true },
          ],
        },
      ],
      tables: [
        {
          title: "Claiming strategy comparison",
          columns: ["Strategy", "Claim age", "Monthly", "Annual", `Cumulative to ${lifeExpectancy}`],
          rows: [
            [
              "Early",
              "62",
              money(at62.displayMonthly),
              money(at62.annual),
              money(cumulativeBenefit(at62.displayMonthly, 62, lifeExpectancy)),
            ],
            [
              "Full retirement age",
              fraText,
              money(atFra.displayMonthly),
              money(atFra.annual),
              money(cumulativeBenefit(atFra.displayMonthly, fraAge, lifeExpectancy)),
            ],
            [
              "Delayed",
              "70",
              money(at70.displayMonthly),
              money(at70.annual),
              money(cumulativeBenefit(at70.displayMonthly, 70, lifeExpectancy)),
            ],
            [
              "Your selection",
              claimAge.toFixed(claimAge % 1 === 0 ? 0 : 1),
              money(profile.displayMonthly),
              money(profile.annual),
              money(selectedTotal),
            ],
          ],
        },
        {
          title: "Cumulative benefits by age",
          columns: ["Age", "Claim at 62", `Claim at FRA`, "Claim at 70"],
          rows: ages.map((age, index) => [
            `${age}`,
            money(cumulative62[index]),
            money(cumulativeFra[index]),
            money(cumulative70[index]),
          ]),
        },
      ],
      notes: [
        "Quick mode treats your current salary as covered earnings for each year worked and counts missing years as zero. Earnings-history mode uses the highest 35 amounts you paste, caps each at the 2026 wage base and divides by 35. Neither mode wage-indexes older earnings, so use your SSA statement for the real record.",
        "The AIME here is a simplified average annual covered earnings figure divided by 12, capped at the 2026 wage base. SSA actually indexes your highest 35 years, drops the lowest years and rounds AIME down to the dollar, so a real benefit can differ.",
        "The 2026 bend points and maximum are applied to every birth year on this page. A benefit first claimed in a later year will use that year's bend points and wage base, so treat this as a 2026-rule estimate for planning, not a benefit statement.",
        "The PIA formula uses the 2026 bend points: 90% of the first $1,286 of AIME, 32% from $1,286 to $7,749, and 15% above that. The result is rounded down to the next dime and capped at $4,152 a month for a worker retiring at full retirement age in 2026.",
        "Claiming before full retirement age permanently reduces the benefit by 5/9 of 1% per month for the first 36 months and 5/12 of 1% for additional months. Delayed credits add 2/3 of 1% per month, up to age 70.",
        "The cumulative chart and break-even ages assume no cost-of-living adjustments, no taxes, no spousal or survivor benefits, and no earnings test. They also ignore the time value of money; a dollar received at 62 is worth more than a dollar received at 80.",
        "Social Security benefits may be partly taxable, and Medicare premiums can be higher at higher incomes. Those are modeled on the separate Social Security taxation and IRMAA page.",
        "Your health, work plans, other income, marital status and survivor benefits can matter more than a break-even age. This is a planning estimate, not a benefit statement.",
      ],
      links: [
        {
          label: "Check the tax on your benefit",
          description: "See provisional income, taxable Social Security and Medicare IRMAA.",
          href: "#/social-security-tax",
        },
        {
          label: "Plan the rest of retirement",
          description: "Test how long a portfolio lasts alongside your benefit.",
          href: "#/retirement-withdrawal",
        },
        {
          label: "Estimate your income tax",
          description: "Add other income and see the federal bracket.",
          href: "#/federal-tax",
        },
        {
          label: "Open your SSA statement",
          description: "See your actual covered earnings record and benefit estimate at ssa.gov.",
          href: "https://www.ssa.gov/myaccount/",
        },
      ],
    };
  },
};
