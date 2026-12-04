import credits2026, {
  CTC_2026,
  EITC_2026,
  EITC_INVESTMENT_LIMIT_2026,
  SAVERS_2026,
} from "../data/tax/credits-2026.js";
import { money } from "../lib/format.js";

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function statusKey(value) {
  return value === "married" || value === "hoh" ? value : "single";
}

function eitcFor({ earnedIncome, agi, children, status, investmentIncome = 0 }) {
  const row = EITC_2026[Math.min(3, Math.max(0, children))];
  const earned = Math.max(0, earnedIncome);
  const income = Math.max(0, agi);
  if (Math.max(0, investmentIncome) > EITC_INVESTMENT_LIMIT_2026) return 0;

  const phaseIn =
    row.earnedIncomeAmount > 0
      ? Math.min(row.maxCredit, (earned * row.maxCredit) / row.earnedIncomeAmount)
      : 0;
  const threshold = row.phaseoutThreshold[status] ?? row.phaseoutThreshold.single;
  const completed = row.completedPhaseout[status] ?? row.completedPhaseout.single;
  // The phase-out uses the greater of AGI and earned income.
  const phaseoutIncome = Math.max(income, earned);

  if (phaseoutIncome >= completed) return 0;
  if (phaseoutIncome <= threshold) return Math.max(0, phaseIn);

  // The credit phases out at the published rate per dollar of AGI over the
  // threshold. The completed-phaseout point is the published cross-check.
  return Math.max(
    0,
    Math.min(phaseIn, row.maxCredit) -
      row.phaseoutRate * (phaseoutIncome - threshold)
  );
}

function saversRate(agi, status) {
  for (const tier of SAVERS_2026.tiers) {
    const max =
      status === "married"
        ? tier.marriedMax
        : status === "hoh"
          ? tier.hohMax
          : tier.singleMax;
    if (agi <= max) return tier.rate;
  }
  return 0;
}

function chartMoney(value) {
  if (value >= 1000) return `$${Math.round(value / 1000)}k`;
  return `$${Math.round(value)}`;
}

