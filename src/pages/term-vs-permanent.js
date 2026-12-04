import { futureValueOfMonthly } from "../lib/finance.js";
import { money, num, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "term-vs-permanent",
  navTitle: "Term vs. permanent",
  title: "Term vs. Permanent Life Insurance",
  category: "planning",
  icon: "shield",
  blurb: "Coverage cost versus cash value — and what investing the difference does.",
  lede: "Term insurance buys pure protection for a set number of years. Permanent insurance lasts for life and builds cash value, but costs several times more. The fair comparison is not just the premiums: it is the death benefit, the cash value, and what you could accumulate by buying term and investing the difference.",

  fields: [
    {
      key: "age",
      label: "Your age",
      type: "number",
      value: 35,
      min: 18,
      max: 80,
      step: 1,
      suffix: "yrs",
      group: "Coverage",
    },
    {
      key: "coverage",
      label: "Death benefit",
      type: "money",
      value: 750000,
      min: 50000,
      step: 25000,
      group: "Coverage",
      slider: { min: 100000, max: 2000000, step: 25000 },
    },
    {
      key: "termYears",
      label: "Term length",
      type: "select",
      value: 20,
      options: [
        { value: 10, label: "10 years" },
        { value: 15, label: "15 years" },
        { value: 20, label: "20 years" },
        { value: 25, label: "25 years" },
        { value: 30, label: "30 years" },
      ],
      group: "Coverage",
    },
    {
      key: "termMonthly",
      label: "Term premium per month",
      type: "money",
      value: 55,
      min: 0,
      step: 5,
      group: "Premiums",
      slider: { min: 5, max: 400, step: 5 },
    },
    {
      key: "permMonthly",
      label: "Permanent premium per month",
      type: "money",
      value: 450,
      min: 0,
      step: 10,
      group: "Premiums",
      slider: { min: 50, max: 2000, step: 10 },
    },
    {
      key: "cashValuePct",
      label: "Cash value at year 20 as % of premiums paid",
      type: "percent",
      value: 60,
      min: 0,
      max: 120,
      step: 1,
      hint: "Illustrations vary widely. A guaranteed column is usually lower than a projected one.",
      group: "Permanent policy",
    },
    {
      key: "cashValueGrowth",
      label: "Cash value growth after year 20",
      type: "percent",
      value: 4,
      min: 0,
      max: 10,
      step: 0.25,
      group: "Permanent policy",
    },
    {
      key: "investReturn",
      label: "Return if you invest the difference",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 15,
      step: 0.25,
      hint: "A taxable brokerage account, not a guaranteed rate.",
      group: "Invest the difference",
    },
    {
      key: "ltcgRate",
      label: "Capital gains tax on the invested difference",
      type: "percent",
      value: 15,
      min: 0,
      max: 30,
      step: 1,
      group: "Invest the difference",
    },
    {
      key: "lifeExpectancy",
      label: "Life expectancy",
      type: "number",
      value: 85,
      min: 40,
      max: 105,
      step: 1,
      suffix: "yrs",
      group: "Invest the difference",
    },
  ],

  compute(v) {
    const age = Math.max(18, Math.min(80, Math.round(Number(v.age) || 35)));
    const coverage = Math.max(50000, positive(v.coverage));
    const termYears = Math.max(1, Math.min(40, Math.round(Number(v.termYears) || 20)));
    const termMonthly = positive(v.termMonthly);
    const permMonthly = positive(v.permMonthly);
    const cashValuePct = Math.max(0, Number(v.cashValuePct) || 0);
    const cashGrowth = Math.max(0, Number(v.cashValueGrowth) || 0);
    const investReturn = Math.max(0, Number(v.investReturn) || 0);
    const ltcgRate = Math.max(0, Number(v.ltcgRate) || 0);
    const lifeExpectancy = Math.max(age + 1, Math.min(105, Math.round(Number(v.lifeExpectancy) || 85)));
    const yearsToLife = lifeExpectancy - age;
    const termMonths = termYears * 12;
    const permMonths = yearsToLife * 12;
    const difference = Math.max(0, permMonthly - termMonthly);

    const termTotal = termMonthly * termMonths;
    const permTotal = permMonthly * permMonths;
    const cashValue20 =
      (permMonthly * 12 * Math.min(20, yearsToLife) * cashValuePct) / 100;
    const cashValueAtLife =
      yearsToLife <= 20
        ? cashValue20
        : cashValue20 * Math.pow(1 + cashGrowth / 100, yearsToLife - 20);

    const investedAtTermEnd = futureValueOfMonthly(difference, investReturn, termYears);
    const investedAtLife =
      termYears >= yearsToLife
        ? investedAtTermEnd
        : investedAtTermEnd * Math.pow(1 + investReturn / 100, yearsToLife - termYears);
    const investedBasis = difference * termMonths;
    const investedGain = Math.max(0, investedAtLife - investedBasis);
    const investedAfterTax = investedAtLife - investedGain * (ltcgRate / 100);

    const labels = [];
    const investedCurve = [];
    const cashCurve = [];
    for (let year = 0; year <= yearsToLife; year += 1) {
      labels.push(year === 0 ? "Now" : `Age ${age + year}`);
      const investedYears = Math.min(year, termYears);
      const invested = futureValueOfMonthly(difference, investReturn, investedYears);
      const grown =
        year > termYears
          ? invested * Math.pow(1 + investReturn / 100, year - termYears)
          : invested;
      const cash =
        year <= 20
          ? (permMonthly * 12 * year * cashValuePct) / 100
          : cashValue20 * Math.pow(1 + cashGrowth / 100, year - 20);
      investedCurve.push(grown);
      cashCurve.push(cash);
    }

    let breakEvenYear = null;
    for (let year = 1; year <= yearsToLife; year += 1) {
      if (investedCurve[year] >= cashCurve[year]) {
        breakEvenYear = year;
        break;
      }
    }

    const netPermanent = permTotal - cashValueAtLife;
    const advantage = investedAfterTax - cashValueAtLife;
    const tableYears = [5, 10, 20, 30, yearsToLife]
      .filter((year, index, list) => year <= yearsToLife && list.indexOf(year) === index)
      .sort((a, b) => a - b);

    const warnings = [];
    if (termYears < yearsToLife && termYears < 30) {
      warnings.push(
        `Term coverage ends at age ${age + termYears}. If dependents still rely on the income after that, you would need a new policy or a smaller need.`
      );
    }
    if (cashValuePct < 50) {
      warnings.push(
        `The cash value assumption returns only ${pct(cashValuePct, 0)} of premiums by year 20. Early policy years often have the highest fees and surrender charges.`
      );
    }
    if (permMonthly <= termMonthly) {
      warnings.push("The permanent premium is not higher than term in these inputs, which is unusual. Check the quote and the guaranteed period.");
    }
    if (investReturn > 8) {
      warnings.push("An 8%+ return for decades is optimistic for a taxable portfolio. The comparison is sensitive to this assumption.");
    }

    return {
      hero: {
        label: advantage >= 0 ? "Term plus investing comes out ahead" : "Permanent cash value comes out ahead",
        value: money(Math.abs(advantage)),
        note:
          advantage >= 0
            ? `By age ${lifeExpectancy}, the invested difference is worth ${money(
                investedAfterTax
              )} after tax versus ${money(cashValueAtLife)} of cash value.`
            : `By age ${lifeExpectancy}, the cash value is worth ${money(
                cashValueAtLife
              )} versus ${money(investedAfterTax)} after tax from investing the difference.`,
      },
      kpis: [
        {
          label: "Term premium",
          value: `${money(termMonthly)}/mo`,
          note: `${money(termTotal)} total over ${termYears} years`,
        },
        {
          label: "Permanent premium",
          value: `${money(permMonthly)}/mo`,
          note: `${money(permTotal)} to age ${lifeExpectancy}`,
        },
        {
          label: "Invested difference",
          value: money(investedAfterTax),
          note: `${money(difference)}/mo for ${termYears} years, after tax`,
        },
        {
          label: "Cash value at life expectancy",
          value: money(cashValueAtLife),
          note: `Assumes ${pct(cashValuePct, 0)} of premiums by year 20`,
        },
      ],
      rows: [
        { label: "Death benefit", value: money(coverage) },
        { label: "Term premium per year", value: money(termMonthly * 12) },
        { label: "Permanent premium per year", value: money(permMonthly * 12) },
        { label: "Annual difference", value: money(difference * 12) },
        { label: "Term premiums over the term", value: money(termTotal) },
        {
          label: `Permanent premiums to age ${lifeExpectancy}`,
          value: money(permTotal),
        },
        { label: "Cash value at year 20", value: money(cashValue20) },
        {
          label: "Cash value at life expectancy",
          value: money(cashValueAtLife),
          total: true,
        },
        {
          label: "Invested difference at year 20",
          value: money(futureValueOfMonthly(difference, investReturn, Math.min(20, termYears))),
        },
        {
          label: "Invested difference at life expectancy (pre-tax)",
          value: money(investedAtLife),
        },
        {
          label: "Invested difference after capital gains tax",
          value: money(investedAfterTax),
          total: true,
        },
        { label: "Coverage after the term ends", value: money(0) },
        {
          label: "Permanent coverage at life expectancy",
          value: money(coverage),
        },
        {
          label: "Permanent net cost after cash value",
          value: money(Math.max(0, netPermanent)),
        },
        {
          label: "First year investing pulls ahead",
          value: breakEvenYear ? `Age ${age + breakEvenYear}` : "Never",
        },
      ],
      breakdownTitle: "Premiums, cash value and the alternative",
      warnings,
      charts: [
        {
          type: "line",
          title: "Invested difference vs. permanent cash value",
          subtitle: "The invested line stops adding money when the term ends; the cash value follows the policy illustration.",
          labels,
          fmt: "money",
          series: [
            { name: "Invest the difference", values: investedCurve, fill: true },
            { name: "Cash value", values: cashCurve, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "At selected ages",
        columns: ["Age", "Term premiums paid", "Permanent premiums paid", "Cash value", "Invested difference"],
        rows: tableYears.map((year) => [
          String(age + year),
          money(termMonthly * Math.min(year, termYears) * 12),
          money(permMonthly * year * 12),
          money(
            year <= 20
              ? (permMonthly * 12 * year * cashValuePct) / 100
              : cashValue20 * Math.pow(1 + cashGrowth / 100, year - 20)
          ),
          money(futureValueOfMonthly(difference, investReturn, Math.min(year, termYears)) * (year > termYears ? Math.pow(1 + investReturn / 100, year - termYears) : 1)),
        ]),
      },
      notes: [
        "Term insurance pays a death benefit only if you die during the term. It has no cash value and no investment component, which is why it is far cheaper per dollar of coverage for most healthy buyers.",
        "Permanent insurance — whole life, universal life or indexed universal life — lasts for life and builds cash value. Part of each premium pays for the death benefit; the rest goes into the cash value after fees, commissions and expenses.",
        "The cash value assumption here is deliberately simple: a percentage of premiums paid by year 20, then a steady growth rate. Real illustrations use non-guaranteed assumptions and can look very different from the guaranteed column. Ask for both.",
        "Investing the difference assumes you actually invest it every month in a diversified, low-cost account and leave it alone. That discipline is the entire argument; if the money goes to spending, the comparison collapses.",
        "Taxes matter. Investment gains in a taxable account are taxed at capital gains rates when sold; the cash value inside a life policy grows tax-deferred and can be borrowed against, but loans and surrenders can reduce the death benefit or create taxable income.",
        "The death benefit is not a living benefit. A term policy that expires before death pays nothing, but it did its job while the need existed. Permanent coverage may still be right for estate liquidity, a special-needs dependent or a business buy-sell agreement.",
        "Premiums depend on health, family history, nicotine use and the insurer. Quotes should be compared on the same death benefit, underwriting class and guaranteed period.",
      ],
      links: [
        {
          label: "How much life insurance",
          description: "Start with the coverage need, not the policy type.",
          href: "#/life-insurance",
        },
        {
          label: "Estate transfer",
          description: "See when permanent coverage is used for estate liquidity.",
          href: "#/estate-transfer",
        },
        {
          label: "Insurance checkup",
          description: "Review life, liability and disability coverage together.",
          href: "#/insurance-checkup",
        },
      ],
    };
  },
};
