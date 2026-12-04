import { money, pct } from "../lib/format.js";
import { irmaaBand } from "../lib/social-security.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "retirement-healthcare",
  navTitle: "Retirement healthcare",
  title: "Healthcare Costs in Retirement",
  category: "planning",
  icon: "shield",
  blurb: "The pre-Medicare bridge, Medicare premiums, IRMAA and long-term care.",
  lede: "Healthcare is one of the largest and least predictable retirement costs. This page adds up the bridge from retirement to Medicare, the premiums and out-of-pocket spending once Medicare starts, the IRMAA surcharge at higher incomes, and any long-term care you want to plan for — then compares the total with your HSA.",

  fields: [
    {
      key: "currentAge",
      label: "Current age",
      type: "number",
      value: 60,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      group: "Timeline",
      slider: { min: 45, max: 80, step: 1 },
    },
    {
      key: "retirementAge",
      label: "Planned retirement age",
      type: "number",
      value: 62,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      group: "Timeline",
      slider: { min: 45, max: 80, step: 1 },
    },
    {
      key: "medicareAge",
      label: "Medicare start age",
      type: "number",
      value: 65,
      min: 55,
      max: 80,
      step: 1,
      suffix: "yrs",
      hint: "Medicare generally starts at 65. Earlier eligibility is possible with disability or ESRD.",
      group: "Timeline",
    },
    {
      key: "lifeExpectancy",
      label: "Life expectancy for planning",
      type: "number",
      value: 90,
      min: 40,
      max: 110,
      step: 1,
      suffix: "yrs",
      group: "Timeline",
      slider: { min: 65, max: 105, step: 1 },
    },
    {
      key: "acaPremiumMonthly",
      label: "Pre-Medicare health premium",
      type: "money",
      value: 850,
      min: 0,
      step: 25,
      hint: "The full monthly premium before any ACA premium tax credit. Subsidies are not modeled here.",
      group: "Before Medicare",
    },
    {
      key: "acaOutOfPocketAnnual",
      label: "Pre-Medicare out-of-pocket costs",
      type: "money",
      value: 6000,
      min: 0,
      step: 250,
      hint: "Deductibles, copays, coinsurance and dental or vision not included in the premium.",
      group: "Before Medicare",
    },
    {
      key: "medicarePartBMonthly",
      label: "Medicare Part B premium",
      type: "money",
      value: 202.9,
      min: 0,
      step: 1,
      hint: "The 2026 standard Part B premium is $202.90 a month. IRMAA is added separately.",
      group: "Medicare",
    },
    {
      key: "partDMonthly",
      label: "Part D prescription premium",
      type: "money",
      value: 40,
      min: 0,
      step: 1,
      group: "Medicare",
    },
    {
      key: "medigapMonthly",
      label: "Medigap or Medicare Advantage premium",
      type: "money",
      value: 150,
      min: 0,
      step: 5,
      hint: "A supplement or Advantage plan premium. Advantage plans may have different copays instead.",
      group: "Medicare",
    },
    {
      key: "medicareOutOfPocketAnnual",
      label: "Medicare out-of-pocket costs",
      type: "money",
      value: 4500,
      min: 0,
      step: 250,
      hint: "Copays, coinsurance, dental, vision, hearing and items Medicare does not cover.",
      group: "Medicare",
    },
    {
      key: "magi",
      label: "Modified adjusted gross income",
      type: "money",
      value: 140000,
      min: 0,
      step: 5000,
      hint: "IRMAA uses MAGI from two years before the premium year. This is the income figure to enter.",
      group: "Medicare",
      slider: { min: 0, max: 600000, step: 5000 },
    },
    {
      key: "filingStatus",
      label: "Tax filing status",
      type: "select",
      cast: "string",
      value: "single",
      options: [
        { value: "single", label: "Single or head of household" },
        { value: "married", label: "Married filing jointly" },
      ],
      group: "Medicare",
    },
    {
      key: "ltcAnnual",
      label: "Long-term care cost per year",
      type: "money",
      value: 0,
      min: 0,
      step: 5000,
      hint: "Assisted living, home care or nursing home costs. Set to zero to leave long-term care out.",
      group: "Long-term care",
    },
    {
      key: "ltcYears",
      label: "Years of long-term care to plan for",
      type: "number",
      value: 0,
      min: 0,
      max: 20,
      step: 1,
      suffix: "yrs",
      hint: "A common planning assumption is two to three years, but the tail can be much longer.",
      group: "Long-term care",
    },
    {
      key: "hsaBalance",
      label: "HSA balance available for healthcare",
      type: "money",
      value: 50000,
      min: 0,
      step: 1000,
      hint: "HSAs can pay qualified medical expenses, including some Medicare premiums, tax-free.",
      group: "Funding",
    },
  ],

  compute(v) {
    const currentAge = clamp(Math.round(toNumber(v.currentAge) || 60), 18, 100);
    const retirementAge = clamp(Math.round(toNumber(v.retirementAge) || currentAge), 18, 100);
    const medicareAge = clamp(Math.round(toNumber(v.medicareAge) || 65), 55, 80);
    const lifeExpectancy = Math.max(
      currentAge,
      clamp(Math.round(toNumber(v.lifeExpectancy) || 90), 40, 110)
    );
    const coverageStart = Math.max(currentAge, retirementAge);
    const bridgeYears = Math.max(0, medicareAge - coverageStart);
    const retirementYears = Math.max(0, lifeExpectancy - coverageStart);
    const medicareYears = Math.max(0, lifeExpectancy - Math.max(currentAge, medicareAge));

    const acaPremiumAnnual = nonNegative(v.acaPremiumMonthly) * 12;
    const acaOutOfPocket = nonNegative(v.acaOutOfPocketAnnual);
    const acaAnnual = acaPremiumAnnual + acaOutOfPocket;
    const bridgeCost = bridgeYears * acaAnnual;

    const partBMonthly = nonNegative(v.medicarePartBMonthly);
    const partDMonthly = nonNegative(v.partDMonthly);
    const medigapMonthly = nonNegative(v.medigapMonthly);
    const medicareOutOfPocket = nonNegative(v.medicareOutOfPocketAnnual);
    const magi = nonNegative(v.magi);
    const status = v.filingStatus === "married" ? "married" : "single";
    const band = irmaaBand(magi, status);
    const irmaaAnnual = Math.max(0, band.annualSurcharge);
    const baseMedicareAnnual = (partBMonthly + partDMonthly + medigapMonthly) * 12;
    const medicareAnnual = baseMedicareAnnual + irmaaAnnual + medicareOutOfPocket;
    const lifetimeMedicare = medicareYears * medicareAnnual;

    const ltcYears = Math.min(
      Math.max(0, Math.round(toNumber(v.ltcYears))),
      Math.max(0, retirementYears)
    );
    const ltcAnnual = nonNegative(v.ltcAnnual);
    const ltcTotal = ltcYears * ltcAnnual;

    const lifetimeHealthcare = bridgeCost + lifetimeMedicare + ltcTotal;
    const hsaBalance = nonNegative(v.hsaBalance);
    const hsaCoverage =
      lifetimeHealthcare > 0 ? Math.min(100, (hsaBalance / lifetimeHealthcare) * 100) : 100;
    const hsaShortfall = Math.max(0, lifetimeHealthcare - hsaBalance);
    const yearsToRetirement = Math.max(0, retirementAge - currentAge);
    const annualSaveNeeded =
      yearsToRetirement > 0
        ? hsaShortfall / yearsToRetirement
        : hsaShortfall;

    const chartLabels = [];
    const chartValues = [];
    for (let age = currentAge; age <= lifeExpectancy; age += 1) {
      let cost = 0;
      if (age >= Math.max(currentAge, medicareAge)) cost = medicareAnnual;
      else if (age >= coverageStart) cost = acaAnnual;
      if (ltcYears > 0 && age >= lifeExpectancy - ltcYears && age >= coverageStart) {
        cost += ltcAnnual;
      }
      chartLabels.push(`${age}`);
      chartValues.push(cost);
    }
    if (chartLabels.length === 0) {
      chartLabels.push(`${currentAge}`);
      chartValues.push(0);
    }

    const warnings = [];
    if (band.index > 0) {
      warnings.push(
        `A MAGI of ${money(magi)} falls in IRMAA band ${band.index + 1}. The surcharge adds about ${money(
          irmaaAnnual
        )} a year to Part B and Part D premiums, based on income from two years earlier.`
      );
    }
    if (bridgeYears > 0) {
      warnings.push(
        `You need non-Medicare coverage for ${bridgeYears} year${
          bridgeYears === 1 ? "" : "s"
        } before age ${medicareAge}. The modeled cost is ${money(
          bridgeCost
        )}, and ACA premium tax credits are not included.`
      );
    }
    if (ltcAnnual === 0 || ltcYears === 0) {
      warnings.push(
        "Long-term care is set to zero. Medicare does not pay for most nursing home or assisted living care, so a long illness could add a large unmodeled cost."
      );
    }
    if (hsaCoverage < 100 && lifetimeHealthcare > 0) {
      warnings.push(
        `The HSA covers ${pct(hsaCoverage, 0)} of the modeled lifetime cost, leaving about ${money(
          hsaShortfall
        )} to fund from other savings or income.`
      );
    }
    if (retirementAge < currentAge) {
      warnings.push(
        "The planned retirement age is before the current age, so the bridge is measured from today. Update the retirement age if you are still working."
      );
    }
    if (lifeExpectancy <= currentAge) {
      warnings.push(
        "Life expectancy is at or below the current age, so no future healthcare years are included in this estimate."
      );
    }
    if (medicareAge !== 65) {
      warnings.push(
        `The model starts Medicare at ${medicareAge}. Most people enroll at 65; earlier eligibility requires disability, ESRD or another qualifying condition.`
      );
    }

    return {
      hero: {
        label: "Lifetime healthcare cost in today's dollars",
        value: money(lifetimeHealthcare),
        note: `From age ${currentAge} to ${lifeExpectancy}, including ${
          bridgeYears > 0 ? `${bridgeYears} bridge year${bridgeYears === 1 ? "" : "s"}, ` : ""
        }${medicareYears} Medicare year${medicareYears === 1 ? "" : "s"}${
          ltcYears > 0 ? ` and ${ltcYears} year${ltcYears === 1 ? "" : "s"} of long-term care` : ""
        }.`,
      },
      kpis: [
        {
          label: "Pre-Medicare bridge",
          value: money(bridgeCost),
          note: `${bridgeYears} years at ${money(acaAnnual)} a year`,
        },
        {
          label: "Medicare cost per year",
          value: money(medicareAnnual),
          note: irmaaAnnual > 0 ? `Includes ${money(irmaaAnnual)} of IRMAA` : "No IRMAA surcharge",
        },
        {
          label: "Lifetime total",
          value: money(lifetimeHealthcare),
          note: `${medicareYears} Medicare years plus long-term care`,
        },
        {
          label: "HSA coverage",
          value: pct(hsaCoverage, 0),
          note: hsaBalance > 0 ? `${money(hsaBalance)} available` : "No HSA entered",
        },
      ],
      rows: [
        { label: "Current age", value: `${currentAge}` },
        { label: "Retirement age", value: `${retirementAge}` },
        { label: "Medicare start age", value: `${medicareAge}` },
        { label: "Years until Medicare", value: `${bridgeYears}` },
        {
          label: "Pre-Medicare annual cost",
          value: money(acaAnnual),
          note: `${money(acaPremiumAnnual)} premiums + ${money(acaOutOfPocket)} out of pocket`,
        },
        { label: "Pre-Medicare bridge total", value: money(bridgeCost), total: true },
        { label: "Part B premium", value: `${money(partBMonthly)}/mo` },
        { label: "Part D premium", value: `${money(partDMonthly)}/mo` },
        { label: "Medigap or Advantage premium", value: `${money(medigapMonthly)}/mo` },
        { label: "IRMAA surcharge", value: `${money(irmaaAnnual)}/yr` },
        { label: "Medicare out-of-pocket", value: `${money(medicareOutOfPocket)}/yr` },
        { label: "Total Medicare cost per year", value: money(medicareAnnual), total: true },
        { label: "Medicare years", value: `${medicareYears}` },
        { label: "Lifetime Medicare cost", value: money(lifetimeMedicare) },
        { label: "Long-term care years", value: `${ltcYears}` },
        { label: "Long-term care cost", value: money(ltcTotal) },
        { label: "Lifetime healthcare cost", value: money(lifetimeHealthcare), total: true },
        { label: "HSA balance", value: money(hsaBalance) },
        { label: "HSA coverage of lifetime cost", value: pct(hsaCoverage, 0) },
        { label: "Gap to fund from other savings", value: money(hsaShortfall) },
        {
          label: "Save per year before retirement",
          value: money(annualSaveNeeded),
          note: yearsToRetirement > 0 ? `Over ${yearsToRetirement} years` : "No accumulation years left",
        },
      ],
      breakdownTitle: "Bridge, Medicare and long-term care",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Annual healthcare cost by age",
          subtitle:
            "The step at Medicare reflects premiums and out-of-pocket costs; long-term care is layered on at the end of the plan.",
          labels: chartLabels,
          fmt: "money",
          series: [{ name: "Annual cost", values: chartValues }],
        },
      ],
      notes: [
        "All amounts are in today's dollars. Healthcare inflation has often run faster than general inflation, so the nominal bill at 80 or 90 will be higher than these figures.",
        "The pre-Medicare estimate uses the full premium you enter plus out-of-pocket costs. ACA premium tax credits, cost-sharing reductions and state subsidies are not modeled; they can materially change the bridge cost.",
        "IRMAA is a surcharge on Medicare Part B and Part D premiums for higher MAGI. It uses a two-year lookback, so 2026 premiums depend on 2024 income. The bands in this page use the 2026 single and married thresholds.",
        "Medicare does not cover most long-term care. Medicaid may pay after assets are spent down, and long-term care insurance or a dedicated reserve can cover the gap. The long-term care cost and years are planning inputs, not a prediction.",
        "An HSA can pay qualified medical expenses tax-free, including Medicare Part B and D premiums, but generally not Medigap premiums. Keep receipts and confirm qualified status; nonqualified withdrawals are taxable and may be penalized.",
        "Dental, vision, hearing, prescription costs and Medicare Advantage copays vary widely. Part B and Medigap premiums also vary by state, age, tobacco use and plan. Use your plan documents for a real quote.",
        "This is a planning estimate, not medical, tax or insurance advice. Social Security, pensions, retirement withdrawals and taxes on those incomes are modeled on other pages.",
      ],
      links: [
        {
          label: "Check HSA and FSA limits",
          description: "See how much tax-advantaged space you have before retirement.",
          href: "#/hsa-fsa",
        },
        {
          label: "Compare health plans",
          description: "Model deductibles, premiums and out-of-pocket costs.",
          href: "#/health-plan",
        },
        {
          label: "Estimate Medicare-related taxes",
          description: "See how Social Security benefits and IRMAA interact with income.",
          href: "#/social-security-tax",
        },
        {
          label: "Plan the estate",
          description: "Long-term care and medical bills can affect what heirs receive.",
          href: "#/estate-transfer",
        },
      ],
    };
  },
};
