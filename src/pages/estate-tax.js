import estate2026, { ESTATE_2026 } from "../data/tax/estate-2026.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function estateTaxFor(value, v, remainingExemption) {
  const taxable = Math.max(
    0,
    value -
      Math.max(0, toNumber(v.debts)) -
      Math.max(0, toNumber(v.charitable)) -
      Math.max(0, toNumber(v.maritalDeduction)) -
      remainingExemption
  );
  return taxable * ESTATE_2026.topRate;
}

export default {
  id: "estate-tax",
  navTitle: "Estate & gift",
  title: "Estate & Gift Tax Calculator",
  category: "planning",
  icon: "doc",
  blurb: "Federal estate tax, annual gifts and the 529 five-year election.",
  lede: "The federal estate tax only reaches estates above a large exemption, but gifts, state taxes and the way assets pass matter long before that. Estimate the federal bill, see how much exemption is left, and check whether annual gifts fit inside the exclusion.",

  sources: [
    { label: "IRS estate and gift tax guidance", url: estate2026.meta.sourceUrl },
  ],

  fields: [
    {
      key: "estateValue",
      label: "Gross estate value",
      type: "money",
      value: 2000000,
      min: 0,
      step: 10000,
      group: "The estate",
      slider: { min: 0, max: 30000000, step: 100000 },
    },
    {
      key: "debts",
      label: "Debts and expenses",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Mortgages, loans, funeral costs and administration expenses.",
      group: "The estate",
    },
    {
      key: "charitable",
      label: "Charitable bequests",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Amounts left to qualified charities are deductible.",
      group: "The estate",
    },
    {
      key: "maritalDeduction",
      label: "Marital deduction",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Assets passing to a surviving spouse in a qualifying form.",
      group: "The estate",
    },
    {
      key: "lifetimeGiftsUsed",
      label: "Lifetime exemption already used",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      hint: "Taxable gifts above the annual exclusion reported on past gift-tax returns.",
      group: "The estate",
    },
    {
      key: "annualGiftPerRecipient",
      label: "Annual gift per recipient",
      type: "money",
      value: 19000,
      min: 0,
      step: 500,
      hint: "The 2026 annual exclusion is $19,000 per donor, per recipient.",
      group: "Annual gifts",
    },
    {
      key: "recipients",
      label: "Number of recipients",
      type: "number",
      value: 2,
      min: 0,
      max: 50,
      step: 1,
      group: "Annual gifts",
    },
    {
      key: "giftYears",
      label: "Years of annual gifts",
      type: "number",
      value: 10,
      min: 0,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Annual gifts",
    },
  ],

  compute(v) {
    const gross = Math.max(0, toNumber(v.estateValue));
    const debts = Math.max(0, toNumber(v.debts));
    const charitable = Math.max(0, toNumber(v.charitable));
    const marital = Math.max(0, toNumber(v.maritalDeduction));
    const used = Math.max(0, toNumber(v.lifetimeGiftsUsed));
    const recipients = clamp(Math.round(toNumber(v.recipients)), 0, 50);
    const giftYears = clamp(Math.round(toNumber(v.giftYears)), 0, 40);
    const perRecipient = Math.max(0, toNumber(v.annualGiftPerRecipient));

    const exemption = ESTATE_2026.exemption;
    const annualExclusion = ESTATE_2026.annualExclusion;
    const rate = ESTATE_2026.topRate;
    const remainingExemption = Math.max(0, exemption - used);
    const taxableEstate = Math.max(0, gross - debts - charitable - marital - remainingExemption);
    const tax = taxableEstate * rate;
    const heirs = Math.max(0, gross - debts - charitable - marital - tax);
    const effective = gross > 0 ? tax / gross : 0;
    const headroom = Math.max(0, remainingExemption - Math.max(0, gross - debts - charitable - marital));

    const annualGifts = perRecipient * recipients;
    const overExclusionPerRecipient = Math.max(0, perRecipient - annualExclusion);
    const overExclusion = overExclusionPerRecipient * recipients;
    const fiveYearElection = perRecipient > 0 ? ESTATE_2026.fiveYearElection * recipients : 0;
    const lifetimeGiftUse = used + overExclusion * giftYears;

    const chartValues = [];
    for (let value = 0; value <= 30000000; value += 2500000) chartValues.push(value);
    if (chartValues[chartValues.length - 1] !== 30000000) chartValues.push(30000000);

    const tableValues = [0, 1000000, 2000000, 5000000, 10000000, 15000000, 20000000, 30000000];

    const warnings = [];
    if (used > exemption) {
      warnings.push(
        "Lifetime exemption used is above the 2026 federal exemption. That may reflect prior law or a data-entry error; check the gift-tax returns before relying on the remaining amount."
      );
    }
    if (gross - debts - charitable - marital > remainingExemption && gross > 0) {
      warnings.push(
        `After deductions, ${money(
          gross - debts - charitable - marital - remainingExemption
        )} is above the remaining federal exemption. The 40% rate applies only to that excess.`
      );
    }
    if (perRecipient > annualExclusion) {
      warnings.push(
        `Gifts above ${money(annualExclusion)} per recipient use lifetime exemption and must be reported on Form 709. The estate-tax estimate above uses only the exemption already used field, not the projected future gifts; the annual gift rows show that separate planning number.`
      );
    }
    if (marital > 0) {
      warnings.push(
        "The marital deduction depends on how the assets pass. A portability election can preserve a deceased spouse's unused exemption, but it is not automatic."
      );
    }
    if (gross === 0) {
      warnings.push("Enter an estate value to see a federal estate-tax estimate.");
    }

    const hero =
      tax > 0
        ? {
            label: "Estimated federal estate tax",
            value: money(tax),
            note: `40% of ${money(taxableEstate)} above the remaining ${money(
              remainingExemption
            )} exemption.`,
          }
        : {
            label: "No federal estate tax",
            value: money(0),
            note: `The estate is ${money(headroom)} below the remaining ${money(
              remainingExemption
            )} federal exemption.`,
          };

    return {
      hero,
      kpis: [
        {
          label: "Exemption remaining",
          value: money(remainingExemption),
          note: `${money(exemption)} 2026 exemption less ${money(used)} used`,
        },
        {
          label: "Taxable estate",
          value: money(taxableEstate),
          note: "After debts, charitable and marital deductions",
        },
        {
          label: "Effective rate",
          value: pct(effective * 100, 2),
          note: "Federal estate tax divided by gross estate",
        },
        {
          label: "Heirs receive",
          value: money(heirs),
          note: "Before state estate or inheritance tax",
        },
      ],
      rows: [
        { label: "Gross estate", value: money(gross) },
        { label: "Debts and expenses", value: money(debts) },
        { label: "Charitable bequests", value: money(charitable) },
        { label: "Marital deduction", value: money(marital) },
        {
          label: "Remaining federal exemption",
          value: money(remainingExemption),
        },
        { label: "Federal taxable estate", value: money(taxableEstate) },
        {
          label: "Federal estate tax (40%)",
          value: money(tax),
          total: true,
        },
        { label: "Heirs receive", value: money(heirs) },
        { label: "Annual gifts", value: money(annualGifts) },
        {
          label: "Annual exclusion per recipient",
          value: money(annualExclusion),
        },
        {
          label: "Gifts above the annual exclusion",
          value: money(overExclusion),
        },
        {
          label: "Maximum five-year 529 election",
          value: money(fiveYearElection),
          note: `${money(ESTATE_2026.fiveYearElection)} per recipient; not the entered annual gift`,
        },
        {
          label: `Lifetime exemption used after ${giftYears} years of gifts`,
          value: money(lifetimeGiftUse),
        },
      ],
      breakdownTitle: "From estate to heirs",
      warnings,
      charts: [
        {
          type: "line",
          title: "Federal estate tax by estate size",
          subtitle:
            "Holds debts, charitable and marital deductions and lifetime exemption used constant.",
          labels: chartValues.map((value) => `${value / 1000000}M`),
          fmt: "money",
          series: [
            {
              name: "Federal estate tax",
              values: chartValues.map((value) =>
                estateTaxFor(value, v, remainingExemption)
              ),
              fill: true,
            },
          ],
        },
        {
          type: "stacked",
          title: "Where the estate goes",
          subtitle: "Deductions, federal tax and what remains for heirs.",
          labels: ["Estate"],
          fmt: "money",
          series: [
            { name: "Debts", values: [debts] },
            { name: "Charity", values: [charitable], color: "var(--chart-2)" },
            { name: "Marital", values: [marital], color: "var(--chart-3)" },
            { name: "Federal tax", values: [tax], color: "var(--chart-4)" },
            { name: "Heirs", values: [heirs], color: "var(--chart-5)" },
          ],
        },
      ],
      table: {
        title: "Estate tax at different values",
        columns: ["Estate", "Taxable estate", "Federal tax", "Heirs receive"],
        rows: tableValues.map((value) => {
          const taxable = Math.max(
            0,
            value - debts - charitable - marital - remainingExemption
          );
          const estateTax = taxable * rate;
          return [
            money(value),
            money(taxable),
            money(estateTax),
            money(Math.max(0, value - debts - charitable - marital - estateTax)),
          ];
        }),
      },
      notes: [
        "The 2026 federal basic exclusion amount is $15,000,000 per person under P.L. 119-21. The 40% rate applies to the taxable estate above the remaining exemption.",
        "The annual gift exclusion is $19,000 per donor, per recipient in 2026. A married couple can split gifts, effectively doubling the amount per recipient, but a gift-tax return may be required.",
        "A 529 contribution can use five years of annual exclusions at once: $95,000 per donor, per beneficiary in 2026. That is an election, not an extra exclusion, and it uses the following five years of gifts to that beneficiary.",
        "Gifts above the annual exclusion generally use lifetime exemption and must be reported on Form 709. They are not automatically subject to gift tax.",
        "The marital deduction and portability depend on how assets pass and whether the executor elects portability. This estimate assumes qualifying transfers and does not model trusts, valuation discounts or state rules.",
        "State estate or inheritance taxes are separate. Some states have much lower exemptions or different rates, and the federal deduction for state estate tax has changed. This page models federal tax only.",
        "Assets generally receive a step-up in basis at death, which can reduce capital gains tax for heirs. That benefit is not part of the estate-tax calculation.",
        "This is a planning estimate, not legal or tax advice. Estate documents, beneficiary designations and gifts should be reviewed with a qualified professional.",
      ],
      links: [
        {
          label: "Inventory your net worth",
          description: "Start with the assets and debts that make up the estate.",
          href: "#/net-worth",
        },
        {
          label: "Check life insurance coverage",
          description: "Life insurance proceeds can add to the estate unless owned differently.",
          href: "#/life-insurance",
        },
      ],
    };
  },
};
