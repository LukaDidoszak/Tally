import { balanceAt, loanPayment } from "../lib/finance.js";
import { money, monthsLabel, pct } from "../lib/format.js";

export function parseDebts(text) {
  const debts = [];
  const invalid = [];
  const lines = String(text ?? "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const line of lines) {
    const parts = line.split(/[,;]+/).map((part) => part.trim());
    if (parts.length < 4) {
      invalid.push(line);
      continue;
    }
    const balance = Number(parts[1].replace(/[$,]/g, ""));
    const apr = Number(parts[2].replace(/%/g, ""));
    const min = Number(parts[3].replace(/[$,]/g, ""));
    if (
      Number.isFinite(balance) &&
      Number.isFinite(apr) &&
      Number.isFinite(min) &&
      balance > 0 &&
      min > 0
    ) {
      debts.push({ name: parts[0] || `Debt ${debts.length + 1}`, balance, apr: Math.max(0, apr), min });
    } else {
      invalid.push(line);
    }
  }
  return { debts, invalid };
}

function simulateMinimums(debts) {
  const balances = debts.map((debt) => ({ ...debt }));
  let months = 0;
  let interest = 0;
  while (balances.some((debt) => debt.balance > 0.005) && months < 1200) {
    months += 1;
    for (const debt of balances) {
      if (debt.balance <= 0) continue;
      const charge = (debt.balance * debt.apr) / 100 / 12;
      debt.balance += charge;
      interest += charge;
      const pay = Math.min(debt.min, debt.balance);
      debt.balance -= pay;
    }
  }
  return { months, interest, stuck: balances.some((debt) => debt.balance > 0.005) };
}

