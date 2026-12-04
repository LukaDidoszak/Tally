import { money, pct } from "../lib/format.js";

const QUARTERS = ["Apr 15", "Jun 15", "Sep 15", "Jan 15"];

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "tax-payments",
  navTitle: "Estimated tax",
  title: "Quarterly Estimated Tax & Safe Harbor",
  category: "planning",
  icon: "percent",
  blurb: "How much to pay each quarter to avoid an underpayment penalty.",
  lede: "If tax is not withheld from your income, the IRS expects four estimated payments. The safe harbor is the smaller of 90% of this year's tax or 100–110% of last year's tax. This page shows the target, what you have already paid, and what is left for each quarter.",

  fields: [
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
        { value: "mfs", label: "Married filing separately" },
      ],
      group: "The year",
    },
    {
      key: "priorTax",
      label: "Last year's total tax",
      type: "money",
      value: 14000,
      min: 0,
      step: 100,
      hint: "The total tax line on last year's return, after credits.",
      group: "The year",
    },
    {
      key: "priorAgi",
      label: "Last year's AGI",
      type: "money",
      value: 145000,
      min: 0,
      step: 1000,
      hint: "Above $150,000 ($75,000 if married filing separately), the prior-year safe harbor rises from 100% to 110%.",
      group: "The year",
    },
    {
      key: "projectedTax",
      label: "This year's projected total tax",
      type: "money",
      value: 18000,
      min: 0,
      step: 100,
      hint: "Your best estimate of the tax on this year's income, including self-employment tax.",
      group: "The year",
    },
    {
      key: "withheld",
      label: "Tax already withheld",
      type: "money",
      value: 11000,
      min: 0,
      step: 100,
      hint: "From W-2 paychecks, pensions or other withholding. Withholding counts as paid evenly through the year.",
      group: "Payments",
    },
    {
      key: "estimatedPaid",
      label: "Estimated payments already made",
      type: "money",
      value: 2000,
      min: 0,
      step: 100,
      group: "Payments",
    },
    {
      key: "quartersLeft",
      label: "Quarters remaining",
      type: "select",
      value: 4,
      options: [
        { value: 4, label: "4 — before April 15" },
        { value: 3, label: "3 — after April 15" },
        { value: 2, label: "2 — after June 15" },
        { value: 1, label: "1 — after September 15" },
      ],
      group: "Payments",
    },
  ],

  compute(v) {
    const priorTax = positive(v.priorTax);
    const priorAgi = positive(v.priorAgi);
    const projectedTax = positive(v.projectedTax);
    const withheld = positive(v.withheld);
    const estimatedPaid = positive(v.estimatedPaid);
    const quartersLeft = Math.max(1, Math.min(4, Math.round(Number(v.quartersLeft) || 4)));
    const status = ["single", "married", "hoh", "mfs"].includes(v.status) ? v.status : "single";

    const ninetyPercent = projectedTax * 0.9;
    const priorThreshold = status === "mfs" ? 75000 : 150000;
    const priorMultiplier = priorAgi > priorThreshold ? 1.1 : 1;
    const priorSafeHarbor = priorTax * priorMultiplier;
    const required = Math.min(ninetyPercent, priorSafeHarbor);
    const totalPaid = withheld + estimatedPaid;
    const shortfall = Math.max(0, required - totalPaid);
    const perQuarter = shortfall / quartersLeft;
    const balance = totalPaid - projectedTax;
    const prepaidShare = projectedTax > 0 ? (totalPaid / projectedTax) * 100 : 0;
    const penaltyRisk = totalPaid + 0.005 < required;

    const labels = QUARTERS.map((_, index) => `Q${index + 1}`);
    const requiredCumulative = QUARTERS.map((_, index) => (required * (index + 1)) / 4);
    const paidCumulative = QUARTERS.map(
      (_, index) => (totalPaid * (index + 1)) / 4
    );

    const schedule = QUARTERS.map((due, index) => {
      const requiredToDate = (required * (index + 1)) / 4;
      const paidToDate = (totalPaid * (index + 1)) / 4;
      return [
        `Q${index + 1} · ${due}`,
        money(requiredToDate),
        money(paidToDate),
        money(Math.max(0, requiredToDate - paidToDate)),
      ];
    });

    const warnings = [];
    if (penaltyRisk) {
      warnings.push(
        `Payments are ${money(shortfall)} below the safe harbor. The IRS can charge an underpayment penalty on the shortfall even if you get a refund later.`
      );
    }
    if (priorAgi > priorThreshold) {
      warnings.push(
        `Because last year's AGI was above ${money(
          priorThreshold
        )}, the prior-year safe harbor is 110% of last year's tax, not 100%.`
      );
    }
    if (priorTax === 0) {
      warnings.push(
        "With no prior-year tax, the prior-year safe harbor is zero, so the 90% current-year test is the one that matters."
      );
    }
    if (balance < 0) {
      warnings.push(
        `At the current pace you would owe about ${money(Math.abs(balance))} with the return. Increasing withholding or the remaining estimates closes that gap.`
      );
    }
    if (quartersLeft === 1) {
      warnings.push(
        "With one quarter left, the whole remaining amount is due at the next deadline. Adjusting W-4 withholding can still spread the catch-up over the remaining paychecks."
      );
    }

    return {
      hero: {
        label: penaltyRisk ? "Still needed to reach safe harbor" : "Safe harbor covered",
        value: penaltyRisk ? money(shortfall) : money(Math.max(0, totalPaid - required)),
        note: penaltyRisk
          ? `${money(perQuarter)} per remaining quarter across ${quartersLeft} payment${quartersLeft === 1 ? "" : "s"}.`
          : `You have paid ${pct(prepaidShare, 1)} of the projected tax and met the ${money(required)} safe harbor.`,
      },
      kpis: [
        { label: "Required annual payment", value: money(required), note: "The smaller of the two tests" },
        {
          label: "90% of this year's tax",
          value: money(ninetyPercent),
          note: "Current-year safe harbor",
        },
        {
          label: "Prior-year safe harbor",
          value: money(priorSafeHarbor),
          note: `${pct(priorMultiplier * 100, 0)} of ${money(priorTax)}`,
        },
        {
          label: "Per remaining quarter",
          value: money(perQuarter),
          note: `${quartersLeft} payment${quartersLeft === 1 ? "" : "s"} left`,
        },
      ],
      rows: [
        { label: "Projected total tax", value: money(projectedTax) },
        { label: "90% current-year target", value: money(ninetyPercent) },
        {
          label: `Prior-year target (${pct(priorMultiplier * 100, 0)})`,
          value: money(priorSafeHarbor),
        },
        { label: "Required annual payment", value: money(required), total: true },
        { label: "Withheld", value: money(withheld) },
        { label: "Estimated payments made", value: money(estimatedPaid) },
        { label: "Total paid so far", value: money(totalPaid) },
        { label: "Shortfall to safe harbor", value: money(shortfall) },
        { label: "Each remaining quarter", value: money(perQuarter) },
        { label: "Share of tax prepaid", value: pct(prepaidShare, 1) },
        {
          label: balance >= 0 ? "Projected refund" : "Projected balance due",
          value: money(Math.abs(balance)),
          total: true,
        },
        {
          label: "Safe harbor status",
          value: penaltyRisk ? "Short" : "Covered",
        },
      ],
      breakdownTitle: "Safe harbor and the rest of the year",
      warnings,
      charts: [
        {
          type: "line",
          title: "Cumulative payments vs. the safe harbor",
          subtitle: "Withholding is treated as paid evenly through the four quarters.",
          labels,
          fmt: "money",
          series: [
            { name: "Required", values: requiredCumulative, color: "var(--chart-2)" },
            { name: "Paid", values: paidCumulative, fill: true },
          ],
        },
      ],
      tables: [
        {
          title: "Quarterly checkpoints",
          columns: ["Deadline", "Required to date", "Paid to date", "Gap"],
          rows: schedule,
        },
        {
          title: "How the safe harbor is chosen",
          columns: ["Test", "Amount", "Used?"],
          rows: [
            [
              "90% of this year's tax",
              money(ninetyPercent),
              ninetyPercent <= priorSafeHarbor ? "Yes" : "No",
            ],
            [
              `${pct(priorMultiplier * 100, 0)} of last year's tax`,
              money(priorSafeHarbor),
              priorSafeHarbor < ninetyPercent ? "Yes" : "No",
            ],
            ["Required annual payment", money(required), "—"],
          ],
        },
      ],
      notes: [
        "The safe harbor is the smaller of 90% of the tax shown on this year's return or 100% of last year's tax (110% when last year's AGI exceeded $150,000, or $75,000 for married filing separately). Paying at least that much in timely withholding and estimates avoids the underpayment penalty, even if more tax is due in April.",
        "Withholding is treated as paid evenly through the year, so a large paycheck late in December can still cure an early shortfall. Estimated payments are credited on the date made, and paying late can leave a penalty for the earlier quarter.",
        "The page shows a single annual target. The IRS actually tests each quarter separately using an annualized method; a payment made in January does not retroactively fix a missed June payment.",
        "Self-employment tax, the additional Medicare tax and net investment income tax all count toward total tax for the safe harbor. State estimated tax is separate and has its own rules and deadlines.",
        "Farmers, fishermen, casualty victims and some retirees have special exceptions. A tax preparer or the IRS Form 2210 instructions can confirm which safe harbor applies to you.",
      ],
      links: [
        {
          label: "Federal income tax",
          description: "Estimate this year's total tax before setting the payments.",
          href: "#/federal-tax",
        },
        {
          label: "Self-employment tax",
          description: "1099 income usually needs quarterly estimates.",
          href: "#/self-employment",
        },
        {
          label: "Bonus withholding",
          description: "Check how supplemental wages are withheld.",
          href: "#/bonus-tax",
        },
      ],
    };
  },
};
