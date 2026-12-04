import { money, pct } from "../lib/format.js";
import { benefitProfile, fullRetirementAge } from "../lib/social-security.js";
import { SOCIAL_SECURITY_FAMILY_2026 } from "../data/benefits/social-security-family-2026.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

/** Retirement/survivor family maximum from the 2026 bend-point formula. */
export function familyMaximum(pia) {
  const amount = positive(pia);
  const { rates, bendPoints } = SOCIAL_SECURITY_FAMILY_2026.familyMax;
  const [first, second, third] = bendPoints;
  // The first tier is 150% of PIA; the data module stores the other tiers as
  // multipliers. Keep the statutory first tier explicit so a data typo cannot
  // silently understate every family benefit.
  const firstRate =
    rates[0] <= 1 ? 1.5 : rates[0] >= 10 ? rates[0] / 100 : rates[0];
  let total = firstRate * Math.min(amount, first);
  if (amount > first) total += rates[1] * Math.min(amount - first, second - first);
  if (amount > second) total += rates[2] * Math.min(amount - second, third - second);
  if (amount > third) total += rates[3] * (amount - third);
  return Math.floor(total * 10) / 10;
}

/** Spousal benefit factor: reductions apply before FRA, with no delayed credit after it. */
export function spousalFactor(claimAge, birthYear) {
  const fra = fullRetirementAge(birthYear);
  const months = Math.round(Math.min(70, Math.max(62, Number(claimAge) || 67)) * 12);
  const early = Math.max(0, fra.monthsTotal - months);
  if (early === 0) return 1;
  const first = Math.min(early, 36);
  const rest = Math.max(0, early - 36);
  const reduction =
    first * SOCIAL_SECURITY_FAMILY_2026.spousal.earlyReductionFirst36 +
    rest * SOCIAL_SECURITY_FAMILY_2026.spousal.earlyReductionAdditional;
  return Math.max(0, 1 - reduction);
}

