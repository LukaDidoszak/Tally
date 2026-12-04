import { LATEST_NET_WORTH_DATASET } from "../data/index.js";
import { clampAge, money, pct } from "../lib/format.js";

const PERCENTILE_YEAR = LATEST_NET_WORTH_DATASET.meta.year;

function positive(value) {
  return Math.max(0, Number(value) || 0);
}

export default {
  id: "net-worth",
  navTitle: "Net worth",
  title: "Net Worth Calculator",
  category: "planning",
  icon: "wallet",
  blurb: "Add up what you own, subtract what you owe, and see the gap.",
  lede: "Net worth is the scoreboard that ignores income and compares what you keep. Enter the current value of your accounts and property, then the balances you still owe, to see your assets, debts and home equity in one place.",

  fields: [
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 38,
      min: 18,
      max: 100,
      step: 1,
      suffix: "yrs",
      hint: "Used only for the age-band comparison link; net worth itself does not depend on age.",
      group: "About you",
    },
    {
      key: "cash",
      label: "Cash and savings",
      type: "money",
      value: 25000,
      min: 0,
      step: 500,
      hint: "Checking, savings, money market and cash you can reach this week.",
      group: "Assets",
      slider: { min: 0, max: 250000, step: 500 },
    },
    {
      key: "investments",
      label: "Taxable investments",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      hint: "Brokerage accounts and other investments outside retirement accounts.",
      group: "Assets",
    },
    {
      key: "retirement",
      label: "Retirement accounts",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      hint: "401(k), 403(b), IRA and pension balances. Use the current balance, not the contribution total.",
      group: "Assets",
    },
    {
      key: "home",
      label: "Home value",
      type: "money",
      value: 350000,
      min: 0,
      step: 5000,
      hint: "A conservative market estimate. Leave at $0 if you rent.",
      group: "Assets",
      slider: { min: 0, max: 1500000, step: 5000 },
    },
    {
      key: "other",
      label: "Other assets",
      type: "money",
      value: 10000,
      min: 0,
      step: 500,
      hint: "Vehicles, business interests, crypto or anything else you would actually sell.",
      group: "Assets",
    },
    {
      key: "mortgage",
      label: "Mortgage balance",
      type: "money",
      value: 240000,
      min: 0,
      step: 1000,
      hint: "The remaining principal, not the original loan amount.",
      group: "Debts",
    },
    {
      key: "student",
      label: "Student loans",
      type: "money",
      value: 20000,
      min: 0,
      step: 500,
      group: "Debts",
    },
    {
      key: "credit",
      label: "Credit card balances",
      type: "money",
      value: 5000,
      min: 0,
      step: 100,
      group: "Debts",
    },
    {
      key: "otherDebt",
      label: "Other debts",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      hint: "Car loans, personal loans, medical balances and anything else you owe.",
      group: "Debts",
    },
  ],

  compute(v) {
    const age = clampAge(v.age);
    const cash = positive(v.cash);
    const investments = positive(v.investments);
    const retirement = positive(v.retirement);
    const home = positive(v.home);
    const other = positive(v.other);
    const mortgage = positive(v.mortgage);
    const student = positive(v.student);
    const credit = positive(v.credit);
    const otherDebt = positive(v.otherDebt);

    const assetItems = [
      { label: "Cash and savings", value: cash, financial: true },
      { label: "Taxable investments", value: investments, financial: true },
      { label: "Retirement accounts", value: retirement, financial: true },
      { label: "Home value", value: home },
      { label: "Other assets", value: other },
    ];
    const debtItems = [
      { label: "Mortgage", value: mortgage },
      { label: "Student loans", value: student },
      { label: "Credit cards", value: credit },
      { label: "Other debts", value: otherDebt },
    ];

    const sum = (items) => items.reduce((total, item) => total + item.value, 0);
    const assets = sum(assetItems);
    const liabilities = sum(debtItems);
    const netWorth = assets - liabilities;
    const homeEquity = home - mortgage;
    const liquidAssets = cash + investments;
    const liquidNetWorth = liquidAssets - liabilities;
    const financialAssets = assetItems
      .filter((item) => item.financial)
      .reduce((total, item) => total + item.value, 0);
    const debtToAssets = assets > 0 ? (liabilities / assets) * 100 : null;

    const balanceItems = [
      ...assetItems,
      { label: "Total assets", value: assets, total: true },
      ...debtItems,
      { label: "Total liabilities", value: liabilities, total: true },
      { label: "Net worth", value: netWorth, total: true },
      { label: "Home equity", value: homeEquity },
      { label: "Liquid assets", value: liquidAssets },
      { label: "Liquid net worth", value: liquidNetWorth },
    ];

    const chartItems = [
      { label: "Financial assets", value: financialAssets },
      { label: "Home", value: home },
      { label: "Other assets", value: other },
      { label: "Debts", value: -liabilities },
    ];

    const rows = balanceItems.map((item) => ({
      label: item.label,
      value: money(item.value),
      ...(item.total ? { total: true } : {}),
    }));

    const tableRows = balanceItems.map((item) => [item.label, money(item.value)]);

    const warnings = [];
    if (netWorth < 0) {
      warnings.push(
        `Debts exceed assets by ${money(Math.abs(netWorth))}. Negative net worth is common early in a career or after a large purchase; it is a snapshot, not a verdict.`
      );
    }
    if (home < mortgage) {
      warnings.push(
        `The mortgage balance is ${money(mortgage - home)} above the home value, so home equity is negative.`
      );
    }
    if (assets === 0 && liabilities > 0) {
      warnings.push(
        "There are debts but no assets entered. Add cash, investments, retirement and property to see the full picture."
      );
    }

    const query = new URLSearchParams({
      age: String(age),
      netWorth: String(Math.round(netWorth)),
    });

    return {
      hero: {
        label: "Your net worth",
        value: money(netWorth),
        note:
          netWorth < 0
            ? `You owe ${money(liabilities)} against ${money(assets)} of assets.`
            : `You own ${money(assets)} and owe ${money(liabilities)}.`,
      },
      kpis: [
        { label: "Total assets", value: money(assets) },
        { label: "Total liabilities", value: money(liabilities) },
        {
          label: "Home equity",
          value: money(homeEquity),
          note: home > 0 ? "Home value minus mortgage" : "No home entered",
        },
        {
          label: "Debt-to-assets",
          value: debtToAssets === null ? "—" : pct(debtToAssets, 1),
          note: debtToAssets === null ? "Add an asset to calculate" : "Liabilities ÷ assets",
        },
      ],
      rows,
      breakdownTitle: "Your balance sheet",
      warnings,
      charts: [
        {
          type: "bar",
          title: "What you own and what you owe",
          subtitle:
            "Financial assets include cash, taxable investments and retirement. Debts are combined below zero.",
          labels: chartItems.map((item) => item.label),
          fmt: "money",
          series: [{ name: "Balance", values: chartItems.map((item) => item.value) }],
        },
      ],
      table: {
        title: "Balance sheet detail",
        columns: ["Line", "Amount"],
        rows: tableRows,
      },
      links: [
        {
          label: "See where this ranks by age",
          description: `Compare this net worth with families headed by someone ${age} in the ${PERCENTILE_YEAR} Survey of Consumer Finances.`,
          href: `#/net-worth-percentile?${query.toString()}`,
        },
        {
          label: "Add income to the picture",
          description: "Combine this balance sheet with your income and monthly savings to see a savings rate and debt-to-assets ratio.",
          href: "#/savings-rate",
        },
      ],
      notes: [
        "Net worth is what you own minus what you owe. It is a snapshot, not a score, and it says nothing about your income, goals or happiness.",
        "Use current market values, not purchase prices. For a home, a recent appraisal or comparable sale is better than a guess. For retirement accounts, use the balance shown on the statement.",
        "Traditional 401(k) and IRA balances are pre-tax. This page does not subtract the tax you would owe on withdrawal, so the after-tax value is lower. Roth balances are already after tax.",
        "Liquid assets are cash and taxable investments. Retirement accounts and home equity are not liquid: they cannot pay this month's bills without a sale, loan, penalty or tax bill.",
        "Liquid net worth subtracts every liability from those liquid assets. It is a stress measure: how much of the debt you could clear without selling the home or touching retirement accounts. A negative figure is common for homeowners and new graduates.",
        "A mortgage is secured by the home. The home value and the mortgage are both included, so their net effect is home equity.",
        "Personal property is excluded unless you enter it under other assets. A car, business interest or crypto holding counts only if you would actually sell it.",
        "This is a planning estimate, not an appraisal, tax return or lending decision.",
      ],
    };
  },
};
