import { loanPayment } from "../lib/finance.js";
import { money, num, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function salaryTotal(start, growthPct, years) {
  const first = positive(start);
  const growth = Math.max(0, Number(growthPct) || 0) / 100;
  const count = Math.max(0, Math.round(years));
  if (growth === 0) return first * count;
  return first * ((Math.pow(1 + growth, count) - 1) / growth);
}

export default {
  id: "college-roi",
  navTitle: "College ROI",
  title: "Is College Worth It? ROI & Payback Calculator",
  category: "planning",
  icon: "cap",
  blurb: "Net cost, loan payments, earnings and the year the degree pays for itself.",
  lede: "A degree is an investment with a price, a financing cost and a payoff that arrives over a career. Compare the net cost of school with the extra earnings a degree is expected to produce, then see the payback year and the cumulative gain over 20 years.",

  fields: [
    {
      key: "annualCost",
      label: "Sticker cost per year",
      type: "money",
      value: 32000,
      min: 0,
      step: 500,
      hint: "Tuition, fees, housing, food and books before grants or scholarships.",
      group: "The school bill",
      slider: { min: 5000, max: 90000, step: 1000 },
    },
    {
      key: "years",
      label: "Years to graduate",
      type: "number",
      value: 4,
      min: 1,
      max: 6,
      step: 1,
      suffix: "yrs",
      group: "The school bill",
    },
    {
      key: "aidPerYear",
      label: "Grants and scholarships per year",
      type: "money",
      value: 8000,
      min: 0,
      step: 500,
      hint: "Free aid only. Loans and work-study are not subtracted from the cost here.",
      group: "The school bill",
    },
    {
      key: "savings",
      label: "Savings and family contributions",
      type: "money",
      value: 20000,
      min: 0,
      step: 1000,
      hint: "The amount available to pay the net bill without borrowing.",
      group: "The school bill",
    },
    {
      key: "loanRate",
      label: "Student loan rate",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 18,
      step: 0.1,
      group: "Financing",
      slider: { min: 0, max: 12, step: 0.1 },
    },
    {
      key: "loanTermYears",
      label: "Loan term",
      type: "number",
      value: 10,
      min: 1,
      max: 25,
      step: 1,
      suffix: "yrs",
      group: "Financing",
      slider: { min: 5, max: 25, step: 1 },
    },
    {
      key: "startingSalary",
      label: "Starting salary with the degree",
      type: "money",
      value: 60000,
      min: 0,
      step: 1000,
      group: "The payoff",
      slider: { min: 20000, max: 150000, step: 1000 },
    },
    {
      key: "salaryGrowth",
      label: "Annual salary growth with the degree",
      type: "percent",
      value: 3,
      min: 0,
      max: 10,
      step: 0.1,
      group: "The payoff",
    },
    {
      key: "baselineSalary",
      label: "Starting salary without the degree",
      type: "money",
      value: 38000,
      min: 0,
      step: 1000,
      hint: "The job you could hold without this credential. Count the earnings you give up while in school.",
      group: "The payoff",
      slider: { min: 15000, max: 100000, step: 1000 },
    },
    {
      key: "baselineGrowth",
      label: "Annual salary growth without the degree",
      type: "percent",
      value: 2,
      min: 0,
      max: 10,
      step: 0.1,
      group: "The payoff",
    },
    {
      key: "yearsCompared",
      label: "Years to compare",
      type: "number",
      value: 20,
      min: 5,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "The payoff",
      slider: { min: 5, max: 40, step: 1 },
    },
  ],

  compute(v) {
    const annualCost = positive(v.annualCost);
    const years = Math.min(6, Math.max(1, Math.round(Number(v.years) || 4)));
    const aidPerYear = positive(v.aidPerYear);
    const savings = positive(v.savings);
    const loanRate = Math.min(18, Math.max(0, Number(v.loanRate) || 0));
    const loanTermYears = Math.min(25, Math.max(1, Math.round(Number(v.loanTermYears) || 10)));
    const startingSalary = positive(v.startingSalary);
    const salaryGrowth = Math.min(10, Math.max(0, Number(v.salaryGrowth) || 0));
    const baselineSalary = positive(v.baselineSalary);
    const baselineGrowth = Math.min(10, Math.max(0, Number(v.baselineGrowth) || 0));
    const yearsCompared = Math.min(40, Math.max(5, Math.round(Number(v.yearsCompared) || 20)));

    const netCostPerYear = Math.max(0, annualCost - aidPerYear);
    const totalNetCost = netCostPerYear * years;
    const loanAmount = Math.max(0, totalNetCost - savings);
    const monthlyPayment = loanPayment(loanAmount, loanRate, loanTermYears);
    const loanMonths = loanTermYears * 12;
    const totalInterest = Math.max(0, monthlyPayment * loanMonths - loanAmount);
    const totalOutlay = totalNetCost + totalInterest;
    // The no-degree path earns during the school years; the degree path does not.
    // Counting that forgone pay is what makes the two paths comparable.
    const opportunityCost = salaryTotal(baselineSalary, baselineGrowth, years);
    const totalInvestment = totalOutlay + opportunityCost;

    const degreeEarnings = Array.from({ length: yearsCompared }, (_, index) =>
      salaryTotal(startingSalary, salaryGrowth, index + 1)
    );
    const baselineEarnings = Array.from({ length: yearsCompared }, (_, index) =>
      salaryTotal(baselineSalary, baselineGrowth, index + 1)
    );
    const advantage = degreeEarnings.map(
      (value, index) => value - baselineEarnings[index]
    );
    const netGain = advantage.map((value) => value - totalInvestment);

    let paybackYear = null;
    if (totalInvestment <= 0) {
      paybackYear = 0;
    } else {
      for (let index = 0; index < yearsCompared; index += 1) {
        if (advantage[index] >= totalInvestment) {
          const previous = index === 0 ? 0 : advantage[index - 1];
          const span = advantage[index] - previous;
          const fraction = span > 0 ? (totalInvestment - previous) / span : 0;
          paybackYear = index + Math.min(1, Math.max(0, fraction));
          break;
        }
      }
    }

    const tenYearIndex = Math.min(9, yearsCompared - 1);
    const twentyYearIndex = Math.min(19, yearsCompared - 1);
    const finalAdvantage = advantage[yearsCompared - 1];
    const finalNetGain = finalAdvantage - totalInvestment;
    const roi = totalInvestment > 0 ? (finalNetGain / totalInvestment) * 100 : null;
    const yearOneAdvantage = startingSalary - baselineSalary;
    const monthlyIncome = startingSalary / 12;
    const paymentShare = monthlyIncome > 0 ? (monthlyPayment / monthlyIncome) * 100 : 0;
    const loanShare = totalNetCost > 0 ? (loanAmount / totalNetCost) * 100 : 0;

    const chartLabels = Array.from({ length: yearsCompared }, (_, index) => `Yr ${index + 1}`);
    const chartDegree = degreeEarnings;
    const chartBaseline = baselineEarnings;

    const snapshotYears = [...new Set([1, 5, 10, 15, 20, yearsCompared])]
      .filter((year) => year >= 1 && year <= yearsCompared)
      .sort((left, right) => left - right);
    const rowsTable = snapshotYears.map((year) => {
      const index = year - 1;
      return [
        `Year ${year}`,
        money(degreeEarnings[index]),
        money(baselineEarnings[index]),
        money(advantage[index]),
        money(netGain[index]),
      ];
    });

    const warnings = [];
    if (loanAmount > 0 && paymentShare > 10) {
      warnings.push(
        `The loan payment would be ${pct(paymentShare, 1)} of the starting gross monthly salary. Above roughly 8–10%, the payment can crowd out rent, savings and an emergency fund.`
      );
    }
    if (loanAmount > 0) {
      warnings.push(
        `Borrowing ${money(loanAmount)} at ${pct(loanRate, 2)} for ${loanTermYears} years adds ${money(
          totalInterest
        )} of interest to the cost of the degree.`
      );
    }
    if (startingSalary <= baselineSalary) {
      warnings.push(
        "The degree salary is not above the no-degree baseline. With these inputs the extra earnings never recover the cost, so the payback year does not arrive."
      );
    }
    if (finalNetGain < 0) {
      warnings.push(
        `Even after ${yearsCompared} years, the degree is still ${money(
          Math.abs(finalNetGain)
        )} behind the no-degree path once the net bill and loan interest are counted.`
      );
    }
    if (paybackYear !== null && paybackYear > 10) {
      warnings.push(
        `The degree does not pay back until about year ${num(paybackYear, 1)}. A long payback is more sensitive to graduating late, changing majors or leaving school with debt but no credential.`
      );
    }
    if (yearsCompared < loanTermYears) {
      warnings.push(
        `The comparison ends after ${yearsCompared} years, but the loan runs ${loanTermYears} years. Extend the comparison to see the full financing cost.`
      );
    }
    if (netCostPerYear === 0 && annualCost > 0) {
      warnings.push("Grants cover the entire sticker price, so the net bill is zero in this model.");
    }
    if (annualCost === 0) {
      warnings.push("Enter a school cost above zero to compare the degree with the no-degree path.");
    }
    if (loanShare > 80 && totalNetCost > 0) {
      warnings.push(
        `Savings cover only ${pct(100 - loanShare, 0)} of the net bill; ${pct(
          loanShare,
          0
        )} is borrowed. More savings or aid lowers both the payment and the total interest.`
      );
    }

    return {
      hero:
        finalNetGain >= 0
          ? {
              label: `${yearsCompared}-year net gain from the degree`,
              value: money(finalNetGain),
              note:
                paybackYear === null
                  ? `Extra earnings of ${money(finalAdvantage)} minus ${money(
                      totalInvestment
                    )} of school cost, loan interest and forgone pay.`
                  : `After ${money(totalInvestment)} of cost, interest and forgone pay, the degree is ahead by about year ${num(
                      paybackYear,
                      1
                    )}.`,
            }
          : {
              label: `${yearsCompared}-year shortfall from the degree`,
              value: money(Math.abs(finalNetGain)),
              note:
                finalAdvantage >= 0
                  ? `Extra earnings of ${money(
                      finalAdvantage
                    )} do not cover ${money(
                      totalInvestment
                    )} of school cost, loan interest and forgone pay.`
                  : `The degree path earns ${money(
                      Math.abs(finalAdvantage)
                    )} less than the no-degree path over ${yearsCompared} years, before its ${money(
                      totalInvestment
                    )} of cost.`,
            },
      kpis: [
        {
          label: "Net cost of school",
          value: money(totalNetCost),
          note: `${money(netCostPerYear)} a year for ${years} years`,
        },
        {
          label: "Student loan payment",
          value: money(monthlyPayment),
          note: loanAmount > 0 ? `${money(loanAmount)} borrowed` : "No borrowing needed",
        },
        {
          label: "Payback period",
          value: paybackYear === null ? "No payback" : `${num(paybackYear, 1)} yrs`,
          note: "When extra earnings repay the full cost",
        },
        {
          label: "Return on investment",
          value: roi === null ? "—" : pct(roi, 0),
          note: `${yearsCompared}-year net gain ÷ cost, interest and forgone pay`,
        },
      ],
      rows: [
        { label: "Sticker cost per year", value: money(annualCost) },
        { label: "Grants and scholarships per year", value: money(aidPerYear) },
        { label: "Net cost per year", value: money(netCostPerYear) },
        { label: `Net cost over ${years} years`, value: money(totalNetCost), total: true },
        { label: "Savings and family contributions", value: money(savings) },
        { label: "Amount borrowed", value: money(loanAmount) },
        { label: "Monthly loan payment", value: money(monthlyPayment) },
        { label: "Total loan interest", value: money(totalInterest) },
        { label: "School cost plus interest", value: money(totalOutlay) },
        { label: "Earnings forgone while in school", value: money(opportunityCost) },
        { label: "Total investment in the degree", value: money(totalInvestment), total: true },
        { label: "Year-1 salary advantage", value: money(yearOneAdvantage) },
        {
          label: "Cumulative advantage by year 10",
          value: money(advantage[tenYearIndex]),
        },
        {
          label: `Cumulative advantage by year ${yearsCompared}`,
          value: money(finalAdvantage),
        },
        {
          label: `${yearsCompared}-year net after all costs`,
          value: money(finalNetGain),
          total: true,
        },
        {
          label: "Payback period",
          value: paybackYear === null ? "Beyond the comparison" : `${num(paybackYear, 1)} years`,
        },
        {
          label: "Return on total investment",
          value: roi === null ? "—" : pct(roi, 0),
        },
        { label: "Loan payment share of starting pay", value: pct(paymentShare, 1) },
      ],
      breakdownTitle: "Cost, financing and payoff",
      warnings,
      charts: [
        {
          type: "line",
          title: "Cumulative earnings: degree vs. no degree",
          subtitle:
            "Cumulative gross salary, before subtracting the school bill, loan interest or the pay forgone while enrolled.",
          labels: chartLabels,
          fmt: "money",
          series: [
            { name: "With the degree", values: chartDegree, fill: true },
            {
              name: "Without the degree",
              values: chartBaseline,
              color: "var(--chart-2)",
              dash: true,
            },
          ],
        },
      ],
      table: {
        title: "Earnings and net gain over time",
        columns: ["Year", "Degree earnings", "No-degree earnings", "Advantage", "Net after costs"],
        rows: rowsTable,
      },
      notes: [
        "The estimate compares cumulative gross salaries and subtracts the no-degree pay forgone while enrolled, alongside the net school bill and loan interest. It does not subtract income taxes, benefits or retirement contributions from either path.",
        "The no-degree baseline is not zero: it is the job and salary you could hold without this credential, including during the school years. Setting it too low makes almost any degree look good; setting it too high ignores the jobs the credential opens.",
        "Average earnings by major vary enormously. Students in the same major also have very different outcomes, and the average does not describe any one graduate. Use salary data for your intended field, not a national average for all graduates.",
        "Grants and scholarships are treated as free aid that lowers the net bill every year. Loans are not aid: they are deferred cost, and the interest is added to the total outlay.",
        "The model assumes the student graduates on time and works continuously for the full comparison period. Dropping out with debt but without the credential is the worst financial outcome and is not modeled here.",
        "The salary growth rates are planning assumptions. A flat raise percentage compounds; real careers have promotions, gaps, geographic moves and recessions.",
        "Graduate school, certifications, employer tuition benefits, taxes and loan forgiveness are not included. A degree that leads to a licensed profession may require additional schooling and exams.",
        "This is a planning comparison, not a prediction. Use net-price calculators, department outcome data and informational interviews before committing to a school or a major.",
      ],
      links: [
        {
          label: "Compare college costs",
          description: "Published prices by school type, inflated to enrollment.",
          href: "#/college-cost",
        },
        {
          label: "Build a 529 plan",
          description: "Project savings and the monthly amount that closes the gap.",
          href: "#/college-savings",
        },
        {
          label: "Price the student loan",
          description: "See the amortization schedule and the effect of extra payments.",
          href: "#/student-loan",
        },
        {
          label: "Compare repayment plans",
          description: "IDR, standard repayment and forgiveness can change the real cost.",
          href: "#/student-loan-repayment",
        },
        {
          label: "See income percentiles",
          description: "Put the starting salary in context with nationwide earnings.",
          href: "#/income-percentile",
        },
      ],
    };
  },
};