export default {
  id: "social-security-family",
  navTitle: "Family Social Security",
  title: "Social Security for a Spouse and Children",
  category: "planning",
  icon: "withdraw",
  blurb: "Worker, spousal and child benefits, the family maximum and the earnings test.",
  lede: "One earnings record can support a spouse and children, but the total is capped by the family maximum. Enter the worker's earnings history, the spouse's own benefit and the number of eligible children to see what the household would actually receive, including any withholding from working before full retirement age.",

  sources: [
    {
      label: "SSA 2026 COLA fact sheet",
      url: "https://www.ssa.gov/cola/factsheets/2026.html",
    },
    {
      label: "SSA family maximum formula",
      url: "https://www.ssa.gov/oact/COLA/familymax.html",
    },
    {
      label: "SSA retirement earnings test",
      url: "https://www.ssa.gov/oact/cola/rtea.html",
    },
  ],

  fields: [
    {
      key: "birthYear",
      label: "Worker's birth year",
      type: "number",
      value: 1964,
      min: 1940,
      max: 2000,
      step: 1,
      group: "The worker",
    },
    {
      key: "averageAnnualEarnings",
      label: "Average annual earnings",
      type: "money",
      value: 90000,
      min: 0,
      step: 1000,
      hint: "A rough average of your highest 35 years, indexed for wage growth. Use your SSA statement for an exact figure.",
      group: "The worker",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "claimAge",
      label: "Worker's claiming age",
      type: "number",
      value: 67,
      min: 62,
      max: 70,
      step: 1,
      suffix: "yrs",
      group: "The worker",
      slider: { min: 62, max: 70, step: 1 },
    },
    {
      key: "earningsThisYear",
      label: "Earnings while collecting",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Wages or net self-employment income. The retirement earnings test applies only before full retirement age.",
      group: "The worker",
    },
    {
      key: "earningsYear",
      label: "Earnings-test year",
      type: "select",
      cast: "string",
      value: "before",
      options: [
        { value: "before", label: "A year before I reach FRA" },
        { value: "fra", label: "The year I reach FRA" },
      ],
      group: "The worker",
    },
    {
      key: "spouseEnabled",
      label: "Include a spouse or ex-spouse",
      type: "toggle",
      value: true,
      group: "Spouse",
    },
    {
      key: "spouseBirthYear",
      label: "Spouse's birth year",
      type: "number",
      value: 1966,
      min: 1940,
      max: 2000,
      step: 1,
      group: "Spouse",
    },
    {
      key: "spouseOwnMonthly",
      label: "Spouse's own monthly benefit",
      type: "money",
      value: 0,
      min: 0,
      step: 25,
      hint: "Enter the spouse's own Social Security benefit at their claiming age. Leave zero if they have no work record.",
      group: "Spouse",
    },
    {
      key: "spouseClaimAge",
      label: "Spouse's claiming age",
      type: "number",
      value: 67,
      min: 62,
      max: 70,
      step: 1,
      suffix: "yrs",
      group: "Spouse",
    },
    {
      key: "divorced",
      label: "Divorced-spouse benefit",
      type: "toggle",
      value: false,
      hint: "A divorced spouse can claim on an ex's record after a marriage of at least 10 years, if unmarried.",
      group: "Spouse",
    },
    {
      key: "marriageYears",
      label: "Years married to the ex-spouse",
      type: "number",
      value: 12,
      min: 0,
      max: 50,
      step: 1,
      group: "Spouse",
    },
    {
      key: "children",
      label: "Children eligible on this record",
      type: "number",
      value: 0,
      min: 0,
      max: 10,
      step: 1,
      hint: "Generally under 18, or up to 19 if still in high school. A disabled child may qualify at any age.",
      group: "Children",
    },
  ],

  compute(v) {
    const birthYear = Math.min(2000, Math.max(1940, Math.round(Number(v.birthYear) || 1964)));
    const earnings = positive(v.averageAnnualEarnings);
    const claimAge = Math.min(70, Math.max(62, Number(v.claimAge) || 67));
    const profile = benefitProfile({
      birthYear,
      averageAnnualEarnings: earnings,
      claimAge,
    });
    const pia = profile.pia;
    const workerMonthly = profile.displayMonthly;
    const fra = fullRetirementAge(birthYear);

    const spouseEnabled = Boolean(v.spouseEnabled);
    const spouseBirthYear = Math.min(
      2000,
      Math.max(1940, Math.round(Number(v.spouseBirthYear) || 1966))
    );
    const spouseClaimAge = Math.min(70, Math.max(62, Number(v.spouseClaimAge) || 67));
    const spouseOwn = positive(v.spouseOwnMonthly);
    const divorced = Boolean(v.divorced);
    const marriageYears = positive(v.marriageYears);
    const divorceEligible = !divorced || marriageYears >= SOCIAL_SECURITY_FAMILY_2026.divorced.minMarriageYears;

    const sFactor = spousalFactor(spouseClaimAge, spouseBirthYear);
    const spousalAtAge = (pia * (SOCIAL_SECURITY_FAMILY_2026.spousal.maxPct / 100)) * sFactor;
    const spouseTopUp = Math.max(0, spousalAtAge - spouseOwn);
    const spouseMonthly = spouseEnabled && divorceEligible ? Math.floor(spouseTopUp) : 0;

    const children = Math.min(10, Math.max(0, Math.round(Number(v.children) || 0)));
    const childEach = Math.floor(pia * (SOCIAL_SECURITY_FAMILY_2026.child.maxPct / 100));

    const maximum = familyMaximum(pia);
    // A divorced-spouse benefit is paid outside the family maximum. Only a
    // current spouse and the worker's children share the cap.
    const spouseInMaximum = divorced ? 0 : spouseMonthly;
    const dependentsBefore = spouseInMaximum + childEach * children;
    const roomForDependents = Math.max(0, maximum - workerMonthly);
    const familyScale =
      dependentsBefore > 0 ? Math.min(1, roomForDependents / dependentsBefore) : 1;
    const spousePaid = divorced
      ? Math.floor(spouseMonthly)
      : Math.floor(spouseMonthly * familyScale);
    const childPaid = Math.floor(childEach * familyScale);
    const totalMonthly = workerMonthly + spousePaid + childPaid * children;
    const annualFamily = totalMonthly * 12;

    let withheld = 0;
    const monthsEarly = fra.monthsTotal - Math.round(claimAge * 12);
    if (monthsEarly > 0) {
      const limit =
        v.earningsYear === "fra"
          ? SOCIAL_SECURITY_FAMILY_2026.earningsTest.yearOfFra
          : SOCIAL_SECURITY_FAMILY_2026.earningsTest.underFra;
      const excess = Math.max(0, positive(v.earningsThisYear) - limit.annual);
      withheld = Math.min(annualFamily, Math.ceil(excess / limit.withholdPer));
    }
    const netAnnual = Math.max(0, annualFamily - withheld);

    const reductionPct = dependentsBefore > 0 ? (1 - familyScale) * 100 : 0;
    const warnings = [];
    if (claimAge !== Number(v.claimAge)) {
      warnings.push("Claiming age is limited to the 62–70 range that Social Security allows.");
    }
    if (reductionPct > 0.5) {
      warnings.push(
        `The family maximum cuts the dependent benefits by ${pct(
          reductionPct,
          1
        )}. The worker's own benefit is not reduced; the dependents share what remains under the cap.${
          divorced ? " A divorced-spouse benefit is paid outside the cap." : ""
        }`
      );
    }
    if (withheld > 0) {
      warnings.push(
        `Working while claiming before full retirement age withholds about ${money(
          withheld
        )} this year. The withheld amount is not lost forever: SSA recalculates the benefit once you reach FRA.`
      );
    }
    if (divorced && !divorceEligible) {
      warnings.push(
        "A divorced-spouse benefit generally requires a marriage of at least 10 years. This estimate shows no spousal benefit."
      );
    }
    if (spouseEnabled && spouseOwn > spousalAtAge && spousalAtAge > 0) {
      warnings.push(
        "The spouse's own benefit is already larger than the maximum spousal top-up, so no spousal amount is added."
      );
    }
    if (children > 0 && familyScale < 1) {
      warnings.push(
        `Adding more children does not raise the family maximum; it only splits the same ${money(
          maximum
        )} ceiling into smaller shares.`
      );
    }
    if (claimAge < fra.years + fra.months / 12 && monthsEarly > 0) {
      warnings.push(
        `Claiming at ${claimAge} is ${Math.floor(monthsEarly / 12)} years and ${monthsEarly % 12} months before full retirement age, so the worker's benefit is permanently reduced.`
      );
    }

    const memberRows = [];
    memberRows.push(["Worker", money(workerMonthly), money(workerMonthly)]);
    if (spouseEnabled) {
      memberRows.push([
        divorced ? "Divorced spouse" : "Spouse",
        money(spouseMonthly),
        money(spousePaid),
      ]);
    }
    if (children > 0) {
      memberRows.push([
        children === 1 ? "Child" : `${children} children`,
        money(childEach * children),
        money(childPaid * children),
      ]);
    }
    memberRows.push([
      "Family total",
      money(workerMonthly + spouseMonthly + childEach * children),
      money(totalMonthly),
    ]);

    return {
      hero: {
        label: "Family benefit after the cap",
        value: `${money(totalMonthly)}/mo`,
        note: `${money(annualFamily)} a year before earnings-test withholding. Worker's own benefit: ${money(
          workerMonthly
        )}.`,
      },
      kpis: [
        {
          label: "Worker benefit",
          value: `${money(workerMonthly)}/mo`,
          note: `PIA ${money(pia)} at FRA`,
        },
        {
          label: "Spouse + children",
          value: `${money(spousePaid + childPaid * children)}/mo`,
          note: reductionPct > 0.5 ? `Reduced ${pct(reductionPct, 1)} by the family cap` : "No family-cap reduction",
        },
        {
          label: "Family maximum",
          value: `${money(maximum)}/mo`,
          note: "Caps the whole record, including the worker",
        },
        {
          label: "Annual after withholding",
          value: money(netAnnual),
          note: withheld > 0 ? `${money(withheld)} withheld` : "No earnings-test withholding",
        },
      ],
      rows: [
        { label: "Worker's primary insurance amount (PIA)", value: money(pia) },
        { label: "Worker's monthly benefit", value: money(workerMonthly) },
        { label: "Worker's claiming adjustment", value: pct(profile.adjustmentPct, 1) },
        { label: "Full retirement age", value: `${fra.years} yr ${fra.months} mo` },
        { label: "Spousal maximum at spouse's FRA", value: money(pia * 0.5) },
        {
          label: "Spouse's early-claiming factor",
          value: pct(sFactor * 100, 1),
        },
        {
          label: "Spouse's own benefit",
          value: spouseOwn > 0 ? money(spouseOwn) : "None entered",
        },
        { label: "Spousal top-up before the cap", value: money(spouseMonthly) },
        { label: "Benefit per eligible child", value: money(childEach) },
        { label: "Family maximum", value: money(maximum), total: true },
        { label: "Dependents before the cap", value: money(dependentsBefore) },
        { label: "Family-cap reduction", value: pct(reductionPct, 1) },
        { label: "Family total after the cap", value: money(totalMonthly), total: true },
        { label: "Annual family benefit", value: money(annualFamily) },
        { label: "Earnings-test withholding", value: money(withheld) },
        { label: "Net annual benefit", value: money(netAnnual), total: true },
      ],
      breakdownTitle: "How the family benefit is built",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Monthly benefit by family member",
          subtitle: "Amounts after the family maximum is applied.",
          labels: ["Worker", "Spouse", "Children"],
          fmt: "money",
          series: [
            {
              name: "Monthly benefit",
              values: [
                workerMonthly,
                spousePaid,
                childPaid * children,
              ],
            },
          ],
        },
      ],
      table: {
        title: "Family benefits before and after the cap",
        columns: ["Member", "Before family cap", "After family cap"],
        rows: memberRows,
      },
      notes: [
        "The family maximum applies to retirement and survivor benefits on one earnings record. The worker's own benefit is paid first; a current spouse and children share what is left of the cap, reduced proportionally if their combined benefits exceed it. A divorced-spouse benefit is excluded from the family maximum.",
        "Spousal benefits max out at 50% of the worker's PIA at the spouse's full retirement age. Claiming early reduces that share by 25/36 of 1% per month for the first 36 months and 5/12 of 1% for additional months. There is no delayed retirement credit on a spousal benefit.",
        "A divorced spouse can generally claim on an ex-spouse's record if the marriage lasted at least 10 years, the claimant is unmarried and both are at least 62. The ex-spouse generally must be entitled to benefits, or the divorce must have been final for at least two years.",
        "Children generally qualify until age 18, or 19 if still in high school. A child disabled before age 22 may qualify for life. The estimate treats every child as eligible for the full 50% child benefit before the cap.",
        "The retirement earnings test withholds $1 of benefits for every $2 earned above $24,480 before full retirement age, or $1 for every $3 above $65,160 in the year of FRA. Only earnings before FRA count; the withheld benefit is effectively restored through a higher benefit after FRA.",
        "Survivor benefits, disability benefits, family maximums for disabled workers, taxes on benefits and Medicare IRMAA are not modeled here. Survivor benefits can be up to 100% of the deceased worker's benefit and follow a different reduction schedule.",
      ],
      links: [
        {
          label: "Your own claiming decision",
          description: "Compare claiming ages and the break-even point.",
          href: "#/social-security",
        },
        {
          label: "Taxes on Social Security",
          description: "See how provisional income makes part of the benefit taxable.",
          href: "#/social-security-tax",
        },
        {
          label: "Household retirement plan",
          description: "Put Social Security together with savings and spending.",
          href: "#/household-retirement",
        },
        {
          label: "Pension vs. lump sum",
          description: "Value a guaranteed income stream against a lump sum.",
          href: "#/retirement-advanced",
        },
      ],
    };
  },
};
