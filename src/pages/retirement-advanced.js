import { annuityPV } from "../lib/irr.js";
import { money, num, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function clamp(value, min, max, fallback) {
  const number = Number(value);
  return Math.min(max, Math.max(min, Number.isFinite(number) ? number : fallback));
}

/** First age at which cumulative pension payments overtake the invested lump sum. */
export function pensionBreakEven({
  lumpSum = 0,
  monthlyPension = 0,
  startAge = 65,
  colaPct = 0,
  discountPct = 0,
}) {
  const lump = positive(lumpSum);
  const monthly = positive(monthlyPension);
  if (lump === 0) return startAge;
  if (monthly === 0) return null;
  let cumulative = 0;
  let invested = lump;
  for (let age = Math.round(startAge); age <= 100; age += 1) {
    cumulative += monthly * 12 * Math.pow(1 + colaPct / 100, age - startAge);
    invested *= 1 + discountPct / 100;
    if (cumulative >= invested) return age + 1;
  }
  return null;
}

/**
 * Withdraw a portfolio with Guyton-Klinger-style guardrails: cut spending when
 * the withdrawal rate rises too far above its starting level and raise it when
 * the rate falls well below.
 */
export function simulateWithdrawals({
  portfolio = 0,
  initialWithdrawal = 0,
  returnPct = 0,
  inflationPct = 0,
  years = 30,
  guardrailPct = 20,
  initialRatePct = 4,
}) {
  let balance = Math.max(0, portfolio);
  let withdrawal = Math.max(0, initialWithdrawal);
  const path = [balance];
  const amounts = [withdrawal];
  let total = 0;
  let lowest = null;
  let highest = 0;
  let depleted = balance <= 0;
  let lasted = 0;

  for (let year = 1; year <= years; year += 1) {
    if (balance <= 0) {
      path.push(0);
      amounts.push(0);
      depleted = true;
      continue;
    }
    const take = Math.min(withdrawal, balance);
    balance -= take;
    total += take;
    lowest = lowest === null ? take : Math.min(lowest, take);
    highest = Math.max(highest, take);
    balance *= 1 + returnPct / 100;
    withdrawal *= 1 + inflationPct / 100;

    if (guardrailPct > 0 && balance > 0 && initialRatePct > 0) {
      const rate = (withdrawal / balance) * 100;
      if (rate > initialRatePct * (1 + guardrailPct / 100)) withdrawal *= 0.9;
      else if (rate < initialRatePct * (1 - guardrailPct / 100)) withdrawal *= 1.1;
    }

    path.push(balance);
    amounts.push(withdrawal);
    lasted = year;
    if (balance <= 0) depleted = true;
  }

  return {
    path,
    amounts,
    total,
    lowest: lowest ?? 0,
    highest,
    lasted,
    ending: balance,
    depleted,
  };
}

export default {
  id: "retirement-advanced",
  navTitle: "Pension & guardrails",
  title: "Pension vs. Lump Sum and Guardrail Withdrawals",
  category: "investing",
  icon: "clock",
  blurb: "Value a pension, or let spending flex with the portfolio.",
  lede: "Two retirement decisions that a single withdrawal rate cannot answer: whether a pension is worth more than its lump sum, and how a guardrail spending rule behaves when returns are uneven. Pick a mode and the page shows the comparison, the break-even age and the trade-offs.",

  fields: [
    {
      key: "mode",
      label: "What are you deciding?",
      type: "select",
      cast: "string",
      value: "pension",
      options: [
        { value: "pension", label: "Pension vs. lump sum" },
        { value: "withdraw", label: "Guardrail withdrawals" },
      ],
      group: "Mode",
    },
    {
      key: "currentAge",
      label: "Your age",
      type: "number",
      value: 60,
      min: 30,
      max: 90,
      step: 1,
      suffix: "yrs",
      group: "You",
    },
    {
      key: "lumpSum",
      label: "Lump sum offered",
      type: "money",
      value: 500000,
      min: 0,
      step: 5000,
      group: "Pension",
      showWhen: (v) => v.mode !== "withdraw",
    },
    {
      key: "monthlyPension",
      label: "Monthly pension",
      type: "money",
      value: 3000,
      min: 0,
      step: 50,
      group: "Pension",
      showWhen: (v) => v.mode !== "withdraw",
    },
    {
      key: "pensionStartAge",
      label: "Pension start age",
      type: "number",
      value: 65,
      min: 40,
      max: 95,
      step: 1,
      suffix: "yrs",
      group: "Pension",
      showWhen: (v) => v.mode !== "withdraw",
    },
    {
      key: "lifeExpectancy",
      label: "Life expectancy",
      type: "number",
      value: 90,
      min: 60,
      max: 105,
      step: 1,
      suffix: "yrs",
      group: "Pension",
      showWhen: (v) => v.mode !== "withdraw",
    },
    {
      key: "discountRatePct",
      label: "Discount rate",
      type: "percent",
      value: 5,
      min: 0,
      max: 12,
      step: 0.1,
      hint: "The return you could earn on the lump sum if you invested it instead.",
      group: "Pension",
      showWhen: (v) => v.mode !== "withdraw",
    },
    {
      key: "colaPct",
      label: "Pension cost-of-living adjustment",
      type: "percent",
      value: 2,
      min: 0,
      max: 8,
      step: 0.1,
      group: "Pension",
      showWhen: (v) => v.mode !== "withdraw",
    },
    {
      key: "portfolio",
      label: "Portfolio at retirement",
      type: "money",
      value: 1000000,
      min: 0,
      step: 10000,
      group: "Withdrawals",
      showWhen: (v) => v.mode === "withdraw",
    },
    {
      key: "initialWithdrawal",
      label: "First-year withdrawal",
      type: "money",
      value: 50000,
      min: 0,
      step: 1000,
      hint: "The amount you want to spend in the first year, before inflation.",
      group: "Withdrawals",
      showWhen: (v) => v.mode === "withdraw",
    },
    {
      key: "returnPct",
      label: "Expected annual return",
      type: "percent",
      value: 6,
      min: 0,
      max: 15,
      step: 0.1,
      group: "Withdrawals",
      showWhen: (v) => v.mode === "withdraw",
    },
    {
      key: "inflationPct",
      label: "Inflation",
      type: "percent",
      value: 2.5,
      min: 0,
      max: 10,
      step: 0.1,
      group: "Withdrawals",
      showWhen: (v) => v.mode === "withdraw",
    },
    {
      key: "years",
      label: "Years to fund",
      type: "number",
      value: 30,
      min: 5,
      max: 60,
      step: 1,
      suffix: "yrs",
      group: "Withdrawals",
      showWhen: (v) => v.mode === "withdraw",
    },
    {
      key: "guardrailPct",
      label: "Guardrail band",
      type: "percent",
      value: 20,
      min: 0,
      max: 50,
      step: 1,
      hint: "Cut spending 10% when the withdrawal rate is this far above its starting level; raise it 10% when it is this far below.",
      group: "Withdrawals",
      showWhen: (v) => v.mode === "withdraw",
    },
  ],

  compute(v) {
    if (v.mode === "withdraw") {
      const portfolio = positive(v.portfolio);
      const initial = positive(v.initialWithdrawal);
      const returnPct = clamp(v.returnPct, 0, 15, 6);
      const inflationPct = clamp(v.inflationPct, 0, 10, 2.5);
      const years = Math.round(clamp(v.years, 5, 60, 30));
      const band = clamp(v.guardrailPct, 0, 50, 20);
      const initialRate = portfolio > 0 ? (initial / portfolio) * 100 : 0;
      const dynamic = simulateWithdrawals({
        portfolio,
        initialWithdrawal: initial,
        returnPct,
        inflationPct,
        years,
        guardrailPct: band,
        initialRatePct: initialRate,
      });
      const staticWithdrawal = portfolio * 0.04;
      const fixed = simulateWithdrawals({
        portfolio,
        initialWithdrawal: staticWithdrawal,
        returnPct,
        inflationPct,
        years,
        guardrailPct: 0,
        initialRatePct: 4,
      });

      const labels = ["Start"];
      for (let year = 1; year <= years; year += 1) labels.push(`Year ${year}`);
      const tableRows = [];
      const step = Math.max(1, Math.ceil(years / 6));
      for (let year = 0; year <= years; year += step) {
        tableRows.push([
          year === 0 ? "Start" : `Year ${year}`,
          `${Math.round(Number(v.currentAge) || 60) + year}`,
          money(dynamic.amounts[year] || 0),
          money(dynamic.path[year] || 0),
          money(fixed.path[year] || 0),
        ]);
      }

      const average = dynamic.lasted > 0 ? dynamic.total / dynamic.lasted : 0;
      const fixedAverage = fixed.lasted > 0 ? fixed.total / fixed.lasted : 0;
      const warnings = [];
      if (initialRate > 5) {
        warnings.push(
          `The first-year withdrawal is ${pct(
            initialRate,
            1
          )} of the portfolio. Above roughly 5%, a long retirement is much more likely to deplete the balance.`
        );
      }
      if (dynamic.depleted) {
        warnings.push(
          `Even with guardrails, the portfolio runs out in year ${dynamic.lasted}. Lower the first-year withdrawal or shorten the plan.`
        );
      }
      if (band > 0 && dynamic.highest > 0 && dynamic.lowest < dynamic.highest * 0.8) {
        warnings.push(
          `Guardrails move the annual withdrawal between ${money(
            dynamic.lowest
          )} and ${money(dynamic.highest)}. The cuts can arrive in the years when spending is hardest to reduce.`
        );
      }
      if (fixed.depleted && !dynamic.depleted) {
        warnings.push(
          "The flexible plan survives while a fixed 4% withdrawal does not, because spending falls after weak markets."
        );
      }
      if (returnPct <= inflationPct) {
        warnings.push("The expected return is at or below inflation, so the portfolio loses purchasing power over time.");
      }

      return {
        hero: dynamic.depleted
          ? {
              label: "Portfolio runs out early",
              value: dynamic.lasted === 0 ? "Already depleted" : `Year ${dynamic.lasted}`,
              note: `${money(dynamic.ending)} left after ${years} years of a ${pct(
                initialRate,
                1
              )} starting withdrawal rate.`,
            }
          : {
              label: "Portfolio lasts the full plan",
              value: money(dynamic.ending),
              note: `${years} years of withdrawals ending at ${money(
                dynamic.ending
              )}, with spending flexing inside a ${pct(band, 0)} band.`,
            },
        kpis: [
          {
            label: "Starting withdrawal rate",
            value: pct(initialRate, 1),
            note: `${money(initial)} in year one`,
          },
          {
            label: "Years the money lasts",
            value: dynamic.depleted ? `${dynamic.lasted} of ${years}` : `${years}`,
            note: dynamic.depleted ? "Depleted early" : "Full plan funded",
          },
          {
            label: "Average annual withdrawal",
            value: money(average),
            note: `Range ${money(dynamic.lowest)}–${money(dynamic.highest)}`,
          },
          {
            label: "Fixed 4% ending balance",
            value: money(fixed.ending),
            note: fixed.depleted ? `Ran out in year ${fixed.lasted}` : "Still funded",
          },
        ],
        rows: [
          { label: "Portfolio at retirement", value: money(portfolio) },
          { label: "First-year withdrawal", value: money(initial) },
          { label: "Starting withdrawal rate", value: pct(initialRate, 2) },
          { label: "Expected return", value: pct(returnPct, 2) },
          { label: "Inflation", value: pct(inflationPct, 2) },
          { label: "Years modeled", value: num(years) },
          { label: "Guardrail band", value: pct(band, 0) },
          { label: "Ending balance with guardrails", value: money(dynamic.ending), total: true },
          {
            label: "Years the flexible plan lasts",
            value: dynamic.depleted ? num(dynamic.lasted) : num(years),
          },
          { label: "Total withdrawn", value: money(dynamic.total) },
          { label: "Average withdrawal", value: money(average) },
          { label: "Lowest annual withdrawal", value: money(dynamic.lowest) },
          { label: "Highest annual withdrawal", value: money(dynamic.highest) },
          { label: "Fixed 4% ending balance", value: money(fixed.ending), total: true },
          {
            label: "Fixed 4% years",
            value: fixed.depleted ? num(fixed.lasted) : num(years),
          },
          { label: "Fixed 4% average withdrawal", value: money(fixedAverage) },
        ],
        breakdownTitle: "Guardrails vs. a fixed 4% rule",
        warnings,
        charts: [
          {
            type: "line",
            title: "Portfolio balance under two spending rules",
            subtitle: "Guardrails cut spending after weak years; the fixed rule keeps raising it with inflation.",
            labels,
            fmt: "money",
            series: [
              { name: "Guardrail withdrawals", values: dynamic.path, fill: true },
              { name: "Fixed 4%", values: fixed.path, color: "var(--chart-2)" },
            ],
          },
        ],
        table: {
          title: "Withdrawal path",
          columns: ["Year", "Age", "Flexible withdrawal", "Flexible balance", "Fixed 4% balance"],
          rows: tableRows,
        },
        notes: [
          "The guardrail rule here is a simplified Guyton-Klinger approach: a 10% cut when the current withdrawal rate rises more than the band above its starting rate, and a 10% raise when it falls more than the band below. Real guardrail rules use several income and capital thresholds.",
          "Withdrawals are assumed to happen at the start of each year, before that year's return. Inflation raises the dollar withdrawal each year, so the real spending target is held constant unless a guardrail adjusts it.",
          "The fixed 4% comparison starts at 4% of the portfolio and raises the dollar amount with inflation. It is a useful benchmark, not a guarantee; the 4% rule was derived from historical US returns and 30-year horizons.",
          "A single constant return hides sequence-of-returns risk. In real markets, a bad first decade can hurt much more than the same average return earned evenly.",
          "Taxes, fees, required minimum distributions, Social Security and one-time expenses are not included. A taxable account would lose part of each withdrawal to tax.",
          "Guardrail cuts are assumed to be acceptable. If spending is mostly fixed — housing, health insurance, debt — a flexible plan may not be realistic.",
        ],
        links: [
          {
            label: "Static withdrawal plan",
            description: "Compare with a fixed inflation-adjusted withdrawal.",
            href: "#/retirement-withdrawal",
          },
          {
            label: "Retirement income gap",
            description: "Add Social Security and a pension to the spending plan.",
            href: "#/retirement-income",
          },
          {
            label: "Household retirement plan",
            description: "Project the nest egg before you start withdrawing.",
            href: "#/household-retirement",
          },
          {
            label: "Monte Carlo simulation",
            description: "Test the plan against many return paths.",
            href: "#/monte-carlo",
          },
        ],
      };
    }

    const currentAge = Math.round(clamp(v.currentAge, 30, 90, 60));
    const lumpSum = positive(v.lumpSum);
    const monthly = positive(v.monthlyPension);
    const startAge = Math.round(clamp(v.pensionStartAge, currentAge, 95, Math.max(currentAge, 65)));
    const life = Math.round(clamp(v.lifeExpectancy, startAge + 1, 105, Math.max(startAge + 1, 90)));
    const discount = clamp(v.discountRatePct, 0, 12, 5);
    const cola = clamp(v.colaPct, 0, 8, 2);
    const yearsUntilStart = startAge - currentAge;
    const payYears = life - startAge;
    const pvAtStart = annuityPV({
      payment: monthly,
      ratePct: discount,
      years: payYears,
      growthPct: cola,
    });
    const pvToday = pvAtStart / Math.pow(1 + discount / 100, yearsUntilStart);
    const nominal = (() => {
      let total = 0;
      for (let year = 0; year < payYears; year += 1) {
        total += monthly * 12 * Math.pow(1 + cola / 100, year);
      }
      return total;
    })();
    const breakeven = pensionBreakEven({
      lumpSum,
      monthlyPension: monthly,
      startAge,
      colaPct: cola,
      discountPct: discount,
    });
    const better = monthly === 0 ? "Lump sum" : pvToday >= lumpSum ? "Pension" : "Lump sum";
    const difference = pvToday - lumpSum;

    const chartLabels = [];
    const pensionCurve = [];
    const lumpCurve = [];
    for (let age = currentAge; age <= 100; age += 1) {
      chartLabels.push(`Age ${age}`);
      let cumulative = 0;
      for (let year = 0; year < Math.max(0, age - startAge); year += 1) {
        cumulative += monthly * 12 * Math.pow(1 + cola / 100, year);
      }
      pensionCurve.push(cumulative);
      lumpCurve.push(lumpSum * Math.pow(1 + discount / 100, age - currentAge));
    }

    const tableRows = [];
    for (let age = startAge; age <= 100; age += 5) {
      let cumulative = 0;
      for (let year = 0; year < age - startAge; year += 1) {
        cumulative += monthly * 12 * Math.pow(1 + cola / 100, year);
      }
      const annual = monthly * 12 * Math.pow(1 + cola / 100, age - startAge);
      const invested = lumpSum * Math.pow(1 + discount / 100, age - currentAge);
      tableRows.push([
        `Age ${age}`,
        money(annual),
        money(cumulative),
        money(invested),
        money(cumulative - invested),
      ]);
    }
    if (tableRows.length === 0) {
      tableRows.push([
        `Age ${startAge}`,
        money(monthly * 12),
        money(0),
        money(lumpSum),
        money(-lumpSum),
      ]);
    }

    const warnings = [];
    if (monthly === 0) {
      warnings.push("No monthly pension is entered, so there is nothing to value against the lump sum.");
    }
    if (pvToday < lumpSum) {
      warnings.push(
        `At a ${pct(discount, 1)} discount rate the pension is worth about ${money(
          Math.abs(difference)
        )} less than the lump sum today. The lump sum wins only if you invest it at that rate and live to the assumed age.`
      );
    } else {
      warnings.push(
        `The pension is worth about ${money(
          Math.abs(difference)
        )} more than the lump sum today at a ${pct(discount, 1)} discount rate. That assumes the pension is secure and you live to ${life}.`
      );
    }
    if (breakeven === null) {
      warnings.push(
        "Cumulative pension payments do not catch up with the invested lump sum before age 100 at these assumptions."
      );
    } else if (breakeven > life) {
      warnings.push(
        `The break-even age is about ${breakeven}, after the assumed life expectancy of ${life}. A shorter life favors the lump sum; a longer one favors the pension.`
      );
    }
    if (cola === 0) {
      warnings.push(
        "A pension without a cost-of-living adjustment loses purchasing power every year. Check whether the quote includes a COLA."
      );
    }
    if (discount >= 8) {
      warnings.push(
        "A high discount rate makes future pension payments look small. Be realistic about the return you could earn on the lump sum without taking on excessive risk."
      );
    }
    if (startAge !== Number(v.pensionStartAge)) {
      warnings.push("The pension start age was adjusted so it is not before your current age.");
    }
    if (life !== Number(v.lifeExpectancy)) {
      warnings.push(
        "Life expectancy was adjusted to at least one year after the pension start date and no later than 105."
      );
    }

    return {
      hero: {
        label: `Pension value today${better === "Pension" ? " — pension wins" : " — lump sum wins"}`,
        value: money(pvToday),
        note: `${money(
          lumpSum
        )} lump sum versus a ${money(monthly)} monthly pension starting at ${startAge} and running to ${life}, discounted at ${pct(
          discount,
          1
        )} with a ${pct(cola, 1)} COLA.`,
      },
      kpis: [
        {
          label: "Lump sum offered",
          value: money(lumpSum),
          note: "The alternative to the pension",
        },
        {
          label: "Pension present value",
          value: money(pvToday),
          note: `${money(pvAtStart)} at the start date`,
        },
        {
          label: "Break-even age",
          value: breakeven === null ? "After 100" : `${breakeven}`,
          note: "Cumulative pension vs. invested lump sum",
        },
        {
          label: "Total pension payments",
          value: money(nominal),
          note: `Nominal, with ${pct(cola, 1)} COLA`,
        },
      ],
      rows: [
        { label: "Current age", value: num(currentAge) },
        { label: "Pension start age", value: num(startAge) },
        { label: "Years until payments begin", value: num(yearsUntilStart) },
        { label: "Years of payments to life expectancy", value: num(payYears) },
        { label: "Monthly pension", value: money(monthly) },
        { label: "Annual pension at start", value: money(monthly * 12) },
        { label: "Cost-of-living adjustment", value: pct(cola, 1) },
        { label: "Discount rate", value: pct(discount, 1) },
        { label: "Present value at pension start", value: money(pvAtStart) },
        { label: "Present value today", value: money(pvToday), total: true },
        { label: "Lump sum offered", value: money(lumpSum), total: true },
        {
          label: pvToday >= lumpSum ? "Pension advantage today" : "Lump-sum advantage today",
          value: money(Math.abs(difference)),
        },
        { label: "Total nominal pension payments", value: money(nominal) },
        { label: "Break-even age", value: breakeven === null ? "After 100" : `${breakeven}` },
      ],
      breakdownTitle: "Pension value and break-even",
      warnings,
      charts: [
        {
          type: "line",
          title: "Cumulative pension vs. invested lump sum",
          subtitle: "The lump sum grows at the discount rate; the pension grows with its COLA.",
          labels: chartLabels,
          fmt: "money",
          series: [
            { name: "Cumulative pension", values: pensionCurve, fill: true },
            { name: "Invested lump sum", values: lumpCurve, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Pension vs. lump sum over time",
        columns: ["Age", "Annual pension", "Cumulative pension", "Lump sum invested", "Difference"],
        rows: tableRows,
      },
      notes: [
        "Present value answers a narrow question: what amount today, invested at the discount rate, would fund the same monthly payments? It is not a prediction of which choice will leave more money at death.",
        "The break-even age is the first age at which cumulative pension payments exceed the lump sum grown at the discount rate. A longer life favors the pension; a shorter life or a higher return favors the lump sum.",
        "A pension is only as good as the promise behind it. Private pensions are insured by the PBGC within limits, but a weak sponsor can mean reduced benefits. Government pensions carry their own funding risks.",
        "The COLA is assumed to compound annually. Many private pensions have no COLA or a capped one; Social Security uses a different inflation index.",
        "Survivor benefits, lump-sum taxation, pension start-date reductions and the investment risk of the lump sum are not modeled. A surviving spouse's benefit can make the pension far more valuable.",
        "The discount rate should reflect a comparable-risk investment, not the return on an aggressive stock portfolio. Using a high rate can make any pension look unattractive.",
      ],
      links: [
        {
          label: "Claiming Social Security",
          description: "The same break-even logic applies to claiming ages.",
          href: "#/social-security",
        },
        {
          label: "Family Social Security",
          description: "Add spousal and child benefits to the household.",
          href: "#/social-security-family",
        },
        {
          label: "Household retirement plan",
          description: "Put the pension or lump sum into the full plan.",
          href: "#/household-retirement",
        },
        {
          label: "Withdrawal plan",
          description: "See how a lump sum would fund retirement spending.",
          href: "#/retirement-withdrawal",
        },
      ],
    };
  },
};
