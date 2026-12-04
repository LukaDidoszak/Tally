import {
  TEMPORARY_DEDUCTIONS_2026,
  meta as TEMP_META,
} from "../data/tax/temporary-deductions-2026.js";
import { STD_DEDUCTION, federalTax } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

const STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married filing jointly" },
  { value: "hoh", label: "Head of household" },
];

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function statusKey(value) {
  return value === "married" || value === "hoh" ? value : "single";
}

function phaseoutStepReduction(excess, { step, reductionPerStep, roundUp = false }) {
  if (excess <= 0) return 0;
  const steps = roundUp ? Math.ceil(excess / step) : Math.floor(excess / step);
  return steps * reductionPerStep;
}

export default {
  id: "temporary-tax-deductions",
  navTitle: "Temporary deductions",
  title: "Temporary Tax Deductions (OBBBA)",
  category: "planning",
  icon: "doc",
  blurb: "Seniors, tips, overtime and car-loan interest — with phase-outs.",
  lede: "The 2025–2028 temporary deductions for seniors, tipped workers, overtime and passenger-vehicle loan interest can reduce federal taxable income, but each has its own cap and income phase-out. The amounts below are illustrative examples for this dedicated page; replace them with your own figures and set any line to $0 if it does not apply.",

  sources: [
    {
      label: "IRS Schedule 1-A guidance",
      url: TEMP_META.reportUrl,
    },
    {
      label: "IRS Working Families Tax Cuts",
      url: TEMP_META.sourceUrl,
    },
  ],

  fields: [
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: STATUS_OPTIONS,
      hint: "The tips, overtime and senior deductions require a joint return for married taxpayers.",
      group: "You",
    },
    {
      key: "magi",
      label: "Modified adjusted gross income (MAGI)",
      type: "money",
      value: 80000,
      min: 0,
      step: 1000,
      hint: "The income measure used for each phase-out. It can differ slightly from the AGI on your return.",
      group: "You",
      slider: { min: 0, max: 500000, step: 1000 },
    },
    {
      key: "applyDeductions",
      label: "Apply these deductions to the estimate",
      type: "toggle",
      value: false,
      hint: "Off by default: these provisions are temporary and eligibility-specific. Turn it on to see their federal tax effect.",
      group: "You",
    },
    {
      key: "age65",
      label: "Age 65 or older by year end",
      type: "toggle",
      value: true,
      group: "Senior deduction",
    },
    {
      key: "seniorCount",
      label: "Qualifying people age 65+",
      type: "number",
      value: 1,
      min: 0,
      max: 2,
      step: 1,
      hint: "One per eligible person; a married couple can claim up to two only on a joint return.",
      group: "Senior deduction",
    },
    {
      key: "tips",
      label: "Qualified tips",
      type: "money",
      value: 10000,
      min: 0,
      step: 100,
      hint: "Tips reported on a W-2, 1099 or other required statement in an occupation the IRS treats as customarily tipped.",
      group: "Tips",
    },
    {
      key: "overtime",
      label: "Qualified overtime premium",
      type: "money",
      value: 5000,
      min: 0,
      step: 100,
      hint: "Only the FLSA premium above the regular rate counts, not all overtime pay.",
      group: "Overtime",
    },
    {
      key: "carInterest",
      label: "Qualified car-loan interest",
      type: "money",
      value: 3000,
      min: 0,
      step: 100,
      hint: "Interest on a new, personal-use, US-assembled vehicle loan originated after 2024; leases and used vehicles do not qualify.",
      group: "Car loan",
    },
  ],

  compute(v) {
    const status = statusKey(v.filingStatus);
    const married = status === "married";
    const magi = nonNegative(v.magi);
    const standardDeduction = STD_DEDUCTION[status];
    const d = TEMPORARY_DEDUCTIONS_2026;

    const seniorCount = v.age65
      ? Math.min(married ? 2 : 1, Math.max(0, Math.round(toNumber(v.seniorCount))))
      : 0;
    const seniorBase = Math.min(
      seniorCount * d.senior.maxPerPerson,
      d.senior.maxJoint
    );
    const seniorExcess = Math.max(0, magi - d.senior.phaseout[status]);
    const seniorReduction = Math.max(
      0,
      Math.min(seniorBase, seniorExcess * d.senior.reductionRate)
    );
    const seniorAllowed = Math.max(0, seniorBase - seniorReduction);

    const tipsBase = Math.min(nonNegative(v.tips), d.tips.max);
    const tipsReduction = phaseoutStepReduction(
      Math.max(0, magi - d.tips.phaseout[status]),
      d.tips
    );
    const tipsAllowed = Math.max(0, tipsBase - tipsReduction);

    const overtimeBase = Math.min(
      nonNegative(v.overtime),
      married ? d.overtime.maxMarried : d.overtime.maxSingle
    );
    const overtimeReduction = phaseoutStepReduction(
      Math.max(0, magi - d.overtime.phaseout[status]),
      d.overtime
    );
    const overtimeAllowed = Math.max(0, overtimeBase - overtimeReduction);

    const carBase = Math.min(nonNegative(v.carInterest), d.carLoanInterest.max);
    const carReduction = phaseoutStepReduction(
      Math.max(0, magi - d.carLoanInterest.phaseout[status]),
      d.carLoanInterest
    );
    const carAllowed = Math.max(0, carBase - carReduction);

    const totalDeduction =
      seniorAllowed + tipsAllowed + overtimeAllowed + carAllowed;
    const applied = v.applyDeductions === true;
    const taxableBefore = Math.max(0, magi - standardDeduction);
    const taxableAfter = Math.max(0, taxableBefore - totalDeduction);
    const taxBefore = federalTax(taxableBefore, status).tax;
    const taxAfter = federalTax(taxableAfter, status).tax;
    const potentialSavings = Math.max(0, taxBefore - taxAfter);
    const taxSavings = applied ? potentialSavings : 0;
    const effectiveRate = taxableBefore > 0 ? (totalDeduction / taxableBefore) * 100 : 0;

    const warnings = [];
    if (!applied) {
      warnings.push(
        "The apply switch is off, so these temporary deductions are not reducing the federal tax estimate. Turn it on after replacing the illustrative amounts with your own."
      );
    }
    if (!v.age65) {
      warnings.push(
        "The senior toggle is off, so no enhanced senior deduction is included even if the qualifying-count field is above zero."
      );
    }
    if (seniorCount > 0 && seniorReduction > 0) {
      warnings.push(
        `The senior deduction is reduced by ${money(seniorReduction)} because MAGI is ${money(
          Math.max(0, magi - d.senior.phaseout[status])
        )} above the ${money(d.senior.phaseout[status])} threshold.`
      );
    }
    if (tipsBase > 0 && tipsReduction > 0) {
      warnings.push(
        `The tips deduction is reduced by ${money(tipsReduction)} because MAGI is above ${money(
          d.tips.phaseout[status]
        )}.`
      );
    }
    if (overtimeBase > 0 && overtimeReduction > 0) {
      warnings.push(
        `The overtime deduction is reduced by ${money(overtimeReduction)} because MAGI is above ${money(
          d.overtime.phaseout[status]
        )}.`
      );
    }
    if (carBase > 0 && carReduction > 0) {
      warnings.push(
        `The car-loan-interest deduction is reduced by ${money(carReduction)} because MAGI is above ${money(
          d.carLoanInterest.phaseout[status]
        )}.`
      );
    }
    if (totalDeduction > taxableBefore && taxableBefore > 0) {
      warnings.push(
        "The temporary deductions exceed federal taxable income. They cannot reduce taxable income below $0, so the tax savings are capped."
      );
    }
    if (totalDeduction === 0) {
      warnings.push(
        "No temporary deduction is allowed at these inputs. Check the caps, MAGI phase-outs, age and vehicle-loan eligibility."
      );
    }
    if (seniorBase > 0 && seniorAllowed === 0) {
      warnings.push(
        "At this MAGI the senior deduction is fully phased out; the other deductions have separate thresholds."
      );
    }

    const rows = [
      { label: "Modified adjusted gross income", value: money(magi) },
      {
        label: `Federal standard deduction (${STATUS_OPTIONS.find((option) => option.value === status)?.label})`,
        value: money(standardDeduction),
      },
      { label: "Taxable income before temporary deductions", value: money(taxableBefore) },
      { label: "Senior deduction allowed", value: money(seniorAllowed) },
      { label: "Tips deduction allowed", value: money(tipsAllowed) },
      { label: "Overtime deduction allowed", value: money(overtimeAllowed) },
      { label: "Car-loan interest allowed", value: money(carAllowed) },
      { label: "Total temporary deductions", value: money(totalDeduction), total: true },
      {
        label: applied ? "Taxable income after deductions" : "Taxable income (deductions not applied)",
        value: money(applied ? taxableAfter : taxableBefore),
      },
      {
        label: applied
          ? "Deductions as a share of taxable income"
          : "Potential deductions as a share of taxable income",
        value: pct(effectiveRate, 1),
      },
      { label: "Federal tax before deductions", value: money(taxBefore) },
      { label: applied ? "Federal tax after deductions" : "Federal tax after deductions (if applied)", value: money(taxAfter) },
      {
        label: applied ? "Estimated federal tax savings" : "Federal tax savings applied",
        value: money(taxSavings),
        total: true,
        tone: "positive",
      },
    ];

    return {
      hero: {
        label: applied ? "Estimated federal tax savings" : "Potential federal tax savings",
        value: money(potentialSavings),
        note: applied
          ? `${money(totalDeduction)} of temporary deductions reduces taxable income from ${money(
              taxableBefore
            )} to ${money(taxableAfter)}.`
          : `${money(totalDeduction)} of allowed temporary deductions would reduce taxable income from ${money(
              taxableBefore
            )} to ${money(taxableAfter)}. They are not applied until you turn on the apply switch.`,
      },
      kpis: [
        {
          label: "Temporary deductions",
          value: money(totalDeduction),
          note: `${money(seniorAllowed)} senior + ${money(tipsAllowed)} tips`,
        },
        {
          label: "Senior deduction",
          value: money(seniorAllowed),
          note: seniorCount > 0 ? `${seniorCount} qualifying ${seniorCount === 1 ? "person" : "people"}` : "Not claimed",
        },
        {
          label: "Work deductions",
          value: money(tipsAllowed + overtimeAllowed),
          note: `${money(tipsAllowed)} tips + ${money(overtimeAllowed)} overtime`,
        },
        {
          label: "Car-loan interest",
          value: money(carAllowed),
          note: "Personal-use new vehicle only",
        },
        ...(applied
          ? []
          : [
              {
                label: "Applied to estimate",
                value: "No",
                note: "Turn on the apply switch to use these deductions",
              },
            ]),
      ],
      rows,
      breakdownTitle: "How the temporary deductions land",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Allowed deductions",
          subtitle: "Caps and MAGI phase-outs are applied before the tax value is calculated.",
          labels: ["Senior", "Tips", "Overtime", "Car loan"],
          fmt: "money",
          series: [
            {
              name: "Allowed",
              values: [seniorAllowed, tipsAllowed, overtimeAllowed, carAllowed],
            },
          ],
        },
        {
          type: "bar",
          title: "Federal tax before and after",
          subtitle: applied
            ? `At ${money(magi)} MAGI and ${money(totalDeduction)} of allowed temporary deductions.`
            : `Deductions are off; the after bar uses the current estimate. Applying them would reduce federal tax by ${money(
                potentialSavings
              )}.`,
          labels: ["Before", "After"],
          fmt: "money",
          series: [{ name: "Federal tax", values: [taxBefore, applied ? taxAfter : taxBefore] }],
        },
      ],
      table: {
        title: "Deduction caps and phase-outs",
        columns: ["Deduction", "Entered", "Cap", "Phase-out", "Allowed"],
        rows: [
          [
            "Senior",
            money(seniorCount * d.senior.maxPerPerson),
            money(d.senior.maxPerPerson * (married ? 2 : 1)),
            money(seniorReduction),
            money(seniorAllowed),
          ],
          ["Tips", money(nonNegative(v.tips)), money(d.tips.max), money(tipsReduction), money(tipsAllowed)],
          [
            "Overtime",
            money(nonNegative(v.overtime)),
            money(married ? d.overtime.maxMarried : d.overtime.maxSingle),
            money(overtimeReduction),
            money(overtimeAllowed),
          ],
          [
            "Car-loan interest",
            money(nonNegative(v.carInterest)),
            money(d.carLoanInterest.max),
            money(carReduction),
            money(carAllowed),
          ],
          ["Total", "—", "—", "—", money(totalDeduction)],
        ],
      },
      notes: [
        "The apply switch is off by default. The defaults on this page are illustrative examples, not assumptions inherited by the other tax calculators; replace every amount with your own qualified figure and set lines to $0 when they do not apply. These deductions are never silently folded into another page's result.",
        `These deductions are temporary for tax years 2025 through ${d.effectiveThrough}. They are additional deductions, available whether you claim the standard deduction or itemize, and the page applies the 2026 standard deduction before them.`,
        "The senior deduction is $6,000 per qualifying person age 65+ (up to $12,000 for a joint return with two eligible spouses), reduced by 6% of MAGI above $75,000 single/head of household or $150,000 married filing jointly. The tips, overtime and senior deductions require a joint return for married taxpayers.",
        "The tips deduction is capped at $25,000 and reduced by $100 for each full $1,000 of MAGI above $150,000/$300,000. Only qualified tips in eligible occupations and reported on the required form count; the self-employed may not deduct more than net business income from the tip-earning business.",
        "The overtime deduction is capped at $12,500 single/head of household or $25,000 joint and reduced by $100 per full $1,000 above $150,000/$300,000. Only the FLSA overtime premium above the regular rate qualifies, not the entire overtime paycheck.",
        "The car-loan-interest deduction is capped at $10,000 and reduced by $200 for each $1,000 or part of $1,000 of MAGI above $100,000/$200,000. The loan must have originated after 2024, be secured by the vehicle, and finance a new personal-use vehicle originally used by the taxpayer; leases and used vehicles do not qualify.",
        "The tax savings are the difference between the 2026 federal tax before and after the deductions. State tax, local tax, credits, itemized deductions, the alternative minimum tax and other income adjustments are not included. The actual value can be lower if another deduction or credit already reduces the same income.",
        "Eligibility is fact-specific. Keep the W-2, 1099, vehicle-loan and occupation records; the IRS Schedule 1-A instructions and a qualified tax preparer should be used before filing. This is a planning estimate, not tax advice.",
      ],
      links: [
        {
          label: "Estimate the rest of your tax",
          description: "Put the deduction in the context of federal and state brackets.",
          href: "#/federal-tax",
        },
        {
          label: "Check self-employment income",
          description: "Tips and overtime interact with SE tax and QBI on a 1099.",
          href: "#/self-employment",
        },
        {
          label: "Review itemized deductions",
          description: "Compare the standard deduction with SALT, mortgage interest and charity.",
          href: "#/itemized-deductions",
        },
      ],
    };
  },
};
