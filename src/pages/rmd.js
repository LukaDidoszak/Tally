import { requiredMinimumDistribution, rmdDivisor, rmdStartAge } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

export default {
  id: "rmd",
  navTitle: "RMDs",
  title: "Required Minimum Distribution Calculator",
  category: "investing",
  icon: "withdraw",
  blurb: "What you must withdraw from a traditional IRA or 401(k).",
  lede: "Traditional IRAs and 401(k)s eventually require withdrawals. Enter your birth year and balance to see the first required minimum distribution, the table factor behind it, and how the withdrawals and taxes evolve as you age.",

  fields: [
    {
      key: "birthYear",
      label: "Birth year",
      type: "number",
      value: 1962,
      min: 1930,
      max: 2010,
      step: 1,
      hint: "RMDs start at 73 for 1951–1959 births and 75 from 1960 on.",
      group: "You",
    },
    {
      key: "balance",
      label: "Traditional balance",
      type: "money",
      value: 750000,
      min: 0,
      step: 10000,
      hint: "IRA and 401(k) balance at the end of last year.",
      group: "The account",
      slider: { min: 0, max: 3000000, step: 25000 },
    },
    {
      key: "annualReturn",
      label: "Assumed annual return",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Used to project the balance forward.",
      group: "The account",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "taxRate",
      label: "Tax rate on withdrawals",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 1,
      hint: "A flat estimate for federal plus state tax.",
      group: "Taxes",
    },
  ],

  compute(v) {
    const currentYear = new Date().getFullYear();
    const birthYear = Math.min(
      currentYear,
      Math.max(1900, Math.round(Number(v.birthYear) || currentYear))
    );
    const age = Math.max(0, currentYear - birthYear);
    const rmdAge = rmdStartAge(birthYear);
    const rate = Math.max(0, v.annualReturn) / 100;
    const taxRate = Math.max(0, v.taxRate) / 100;
    const alreadyDue = age >= rmdAge;
    const yearsToStart = Math.max(0, rmdAge - age);
    const startYear = currentYear + yearsToStart;
    const startAge = Math.max(age, rmdAge);

    const balanceAtStart = Math.max(0, v.balance) * Math.pow(1 + rate, yearsToStart);
    const firstDivisor = rmdDivisor(startAge);
    const firstRmd = requiredMinimumDistribution(balanceAtStart, startAge);
    const firstTax = firstRmd * taxRate;
    const deadline = new Date(startYear + 1, 3, 1).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    const rows = [];
    let balance = balanceAtStart;
    let cumulativeRmd = 0;
    const endAge = Math.max(startAge, Math.min(100, startAge + 29));

    for (let yearAge = startAge; yearAge <= endAge; yearAge += 1) {
      const divisor = rmdDivisor(yearAge);
      const rmd = divisor > 0 ? balance / divisor : 0;
      const tax = rmd * taxRate;
      const after = Math.max(0, balance - rmd);
      const end = after * (1 + rate);
      cumulativeRmd += rmd;

      rows.push({
        year: startYear + (yearAge - startAge),
        age: yearAge,
        start: balance,
        divisor,
        rmd,
        tax,
        end,
        cumulativeRmd,
      });
      balance = end;
    }

    const warnings = [];
    if (alreadyDue) {
      warnings.push(
        `RMDs have started. This year's distribution is due by December 31, ${currentYear}. The April 1 grace date applies only to the first distribution year.`
      );
    } else {
      warnings.push(
        `No RMD is due yet. The first one is for ${startYear}, with a first-year deadline of ${deadline}.`
      );
    }
    if (birthYear === 1959) {
      warnings.push(
        "The rules for a 1959 birth year have been ambiguous; the final regulations point to age 73. Confirm with the plan or a tax adviser."
      );
    }

    return {
      hero: {
        label: "First required distribution",
        value: money(firstRmd),
        note: alreadyDue
          ? `For ${currentYear}, on the ${money(balanceAtStart)} balance from the end of ${currentYear - 1}.`
          : `At age ${rmdAge} in ${startYear}, on a projected ${money(balanceAtStart)} balance.`,
      },
      kpis: [
        {
          label: "RMD age",
          value: `${rmdAge}`,
          note: alreadyDue ? "Already required" : `In ${yearsToStart} year${yearsToStart === 1 ? "" : "s"}`,
        },
        {
          label: "Distribution period",
          value: `${firstDivisor.toFixed(1)} yrs`,
          note: "Uniform Lifetime Table",
        },
        {
          label: "Tax on first RMD",
          value: money(firstTax),
          note: `${pct(v.taxRate, 0)} assumed rate`,
        },
        {
          label: "Share of balance",
          value: pct(firstDivisor > 0 ? (firstRmd / balanceAtStart) * 100 : 0, 2),
          note: "Withdrawn in the first year",
        },
      ],
      rows: [
        { label: "Birth year", value: `${birthYear}` },
        { label: "Age this year", value: `${age}` },
        { label: "RMD start age", value: `${rmdAge}` },
        { label: "First distribution year", value: `${startYear}` },
        alreadyDue
          ? { label: "This year's deadline", value: `December 31, ${currentYear}` }
          : { label: "First-year deadline", value: deadline },
        {
          label: alreadyDue ? "Prior year-end balance" : `Projected balance at ${rmdAge}`,
          value: money(balanceAtStart),
        },
        { label: "Distribution period (divisor)", value: firstDivisor.toFixed(1) },
        { label: "First RMD", value: money(firstRmd) },
        { label: "Estimated tax", value: money(firstTax) },
        { label: "After tax", value: money(firstRmd - firstTax), total: true },
      ],
      breakdownTitle: "How the first RMD is calculated",
      warnings,
      charts: rows.length
        ? [
            {
              type: "line",
              title: "Required distribution by age",
              subtitle: "Each year's RMD is the prior year-end balance divided by the table factor.",
              labels: rows.map((row) => `${row.age}`),
              fmt: "money",
              series: [{ name: "RMD", values: rows.map((row) => row.rmd), fill: true }],
            },
            {
              type: "line",
              title: "Balance vs. cumulative distributions",
              subtitle: "The remaining balance keeps growing at the assumed return; RMDs are taken first.",
              labels: rows.map((row) => `${row.age}`),
              fmt: "money",
              series: [
                { name: "Remaining balance", values: rows.map((row) => row.end), fill: true },
                { name: "Cumulative RMDs", values: rows.map((row) => row.cumulativeRmd) },
              ],
            },
          ]
        : [],
      table: {
        title: "Projected RMD schedule",
        columns: ["Year", "Age", "Start balance", "Divisor", "RMD", "Est. tax", "End balance"],
        rows: rows.map((row) => [
          `${row.year}`,
          `${row.age}`,
          money(row.start),
          row.divisor.toFixed(1),
          money(row.rmd),
          money(row.tax),
          money(row.end),
        ]),
      },
      notes: [
        "The distribution period comes from the IRS Uniform Lifetime Table (Treas. Reg. §1.401(a)(9)-9), the same values in Publication 590-B. The table applies to distribution years beginning in 2022 and later.",
        "The RMD is the account balance at December 31 of the prior year divided by the table factor for your age in the distribution year. The page uses age based on birth year, not your exact birthday, so the final figure can differ slightly.",
        "The first RMD can be delayed until April 1 of the following year, but then you must also take the second year's RMD by December 31 of that year, which can stack two distributions into one tax year.",
        "RMDs start at 73 for people born 1951–1959 and 75 for those born in 1960 or later. Someone born before 1951 uses the older 72 start age here.",
        "Roth IRAs have no RMDs during the owner's lifetime, and Roth 401(k)s no longer require them starting in 2024. This calculator models traditional accounts only.",
        "A spouse who is the sole beneficiary and more than 10 years younger may use the Joint Life table, which produces a smaller RMD than shown here.",
        "The projection assumes a constant return, no other withdrawals or contributions, and a flat tax rate. It stops at age 100. State taxes, IRMAA and Social Security taxation are not modeled.",
        "Missing an RMD triggers a 25% excise tax on the shortfall, reduced to 10% if corrected promptly. This is an estimate for planning, not tax advice.",
      ],
    };
  },
};
