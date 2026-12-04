import { money, num, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "wash-sale",
  navTitle: "Wash sale",
  title: "Wash-Sale Rule Calculator",
  category: "investing",
  icon: "swap",
  blurb: "Will a loss be disallowed by a repurchase within 30 days?",
  lede: "The wash-sale rule disallows a capital loss when you buy the same or a substantially identical security within 30 days before or after the sale. Enter the trade and the replacement purchase to see the disallowed loss, the tax benefit lost and the new cost basis.",

  fields: [
    {
      key: "shares",
      label: "Shares sold",
      type: "number",
      value: 500,
      min: 0,
      step: 1,
      group: "The sale",
    },
    {
      key: "salePrice",
      label: "Sale price per share",
      type: "number",
      value: 40,
      min: 0,
      step: 0.01,
      prefix: "$",
      group: "The sale",
    },
    {
      key: "costBasis",
      label: "Cost basis per share",
      type: "number",
      value: 60,
      min: 0,
      step: 0.01,
      prefix: "$",
      group: "The sale",
    },
    {
      key: "replacementShares",
      label: "Replacement shares bought",
      type: "number",
      value: 500,
      min: 0,
      step: 1,
      hint: "Shares of the same or a substantially identical security.",
      group: "The replacement",
    },
    {
      key: "replacementPrice",
      label: "Replacement price per share",
      type: "number",
      value: 38,
      min: 0,
      step: 0.01,
      prefix: "$",
      group: "The replacement",
    },
    {
      key: "daysBefore",
      label: "Days between purchase and sale",
      type: "number",
      value: 10,
      min: 0,
      max: 365,
      group: "The replacement",
      hint: "0 means the replacement was bought the same day as the sale.",
    },
    {
      key: "daysAfter",
      label: "Days after the sale before repurchase",
      type: "number",
      value: 0,
      min: 0,
      max: 365,
      group: "The replacement",
    },
    {
      key: "substantiallyIdentical",
      label: "Substantially identical security",
      type: "toggle",
      value: true,
      hint: "A different share class, a convertible, or an option on the same stock can qualify. A broad index fund is usually not identical to another broad fund.",
      group: "The replacement",
    },
    {
      key: "iraPurchase",
      label: "Purchased inside an IRA",
      type: "toggle",
      value: false,
      hint: "An IRA purchase also triggers the wash-sale rule, but the disallowed basis is lost to the IRA.",
      group: "The replacement",
    },
    {
      key: "marginalRate",
      label: "Marginal tax rate on the loss",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 1,
      group: "Taxes",
    },
  ],

  compute(v) {
    const shares = positive(v.shares);
    const salePrice = positive(v.salePrice);
    const basis = positive(v.costBasis);
    const replacementShares = positive(v.replacementShares);
    const replacementPrice = positive(v.replacementPrice);
    const daysBefore = Math.max(0, Number(v.daysBefore) || 0);
    const daysAfter = Math.max(0, Number(v.daysAfter) || 0);
    const identical = Boolean(v.substantiallyIdentical);
    const ira = Boolean(v.iraPurchase);
    const rate = Math.max(0, Math.min(50, Number(v.marginalRate) || 0)) / 100;

    const proceeds = shares * salePrice;
    const cost = shares * basis;
    const loss = Math.max(0, cost - proceeds);
    const gain = Math.max(0, proceeds - cost);
    const inWindow = daysBefore <= 30 || daysAfter <= 30;
    const replacement = replacementShares > 0 || ira;
    const wash = identical && inWindow && replacement && loss > 0;
    const disallowed = wash ? loss : 0;
    const allowed = loss - disallowed;
    const taxLost = disallowed * rate;
    const taxBenefit = allowed * rate;
    const replacementCost = replacementShares * replacementPrice;
    // A wash sale in a taxable account adds the disallowed loss to the
    // replacement shares' basis. In an IRA that basis increase is lost.
    const replacementBasis = ira ? replacementCost : replacementCost + disallowed;
    const replacementPerShare =
      replacementShares > 0 ? replacementBasis / replacementShares : replacementPrice;

    const rows = [
      { label: "Shares sold", value: num(shares) },
      { label: "Proceeds", value: money(proceeds) },
      { label: "Cost basis", value: money(cost) },
      { label: gain > 0 ? "Realized gain" : "Realized loss", value: money(gain > 0 ? gain : loss) },
      { label: "Within the 61-day window", value: inWindow ? "Yes" : "No" },
      { label: "Replacement purchase", value: replacement ? "Yes" : "No" },
      { label: "Substantially identical", value: identical ? "Yes" : "No" },
      { label: "Wash sale", value: wash ? "Yes — loss disallowed" : "No" },
      { label: "Disallowed loss", value: money(disallowed), total: true },
      { label: "Allowed loss", value: money(allowed) },
      { label: "Tax benefit lost", value: money(taxLost) },
      { label: "Tax benefit allowed", value: money(taxBenefit) },
      { label: "Replacement cost", value: money(replacementCost) },
      ...(ira && wash
        ? [{ label: "Basis lost in the IRA", value: money(disallowed) }]
        : []),
      { label: "Replacement basis", value: money(replacementBasis), total: true },
      { label: "Replacement basis per share", value: money(replacementPerShare, 2) },
    ];

    const scenarios = [
      ["Sell only, no repurchase", money(loss), "Allowed"],
      ["Repurchase 31+ days later", money(loss), "Allowed"],
      ["Repurchase within 30 days", money(wash ? disallowed : loss), wash ? "Disallowed" : "Allowed"],
      ["Repurchase in an IRA", money(wash ? disallowed : loss), wash ? "Disallowed — basis lost" : "Allowed"],
    ];

    const warnings = [];
    if (gain > 0) {
      warnings.push("This is a realized gain, not a loss. The wash-sale rule only disallows losses; harvesting a gain is taxed normally.");
    }
    if (wash) {
      warnings.push(
        `The ${money(disallowed)} loss is disallowed. It is added to the replacement shares' basis, so the benefit is deferred rather than permanently lost — unless the replacement was bought in an IRA, where the basis disappears.`
      );
    }
    if (!inWindow && replacement && loss > 0) {
      warnings.push("The replacement is outside the 30-day window on both sides, so the loss is allowed.");
    }
    if (loss === 0 && gain === 0) {
      warnings.push("The sale is at break-even, so there is no loss to disallow.");
    }

    return {
      hero: {
        label: wash ? "Loss disallowed" : "Loss allowed",
        value: money(wash ? disallowed : loss),
        note: wash
          ? `${num(shares)} shares sold at ${money(salePrice, 2)} against a ${money(basis, 2)} basis, with a replacement purchase inside the window.`
          : "No substantially identical replacement inside the 61-day window, so the loss can be claimed.",
      },
      kpis: [
        { label: "Realized loss", value: money(loss), note: `${money(cost - proceeds)} below basis` },
        {
          label: "Disallowed",
          value: money(disallowed),
          note: wash ? (ira ? "Lost — IRA basis is not increased" : "Added to replacement basis") : "None",
        },
        { label: "Allowed loss", value: money(allowed), note: `Saves ${money(taxBenefit)} at ${pct(rate * 100, 0)}` },
        { label: "Replacement basis", value: money(replacementBasis), note: `${money(replacementPerShare, 2)}/share` },
      ],
      rows,
      breakdownTitle: "The wash-sale test",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Allowed vs. disallowed loss",
          subtitle: wash && ira
            ? "In an IRA the disallowed loss is lost; the IRA's basis is not increased."
            : "A wash sale defers the tax benefit by adding the loss to the replacement basis.",
          labels: ["Allowed", "Disallowed"],
          fmt: "money",
          series: [{ name: "Loss", values: [allowed, disallowed], color: "var(--chart-2)" }],
        },
      ],
      table: {
        title: "Common scenarios",
        columns: ["Scenario", "Loss claimed", "Result"],
        rows: scenarios,
      },
      notes: [
        "The window runs from 30 days before the sale through 30 days after. A purchase on day 30 counts; day 31 does not.",
        "Substantially identical is a facts-and-circumstances test. Different share classes of the same company, convertible bonds and options on the same stock can be identical. Two different broad-market index funds are usually not.",
        "A wash sale does not destroy the loss permanently in a taxable account: the disallowed amount is added to the replacement shares' basis. It is lost if the replacement is bought in an IRA.",
        "Wash sales are tracked per taxpayer across all accounts, including a spouse's accounts and IRAs. A 401(k) purchase can also trigger the rule in some circumstances.",
        "The tax rate you enter should be the rate that would have applied to the loss, which may be the capital gains rate or the ordinary rate depending on your other gains and income.",
      ],
      links: [
        { label: "Tax-loss harvesting", description: "Use losses across a portfolio without tripping the rule.", href: "#/tax-loss-harvesting" },
        { label: "Stock cost basis", description: "Choose which lots to sell before harvesting.", href: "#/stock-cost-basis" },
        { label: "Capital gains tax", description: "See how gains and losses net out.", href: "#/capital-gains" },
      ],
    };
  },
};
