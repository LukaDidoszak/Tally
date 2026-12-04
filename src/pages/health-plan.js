import { IRS_2026 } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Member cost for a year of care: deductible first, then coinsurance on the
 * rest, capped at the plan's out-of-pocket maximum. A zero maximum means no
 * cap was entered.
 */
function memberCost(spend, deductible, coinsPct, outOfPocketMax) {
  const s = Math.max(0, spend);
  const ded = Math.max(0, deductible);
  const coins = Math.min(100, Math.max(0, coinsPct));
  const cap = Math.max(0, outOfPocketMax);
  const inDeductible = Math.min(s, ded);
  const afterDeductible = Math.max(0, s - ded);
  const cost = inDeductible + afterDeductible * (coins / 100);
  return cap > 0 ? Math.min(cost, cap) : cost;
}

export default {
  id: "health-plan",
  navTitle: "Health plans",
  title: "Health Plan Comparison & HSA/FSA",
  category: "budgeting",
  icon: "shield",
  blurb: "Premiums, deductibles, out-of-pocket limits and tax-advantaged accounts.",
  lede: "A low premium can cost more once you use care, and a high deductible can be cheaper if you rarely do. Compare two plans at your expected spending, find the point where they cross, and see what an HSA or FSA adds.",

  fields: [
    {
      key: "premiumA",
      label: "Plan A monthly premium",
      type: "money",
      value: 450,
      min: 0,
      step: 10,
      group: "Plan A",
      slider: { min: 0, max: 1500, step: 10 },
    },
    {
      key: "deductibleA",
      label: "Plan A deductible",
      type: "money",
      value: 2000,
      min: 0,
      step: 100,
      group: "Plan A",
    },
    {
      key: "coinsA",
      label: "Plan A coinsurance",
      type: "percent",
      value: 20,
      min: 0,
      max: 100,
      step: 1,
      hint: "Your share of costs after the deductible.",
      group: "Plan A",
    },
    {
      key: "oopA",
      label: "Plan A out-of-pocket maximum",
      type: "money",
      value: 7000,
      min: 0,
      step: 100,
      hint: "Member costs stop here; premiums continue.",
      group: "Plan A",
    },
    {
      key: "premiumB",
      label: "Plan B monthly premium",
      type: "money",
      value: 300,
      min: 0,
      step: 10,
      group: "Plan B",
      slider: { min: 0, max: 1500, step: 10 },
    },
    {
      key: "deductibleB",
      label: "Plan B deductible",
      type: "money",
      value: 5000,
      min: 0,
      step: 100,
      group: "Plan B",
    },
    {
      key: "coinsB",
      label: "Plan B coinsurance",
      type: "percent",
      value: 30,
      min: 0,
      max: 100,
      step: 1,
      hint: "Your share of costs after the deductible.",
      group: "Plan B",
    },
    {
      key: "oopB",
      label: "Plan B out-of-pocket maximum",
      type: "money",
      value: 9000,
      min: 0,
      step: 100,
      hint: "Member costs stop here; premiums continue.",
      group: "Plan B",
    },
    {
      key: "spend",
      label: "Expected annual medical spending",
      type: "money",
      value: 4000,
      min: 0,
      step: 250,
      hint: "What the care would cost before insurance, not what you pay.",
      group: "Expected care",
      slider: { min: 0, max: 30000, step: 250 },
    },
    {
      key: "hsa",
      label: "HSA contribution",
      type: "money",
      value: 3000,
      min: 0,
      step: 100,
      hint: "Only available with a qualifying high-deductible plan.",
      group: "Tax-advantaged accounts",
    },
    {
      key: "taxRate",
      label: "Marginal tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 60,
      step: 1,
      hint: "Federal plus state, for the tax savings estimate.",
      group: "Tax-advantaged accounts",
    },
    {
      key: "fsa",
      label: "FSA contribution",
      type: "money",
      value: 1000,
      min: 0,
      step: 100,
      hint: "A general-purpose FSA and an HSA usually cannot be combined.",
      group: "Tax-advantaged accounts",
    },
  ],

  compute(v) {
    const premiumA = Math.max(0, toNumber(v.premiumA));
    const deductibleA = Math.max(0, toNumber(v.deductibleA));
    const coinsA = Math.min(100, Math.max(0, toNumber(v.coinsA)));
    const oopA = Math.max(0, toNumber(v.oopA));
    const premiumB = Math.max(0, toNumber(v.premiumB));
    const deductibleB = Math.max(0, toNumber(v.deductibleB));
    const coinsB = Math.min(100, Math.max(0, toNumber(v.coinsB)));
    const oopB = Math.max(0, toNumber(v.oopB));
    const spend = Math.max(0, toNumber(v.spend));
    const hsa = Math.max(0, toNumber(v.hsa));
    const taxRate = Math.min(60, Math.max(0, toNumber(v.taxRate)));
    const fsa = Math.max(0, toNumber(v.fsa));

    const premiumYearA = premiumA * 12;
    const premiumYearB = premiumB * 12;

    const totalA = (amount) => premiumYearA + memberCost(amount, deductibleA, coinsA, oopA);
    const totalB = (amount) => premiumYearB + memberCost(amount, deductibleB, coinsB, oopB);

    const memberA = memberCost(spend, deductibleA, coinsA, oopA);
    const memberB = memberCost(spend, deductibleB, coinsB, oopB);
    const annualA = premiumYearA + memberA;
    const annualB = premiumYearB + memberB;
    const difference = Math.abs(annualA - annualB);
    const cheaper = annualA < annualB ? "Plan A" : annualB < annualA ? "Plan B" : "Tie";
    const cheaperTotal = Math.min(annualA, annualB);

    const EPS = 0.01;
    const atZero = totalA(0) - totalB(0);
    let breakEven = null;
    let alwaysCheaper = null;

    const firstSpend = (predicate) => {
      let found = null;
      for (let amount = 25; amount <= 100000; amount += 25) {
        if (predicate(amount)) {
          found = amount;
          break;
        }
      }
      if (found === null) return null;
      for (let amount = Math.max(0, found - 24); amount <= found; amount += 1) {
        if (predicate(amount)) return amount;
      }
      return found;
    };

    if (atZero < -EPS) {
      // Plan A starts cheaper; find where Plan B overtakes it.
      breakEven = firstSpend((amount) => totalB(amount) <= totalA(amount));
      if (breakEven === null) alwaysCheaper = "Plan A";
    } else if (atZero > EPS) {
      // Plan B starts cheaper; find where Plan A overtakes it.
      breakEven = firstSpend((amount) => totalA(amount) <= totalB(amount));
      if (breakEven === null) alwaysCheaper = "Plan B";
    } else {
      // Same premium bill at $0; report that tie unless the plans are identical.
      const changes = firstSpend((amount) => Math.abs(totalA(amount) - totalB(amount)) > EPS);
      breakEven = 0;
      if (changes === null) alwaysCheaper = "Tie";
    }

    const breakEvenText =
      alwaysCheaper === "Tie"
        ? "Tie at every level"
        : breakEven === null
          ? alwaysCheaper === "Plan A"
            ? "Plan A always"
            : "Plan B always"
          : breakEven === 0
            ? "Same at $0"
            : money(breakEven);

    const hsaSavings = hsa * (taxRate / 100);
    const fsaSavings = fsa * (taxRate / 100);
    const taxSavings = hsaSavings + fsaSavings;
    const afterAccounts = cheaperTotal - Math.min(taxSavings, cheaperTotal);
    const cheaperCare = cheaper === "Plan B" ? memberB : memberA;
    const cashOutlayA = premiumYearA + Math.max(memberA, hsa + fsa);
    const cashOutlayB = premiumYearB + Math.max(memberB, hsa + fsa);
    // Contributions and care are not both extra spending: the account pays the
    // care bill up to the amount contributed. Extra contributions are savings.
    const cashOutlay = cheaper === "Plan B" ? cashOutlayB : cashOutlayA;

    const chartLabels = [];
    const chartA = [];
    const chartB = [];
    for (let amount = 0; amount <= 30000; amount += 1500) {
      chartLabels.push(money(amount));
      chartA.push(totalA(amount));
      chartB.push(totalB(amount));
    }

    const spendPoints = [0, 1000, 2500, 5000, 10000, 20000];

    const warnings = [];
    if (spend === 0) {
      warnings.push("At $0 of medical spending you still owe the full annual premium on either plan.");
    }
    if (hsa > IRS_2026.hsaSelf) {
      warnings.push(
        `The 2026 self-only HSA contribution limit is ${money(IRS_2026.hsaSelf)} (${money(IRS_2026.hsaFamily)} for family coverage). The estimate uses the full contribution you entered; contributions above the limit do not get the same tax treatment.`
      );
    }
    if (hsa > 0 && fsa > 0) {
      warnings.push(
        "A general-purpose FSA usually makes you ineligible to contribute to an HSA. A limited-purpose FSA for dental and vision may be compatible; check the plan rules."
      );
    }
    if (hsa + fsa > cheaperCare && hsa + fsa > 0) {
      warnings.push(
        "Your HSA/FSA contributions are larger than the expected care cost. The extra stays in the account, or may be forfeited in an FSA; it is savings, not a discount on this year's care."
      );
    }
    if (oopA > 0 && oopA < deductibleA) {
      warnings.push("Plan A's out-of-pocket maximum is below its deductible. Check the plan summary; the estimate caps member costs at the maximum.");
    }
    if (oopB > 0 && oopB < deductibleB) {
      warnings.push("Plan B's out-of-pocket maximum is below its deductible. Check the plan summary; the estimate caps member costs at the maximum.");
    }
    if (breakEven === null) {
      warnings.push(
        alwaysCheaper === "Tie"
          ? "These plans cost the same at every spending level from $0 to $100,000 with these inputs."
          : `${alwaysCheaper} is cheaper at every spending level from $0 to $100,000 with these inputs.`
      );
    }

    return {
      hero: {
        label: cheaper === "Tie" ? "Both plans cost the same" : `Lower-cost plan: ${cheaper}`,
        value: money(cheaperTotal),
        note:
          cheaper === "Tie"
            ? `Both plans cost ${money(annualA)} a year at ${money(spend)} of expected medical spending.`
            : `${money(difference)} less than ${cheaper === "Plan A" ? "Plan B" : "Plan A"} at ${money(spend)} of expected medical spending.`,
      },
      kpis: [
        {
          label: "Plan A annual cost",
          value: money(annualA),
          note: `${money(premiumYearA)} premiums + ${money(memberA)} care`,
        },
        {
          label: "Plan B annual cost",
          value: money(annualB),
          note: `${money(premiumYearB)} premiums + ${money(memberB)} care`,
        },
        {
          label: "Break-even spending",
          value: breakEvenText,
          note:
            alwaysCheaper === "Tie"
              ? "Same cost at every spending level"
              : breakEven === null
                ? "No crossing below $100,000"
                : breakEven === 0
                  ? "Equal with no medical spending"
                  : "Where the two totals are equal",
        },
        {
          label: "Cost after tax savings",
          value: money(afterAccounts),
          note:
            taxSavings > cheaperTotal
              ? `${money(taxSavings)} of tax savings, capped at the plan cost`
              : `${money(taxSavings)} of tax savings; contributions stay yours`,
        },
      ],
      rows: [
        { label: "Plan A premiums (year)", value: money(premiumYearA) },
        { label: "Plan A deductible", value: money(deductibleA) },
        { label: `Plan A care at ${money(spend)}`, value: money(memberA) },
        { label: "Plan A total", value: money(annualA), total: true },
        { label: "Plan B premiums (year)", value: money(premiumYearB) },
        { label: "Plan B deductible", value: money(deductibleB) },
        { label: `Plan B care at ${money(spend)}`, value: money(memberB) },
        { label: "Plan B total", value: money(annualB), total: true },
        { label: "Lower-cost plan", value: cheaper },
        { label: "Annual difference", value: money(difference) },
        { label: "Break-even medical spending", value: breakEvenText },
        { label: "HSA tax savings", value: money(hsaSavings) },
        { label: "FSA tax savings", value: money(fsaSavings) },
        { label: "Cost after tax savings", value: money(afterAccounts) },
        ...(cheaper === "Tie"
          ? [
              { label: "Cash outlay (Plan A)", value: money(cashOutlayA) },
              { label: "Cash outlay (Plan B)", value: money(cashOutlayB) },
            ]
          : [
              {
                label: "Cash outlay (premiums + contributions or care)",
                value: money(cashOutlay),
                total: true,
              },
            ]),
      ],
      breakdownTitle: "The two plans side by side",
      warnings,
      charts: [
        {
          type: "line",
          title: "Total annual cost vs. medical spending",
          subtitle: "Premiums plus member cost, with each plan's out-of-pocket maximum applied.",
          labels: chartLabels,
          fmt: "money",
          series: [
            { name: "Plan A", values: chartA },
            { name: "Plan B", values: chartB, color: "var(--chart-2)" },
          ],
        },
        {
          type: "bar",
          title: "Cost at your expected spending",
          subtitle: `${money(spend)} of care, split into premiums and member costs.`,
          labels: ["Plan A", "Plan B"],
          fmt: "money",
          series: [{ name: "Annual cost", values: [annualA, annualB] }],
        },
      ],
      table: {
        title: "Cost at different spending levels",
        columns: ["Annual care", "Plan A total", "Plan B total", "Lower cost"],
        rows: spendPoints.map((amount) => {
          const a = totalA(amount);
          const b = totalB(amount);
          return [
            money(amount),
            money(a),
            money(b),
            Math.abs(a - b) < 0.01 ? "Tie" : a < b ? "Plan A" : "Plan B",
          ];
        }),
      },
      notes: [
        "The model uses in-network costs only. Out-of-network care, balance billing and services your plan does not cover can add costs that neither premium nor out-of-pocket maximum captures.",
        "Copays, prescription drug tiers, specialty visits and prior authorization are not modeled. A plan with a low deductible can still be expensive if the drugs you need sit on a high tier.",
        "The out-of-pocket maximum limits covered in-network member costs, not premiums. Premiums continue every month even if you never use care. An out-of-pocket maximum of $0 is treated as no cap entered, not as a plan that covers everything.",
        "An HSA requires a qualifying high-deductible health plan. The account belongs to you, rolls over, and can be invested; the tax savings shown are contribution times your marginal rate, not the contribution itself. The cash-outlay row counts the premium plus the larger of your contribution or the care bill, because the account pays the care up to what you put in. Extra contributions are savings, not a plan cost.",
        "A general-purpose FSA is usually use-it-or-lose-it, may have a small carryover or grace period, and normally cannot be paired with an HSA. Employer FSA limits can be lower than the IRS maximum. FSA money is available for care, so only its tax saving is treated as a discount here.",
        "Premiums may be paid with pre-tax dollars through an employer, which lowers the real cost of the higher-premium plan. This estimate compares gross premiums.",
        "The break-even spending level is where the two total costs cross. Below it one plan wins; above it the other may win, depending on the out-of-pocket maximums.",
        "This is a planning estimate, not a quote or advice. Check the plan's Summary of Benefits and Coverage for the actual deductible, coinsurance, network and exclusions.",
      ],
      links: [
        {
          label: "Build a monthly budget",
          description: "Put the premium and expected care costs into a household budget.",
          href: "#/budget",
        },
        {
          label: "Size an emergency fund",
          description: "A deductible is exactly the kind of bill an emergency fund is for.",
          href: "#/emergency-fund",
        },
        {
          label: "Estimate your tax bracket",
          description: "The HSA and FSA savings depend on your marginal tax rate.",
          href: "#/federal-tax",
        },
      ],
    };
  },
};
