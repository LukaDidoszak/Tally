import { money, pct } from "../lib/format.js";

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const positive = (value) => Math.max(0, toNumber(value));

function yearsLabel(years) {
  if (!Number.isFinite(years)) return "Never";
  if (years >= 100) return "100+ yrs";
  return `${Math.round(years)} yrs`;
}

function fiYears(annualSavings, annualSpending) {
  if (annualSavings <= 0) return Infinity;
  return (25 * Math.max(0, annualSpending)) / annualSavings;
}

export default {
  id: "savings-rate",
  navTitle: "Savings rate",
  title: "Savings Rate & Debt-to-Asset Calculator",
  category: "saving",
  icon: "percent",
  blurb: "The share of income you keep, and how much of your balance sheet is borrowed.",
  lede: "Your savings rate is the single clearest number in personal finance: how much of each paycheck you keep instead of spend. This page shows it against both gross and take-home pay, adds a debt-to-asset check, and estimates what a higher monthly habit would change.",

  fields: [
    {
      key: "grossIncome",
      label: "Gross annual income",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      hint: "Before taxes and deductions.",
      group: "Income",
      slider: { min: 0, max: 400000, step: 1000 },
    },
    {
      key: "takeHome",
      label: "Annual take-home pay",
      type: "money",
      value: 90000,
      min: 0,
      step: 1000,
      hint: "What actually reaches your bank account after taxes and pre-tax deductions.",
      group: "Income",
    },
    {
      key: "monthlySavings",
      label: "Monthly savings",
      type: "money",
      value: 1500,
      min: 0,
      step: 50,
      hint: "Contributions to savings, investments and retirement, including employer match if you want to count it.",
      group: "Cash flow",
      slider: { min: 0, max: 5000, step: 50 },
    },
    {
      key: "monthlyDebt",
      label: "Monthly debt payments",
      type: "money",
      value: 800,
      min: 0,
      step: 50,
      hint: "Required payments on loans and credit cards, including principal.",
      group: "Cash flow",
      slider: { min: 0, max: 5000, step: 50 },
    },
    {
      key: "assets",
      label: "Total assets",
      type: "money",
      value: 250000,
      min: 0,
      step: 5000,
      hint: "Cash, investments, retirement and property. The net worth page has a full balance sheet.",
      group: "Balance sheet",
    },
    {
      key: "liabilities",
      label: "Total liabilities",
      type: "money",
      value: 180000,
      min: 0,
      step: 5000,
      hint: "Mortgage, student loans, car loans, credit cards and everything else owed.",
      group: "Balance sheet",
    },
  ],

  compute(v) {
    const gross = positive(v.grossIncome);
    const takeHome = positive(v.takeHome);
    const monthlySavings = positive(v.monthlySavings);
    const monthlyDebt = positive(v.monthlyDebt);
    const assets = positive(v.assets);
    const liabilities = positive(v.liabilities);

    const annualSavings = monthlySavings * 12;
    const annualDebt = monthlyDebt * 12;
    const grossRate = gross > 0 ? (annualSavings / gross) * 100 : null;
    const takeHomeRate = takeHome > 0 ? (annualSavings / takeHome) * 100 : null;
    const debtToAssets = assets > 0 ? (liabilities / assets) * 100 : null;
    const debtShare = takeHome > 0 ? (annualDebt / takeHome) * 100 : null;
    const remaining = takeHome - annualSavings - annualDebt;
    const annualSpending = Math.max(0, takeHome - annualSavings);
    const roughYears = fiYears(annualSavings, annualSpending);

    const targetGrossMonthly = gross > 0 ? (gross * 0.2) / 12 : 0;
    const targetNetMonthly = takeHome > 0 ? (takeHome * 0.2) / 12 : 0;

    const scenarios = [0, 100, 250, 500].map((extra) => {
      const monthly = monthlySavings + extra;
      const annual = monthly * 12;
      const spending = Math.max(0, takeHome - annual);
      return {
        monthly,
        annual,
        grossRate: gross > 0 ? (annual / gross) * 100 : null,
        takeHomeRate: takeHome > 0 ? (annual / takeHome) * 100 : null,
        years: fiYears(annual, spending),
      };
    });

    const warnings = [];
    if (gross <= 0) {
      warnings.push(
        "Add gross income to calculate a savings rate. A rate needs a denominator, and zero is not one."
      );
    }
    if (takeHome > gross && gross > 0) {
      warnings.push(
        "Take-home pay is above gross income. Check the entries: take-home should be after taxes and deductions, so it is normally lower."
      );
    }
    if (remaining < 0) {
      warnings.push(
        `Savings and debt payments come to ${money(-remaining)} more than take-home pay. Something in the cash flow needs to change, or the entries need another look.`
      );
    }
    if (annualSavings === 0) {
      warnings.push(
        "With no monthly savings, the savings rate is 0% and the rough years-to-FI estimate never arrives. Start with an amount you can sustain."
      );
    }
    if (debtToAssets !== null && debtToAssets > 100) {
      warnings.push(
        `Liabilities are ${pct(debtToAssets, 0)} of assets. That is not automatically a problem — a new mortgage can do it — but it leaves little cushion if asset values fall.`
      );
    }
    if (takeHome > 0 && annualDebt > takeHome) {
      warnings.push("Annual debt payments exceed take-home pay. Check whether the monthly figure is a required payment or the full balance.");
    }

    const rateText = grossRate === null ? "—" : pct(grossRate, 1);
    const netText = takeHomeRate === null ? "—" : pct(takeHomeRate, 1);

    return {
      hero: {
        label: "Savings rate on gross income",
        value: rateText,
        note:
          gross > 0
            ? `${money(annualSavings)} saved out of ${money(gross)} gross${
                takeHomeRate === null ? "" : `, or ${netText} of take-home pay`
              }.`
            : "Add gross income to calculate a savings rate.",
      },
      kpis: [
        {
          label: "Rate on take-home",
          value: netText,
          note: takeHome > 0 ? `${money(annualSavings)} of ${money(takeHome)}` : "Add take-home pay",
        },
        {
          label: "Debt-to-assets",
          value: debtToAssets === null ? "—" : pct(debtToAssets, 1),
          note: assets > 0 ? `${money(liabilities)} of ${money(assets)}` : "Add assets",
        },
        {
          label: "Debt payments",
          value: money(annualDebt),
          note: debtShare === null ? "A year" : `${pct(debtShare, 1)} of take-home`,
        },
        {
          label: "Years to FI (rough)",
          value: yearsLabel(roughYears),
          note: "25× spending ÷ annual savings",
        },
      ],
      rows: [
        { label: "Gross income", value: money(gross) },
        { label: "Take-home pay", value: money(takeHome) },
        { label: "Annual savings", value: money(annualSavings) },
        { label: "Annual debt payments", value: money(annualDebt) },
        { label: "Savings rate on gross", value: rateText },
        { label: "Savings rate on take-home", value: netText },
        { label: "Debt-to-assets", value: debtToAssets === null ? "—" : pct(debtToAssets, 1) },
        { label: "Debt payments as a share of take-home", value: debtShare === null ? "—" : pct(debtShare, 1) },
        { label: "Left after savings and debt", value: money(Math.max(0, remaining)) },
        {
          label: "Monthly savings for a 20% gross rate",
          value: gross > 0 ? money(targetGrossMonthly) : "—",
        },
        {
          label: "Monthly savings for a 20% take-home rate",
          value: takeHome > 0 ? money(targetNetMonthly) : "—",
        },
        { label: "Rough years to financial independence", value: yearsLabel(roughYears) },
      ],
      breakdownTitle: "Your rates",
      warnings,
      charts: [
        {
          type: "stacked",
          title: "Where your take-home pay goes",
          subtitle:
            "Savings and required debt payments first; everything else is what is left for spending.",
          labels: ["Take-home pay"],
          fmt: "money",
          series: [
            { name: "Savings", values: [annualSavings] },
            { name: "Debt payments", values: [annualDebt] },
            { name: "Everything else", values: [Math.max(0, remaining)] },
          ],
        },
        {
          type: "bar",
          title: "Savings rate at higher monthly amounts",
          subtitle:
            "The same take-home pay, with an extra $100, $250 or $500 saved each month. Spending falls by the same amount.",
          labels: scenarios.map((scenario) =>
            scenario.monthly === monthlySavings ? "Now" : `+${money(scenario.monthly - monthlySavings)}`
          ),
          fmt: "percent",
          series: [
            { name: "Of gross income", values: scenarios.map((scenario) => scenario.grossRate ?? 0) },
            {
              name: "Of take-home pay",
              values: scenarios.map((scenario) => scenario.takeHomeRate ?? 0),
              color: "var(--chart-2)",
            },
          ],
        },
      ],
      table: {
        title: "Savings scenarios",
        columns: ["Monthly savings", "Annual savings", "Gross rate", "Take-home rate", "Years to FI (rough)"],
        rows: scenarios.map((scenario) => [
          money(scenario.monthly),
          money(scenario.annual),
          scenario.grossRate === null ? "—" : pct(scenario.grossRate, 1),
          scenario.takeHomeRate === null ? "—" : pct(scenario.takeHomeRate, 1),
          yearsLabel(scenario.years),
        ]),
      },
      links: [
        {
          label: "Build the full balance sheet",
          description: "Itemize every asset and debt, plus liquid and illiquid net worth.",
          href: "#/net-worth",
        },
        {
          label: "Size the emergency fund",
          description: "Keep enough cash liquid before pushing the savings rate higher.",
          href: "#/emergency-fund",
        },
        {
          label: "Turn the rate into a FIRE date",
          description: "See the portfolio target and the years of saving it implies.",
          href: "#/fire",
        },
      ],
      notes: [
        "Savings rate on gross is annual savings divided by gross income. On take-home it is divided by the amount that actually reaches your bank account. The second number is always higher; compare rates using the same definition.",
        "Monthly savings should include retirement contributions, taxable investing and cash savings. Employer contributions count toward your wealth but are not part of your pay, so include the match only if you want the rate to reflect total money kept.",
        "Debt payments include principal as well as interest, so this is a cash-flow measure, not the cost of the debt. Paying off a loan raises the savings rate only if the payment is redirected to savings.",
        "Assets and liabilities are a snapshot. They include home equity, retirement accounts and everything else; the net worth calculator itemizes the same balance sheet.",
        "The years-to-FI figure is a rough heuristic: 25 times annual spending divided by annual savings, with no investment return and no taxes. It is useful for comparing scenarios, not for planning a retirement date.",
        "The scenarios hold take-home pay constant, so extra savings reduces spending rather than coming from nowhere. If the extra comes from a raise, the numbers will differ.",
        "A high savings rate can be temporary or forced. Check that the budget still covers housing, food, insurance and an emergency fund before treating the rate as a target.",
        "This is a cash-flow estimate, not tax or investment advice. Bonuses, irregular income and one-off expenses can make an annual snapshot misleading.",
      ],
    };
  },
};