export default {
  id: "debt-consolidation",
  navTitle: "Debt consolidation",
  title: "Debt Consolidation Calculator",
  category: "saving",
  icon: "debt",
  blurb: "One loan vs. several minimums: payment, interest and break-even.",
  lede: "Consolidating several debts into one loan can lower the monthly payment and the rate, but a longer term or a fee can erase the savings. List the debts you have and compare the current minimum-payment path with a single consolidation loan.",

  fields: [
    {
      key: "debts",
      label: "Your debts",
      type: "textarea",
      value:
        "Visa, 12000, 22.9, 350\nCar loan, 18000, 7.5, 420\nPersonal loan, 9000, 12.5, 280",
      rows: 5,
      hint: "One debt per line: name, balance, APR, minimum monthly payment.",
      group: "Current debts",
    },
    {
      key: "consolidationApr",
      label: "Consolidation loan APR",
      type: "percent",
      value: 9.5,
      min: 0,
      max: 36,
      step: 0.1,
      group: "The new loan",
      slider: { min: 0, max: 25, step: 0.1 },
    },
    {
      key: "termYears",
      label: "Consolidation loan term",
      type: "number",
      value: 5,
      min: 1,
      max: 15,
      suffix: "yrs",
      group: "The new loan",
    },
    {
      key: "feePct",
      label: "Origination fee",
      type: "percent",
      value: 3,
      min: 0,
      max: 10,
      step: 0.1,
      group: "The new loan",
    },
  ],

  compute(v) {
    const { debts, invalid } = parseDebts(v.debts);
    const apr = Math.max(0, Number(v.consolidationApr) || 0);
    const years = Math.max(1, Math.round(Number(v.termYears) || 5));
    const feePct = Math.max(0, Math.min(10, Number(v.feePct) || 0));

    if (debts.length === 0) {
      return {
        hero: {
          label: "Add at least one debt",
          value: "No debts",
          note: "Use one line per debt: name, balance, APR, minimum payment.",
        },
        kpis: [
          { label: "Debts found", value: "0" },
          { label: "Consolidation APR", value: pct(apr, 1) },
          { label: "Term", value: `${years} years` },
        ],
        rows: [
          { label: "Debts found", value: "0" },
          { label: "Invalid lines", value: String(invalid.length) },
          { label: "Consolidation APR", value: pct(apr, 1) },
          { label: "Term", value: `${years} years` },
        ],
        breakdownTitle: "What is missing",
        warnings: [
          "Enter at least one debt as: name, balance, APR, minimum payment.",
          ...(invalid.length ? [`These lines could not be read: ${invalid.slice(0, 3).join("; ")}.`] : []),
        ],
        notes: [
          "Each line needs four fields separated by commas: name, balance, APR and minimum payment.",
          "The comparison uses the minimum payments you enter. A real payoff would change as balances fall or the lender adjusts the minimum.",
        ],
        links: [
          { label: "Debt payoff planner", description: "Compare snowball and avalanche with extra payments.", href: "#/debt-payoff" },
          { label: "Balance transfer", description: "A 0% promo can be cheaper than a consolidation loan.", href: "#/balance-transfer" },
        ],
      };
    }

    const totalBalance = debts.reduce((sum, debt) => sum + debt.balance, 0);
    const totalMin = debts.reduce((sum, debt) => sum + debt.min, 0);
    const weightedApr =
      totalBalance > 0
        ? debts.reduce((sum, debt) => sum + debt.balance * debt.apr, 0) / totalBalance
        : 0;
    const current = simulateMinimums(debts);

    const fee = totalBalance * (feePct / 100);
    const newBalance = totalBalance + fee;
    const payment = loanPayment(newBalance, apr, years);
    const newInterest = Math.max(0, payment * years * 12 - newBalance);
    const monthlySavings = totalMin - payment;
    const interestSaved = current.stuck ? 0 : current.interest - newInterest;
    const breakEven = monthlySavings > 0 ? fee / monthlySavings : null;

    const labels = ["Now"];
    const currentSeries = [totalBalance];
    const newSeries = [newBalance];
    const currentBalances = debts.map((debt) => debt.balance);
    for (let month = 1; month <= Math.min(120, years * 12); month += 1) {
      labels.push(`Mo ${month}`);
      for (let index = 0; index < debts.length; index += 1) {
        const debt = debts[index];
        if (currentBalances[index] <= 0) continue;
        currentBalances[index] += (currentBalances[index] * debt.apr) / 100 / 12;
        currentBalances[index] = Math.max(0, currentBalances[index] - debt.min);
      }
      currentSeries.push(currentBalances.reduce((sum, value) => sum + value, 0));
      newSeries.push(balanceAt(newBalance, apr, years * 12, month));
    }

    const rows = [
      { label: "Debts listed", value: String(debts.length) },
      { label: "Total balance", value: money(totalBalance) },
      { label: "Weighted average APR", value: pct(weightedApr, 2) },
      { label: "Current monthly minimums", value: money(totalMin) },
      {
        label: "Current payoff time",
        value: current.stuck ? "Never at these payments" : monthsLabel(current.months),
      },
      { label: "Current total interest", value: current.stuck ? "—" : money(current.interest) },
      { label: "Consolidation amount with fee", value: money(newBalance) },
      { label: "Consolidation payment", value: money(payment) },
      { label: "Consolidation total interest", value: money(newInterest) },
      { label: "Monthly savings", value: money(monthlySavings), total: true },
      { label: "Interest saved", value: current.stuck ? "—" : money(Math.max(0, interestSaved)) },
      { label: "Fee", value: money(fee) },
      { label: "Fee break-even", value: breakEven === null ? "No monthly savings" : monthsLabel(breakEven) },
      {
        label: "Total savings after fee",
        value: current.stuck ? "—" : money(Math.max(0, interestSaved) - fee),
        total: true,
      },
    ];

    const warnings = [];
    if (current.stuck) {
      warnings.push(
        "The minimum payments do not cover the interest on at least one debt, so the balance never falls. Consolidation may help, but the spending that created the debt still needs to change."
      );
    }
    if (monthlySavings < 0) {
      warnings.push(
        `The consolidation payment is ${money(-monthlySavings)} higher than the current minimums. A lower rate can still cost more each month if the term is shorter.`
      );
    }
    if (newInterest > current.interest && !current.stuck) {
      warnings.push(
        "The consolidation loan charges more total interest than the current path, usually because the term is longer or the fee is high."
      );
    }
    if (feePct > 0) {
      warnings.push(`The ${pct(feePct, 1)} origination fee adds ${money(fee)} to the amount borrowed.`);
    }
    if (invalid.length) {
      warnings.push(`These debt lines were ignored: ${invalid.slice(0, 3).join("; ")}.`);
    }

    return {
      hero: {
        label: monthlySavings >= 0 ? "Monthly payment reduction" : "Monthly payment increase",
        value: money(Math.abs(monthlySavings)),
        note: `${money(totalMin)} in minimums versus ${money(payment)} on a ${years}-year loan at ${pct(apr, 2)}.`,
      },
      kpis: [
        { label: "Current interest", value: current.stuck ? "—" : money(current.interest), note: "At the minimums" },
        { label: "New interest", value: money(newInterest), note: `Including ${money(fee)} fee` },
        { label: "Interest saved", value: current.stuck ? "—" : money(Math.max(0, interestSaved)), note: "Before the fee" },
        { label: "Break-even", value: breakEven === null ? "—" : monthsLabel(breakEven), note: "On the fee" },
      ],
      rows,
      breakdownTitle: "Current path vs. consolidation",
      warnings,
      charts: [
        {
          type: "line",
          title: "Aggregate balance",
          subtitle: "Minimum payments on the current debts versus the consolidation loan.",
          labels,
          fmt: "money",
          series: [
            { name: "Current minimums", values: currentSeries },
            { name: "Consolidation", values: newSeries, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Debt by debt",
        columns: ["Debt", "Balance", "APR", "Minimum", "Share of total"],
        rows: debts.map((debt) => [
          debt.name,
          money(debt.balance),
          pct(debt.apr, 1),
          money(debt.min),
          pct(totalBalance > 0 ? (debt.balance / totalBalance) * 100 : 0, 1),
        ]),
      },
      notes: [
        "The current path pays only the minimums you enter. It does not add extra money, and it assumes the minimum stays fixed as the balance falls; many lenders reduce the minimum, which stretches the payoff further.",
        "The consolidation loan is a fixed-rate, fully amortizing loan for the full balance plus the origination fee. It does not include closing costs, prepayment penalties or a variable rate.",
        "A lower monthly payment is not automatically a win. A longer term lowers the payment but can raise total interest, and it keeps you in debt longer.",
        "Consolidating credit card debt into a home equity loan puts your home at risk. Unsecured consolidation loans and balance transfers do not.",
        "The comparison ignores the credit-score effect of opening a new account, the behavior risk of running up the old cards again, and any taxes on forgiven debt.",
        "If a balance is already delinquent or in collections, talk to a nonprofit credit counselor before taking a new loan.",
      ],
      links: [
        { label: "Debt payoff planner", description: "Compare snowball and avalanche with extra payments.", href: "#/debt-payoff" },
        { label: "Balance transfer", description: "A promotional 0% rate can beat a consolidation loan.", href: "#/balance-transfer" },
        { label: "Personal loan", description: "Price a single unsecured loan on its own.", href: "#/personal-loan" },
      ],
    };
  },
};