export default {
  id: "tax-credits",
  navTitle: "Tax credits",
  title: "Child Tax Credit, EITC & Saver's Credit",
  category: "planning",
  icon: "coins",
  blurb: "What the 2026 family, work and retirement credits are worth.",
  lede: "The child tax credit, the earned income tax credit and the saver's credit all phase in and out at different incomes. Enter your family, earnings and retirement contributions to see what you can claim, what is refundable, and what is left after the credits.",

  sources: [
    { label: "IRS 2026 EITC table", url: credits2026.meta.sourceUrl },
    { label: "IRS Rev. Proc. 2025-32", url: credits2026.meta.reportUrl },
  ],

  fields: [
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: [
        { value: "single", label: "Single" },
        { value: "married", label: "Married filing jointly" },
        { value: "hoh", label: "Head of household" },
      ],
      group: "You",
    },
    {
      key: "agi",
      label: "Adjusted gross income",
      type: "money",
      value: 30000,
      min: 0,
      step: 1000,
      hint: "Before credits and deductions, for the credit phase-outs.",
      group: "Income",
      slider: { min: 0, max: 200000, step: 1000 },
    },
    {
      key: "earnedIncome",
      label: "Earned income",
      type: "money",
      value: 30000,
      min: 0,
      step: 1000,
      hint: "Wages, salaries, tips and self-employment income. Investment income does not count.",
      group: "Income",
      slider: { min: 0, max: 200000, step: 1000 },
    },
    {
      key: "investmentIncome",
      label: "Investment income",
      type: "money",
      value: 0,
      min: 0,
      step: 100,
      hint: `Interest, dividends, capital gains and other investment income. Above ${money(
        EITC_INVESTMENT_LIMIT_2026
      )} the EITC is not allowed.`,
      group: "Income",
    },
    {
      key: "children",
      label: "Qualifying children under 17",
      type: "number",
      value: 1,
      min: 0,
      max: 4,
      step: 1,
      hint: "For the child tax credit and the EITC. The EITC uses the 3-or-more rate above three.",
      group: "Family",
    },
    {
      key: "otherDependents",
      label: "Other dependents",
      type: "number",
      value: 0,
      min: 0,
      max: 8,
      step: 1,
      hint: "Each can add a $500 nonrefundable credit for other dependents.",
      group: "Family",
    },
    {
      key: "retirementContributions",
      label: "Retirement contributions",
      type: "money",
      value: 2000,
      min: 0,
      step: 100,
      hint: "Traditional or Roth IRA, 401(k), 403(b) and similar accounts. The saver's credit counts up to $2,000 per person.",
      group: "Retirement",
    },
    {
      key: "taxLiability",
      label: "Federal tax before credits",
      type: "money",
      value: 2000,
      min: 0,
      step: 100,
      hint: "The tax on your return before these credits. Nonrefundable credits cannot take it below zero.",
      group: "Tax",
    },
  ],

  compute(v) {
    const status = statusKey(v.filingStatus);
    const agi = Math.max(0, toNumber(v.agi));
    const earnedIncome = Math.max(0, toNumber(v.earnedIncome));
    const investmentIncome = Math.max(0, toNumber(v.investmentIncome));
    const children = Math.min(4, Math.max(0, Math.round(toNumber(v.children))));
    const otherDependents = Math.min(8, Math.max(0, Math.round(toNumber(v.otherDependents))));
    const retirement = Math.max(0, toNumber(v.retirementContributions));
    const taxLiability = Math.max(0, toNumber(v.taxLiability));

    const ctcBase =
      children * CTC_2026.perChild + otherDependents * CTC_2026.otherDependent;
    const ctcThreshold = CTC_2026.phaseoutThreshold[status];
    const ctcExcess = Math.max(0, agi - ctcThreshold);
    const ctcReduction =
      Math.ceil(ctcExcess / 1000) * CTC_2026.phaseoutPerThousand;
    const ctcAllowed = Math.max(0, ctcBase - ctcReduction);
    const ctcNonrefundable = Math.min(ctcAllowed, taxLiability);
    const ctcRefundableRoom = Math.max(0, ctcAllowed - ctcNonrefundable);
    const actc = Math.min(
      children * CTC_2026.refundablePerChild,
      Math.max(0, earnedIncome - CTC_2026.earnedIncomeFloor) * CTC_2026.refundableRate,
      ctcRefundableRoom
    );

    const eitc = eitcFor({ earnedIncome, agi, children, status, investmentIncome });

    const saversMax =
      status === "married" ? SAVERS_2026.maxContributionMarried : SAVERS_2026.maxContribution;
    const saversEligible = Math.min(retirement, saversMax);
    const saversTentative = saversEligible * saversRate(agi, status);
    const remainingAfterCtc = Math.max(0, taxLiability - ctcNonrefundable);
    const saversCredit = Math.min(saversTentative, remainingAfterCtc);

    const nonrefundable = ctcNonrefundable + saversCredit;
    const taxAfterCredits = Math.max(0, taxLiability - nonrefundable);
    const refundable = actc + eitc;
    const net = refundable - taxAfterCredits;
    const refund = net >= 0;

    const warnings = [];
    if (children === 0 && otherDependents === 0) {
      warnings.push(
        "No qualifying children or other dependents entered, so the child tax credit and credit for other dependents are $0."
      );
    }
    if (ctcReduction > 0) {
      warnings.push(
        `The child tax credit is reduced by ${money(
          ctcReduction
        )} because AGI is above ${money(ctcThreshold)}. The phase-out is $50 for each $1,000 or part of $1,000 over the threshold.`
      );
    }
    if (children > 0 && ctcAllowed < children * CTC_2026.perChild) {
      warnings.push(
        "The child tax credit is partially or fully phased out. The refundable additional child tax credit is also limited by the remaining credit."
      );
    }
    if (children > 3) {
      warnings.push(
        "The EITC uses the 3-or-more-children row for four or more qualifying children. The child tax credit still counts every qualifying child."
      );
    }
    if (earnedIncome < CTC_2026.earnedIncomeFloor && children > 0) {
      warnings.push(
        `The refundable additional child tax credit needs earned income above ${money(
          CTC_2026.earnedIncomeFloor
        )}. The nonrefundable part can still offset tax you owe.`
      );
    }
    if (saversTentative > 0 && saversCredit < saversTentative) {
      warnings.push(
        "The saver's credit is nonrefundable. It is limited to the tax left after the child tax credit, so part of the tentative credit is unused."
      );
    }
    if (saversRate(agi, status) === 0) {
      warnings.push(
        `At this AGI the saver's credit rate is 0%. The 2026 income ceilings are ${money(
          SAVERS_2026.tiers[2].singleMax
        )} single, ${money(SAVERS_2026.tiers[2].hohMax)} head of household and ${money(
          SAVERS_2026.tiers[2].marriedMax
        )} married.`
      );
    }
    if (eitc === 0 && agi > 0) {
      warnings.push(
        "The EITC is $0 at this income with these inputs. It phases out completely at the top of its income range and requires earned income."
      );
    }
    if (investmentIncome > EITC_INVESTMENT_LIMIT_2026) {
      warnings.push(
        `Investment income of ${money(
          investmentIncome
        )} is above the ${money(
          EITC_INVESTMENT_LIMIT_2026
        )} EITC limit, so the earned income credit is $0.`
      );
    }
    if (taxLiability === 0) {
      warnings.push(
        "With no federal tax before credits, nonrefundable credits cannot reduce tax below zero. Only the refundable parts can produce a refund."
      );
    }

    const curveLabels = [];
    const curveValues = [];
    for (let income = 0; income <= 70000; income += 5000) {
      curveLabels.push(chartMoney(income));
      curveValues.push(
        eitcFor({
          earnedIncome: income,
          agi: income,
          children,
          status,
          investmentIncome,
        })
      );
    }

    return {
      hero: refund
        ? {
            label: "Estimated refund",
            value: money(net),
            note: `${money(refundable)} of refundable credits minus ${money(
              taxAfterCredits
            )} of tax left after nonrefundable credits.`,
          }
        : {
            label: "Estimated balance due",
            value: money(Math.abs(net)),
            note: `${money(taxAfterCredits)} of tax remains after ${money(
              nonrefundable
            )} of nonrefundable credits; refundable credits cover ${money(refundable)}.`,
          },
      kpis: [
        {
          label: "Child tax credit",
          value: money(ctcAllowed),
          note: `${money(ctcNonrefundable)} nonrefundable + ${money(actc)} refundable`,
        },
        { label: "Earned income credit", value: money(eitc), note: "Refundable" },
        {
          label: "Saver's credit",
          value: money(saversCredit),
          note: saversTentative > 0 ? `${money(saversTentative)} tentative` : "Not eligible at this AGI",
        },
        {
          label: "Total credits",
          value: money(nonrefundable + refundable),
          note: `${money(nonrefundable)} nonrefundable + ${money(refundable)} refundable`,
        },
        {
          label: refund ? "Refund" : "Balance due",
          value: money(Math.abs(net)),
          note: "After all three credits",
        },
      ],
      rows: [
        { label: "Adjusted gross income", value: money(agi) },
        { label: "Earned income", value: money(earnedIncome) },
        { label: "Investment income", value: money(investmentIncome) },
        { label: "Qualifying children", value: `${children}` },
        { label: "Other dependents", value: `${otherDependents}` },
        { label: "Child tax credit before phase-out", value: money(ctcBase) },
        { label: "Child tax credit phase-out", value: money(ctcReduction) },
        { label: "Child tax credit allowed", value: money(ctcAllowed), total: true },
        { label: "Nonrefundable child tax credit", value: money(ctcNonrefundable) },
        { label: "Additional child tax credit", value: money(actc) },
        { label: "Earned income tax credit", value: money(eitc) },
        { label: "Saver's credit (tentative)", value: money(saversTentative) },
        { label: "Saver's credit allowed", value: money(saversCredit) },
        { label: "Total nonrefundable credits", value: money(nonrefundable) },
        { label: "Tax after nonrefundable credits", value: money(taxAfterCredits) },
        { label: "Total refundable credits", value: money(refundable) },
        {
          label: refund ? "Refund" : "Balance due",
          value: money(Math.abs(net)),
          total: true,
        },
      ],
      breakdownTitle: "How the credits add up",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Credit components",
          subtitle: "Nonrefundable and refundable pieces at your income and family size.",
          labels: ["CTC", "ACTC", "EITC", "Saver's"],
          fmt: "money",
          series: [
            {
              name: "Credit",
              values: [ctcNonrefundable, actc, eitc, saversCredit],
            },
          ],
        },
        {
          type: "line",
          title: "EITC by income",
          subtitle: `Selected family size (${children} qualifying ${
            children === 1 ? "child" : "children"
          }), ${status === "married" ? "married filing jointly" : status === "hoh" ? "head of household" : "single"}.`,
          labels: curveLabels,
          fmt: "money",
          series: [{ name: "EITC", values: curveValues, fill: true }],
        },
      ],
      table: {
        title: "Credit detail",
        columns: ["Item", "Amount"],
        rows: [
          ["Child tax credit before phase-out", money(ctcBase)],
          ["Child tax credit phase-out", money(ctcReduction)],
          ["Child tax credit allowed", money(ctcAllowed)],
          ["Nonrefundable child tax credit", money(ctcNonrefundable)],
          ["Additional child tax credit", money(actc)],
          ["Earned income tax credit", money(eitc)],
          ["Saver's credit tentative", money(saversTentative)],
          ["Saver's credit allowed", money(saversCredit)],
          ["Total nonrefundable credits", money(nonrefundable)],
          ["Total refundable credits", money(refundable)],
          [refund ? "Refund" : "Balance due", money(Math.abs(net))],
        ],
      },
      notes: [
        "The child tax credit is $2,200 per qualifying child under 17 and $500 per other dependent in 2026. It phases out by $50 for each $1,000, or part of $1,000, of modified AGI above $200,000 single or head of household, or $400,000 married filing jointly.",
        "Up to $1,700 per child is refundable as the additional child tax credit. The refundable amount is limited to 15% of earned income above $2,500 and to the child tax credit left after the nonrefundable part. The child and the taxpayer generally need a valid Social Security number.",
        "The EITC depends on earned income, AGI and the number of qualifying children. The 2026 maximum is $664 with no children, $4,427 with one, $7,316 with two and $8,231 with three or more. Investment income must be $12,200 or less; the phase-out uses the greater of AGI and earned income.",
        "The saver's credit is 50%, 20% or 10% of up to $2,000 of retirement contributions per person ($4,000 married) and is nonrefundable. For 2026 the AGI ceilings are $40,250 single, $60,375 head of household and $80,500 married filing jointly. It is scheduled to be replaced by the Saver's Match in 2027.",
        "This page uses the tax liability you enter before credits. It does not calculate that liability, and it does not model the interaction with the standard deduction, itemized deductions, the alternative minimum tax or other credits.",
        "State credits, local credits, the dependent care credit, the adoption credit, the education credits and the premium tax credit are not included. Those can change the final refund or balance due.",
        "The EITC curve uses AGI equal to earned income. On a real return the phase-in uses earned income and the phase-out uses AGI (or earned income if greater), so the two can diverge.",
        "This is a planning estimate, not a tax return. Check the current IRS forms, instructions and worksheets before filing.",
      ],
      links: [
        {
          label: "Estimate your federal tax",
          description: "Get the tax liability this page uses as an input.",
          href: "#/federal-tax",
        },
        {
          label: "Compare HSA and FSA savings",
          description: "Another set of tax-advantaged accounts with 2026 limits.",
          href: "#/hsa-fsa",
        },
        {
          label: "Project retirement savings",
          description: "See what the contributions behind the saver's credit can grow into.",
          href: "#/retirement-savings",
        },
      ],
    };
  },
};
