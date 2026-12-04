import { EDUCATION_CREDITS_2026 } from "../data/tax/education-credits-2026.js";
import { money, pct } from "../lib/format.js";

const STATUS_LABELS = {
  single: "Single",
  married: "Married filing jointly",
  hoh: "Head of household",
  mfs: "Married filing separately",
};

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function phaseoutFactor(magi, band) {
  if (!band) return 1;
  if (magi <= band.start) return 1;
  if (magi >= band.end) return 0;
  return 1 - (magi - band.start) / (band.end - band.start);
}

export default {
  id: "education-credits",
  navTitle: "Education credits",
  title: "AOTC vs. Lifetime Learning Credit",
  category: "planning",
  icon: "cap",
  blurb: "Compare the two federal education credits and their income phase-outs.",
  lede: "The American Opportunity Tax Credit is worth up to $2,500 for the first four years of college and partly refundable. The Lifetime Learning Credit is worth up to $2,000 with no year limit. Enter the year's qualified expenses and your MAGI to see which credit fits and what income does to it.",

  fields: [
    {
      key: "qualifiedExpenses",
      label: "Qualified education expenses",
      type: "money",
      value: 12000,
      min: 0,
      step: 500,
      hint: "Tuition, fees, books and required supplies. Room and board do not count for these credits.",
      group: "The school year",
      slider: { min: 0, max: 60000, step: 500 },
    },
    {
      key: "yearInSchool",
      label: "Year of undergraduate study",
      type: "select",
      value: 1,
      options: [
        { value: 1, label: "First year" },
        { value: 2, label: "Second year" },
        { value: 3, label: "Third year" },
        { value: 4, label: "Fourth year" },
      ],
      hint: "The AOTC is limited to the first four years. The Lifetime Learning Credit has no year limit.",
      group: "The school year",
    },
    {
      key: "magi",
      label: "Modified adjusted gross income",
      type: "money",
      value: 85000,
      min: 0,
      step: 1000,
      group: "Your tax return",
      slider: { min: 0, max: 250000, step: 1000 },
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
      group: "Your tax return",
    },
    {
      key: "aotcEligible",
      label: "Student is eligible for the AOTC",
      type: "toggle",
      value: true,
      hint: "At least half-time for one academic period, in the first four years, and no prior four years of AOTC claims.",
      group: "Eligibility",
    },
    {
      key: "llcEligible",
      label: "Student is eligible for the Lifetime Learning Credit",
      type: "toggle",
      value: true,
      hint: "Any year of undergraduate, graduate or professional study, including a single course to improve job skills.",
      group: "Eligibility",
    },
  ],

  compute(v) {
    const rules = EDUCATION_CREDITS_2026;
    const expenses = Math.max(0, toNumber(v.qualifiedExpenses));
    const magi = Math.max(0, toNumber(v.magi));
    const status = STATUS_LABELS[v.filingStatus] ? v.filingStatus : "single";
    const yearInSchool = clamp(Math.round(toNumber(v.yearInSchool) || 1), 1, 4);
    const aotcEligible = Boolean(v.aotcEligible);
    const llcEligible = Boolean(v.llcEligible);

    const aotcRules = rules.aotc;
    const llcRules = rules.llc;
    const marriedSeparate = status === "mfs";
    const aotcBand = aotcRules.phaseout[status] || aotcRules.phaseout.single;
    const llcBand = llcRules.phaseout[status] || llcRules.phaseout.single;
    const aotcPhase = marriedSeparate ? 0 : phaseoutFactor(magi, aotcBand);
    const llcPhase = marriedSeparate ? 0 : phaseoutFactor(magi, llcBand);

    const aotcFirst = Math.min(expenses, aotcRules.firstTier) * aotcRules.firstRate;
    const aotcSecond =
      Math.min(Math.max(0, expenses - aotcRules.firstTier), aotcRules.secondTier) *
      aotcRules.secondRate;
    const aotcTentative = Math.min(aotcRules.max, aotcFirst + aotcSecond);
    const llcTentative = Math.min(
      llcRules.max,
      Math.min(expenses, llcRules.expenseCap) * llcRules.rate
    );

    const aotcAvailable =
      aotcEligible && yearInSchool <= aotcRules.years && !marriedSeparate
        ? aotcTentative * aotcPhase
        : 0;
    const llcAvailable = llcEligible && !marriedSeparate ? llcTentative * llcPhase : 0;
    const best = Math.max(aotcAvailable, llcAvailable);
    const bestIsAotc = aotcAvailable >= llcAvailable;
    const refundable = bestIsAotc
      ? Math.min(aotcRules.refundableMax, best * aotcRules.refundableRate)
      : 0;
    const nonrefundable = Math.max(0, best - refundable);
    const netCost = Math.max(0, expenses - best);
    const discount = expenses > 0 ? (best / expenses) * 100 : 0;
    const phaseLost = Math.max(0, (aotcTentative + llcTentative) - (aotcAvailable + llcAvailable));

    const warnings = [];
    if (marriedSeparate) {
      warnings.push(
        "Married filing separately cannot claim the American Opportunity or Lifetime Learning Credit. Filing jointly is usually required to use either one."
      );
    }
    if (magi >= (aotcBand?.end ?? Infinity) && !marriedSeparate) {
      warnings.push(
        `At ${money(magi)} of MAGI, the credit is fully phased out. The AOTC and LLC phase-out ranges are not indexed for inflation, so more households hit them over time.`
      );
    } else if (aotcPhase > 0 && aotcPhase < 1) {
      warnings.push(
        `MAGI is inside the phase-out range: the credit is reduced by ${pct(
          (1 - aotcPhase) * 100,
          1
        )}. Every $1,000 of extra MAGI cuts the credit you would claim by about ${money(
          Math.max(aotcTentative, llcTentative) /
            ((aotcBand.end - aotcBand.start) / 1000)
        )}.`
      );
    }
    if (aotcEligible && yearInSchool > aotcRules.years) {
      warnings.push("The AOTC is limited to the first four years of undergraduate study.");
    }
    if (aotcEligible && expenses > 0 && expenses < aotcRules.firstTier + aotcRules.secondTier) {
      warnings.push(
        "The AOTC reaches its $2,500 maximum only with at least $4,000 of qualified expenses. Below that, the credit is smaller."
      );
    }
    if (aotcAvailable > 0 && llcAvailable > 0) {
      warnings.push(
        "You cannot claim both credits for the same student in the same year. This page shows the better one; the comparison table shows both."
      );
    }
    if (expenses === 0) {
      warnings.push("Enter qualified education expenses above zero to calculate a credit.");
    }
    if (phaseLost > 0 && !marriedSeparate) {
      warnings.push(
        `Income phase-outs remove ${money(phaseLost)} of tentative credit compared with a household below the threshold.`
      );
    }

    const tableRows = [
      [
        "American Opportunity",
        money(aotcRules.max),
        money(aotcTentative),
        pct((1 - aotcPhase) * 100, 0),
        money(aotcAvailable),
        money(Math.min(aotcRules.refundableMax, aotcAvailable * aotcRules.refundableRate)),
      ],
      [
        "Lifetime Learning",
        money(llcRules.max),
        money(llcTentative),
        pct((1 - llcPhase) * 100, 0),
        money(llcAvailable),
        money(0),
      ],
    ];

    return {
      hero: {
        label: "Best education credit",
        value: money(best),
        note:
          best > 0
            ? `${bestIsAotc ? "American Opportunity" : "Lifetime Learning"} is the larger credit for ${money(
                expenses
              )} of qualified expenses at ${money(magi)} MAGI.`
            : `No credit is available at ${money(magi)} MAGI under these eligibility settings.`,
      },
      kpis: [
        {
          label: "Refundable portion",
          value: money(refundable),
          note: refundable > 0 ? "Can reduce tax below zero" : "Nonrefundable credit only",
        },
        {
          label: "Nonrefundable portion",
          value: money(nonrefundable),
          note: "Limited to the tax you owe",
        },
        {
          label: "Net cost after credit",
          value: money(netCost),
          note: `${pct(discount, 1)} of qualified expenses covered`,
        },
        {
          label: "Credit lost to phase-out",
          value: money(phaseLost),
          note: marriedSeparate ? "MFS cannot claim either credit" : "Compared with no income limit",
        },
      ],
      rows: [
        { label: "Qualified education expenses", value: money(expenses) },
        { label: "Filing status", value: STATUS_LABELS[status] },
        { label: "Modified adjusted gross income", value: money(magi) },
        { label: "AOTC before phase-out", value: money(aotcTentative) },
        {
          label: "AOTC phase-out reduction",
          value: pct((1 - aotcPhase) * 100, 1),
        },
        { label: "AOTC you can claim", value: money(aotcAvailable) },
        { label: "Lifetime Learning before phase-out", value: money(llcTentative) },
        {
          label: "Lifetime Learning phase-out reduction",
          value: pct((1 - llcPhase) * 100, 1),
        },
        { label: "Lifetime Learning you can claim", value: money(llcAvailable) },
        { label: "Best single credit", value: money(best), total: true },
        { label: "Refundable portion of the best credit", value: money(refundable) },
        { label: "Nonrefundable portion", value: money(nonrefundable) },
        { label: "Net cost after the credit", value: money(netCost), total: true },
        { label: "Effective discount on expenses", value: pct(discount, 1) },
        { label: "Year of study", value: `Year ${yearInSchool}` },
      ],
      breakdownTitle: "Credit comparison",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Credit before and after the income phase-out",
          subtitle: "The better credit depends on the year of study and your MAGI.",
          labels: ["American Opportunity", "Lifetime Learning"],
          fmt: "money",
          series: [
            { name: "Before phase-out", values: [aotcTentative, llcTentative] },
            {
              name: "You can claim",
              values: [aotcAvailable, llcAvailable],
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "The two credits side by side",
        columns: [
          "Credit",
          "Maximum",
          "Before phase-out",
          "Phase-out",
          "You can claim",
          "Refundable",
        ],
        rows: tableRows,
      },
      notes: [
        "The American Opportunity Tax Credit is 100% of the first $2,000 of qualified expenses plus 25% of the next $2,000, for a $2,500 maximum. It is available for the first four years of undergraduate study and requires at least half-time enrollment for one academic period.",
        "Up to 40% of the AOTC (maximum $1,000) is refundable, so it can produce a refund even when the student owes no tax. The rest is nonrefundable and can only offset tax otherwise owed.",
        "The Lifetime Learning Credit is 20% of up to $10,000 of qualified expenses, for a $2,000 maximum. It has no year limit and can cover graduate courses or a single course to improve job skills, but it is entirely nonrefundable.",
        "Qualified expenses for these credits are tuition, fees and required books, supplies and equipment. Room and board, transportation, insurance and most personal costs do not count.",
        "The phase-out ranges are $80,000–$90,000 of MAGI for single, head of household and married filing separately, and $160,000–$180,000 for married filing jointly. They are statutory and not indexed for inflation, so they affect more households each year.",
        "Only one credit can be claimed per student per year, and the same expenses cannot be used for both a credit and a tax-free 529 or Coverdell distribution. Coordinate 529 withdrawals with the credit to avoid a taxable mismatch.",
        "Scholarships and grants generally reduce qualified expenses unless the student includes them in taxable income. Keep the 1098-T and receipts; the IRS may ask for them.",
        "This page does not calculate the rest of the return, the student's own tax, the dependency rules, the education savings bond exclusion or state education credits. Use tax software or a preparer for the filed number.",
      ],
      links: [
        {
          label: "See the full college bill",
          description: "Published prices, aid and the four-year net cost.",
          href: "#/college-cost",
        },
        {
          label: "Estimate the aid gap",
          description: "See what grants, loans and savings leave uncovered.",
          href: "#/education-aid",
        },
        {
          label: "Project college savings",
          description: "Build a 529 plan around the net bill.",
          href: "#/college-savings",
        },
        {
          label: "Check other tax credits",
          description: "The Child Tax Credit, EITC and Saver's Credit can stack with education credits.",
          href: "#/tax-credits",
        },
        {
          label: "Estimate federal tax",
          description: "See the tax the nonrefundable credit would offset.",
          href: "#/federal-tax",
        },
      ],
    };
  },
};
