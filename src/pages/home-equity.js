import { money, pct } from "../lib/format.js";

export default {
  id: "home-equity",
  navTitle: "Home equity",
  title: "Home Equity Calculator",
  category: "home",
  icon: "home",
  blurb: "What you own outright, and how much you could borrow.",
  lede: "Your home equity is the value of the house minus everything still owed on it. See how much equity you have built, your loan-to-value ratio, and how much a lender might let you access without going past a safe CLTV.",

  fields: [
    {
      key: "homeValue",
      label: "Estimated home value",
      type: "money",
      value: 550000,
      min: 0,
      step: 5000,
      group: "The property",
      slider: { min: 100000, max: 2000000, step: 5000 },
    },
    {
      key: "mortgage",
      label: "First mortgage balance",
      type: "money",
      value: 320000,
      min: 0,
      step: 5000,
      group: "The property",
    },
    {
      key: "otherLoans",
      label: "Other liens (HELOC, second mortgage)",
      type: "money",
      value: 0,
      min: 0,
      step: 1000,
      group: "The property",
    },
    {
      key: "purchasePrice",
      label: "Purchase price",
      type: "money",
      value: 420000,
      min: 0,
      step: 5000,
      hint: "Used to show appreciation since you bought.",
      group: "If you bought it",
    },
    {
      key: "maxLtv",
      label: "Lender CLTV cap",
      type: "percent",
      value: 80,
      min: 50,
      max: 100,
      step: 5,
      hint: "Combined loan-to-value. Many HELOC lenders cap this at 80–85%.",
      group: "Borrowing",
    },
  ],

  compute(v) {
    const value = Math.max(0, v.homeValue);
    const mortgage = Math.max(0, v.mortgage);
    const other = Math.max(0, v.otherLoans);
    const totalDebt = mortgage + other;
    const equityValue = value - totalDebt;
    const equity = Math.max(0, equityValue);
    const equityPct = value > 0 ? (equityValue / value) * 100 : 0;
    const cltv = value > 0 ? (totalDebt / value) * 100 : 0;
    const maxLtv = Math.min(100, Math.max(0, v.maxLtv));
    const maxTotalDebt = value * (maxLtv / 100);
    const available = Math.max(0, maxTotalDebt - totalDebt);
    const appreciation = Math.max(0, v.purchasePrice) > 0 ? value - v.purchasePrice : 0;
    const appreciationPct = Math.max(0, v.purchasePrice) > 0 ? (appreciation / v.purchasePrice) * 100 : 0;

    const rows = [
      { label: "Home value", value: money(value) },
      { label: "First mortgage", value: money(mortgage) },
      { label: "Other liens", value: money(other) },
      { label: "Total debt secured by the home", value: money(totalDebt) },
      { label: "Your equity", value: money(equityValue) },
      { label: "Equity share", value: pct(equityPct, 1) },
      { label: "Current CLTV", value: pct(cltv, 1) },
      { label: `Maximum total debt at ${pct(maxLtv, 0)} CLTV`, value: money(maxTotalDebt) },
      { label: "Borrowing room", value: money(available), total: true },
    ];

    return {
      hero: {
        label: "Home equity",
        value: money(equityValue),
        note: `${pct(equityPct, 1)} of the home's value, after ${money(totalDebt)} of secured debt.`,
      },
      kpis: [
        { label: "Equity share", value: pct(equityPct, 1), note: "Of home value" },
        { label: "Borrowing room", value: money(available), note: `At ${pct(maxLtv, 0)} CLTV` },
        {
          label: "Appreciation",
          value: appreciation >= 0 ? money(appreciation) : `-${money(Math.abs(appreciation))}`,
          note: v.purchasePrice > 0 ? `${pct(appreciationPct, 1)} since purchase` : "Add a purchase price",
        },
        { label: "Current CLTV", value: pct(cltv, 1), note: "Loans divided by value" },
      ],
      rows,
      breakdownTitle: "What you own",
      warnings: [
        ...(cltv > maxLtv
          ? [`Your current CLTV of ${pct(cltv, 1)} is above the ${pct(maxLtv, 0)} cap, so there is no room to borrow against the home at that limit.`]
          : []),
        ...(value > 0 && totalDebt > value
          ? ["The loans are larger than the estimated value. That is negative equity; selling would not cover the debt."]
          : []),
      ],
      charts: [
        {
          type: "bar",
          title: "Home value vs. debt",
          subtitle: "The gap between what the home is worth and what is owed is your equity.",
          labels: ["Home value", "Total debt", "Your equity"],
          fmt: "money",
          series: [{ name: "Amount", values: [value, totalDebt, equity] }],
        },
        {
          type: "stacked",
          title: "Who owns what",
          subtitle: "The secured loans and your equity add up to the home's value.",
          labels: ["Home value"],
          fmt: "money",
          series: [
            { name: "First mortgage", values: [mortgage] },
            { name: "Other liens", values: [other] },
            { name: "Your equity", values: [equity] },
          ],
        },
      ],
      table: {
        title: "Borrowing at different CLTV caps",
        columns: ["CLTV cap", "Max total debt", "Borrowing room"],
        rows: [70, 75, 80, 85, 90].map((cap) => [
          pct(cap, 0),
          money(value * (cap / 100)),
          money(Math.max(0, value * (cap / 100) - totalDebt)),
        ]),
      },
      notes: [
        "Equity is an estimate based on the value you enter. A lender will use an appraisal or an automated valuation model, which can differ from a consumer estimate.",
        "Combined loan-to-value (CLTV) is all loans secured by the home divided by its value. HELOC lenders commonly cap total CLTV at 80–85%, but limits vary by lender, credit score and loan type.",
        "A home equity loan gives you a lump sum at a fixed rate. A HELOC is a revolving line, usually with a variable rate and a draw period followed by repayment.",
        "Borrowing against home equity turns unsecured spending into debt secured by your home. Missing payments can put the house at risk.",
        "Closing costs, appraisal fees, prepayment penalties and lender overlays are not included. Interest on home equity debt may be deductible in limited circumstances; this is not tax advice.",
      ],
    };
  },
};
