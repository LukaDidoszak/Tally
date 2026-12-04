import { IRS_2026 } from "../lib/finance.js";
import { meta as IRS_META } from "../data/limits/irs-2026.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function catchUpFor(age) {
  if (age >= 60 && age <= 63) return IRS_2026.superCatchUp401k;
  if (age >= 50) return IRS_2026.catchUp401k;
  return 0;
}

export default {
  id: "roth-401k",
  navTitle: "Roth vs. 401(k)",
  title: "Roth vs. Traditional 401(k)",
  category: "investing",
  icon: "split",
  blurb: "The workplace-account version: deferral limits, match and taxes later.",
  lede: "A 401(k) comparison has an extra wrinkle the IRA page does not: the employer match is almost always traditional money, and the employee deferral limit is shared by both contribution types. This compares the same pre-tax budget, including the match and the 2026 catch-up rules.",

  sources: [
    { label: "IRS 2026 retirement plan limits", url: IRS_META.reportUrl },
    { label: "IRS 401(k) plan rules", url: "https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-401k-and-profit-sharing-plan-contribution-limits" },
  ],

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
      hint: "50+ adds the catch-up; ages 60–63 add the larger super catch-up.",
      group: "You",
    },
    {
      key: "salary",
      label: "Annual salary",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      group: "The contribution",
      slider: { min: 20000, max: 400000, step: 1000 },
    },
    {
      key: "deferralPct",
      label: "Share of salary set aside",
      type: "percent",
      value: 10,
      min: 0,
      max: 100,
      step: 0.5,
      hint: "The same pre-tax budget is used on both sides.",
      group: "The contribution",
      slider: { min: 0, max: 30, step: 0.5 },
    },
    {
      key: "years",
      label: "Years until retirement",
      type: "number",
      value: 30,
      min: 0,
      max: 50,
      step: 1,
      suffix: "yrs",
      group: "The contribution",
      slider: { min: 0, max: 50, step: 1 },
    },
    {
      key: "annualReturn",
      label: "Annual investment return",
      type: "percent",
      value: 7,
      min: 0,
      max: 15,
      step: 0.1,
      hint: "Before inflation and fees.",
      group: "Assumptions",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "taxNow",
      label: "Marginal tax rate today",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 0.5,
      group: "Taxes",
    },
    {
      key: "taxRetire",
      label: "Tax rate in retirement",
      type: "percent",
      value: 22,
      min: 0,
      max: 50,
      step: 0.5,
      hint: "Applied to traditional balances and the employer match.",
      group: "Taxes",
    },
    {
      key: "matchRate",
      label: "Employer match rate",
      type: "percent",
      value: 50,
      min: 0,
      max: 200,
      step: 5,
      hint: "Cents per dollar of your deferral.",
      group: "Employer match",
    },
    {
      key: "matchCap",
      label: "Match cap",
      type: "percent",
      value: 6,
      min: 0,
      max: 25,
      step: 0.5,
      hint: "Share of salary eligible for the match.",
      group: "Employer match",
    },
  ],

  compute(v) {
    const age = Math.round(clamp(toNumber(v.age), 18, 80));
    const salary = Math.max(0, toNumber(v.salary));
    const deferralPct = clamp(toNumber(v.deferralPct), 0, 100);
    const years = Math.round(clamp(toNumber(v.years), 0, 50));
    const annualReturn = clamp(toNumber(v.annualReturn), 0, 20);
    const taxNow = clamp(toNumber(v.taxNow), 0, 50) / 100;
    const taxRetire = clamp(toNumber(v.taxRetire), 0, 50) / 100;
    const matchRate = clamp(toNumber(v.matchRate), 0, 200) / 100;
    const matchCap = clamp(toNumber(v.matchCap), 0, 25);

    const catchUp = catchUpFor(age);
    const employeeLimit = IRS_2026.deferral401k + catchUp;
    const desired = (salary * deferralPct) / 100;
    const employeePreTax = Math.min(desired, employeeLimit);

    // Same pre-tax budget on both sides: the Roth side pays today's tax first.
    const rothEmployee = employeePreTax * (1 - taxNow);

    const matchEligible = (employee) =>
      Math.min(employee, (salary * matchCap) / 100);
    const traditionalMatch = matchEligible(employeePreTax) * matchRate;
    const rothMatch = matchEligible(rothEmployee) * matchRate;

    let traditionalBalance = 0;
    let rothBalance = 0;
    let rothMatchBalance = 0;
    let traditionalContributions = 0;
    let rothContributions = 0;
    let traditionalMatchTotal = 0;
    let rothMatchTotal = 0;
    const labels = ["Now"];
    const traditionalSeries = [0];
    const rothSeries = [0];
    const rows = [];

    for (let year = 1; year <= years; year += 1) {
      traditionalBalance =
        (traditionalBalance + employeePreTax + traditionalMatch) *
        (1 + annualReturn / 100);
      rothBalance = (rothBalance + rothEmployee) * (1 + annualReturn / 100);
      rothMatchBalance =
        (rothMatchBalance + rothMatch) * (1 + annualReturn / 100);
      traditionalContributions += employeePreTax;
      rothContributions += rothEmployee;
      traditionalMatchTotal += traditionalMatch;
      rothMatchTotal += rothMatch;

      // The employer match is already included in traditionalBalance, so the
      // retirement tax haircut is applied once to the whole traditional side.
      const traditionalNet = traditionalBalance * (1 - taxRetire);
      const rothNet =
        rothBalance + rothMatchBalance * (1 - taxRetire);
      labels.push(`Yr ${year}`);
      traditionalSeries.push(traditionalNet);
      rothSeries.push(rothNet);
      rows.push({
        year,
        traditionalNet,
        rothNet,
        traditionalBalance,
        rothBalance: rothBalance + rothMatchBalance,
      });
    }

    const traditionalGross = traditionalBalance;
    const rothGross = rothBalance + rothMatchBalance;
    const traditionalAfterTax = traditionalGross * (1 - taxRetire);
    const rothAfterTax = rothBalance + rothMatchBalance * (1 - taxRetire);
    const difference = rothAfterTax - traditionalAfterTax;
    const rothWins = difference >= 0;
    const taxOnRothContribution = employeePreTax - rothEmployee;
    const traditionalTaxAtRetirement = traditionalGross - traditionalAfterTax;
    const rothMatchTax = rothMatchBalance * taxRetire;
    const noContribution = years === 0 || employeePreTax <= 0;

    const warnings = [];
    if (desired > employeeLimit + 0.5) {
      warnings.push(
        `The contribution is capped at the 2026 employee limit of ${money(
          employeeLimit
        )}${catchUp ? `, including the ${money(catchUp)} catch-up` : ""}. Extra savings would have to go to another account.`
      );
    }
    if (catchUp > 0) {
      warnings.push(
        `The ${money(catchUp)} catch-up for your age is included. At higher incomes, catch-up contributions may have to be made to Roth under current law; check your plan.`
      );
    }
    if (
      rothEmployee < employeePreTax &&
      rothMatchTotal < traditionalMatchTotal - 0.5
    ) {
      warnings.push(
        "The Roth side invests less because it pays tax first from the same pre-tax budget. Because the Roth deferral is below the match cap, the employer match is smaller too. That is a real cash-flow difference, not a modeling bug."
      );
    }
    if (salary <= 0 || employeePreTax <= 0) {
      warnings.push("Add a salary and a deferral above $0 to compare the accounts.");
    }
    if (years === 0) {
      warnings.push("With zero years until retirement, there is no compounding to compare.");
    }

    return {
      hero: noContribution
        ? {
            label: years === 0 ? "No years to compare" : "No contribution to compare",
            value: "$0",
            note:
              years === 0
                ? "Set at least one year until retirement to see the compounding difference."
                : "Add a salary and a deferral above $0 to compare the two accounts.",
          }
        : {
            label: `${rothWins ? "Roth" : "Traditional"} leaves more after tax`,
            value: money(Math.abs(difference)),
            note: rothWins
              ? `The Roth path finishes ${money(Math.abs(difference))} ahead, but it gave up ${money(taxOnRothContribution)} of current take-home pay and part of the match.`
              : `Traditional wins by ${money(Math.abs(difference))} after the retirement tax haircut. The Roth path paid ${money(taxOnRothContribution)} of tax today.`,
          },
      kpis: [
        {
          label: "Traditional after tax",
          value: money(traditionalAfterTax),
          note: `${money(traditionalTaxAtRetirement)} tax at withdrawal`,
        },
        {
          label: "Roth after tax",
          value: money(rothAfterTax),
          note: `${money(rothMatchTax)} tax on the employer match`,
        },
        {
          label: "Employee contributions",
          value: money(traditionalContributions),
          note: `Roth side invests ${money(rothContributions)} after tax`,
        },
        {
          label: "Employer match",
          value: money(traditionalMatchTotal),
          note: `Roth-side match ${money(rothMatchTotal)}`,
        },
      ],
      rows: [
        { label: "Your age", value: `${age}` },
        { label: "2026 employee deferral limit", value: money(IRS_2026.deferral401k) },
        ...(catchUp > 0
          ? [{ label: "Catch-up for your age", value: money(catchUp) }]
          : []),
        { label: "Total employee limit", value: money(employeeLimit) },
        { label: "Desired annual deferral", value: money(desired) },
        { label: "Traditional employee contribution", value: money(employeePreTax) },
        { label: "Roth employee contribution", value: money(rothEmployee) },
        { label: "Tax paid to fund the Roth side", value: money(taxOnRothContribution) },
        { label: "Traditional employer match", value: money(traditionalMatchTotal) },
        { label: "Roth-side employer match", value: money(rothMatchTotal) },
        { label: "Traditional balance before tax", value: money(traditionalGross) },
        { label: "Traditional tax at withdrawal", value: money(traditionalTaxAtRetirement) },
        { label: "Traditional after tax", value: money(traditionalAfterTax), total: true },
        { label: "Roth balance after tax", value: money(rothAfterTax), total: true },
        {
          label: rothWins ? "Roth advantage" : "Traditional advantage",
          value: money(Math.abs(difference)),
          tone: "positive",
        },
      ],
      breakdownTitle: "The workplace-account comparison",
      warnings,
      charts: [
        {
          type: "line",
          title: "After-tax value over time",
          subtitle:
            "Traditional balances are shown after the retirement tax haircut; Roth employee money is already tax-free. The employer match is taxed on both sides.",
          labels,
          fmt: "money",
          series: [
            { name: "Traditional", values: traditionalSeries, fill: true },
            { name: "Roth", values: rothSeries, color: "var(--chart-2)" },
          ],
        },
        {
          type: "bar",
          title: "Final after-tax value",
          subtitle: `${money(employeePreTax)} of annual employee deferral for ${years} years at ${pct(
            annualReturn,
            1
          )}.`,
          labels: ["Traditional", "Roth"],
          fmt: "money",
          series: [{ name: "After tax", values: [traditionalAfterTax, rothAfterTax] }],
        },
      ],
      table: {
        title: "After-tax value by year",
        columns: ["Year", "Traditional after tax", "Roth after tax", "Roth advantage"],
        rows: rows.map((row) => [
          `Yr ${row.year}`,
          money(row.traditionalNet),
          money(row.rothNet),
          `${row.rothNet - row.traditionalNet >= 0 ? "+" : "−"}${money(
            Math.abs(row.rothNet - row.traditionalNet)
          )}`,
        ]),
      },
      notes: [
        `The 2026 employee deferral limit is ${money(IRS_2026.deferral401k)}, plus ${money(
          IRS_2026.catchUp401k
        )} at age 50+ and ${money(IRS_2026.superCatchUp401k)} at ages 60–63. The limit applies to employee deferrals; the employer match is separate and does not count toward it.`,
        "Both columns start with the same pre-tax budget. The traditional side defers the full amount; the Roth side pays today's tax first and invests what remains. That keeps the comparison apples-to-apples, but it means the Roth side contributes less and can receive a smaller employer match.",
        "The employer match is treated as traditional money: it is invested pre-tax and taxed at the retirement rate. Some plans allow Roth in-plan conversions of the match; that is not modeled.",
        "The model assumes the same tax rate applies to all traditional withdrawals and to the employer match. Real withdrawals are taxed progressively, and state tax, Social Security taxation, IRMAA and credits are not modeled.",
        "Traditional 401(k) balances are generally subject to required minimum distributions. Roth 401(k) balances are not subject to lifetime RMDs under current law, but the employer match and any pre-tax money still are.",
        "The comparison uses an annual contribution at the end of each year and a constant return. It ignores vesting, plan fees, fund expenses and the order in which contributions are invested.",
        "At higher incomes, catch-up contributions may be required to be Roth under current law. The page does not test that eligibility or the plan's ability to accept Roth contributions.",
        "If your tax rate in retirement is lower than today, traditional usually wins; if it is higher, Roth usually wins. Tax diversification can be worth more than picking one account for every dollar.",
      ],
      links: [
        {
          label: "Compare Roth and traditional IRAs",
          description: "The same tax trade-off without the workplace match and limits.",
          href: "#/roth-vs-traditional",
        },
        {
          label: "Check the 401(k) max-out",
          description: "Find the paycheck percentage needed to hit the employee limit.",
          href: "#/k401-max",
        },
        {
          label: "Plan retirement withdrawals",
          description: "See how account order and Roth conversions change the tax bill.",
          href: "#/retirement-income",
        },
      ],
    };
  },
};
