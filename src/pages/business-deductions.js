import { MILEAGE_2026 } from "../data/limits/mileage-2026.js";
import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

export default {
  id: "business-deductions",
  navTitle: "Business deductions",
  title: "Business Deductions: Mileage, Home Office & Expenses",
  category: "planning",
  icon: "briefcase",
  blurb: "Compare the standard mileage rate with actual costs and the home-office methods.",
  lede: "A deduction is worth the tax it saves, not the amount you spend. This page compares the 2026 standard mileage rate with actual vehicle costs, the simplified and actual home-office methods, and ordinary business expenses, then shows the tax savings at your marginal rate.",

  fields: [
    {
      key: "businessMiles",
      label: "Business miles driven",
      type: "number",
      value: 15000,
      min: 0,
      max: 200000,
      step: 500,
      suffix: "mi",
      hint: "Miles driven for business, not your regular commute. Keep a contemporaneous log.",
      group: "Mileage",
      slider: { min: 0, max: 50000, step: 500 },
    },
    {
      key: "totalMiles",
      label: "Total miles driven",
      type: "number",
      value: 22000,
      min: 0,
      max: 200000,
      step: 500,
      suffix: "mi",
      hint: "Used to find the business-use share for the actual-expense method.",
      group: "Mileage",
    },
    {
      key: "firstHalfSharePct",
      label: "Share of business miles in Jan–Jun",
      type: "percent",
      value: 50,
      min: 0,
      max: 100,
      step: 5,
      hint: "The 2026 business rate is 72.5¢ for January–June and 76¢ for July–December.",
      group: "Mileage",
      slider: { min: 0, max: 100, step: 5 },
    },
    {
      key: "actualVehicleCosts",
      label: "Actual vehicle costs for the year",
      type: "money",
      value: 9000,
      min: 0,
      step: 250,
      hint: "Gas, insurance, repairs, registration, tires and depreciation. Include the personal miles too; the page applies the business-use share.",
      group: "Mileage",
    },
    {
      key: "homeOfficeSqFt",
      label: "Home office area",
      type: "number",
      value: 200,
      min: 0,
      max: 5000,
      step: 10,
      suffix: "sq ft",
      hint: "The area used exclusively and regularly for business.",
      group: "Home office",
    },
    {
      key: "homeSqFt",
      label: "Total home area",
      type: "number",
      value: 2000,
      min: 1,
      max: 20000,
      step: 50,
      suffix: "sq ft",
      group: "Home office",
    },
    {
      key: "monthlyHousingCost",
      label: "Monthly rent or mortgage payment",
      type: "money",
      value: 2200,
      min: 0,
      step: 50,
      hint: "Rent, or mortgage interest, taxes and insurance. Principal is not a deductible home-office cost.",
      group: "Home office",
    },
    {
      key: "annualUtilities",
      label: "Annual utilities",
      type: "money",
      value: 3600,
      min: 0,
      step: 100,
      group: "Home office",
    },
    {
      key: "annualHomeInsurance",
      label: "Annual homeowners or renters insurance",
      type: "money",
      value: 1400,
      min: 0,
      step: 50,
      group: "Home office",
    },
    {
      key: "supplies",
      label: "Supplies and software",
      type: "money",
      value: 1800,
      min: 0,
      step: 100,
      group: "Other expenses",
    },
    {
      key: "equipment",
      label: "Equipment expensed this year",
      type: "money",
      value: 3000,
      min: 0,
      step: 100,
      hint: "Assumes the equipment qualifies for current expensing under Section 179 or the de minimis safe harbor.",
      group: "Other expenses",
    },
    {
      key: "seIncome",
      label: "Net self-employment income",
      type: "money",
      value: 120000,
      min: 0,
      step: 1000,
      hint: "Deductions cannot reduce business income below zero for the year.",
      group: "Tax",
      slider: { min: 0, max: 300000, step: 1000 },
    },
    {
      key: "marginalRatePct",
      label: "Marginal tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 1,
      hint: "Federal plus state, including self-employment tax where applicable. Use your own combined estimate.",
      group: "Tax",
      slider: { min: 0, max: 50, step: 1 },
    },
  ],

  compute(v) {
    const businessMiles = nonNegative(v.businessMiles);
    const totalMiles = nonNegative(v.totalMiles);
    const firstHalfShare = Math.min(100, Math.max(0, toNumber(v.firstHalfSharePct))) / 100;
    const actualVehicleCosts = nonNegative(v.actualVehicleCosts);
    const officeSqFt = nonNegative(v.homeOfficeSqFt);
    const homeSqFt = Math.max(1, nonNegative(v.homeSqFt));
    const housingMonthly = nonNegative(v.monthlyHousingCost);
    const utilities = nonNegative(v.annualUtilities);
    const homeInsurance = nonNegative(v.annualHomeInsurance);
    const supplies = nonNegative(v.supplies);
    const equipment = nonNegative(v.equipment);
    const seIncome = nonNegative(v.seIncome);
    const marginalRate = Math.min(60, Math.max(0, toNumber(v.marginalRatePct)));

    const businessUse =
      totalMiles > 0 ? Math.min(1, businessMiles / totalMiles) : 0;
    const businessUsePct = businessUse * 100;

    const firstHalfRate = MILEAGE_2026.business.firstHalf / 100;
    const secondHalfRate = MILEAGE_2026.business.secondHalf / 100;
    const firstHalfMiles = businessMiles * firstHalfShare;
    const secondHalfMiles = businessMiles * (1 - firstHalfShare);
    const firstHalfDeduction = firstHalfMiles * firstHalfRate;
    const secondHalfDeduction = secondHalfMiles * secondHalfRate;
    const mileageDeduction = firstHalfDeduction + secondHalfDeduction;

    const actualVehicleDeduction = actualVehicleCosts * businessUse;

    const annualHomeCosts = housingMonthly * 12 + utilities + homeInsurance;
    const officeShare = Math.min(1, officeSqFt / homeSqFt);
    const actualOffice = annualHomeCosts * officeShare;
    const simplifiedOffice = Math.min(300, officeSqFt) * 5;

    const bestVehicle = Math.max(mileageDeduction, actualVehicleDeduction);
    const vehicleMethod =
      mileageDeduction >= actualVehicleDeduction ? "Standard mileage" : "Actual expenses";
    const bestOffice = Math.max(simplifiedOffice, actualOffice);
    const officeMethod = simplifiedOffice >= actualOffice ? "Simplified" : "Actual";

    const totalDeductions = bestVehicle + bestOffice + supplies + equipment;
    const deductionUsed = Math.min(totalDeductions, seIncome);
    const taxableAfter = Math.max(0, seIncome - totalDeductions);
    const taxSavings = deductionUsed * (marginalRate / 100);

    const businessOutOfPocket =
      actualVehicleCosts * businessUse + actualOffice + supplies + equipment;
    const afterTaxCost = Math.max(0, businessOutOfPocket - taxSavings);
    const savingsPerDollar = businessOutOfPocket > 0 ? taxSavings / businessOutOfPocket : 0;

    const warnings = [];
    if (totalDeductions > seIncome && seIncome >= 0) {
      warnings.push(
        `Deductions of ${money(totalDeductions)} exceed net self-employment income of ${money(
          seIncome
        )}. Only ${money(deductionUsed)} can be used this year; some costs may carry forward or need to be depreciated instead.`
      );
    }
    if (officeSqFt > 300) {
      warnings.push(
        "The simplified home-office method caps the qualified area at 300 square feet, or a $1,500 deduction. The area above 300 square feet is ignored by that method."
      );
    }
    if (businessMiles > totalMiles && totalMiles > 0) {
      warnings.push(
        "Business miles exceed total miles, so the actual-expense method uses a 100% business-use share. Check the odometer entries."
      );
    }
    if (businessUsePct > 80 && actualVehicleCosts > 0) {
      warnings.push(
        "More than half of the vehicle's miles are business miles. The actual-expense method requires keeping receipts for every cost and may create depreciation recapture when the vehicle is sold."
      );
    }
    if (actualVehicleDeduction > mileageDeduction && actualVehicleDeduction > 0) {
      warnings.push(
        "Actual vehicle costs beat the standard mileage rate at these inputs. The actual method needs full cost records and can trigger depreciation recapture; the standard rate is simpler and does not."
      );
    }
    if (actualOffice > simplifiedOffice && actualOffice > 0) {
      warnings.push(
        "The actual home-office method beats the simplified method here. It requires a defensible square-footage calculation and records for housing costs, and it can create a carryover rather than a current deduction in a loss year."
      );
    }
    if (officeShare > 0.3) {
      warnings.push(
        `The office is ${pct(officeShare * 100, 0)} of the home. That is unusually large; confirm the space is used exclusively and regularly for business.`
      );
    }
    if (seIncome === 0) {
      warnings.push(
        "With no net self-employment income, these deductions do not reduce tax this year. Some costs may be carried to another year or depreciated."
      );
    }
    if (equipment > 2500) {
      warnings.push(
        "Equipment expensing assumes the purchase qualifies under Section 179 or the de minimis safe harbor. A large or financed purchase may need to be depreciated over several years instead."
      );
    }

    const chartLabels = [
      "Standard mileage",
      "Actual vehicle",
      "Simplified office",
      "Actual office",
    ];
    const chartValues = [
      mileageDeduction,
      actualVehicleDeduction,
      simplifiedOffice,
      actualOffice,
    ];

    return {
      hero: {
        label: "Total business deductions",
        value: money(totalDeductions),
        note: `${vehicleMethod} for the vehicle and the ${officeMethod.toLowerCase()} home-office method, plus supplies and equipment. Worth about ${money(
          taxSavings
        )} in tax at ${pct(marginalRate, 0)}.`,
      },
      kpis: [
        {
          label: "Tax savings",
          value: money(taxSavings),
          note: `${pct(marginalRate, 0)} marginal rate on ${money(deductionUsed)} used`,
        },
        {
          label: "Vehicle deduction",
          value: money(bestVehicle),
          note: `${vehicleMethod} · ${num(businessMiles)} business miles`,
        },
        {
          label: "Home-office deduction",
          value: money(bestOffice),
          note: `${officeMethod} method · ${pct(officeShare * 100, 1)} of the home`,
        },
        {
          label: "After-tax cost of expenses",
          value: money(afterTaxCost),
          note: `${money(savingsPerDollar * 100, 0)} saved per $100 spent`,
        },
      ],
      rows: [
        { label: "Business miles", value: `${num(businessMiles)} mi` },
        { label: "Business-use share", value: pct(businessUsePct, 1) },
        {
          label: "Standard mileage deduction",
          value: money(mileageDeduction),
          note: `${money(firstHalfDeduction)} Jan–Jun + ${money(secondHalfDeduction)} Jul–Dec`,
        },
        {
          label: "Actual vehicle deduction",
          value: money(actualVehicleDeduction),
          note: `${pct(businessUsePct, 1)} of ${money(actualVehicleCosts)}`,
        },
        { label: "Better vehicle method", value: vehicleMethod },
        { label: "Simplified home office", value: money(simplifiedOffice) },
        { label: "Actual home office", value: money(actualOffice) },
        { label: "Better home-office method", value: officeMethod },
        { label: "Supplies and software", value: money(supplies) },
        { label: "Equipment expensed", value: money(equipment) },
        { label: "Total deductions", value: money(totalDeductions), total: true },
        { label: "Deductions used this year", value: money(deductionUsed) },
        { label: "Taxable SE income after deductions", value: money(taxableAfter) },
        { label: "Marginal tax rate", value: pct(marginalRate, 0) },
        { label: "Estimated tax savings", value: money(taxSavings), total: true },
        { label: "Business expenses paid", value: money(businessOutOfPocket) },
        { label: "After-tax cost of those expenses", value: money(afterTaxCost) },
        { label: "Annual home-office cost base", value: money(annualHomeCosts) },
      ],
      breakdownTitle: "Deduction by method",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Deduction by method",
          subtitle:
            "The page uses the larger vehicle and home-office amounts. Mixing methods within a category is not allowed.",
          labels: chartLabels,
          fmt: "money",
          series: [{ name: "Deduction", values: chartValues }],
        },
      ],
      table: {
        title: "Method comparison",
        columns: ["Method", "Deduction", "What it uses"],
        rows: [
          [
            "Standard mileage",
            money(mileageDeduction),
            `${num(businessMiles)} miles at 72.5¢/76¢`,
          ],
          [
            "Actual vehicle",
            money(actualVehicleDeduction),
            `${pct(businessUsePct, 1)} of ${money(actualVehicleCosts)}`,
          ],
          [
            "Simplified home office",
            money(simplifiedOffice),
            `${num(Math.min(300, officeSqFt))} sq ft at $5, max $1,500`,
          ],
          [
            "Actual home office",
            money(actualOffice),
            `${pct(officeShare * 100, 1)} of ${money(annualHomeCosts)}`,
          ],
          ["Supplies and software", money(supplies), "Ordinary and necessary"],
          ["Equipment", money(equipment), "Assumes current expensing"],
          ["Total", money(totalDeductions), "Best vehicle + best office + other"],
        ],
      },
      notes: [
        "The 2026 business mileage rate is 72.5 cents per mile for January 1–June 30 and 76 cents for July 1–December 31. The split uses the share of business miles you enter, not the calendar date of each trip.",
        "The standard mileage rate is an alternative to tracking actual vehicle costs. It is meant to cover gas, repairs, insurance, depreciation and similar costs; you cannot also deduct those actual costs for the same miles. Parking and tolls are generally deductible separately.",
        "The actual vehicle method multiplies total vehicle costs by the business-use percentage. It requires a mileage log and receipts, and the depreciation portion can be recaptured when the vehicle is sold. The page does not calculate recapture.",
        "The simplified home-office method is $5 per square foot for up to 300 square feet, capped at $1,500, and cannot exceed the business's gross income. The actual method uses the business-use share of rent, mortgage interest, property tax, insurance, utilities and repairs; mortgage principal is not deductible.",
        "The home office must be used exclusively and regularly for business. A room that doubles as a guest room or a kitchen table generally does not qualify. Employees usually cannot deduct a home office unless the space is for the employer's convenience.",
        "Equipment is treated as currently expensed under Section 179 or the de minimis safe harbor. Larger purchases, financed equipment and improvements may need to be depreciated over several years, which changes the current-year deduction.",
        "Deductions reduce income tax and, for a sole proprietor or partnership, the income subject to self-employment tax and QBI. This page applies one combined marginal rate and does not calculate the QBI deduction, state conformity or AMT effects.",
        "Keep contemporaneous records: a mileage log, receipts, a floor plan or photos of the office, and proof of payment. Deductions are only as good as the substantiation behind them.",
      ],
      links: [
        {
          label: "Compare W-2 and 1099 income",
          description: "See how business expenses and self-employment tax change the after-tax result.",
          href: "#/self-employment",
        },
        {
          label: "Project business cash flow",
          description: "Deductions are not cash; check the timing of collections and payments.",
          href: "#/business-cash-flow",
        },
        {
          label: "Check unit economics",
          description: "Make sure the business earns enough before optimizing deductions.",
          href: "#/business-economics",
        },
        {
          label: "Plan the tax payment",
          description: "Estimate the quarterly set-aside after these deductions.",
          href: "#/tax-payments",
        },
      ],
    };
  },
};
