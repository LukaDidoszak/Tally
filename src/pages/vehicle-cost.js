import { amortize, balanceAt } from "../lib/finance.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default {
  id: "vehicle-cost",
  navTitle: "Vehicle cost",
  title: "Vehicle Total Cost of Ownership",
  category: "home",
  icon: "car",
  blurb: "Depreciation, fuel, insurance and repairs over the years you keep it.",
  lede: "A car payment is only one line of the bill. Add depreciation, loan interest, fuel, insurance and maintenance to see what the vehicle really costs over the years you plan to keep it — and how that compares with leasing.",

  fields: [
    {
      key: "price",
      label: "Purchase price",
      type: "money",
      value: 35000,
      min: 0,
      step: 500,
      group: "The vehicle",
      slider: { min: 5000, max: 100000, step: 500 },
    },
    {
      key: "down",
      label: "Down payment",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      group: "The vehicle",
    },
    {
      key: "years",
      label: "Years you keep it",
      type: "number",
      value: 5,
      min: 1,
      max: 20,
      step: 1,
      suffix: "yrs",
      hint: "The comparison window for every cost below.",
      group: "The vehicle",
      slider: { min: 1, max: 15, step: 1 },
    },
    {
      key: "resale",
      label: "Estimated resale value",
      type: "money",
      value: 18000,
      min: 0,
      step: 500,
      hint: "What you realistically expect to sell or trade it for at the end.",
      group: "The vehicle",
    },
    {
      key: "rate",
      label: "Loan rate (APR)",
      type: "percent",
      value: 6.5,
      min: 0,
      max: 25,
      step: 0.05,
      group: "The loan",
    },
    {
      key: "term",
      label: "Loan term",
      type: "number",
      value: 60,
      min: 1,
      max: 120,
      step: 1,
      suffix: "mo",
      hint: "A term longer than the years you keep it leaves a balance at sale.",
      group: "The loan",
    },
    {
      key: "miles",
      label: "Miles per year",
      type: "number",
      value: 12000,
      min: 0,
      max: 60000,
      step: 500,
      suffix: "mi",
      group: "Running costs",
    },
    {
      key: "gasPrice",
      label: "Gas price",
      type: "money",
      value: 3.5,
      min: 0,
      step: 0.01,
      hint: "Per gallon, before any loyalty discount.",
      group: "Running costs",
    },
    {
      key: "mpg",
      label: "Fuel economy",
      type: "number",
      value: 30,
      min: 0,
      max: 150,
      step: 1,
      suffix: "mpg",
      group: "Running costs",
    },
    {
      key: "electricity",
      label: "Electricity price",
      type: "money",
      value: 0.17,
      min: 0,
      step: 0.01,
      hint: "Per kWh, home charging.",
      group: "Running costs",
    },
    {
      key: "miPerKwh",
      label: "EV efficiency",
      type: "number",
      value: 3.2,
      min: 0,
      max: 10,
      step: 0.1,
      suffix: "mi/kWh",
      group: "Running costs",
    },
    {
      key: "insurance",
      label: "Insurance per year",
      type: "money",
      value: 1800,
      min: 0,
      step: 50,
      group: "Running costs",
    },
    {
      key: "maintenance",
      label: "Maintenance per year",
      type: "money",
      value: 900,
      min: 0,
      step: 50,
      hint: "Routine service and wear items. Major repairs are not included.",
      group: "Running costs",
    },
    {
      key: "leaseMonthly",
      label: "Lease payment",
      type: "money",
      value: 450,
      min: 0,
      step: 10,
      hint: "A comparable lease, for the same number of years.",
      group: "Compare a lease",
    },
    {
      key: "leaseDue",
      label: "Lease due at signing",
      type: "money",
      value: 3000,
      min: 0,
      step: 100,
      group: "Compare a lease",
    },
  ],

  compute(v) {
    const price = Math.max(0, toNumber(v.price));
    const down = Math.min(price, Math.max(0, toNumber(v.down)));
    const years = Math.min(20, Math.max(1, Math.round(toNumber(v.years))));
    const resale = Math.max(0, toNumber(v.resale));
    const rate = Math.max(0, toNumber(v.rate));
    const term = Math.min(120, Math.max(1, Math.round(toNumber(v.term))));
    const miles = Math.max(0, toNumber(v.miles));
    const gasPrice = Math.max(0, toNumber(v.gasPrice));
    const mpg = Math.max(0, toNumber(v.mpg));
    const electricity = Math.max(0, toNumber(v.electricity));
    const miPerKwh = Math.max(0, toNumber(v.miPerKwh));
    const insurancePerYear = Math.max(0, toNumber(v.insurance));
    const maintenancePerYear = Math.max(0, toNumber(v.maintenance));
    const leaseMonthly = Math.max(0, toNumber(v.leaseMonthly));
    const leaseDue = Math.max(0, toNumber(v.leaseDue));
    const monthsOwned = years * 12;

    const loan = Math.max(0, price - down);
    const schedule = amortize({ principal: loan, annualRate: rate, years: term / 12 });
    const monthlyPayment = loan > 0 ? schedule.payment : 0;
    const monthsPaid = Math.min(monthsOwned, term);
    const balanceAtSale = monthsOwned >= term ? 0 : balanceAt(loan, rate, term, monthsOwned);

    let totalInterest = 0;
    for (let month = 0; month < monthsPaid && month < schedule.schedule.length; month += 1) {
      totalInterest += schedule.schedule[month].interest;
    }

    const depreciation = price - resale;
    const depreciationPerYear = depreciation / years;
    const resaleLow = Math.max(0, resale * 0.85);
    const resaleHigh = Math.min(price, resale * 1.15);
    const depreciationLow = price - resaleHigh;
    const depreciationHigh = price - resaleLow;
    const gasPerYear = mpg > 0 ? (miles * gasPrice) / mpg : 0;
    const gasPerYearLow = gasPerYear * 0.8;
    const gasPerYearHigh = gasPerYear * 1.2;
    const evPerYear = miPerKwh > 0 ? (miles * electricity) / miPerKwh : 0;
    const evPerYearLow = evPerYear * 0.8;
    const evPerYearHigh = evPerYear * 1.2;
    const fuelTotal = gasPerYear * years;
    const fuelLowTotal = gasPerYearLow * years;
    const fuelHighTotal = gasPerYearHigh * years;
    const evFuelTotal = evPerYear * years;
    const evFuelLowTotal = evPerYearLow * years;
    const evFuelHighTotal = evPerYearHigh * years;
    const insuranceTotal = insurancePerYear * years;
    const maintenanceTotal = maintenancePerYear * years;

    const yearly = [];
    for (let year = 1; year <= years; year += 1) {
      let interest = 0;
      const start = (year - 1) * 12;
      const end = Math.min(year * 12, monthsPaid, schedule.schedule.length);
      for (let month = start; month < end; month += 1) {
        interest += schedule.schedule[month].interest;
      }
      const total = depreciationPerYear + interest + gasPerYear + insurancePerYear + maintenancePerYear;
      yearly.push({
        year,
        depreciation: depreciationPerYear,
        interest,
        fuel: gasPerYear,
        insurance: insurancePerYear,
        maintenance: maintenancePerYear,
        total,
      });
    }

    const total = depreciation + totalInterest + fuelTotal + insuranceTotal + maintenanceTotal;
    const totalMiles = miles * years;
    const costPerMile = totalMiles > 0 ? total / totalMiles : null;
    const costPerMonth = total / monthsOwned;

    const leaseTotal = leaseDue + leaseMonthly * monthsOwned + fuelTotal + insuranceTotal + maintenanceTotal;
    const leasePremium = leaseTotal - total;

    const buyCash = [down];
    const leaseCash = [leaseDue];
    let interestThrough = 0;
    let monthsThrough = 0;
    for (let year = 1; year <= years; year += 1) {
      const target = Math.min(year * 12, monthsPaid);
      while (monthsThrough < target) {
        interestThrough += schedule.schedule[monthsThrough]?.interest || 0;
        monthsThrough += 1;
      }
      const balance = monthsOwned >= term ? 0 : balanceAt(loan, rate, term, Math.min(year * 12, monthsOwned));
      const principalThrough = Math.max(0, loan - balance);
      const operating = (gasPerYear + insurancePerYear + maintenancePerYear) * year;
      const balanceDue = year === years ? balanceAtSale : 0;
      buyCash.push(
        down +
          principalThrough +
          interestThrough +
          operating -
          (year === years ? resale : 0) +
          balanceDue
      );
      leaseCash.push(
        leaseDue +
          leaseMonthly * Math.min(year * 12, monthsOwned) +
          (gasPerYear + insurancePerYear + maintenancePerYear) * year
      );
    }

    const rows = [
      { label: "Purchase price", value: money(price) },
      { label: "Down payment", value: money(down) },
      { label: "Loan amount", value: money(loan) },
      { label: "Monthly payment", value: money(monthlyPayment) },
      { label: "Loan interest paid", value: money(totalInterest) },
      { label: "Depreciation (price - resale)", value: money(depreciation) },
      { label: "Depreciation range (±15% resale)", value: `${money(depreciationLow)} – ${money(depreciationHigh)}` },
      { label: "Fuel (gas)", value: money(fuelTotal) },
      { label: "Gas cost range (±20% price)", value: `${money(fuelLowTotal)} – ${money(fuelHighTotal)}` },
      { label: "Fuel (equivalent EV)", value: money(evFuelTotal) },
      { label: "EV energy range (±20% electricity)", value: `${money(evFuelLowTotal)} – ${money(evFuelHighTotal)}` },
      { label: "Insurance", value: money(insuranceTotal) },
      { label: "Maintenance", value: money(maintenanceTotal) },
      {
        label: `${years}-year cost of ownership`,
        value: money(total),
        total: true,
      },
      ...(balanceAtSale > 0
        ? [{ label: "Loan balance at sale", value: money(balanceAtSale) }]
        : []),
      { label: "Cost per mile", value: costPerMile === null ? "—" : money(costPerMile, 2) },
      { label: "Average cost per month", value: money(costPerMonth) },
      { label: "Lease total over the same period", value: money(leaseTotal) },
      {
        label: "Extra cost to lease",
        value: leasePremium >= 0 ? money(leasePremium) : `${money(Math.abs(leasePremium))} less`,
      },
    ];

    const warnings = [];
    if (balanceAtSale > 0.5) {
      warnings.push(
        `The loan still has ${money(balanceAtSale)} left when you plan to sell. That balance is paid out of the resale proceeds, so it reduces what you actually keep.`
      );
    }
    if (resale > price) {
      warnings.push(
        "The resale value is above the purchase price. That is unusual for a car (classics and shortages aside) and makes the ownership cost look better than a typical depreciation curve."
      );
    }
    if (mpg <= 0 && miles > 0) {
      warnings.push("Enter miles per gallon above zero to estimate gas costs.");
    }
    if (miPerKwh <= 0 && miles > 0) {
      warnings.push("Enter miles per kWh above zero to estimate the EV comparison.");
    }
    if (price === 0) {
      warnings.push("Enter a purchase price to see a meaningful cost of ownership.");
    }
    if (leaseMonthly === 0 && leaseDue === 0) {
      warnings.push("The lease comparison has no payment or due-at-signing amount, so it only includes fuel, insurance and maintenance.");
    }

    return {
      hero: {
        label: `${years}-year cost of ownership`,
        value: money(total),
        note:
          costPerMile === null
            ? `${money(depreciation)} of depreciation and ${money(totalInterest)} of loan interest are included.`
            : `${money(depreciation)} of depreciation and ${money(totalInterest)} of loan interest, or ${money(costPerMile, 2)} a mile over ${totalMiles.toLocaleString("en-US")} miles.`,
      },
      kpis: [
        {
          label: "Monthly payment",
          value: money(monthlyPayment),
          note: loan > 0 ? `${money(loan)} at ${pct(rate, 2)} for ${term} months` : "No loan",
        },
        {
          label: "Depreciation",
          value: money(depreciation),
          note: `${pct(price > 0 ? (depreciation / price) * 100 : 0, 1)} of the purchase price`,
        },
        {
          label: "Gas cost",
          value: money(fuelTotal),
          note: `${money(gasPerYear)} a year at ${money(gasPrice, 2)}/gal`,
        },
        {
          label: "Equivalent EV fuel",
          value: money(evFuelTotal),
          note: `${money(evPerYear)} a year at home charging rates`,
        },
      ],
      rows,
      breakdownTitle: "What the vehicle costs",
      warnings,
      charts: [
        {
          type: "stacked",
          title: "Cost by year",
          subtitle: "Depreciation is spread evenly. Interest follows the actual loan schedule.",
          labels: yearly.map((row) => `Yr ${row.year}`),
          fmt: "money",
          series: [
            { name: "Depreciation", values: yearly.map((row) => row.depreciation) },
            { name: "Loan interest", values: yearly.map((row) => row.interest), color: "var(--chart-2)" },
            { name: "Fuel", values: yearly.map((row) => row.fuel), color: "var(--chart-3)" },
            { name: "Insurance", values: yearly.map((row) => row.insurance), color: "var(--chart-4)" },
            { name: "Maintenance", values: yearly.map((row) => row.maintenance), color: "var(--chart-5)" },
          ],
        },
        {
          type: "line",
          title: "Buy vs. lease, cumulative cash",
          subtitle: "The final buy point subtracts estimated resale value. A remaining loan balance is paid from the sale.",
          labels: ["Now", ...yearly.map((row) => `Yr ${row.year}`)],
          fmt: "money",
          series: [
            { name: "Buy", values: buyCash, fill: true },
            { name: "Lease", values: leaseCash, color: "var(--chart-2)", dash: true },
          ],
        },
      ],
      table: {
        title: "Year-by-year ownership cost",
        columns: ["Year", "Depreciation", "Interest", "Fuel", "Insurance", "Maintenance", "Total"],
        rows: yearly.map((row) => [
          `Year ${row.year}`,
          money(row.depreciation),
          money(row.interest),
          money(row.fuel),
          money(row.insurance),
          money(row.maintenance),
          money(row.total),
        ]),
      },
      notes: [
        "Depreciation is spread evenly between the purchase price and the resale value you enter. The range row varies resale by ±15%; real cars lose value fastest in the first years and then flatten out, so the yearly rows are an average, not a forecast.",
        "The gas and EV ranges vary the entered gas or electricity price by ±20%. They are assumption ranges, not price forecasts; public fast charging, charging losses and charger installation are still excluded.",
        "Resale value depends on condition, mileage, accident history, local demand and the market at the time you sell. Treat it as an assumption and try a lower number to see the downside.",
        "Loan interest counts only the scheduled interest for the months you own the car. If the loan runs longer than the ownership window, the remaining balance is paid from the resale proceeds.",
        "Gas cost uses your miles per year, fuel economy and gas price. The EV comparison uses the same miles, home electricity price and miles per kWh; it does not include public fast charging, charging losses or home charger installation.",
        "Insurance depends on the driver, location, coverage and vehicle. Maintenance is an annual average for routine service and wear items; major repairs, tires, registration, taxes, tolls and parking are not included.",
        "The lease comparison includes payments, due at signing, fuel, insurance and the same maintenance estimate over the same years. A leased car may need less maintenance, but using one number keeps the comparison apples-to-apples. It also leaves you with nothing to sell at the end.",
        "Leases often cap annual mileage and charge for excess miles, wear and tear, and disposition at turn-in. Those fees can be large and are not in the lease total here.",
        "This is a planning estimate, not a dealer quote. Taxes, fees, add-ons and the trade-in value of your current car are not modeled.",
      ],
      links: [
        {
          label: "Compare auto loan offers",
          description: "Work out the payment and total interest on a specific loan before you shop.",
          href: "#/auto-loan",
        },
        {
          label: "See the lease math",
          description: "Break a lease quote into depreciation, rent charge and tax.",
          href: "#/auto-lease",
        },
        {
          label: "Check the refinance break-even",
          description: "If you already have a car loan, see what a lower rate would save.",
          href: "#/auto-refinance",
        },
      ],
    };
  },
};
