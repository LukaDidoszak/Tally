import { money, moneyCompact, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "vehicle-powertrain",
  navTitle: "EV vs hybrid vs gas",
  title: "EV vs. Hybrid vs. Gas: Total Cost of Ownership",
  category: "home",
  icon: "car",
  blurb: "Purchase, fuel, maintenance and resale over the years you keep the car.",
  lede: "An electric car can cost more up front and less to run. A hybrid sits in between. This page compares the three on total cost of ownership — purchase price after incentives, energy, maintenance, insurance and resale — over the years you plan to keep the vehicle.",

  fields: [
    {
      key: "years",
      label: "Years you keep the car",
      type: "number",
      value: 8,
      min: 1,
      max: 20,
      suffix: "yrs",
      group: "Driving",
      slider: { min: 3, max: 15, step: 1 },
    },
    {
      key: "annualMiles",
      label: "Miles per year",
      type: "number",
      value: 12000,
      min: 0,
      max: 50000,
      step: 500,
      group: "Driving",
    },
    {
      key: "gasPrice",
      label: "Gas price",
      type: "number",
      value: 3.5,
      min: 0,
      max: 15,
      step: 0.1,
      prefix: "$",
      suffix: "/gal",
      group: "Energy",
    },
    {
      key: "electricityPrice",
      label: "Electricity price",
      type: "number",
      value: 0.16,
      min: 0,
      max: 1,
      step: 0.01,
      prefix: "$",
      suffix: "/kWh",
      group: "Energy",
    },
    {
      key: "gasMpg",
      label: "Gas car fuel economy",
      type: "number",
      value: 30,
      min: 1,
      max: 150,
      suffix: "mpg",
      group: "Energy",
    },
    {
      key: "hybridMpg",
      label: "Hybrid fuel economy",
      type: "number",
      value: 50,
      min: 1,
      max: 150,
      suffix: "mpg",
      group: "Energy",
    },
    {
      key: "evMilesPerKwh",
      label: "EV efficiency",
      type: "number",
      value: 3.5,
      min: 0.5,
      max: 10,
      step: 0.1,
      suffix: "mi/kWh",
      group: "Energy",
    },
    {
      key: "gasPriceCar",
      label: "Gas car purchase price",
      type: "money",
      value: 32000,
      min: 0,
      step: 500,
      group: "Purchase",
    },
    {
      key: "hybridPrice",
      label: "Hybrid purchase price",
      type: "money",
      value: 35000,
      min: 0,
      step: 500,
      group: "Purchase",
    },
    {
      key: "evPrice",
      label: "EV purchase price",
      type: "money",
      value: 40000,
      min: 0,
      step: 500,
      group: "Purchase",
    },
    {
      key: "evIncentive",
      label: "EV incentive (state, utility or manufacturer)",
      type: "money",
      value: 0,
      hint: "The federal clean vehicle credit ended for purchases after September 30, 2025. Enter any state, utility or manufacturer incentive you qualify for.",
      min: 0,
      step: 500,
      group: "Purchase",
    },
    {
      key: "chargerInstall",
      label: "Home charger installation",
      type: "money",
      value: 1500,
      min: 0,
      step: 100,
      group: "Purchase",
    },
    {
      key: "gasResalePct",
      label: "Gas resale value",
      type: "percent",
      value: 40,
      min: 0,
      max: 100,
      step: 1,
      group: "Resale",
    },
    {
      key: "hybridResalePct",
      label: "Hybrid resale value",
      type: "percent",
      value: 42,
      min: 0,
      max: 100,
      step: 1,
      group: "Resale",
    },
    {
      key: "evResalePct",
      label: "EV resale value",
      type: "percent",
      value: 35,
      min: 0,
      max: 100,
      step: 1,
      group: "Resale",
    },
    {
      key: "gasMaintenance",
      label: "Gas maintenance per year",
      type: "money",
      value: 900,
      min: 0,
      step: 50,
      group: "Running costs",
    },
    {
      key: "hybridMaintenance",
      label: "Hybrid maintenance per year",
      type: "money",
      value: 800,
      min: 0,
      step: 50,
      group: "Running costs",
    },
    {
      key: "evMaintenance",
      label: "EV maintenance per year",
      type: "money",
      value: 400,
      min: 0,
      step: 50,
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
      key: "evInsurance",
      label: "EV insurance per year",
      type: "money",
      value: 2000,
      min: 0,
      step: 50,
      group: "Running costs",
    },
  ],

  compute(v) {
    const years = Math.max(1, Math.round(Number(v.years) || 8));
    const miles = positive(v.annualMiles);
    const gas = positive(v.gasPrice);
    const electric = positive(v.electricityPrice);
    const gasMpg = Math.max(1, positive(v.gasMpg) || 1);
    const hybridMpg = Math.max(1, positive(v.hybridMpg) || 1);
    const evEfficiency = Math.max(0.5, positive(v.evMilesPerKwh) || 1);
    const gasCar = positive(v.gasPriceCar);
    const hybridCar = positive(v.hybridPrice);
    const evCar = positive(v.evPrice);
    const incentive = positive(v.evIncentive);
    const charger = positive(v.chargerInstall);
    const gasResale = Math.max(0, Math.min(100, Number(v.gasResalePct) || 0)) / 100;
    const hybridResale = Math.max(0, Math.min(100, Number(v.hybridResalePct) || 0)) / 100;
    const evResale = Math.max(0, Math.min(100, Number(v.evResalePct) || 0)) / 100;
    const gasMaintenance = positive(v.gasMaintenance);
    const hybridMaintenance = positive(v.hybridMaintenance);
    const evMaintenance = positive(v.evMaintenance);
    const insurance = positive(v.insurance);
    const evInsurance = positive(v.evInsurance);

    const gasFuel = (miles / gasMpg) * gas;
    const hybridFuel = (miles / hybridMpg) * gas;
    const evFuel = (miles / evEfficiency) * electric;

    const build = (name, price, resalePct, fuel, maintenance, insuranceAnnual, extra) => {
      const depreciation = price - price * resalePct;
      const energy = fuel * years;
      const upkeep = maintenance * years;
      const cover = insuranceAnnual * years;
      const total = depreciation + energy + upkeep + cover + extra;
      return {
        name,
        price,
        depreciation,
        fuel,
        energy,
        maintenance,
        upkeep,
        insuranceAnnual,
        cover,
        extra,
        total,
        perMile: miles * years > 0 ? total / (miles * years) : 0,
        monthly: total / (years * 12),
      };
    };

    const gasCarResult = build("Gas", gasCar, gasResale, gasFuel, gasMaintenance, insurance, 0);
    const hybridResult = build("Hybrid", hybridCar, hybridResale, hybridFuel, hybridMaintenance, insurance, 0);
    const evResult = build(
      "EV",
      evCar,
      evResale,
      evFuel,
      evMaintenance,
      evInsurance,
      charger - incentive
    );
    const options = [gasCarResult, hybridResult, evResult];
    const cheapest = [...options].sort((left, right) => left.total - right.total)[0];

    const labels = ["Now"];
    const cumulative = {
      Gas: [0],
      Hybrid: [0],
      EV: [Math.max(0, charger - incentive)],
    };
    for (let year = 1; year <= years; year += 1) {
      labels.push(`Yr ${year}`);
      cumulative.Gas.push(
        gasCarResult.depreciation +
          (gasFuel + gasMaintenance + insurance) * year
      );
      cumulative.Hybrid.push(
        hybridResult.depreciation +
          (hybridFuel + hybridMaintenance + insurance) * year
      );
      cumulative.EV.push(
        Math.max(0, charger - incentive) +
          evResult.depreciation +
          (evFuel + evMaintenance + evInsurance) * year
      );
    }

    let evBreakeven = null;
    // Compare after at least one year of ownership. At year 0 both series are
    // near zero, which would falsely report an immediate break-even.
    for (let year = 1; year <= years; year += 1) {
      if (cumulative.EV[year] <= cumulative.Gas[year]) {
        evBreakeven = year;
        break;
      }
    }

    const gallons = (miles * years) / gasMpg;
    const kwh = (miles * years) / evEfficiency;
    const co2Gas = (gallons * 8.887) / 1000;
    const co2Ev = (kwh * 0.386) / 1000;
    const co2Saved = Math.max(0, co2Gas - co2Ev);

    const rows = [
      { label: "Years owned", value: String(years) },
      { label: "Total miles", value: `${Math.round(miles * years).toLocaleString()}` },
      { label: "Gas cost per year", value: money(gasFuel) },
      { label: "Hybrid fuel cost per year", value: money(hybridFuel) },
      { label: "EV electricity cost per year", value: money(evFuel) },
      { label: "Gas total cost", value: money(gasCarResult.total) },
      { label: "Hybrid total cost", value: money(hybridResult.total) },
      { label: "EV total cost", value: money(evResult.total) },
      { label: "Cheapest option", value: cheapest.name, total: true },
      { label: "Cost per mile (gas)", value: money(gasCarResult.perMile, 2) },
      { label: "Cost per mile (hybrid)", value: money(hybridResult.perMile, 2) },
      { label: "Cost per mile (EV)", value: money(evResult.perMile, 2) },
      { label: "EV vs. gas difference", value: money(gasCarResult.total - evResult.total) },
      { label: "EV break-even year", value: evBreakeven === null ? "Not within the period" : `Year ${evBreakeven}` },
      { label: "CO₂ avoided by the EV", value: `${co2Saved.toFixed(1)} tonnes` },
    ];

    const warnings = [];
    if (evBreakeven === null) {
      warnings.push(
        `The EV does not catch up to the gas car on total cost within ${years} years at these assumptions. A lower purchase price, a bigger incentive or cheaper electricity would shorten the gap.`
      );
    }
    if (evResult.total < gasCarResult.total && evCar > gasCar) {
      warnings.push(
        `The EV costs ${money(evCar - gasCar)} more up front but ${money(
          gasCarResult.total - evResult.total
        )} less over ${years} years. The savings come from energy and maintenance, not the sticker price.`
      );
    }

    return {
      hero: {
        label: "Lowest total cost of ownership",
        value: cheapest.name,
        note: `${money(cheapest.total)} over ${years} years, or ${money(
          cheapest.monthly
        )} a month including depreciation.`,
      },
      kpis: [
        { label: "Gas total", value: money(gasCarResult.total), note: `${money(gasCarResult.perMile, 2)}/mi` },
        { label: "Hybrid total", value: money(hybridResult.total), note: `${money(hybridResult.perMile, 2)}/mi` },
        { label: "EV total", value: money(evResult.total), note: `${money(evResult.perMile, 2)}/mi` },
        {
          label: "EV vs. gas",
          value: money(gasCarResult.total - evResult.total),
          note: evBreakeven === null ? "EV does not catch up" : `Break-even year ${evBreakeven}`,
        },
      ],
      rows,
      breakdownTitle: "Total cost by powertrain",
      warnings,
      charts: [
        {
          type: "line",
          title: "Cumulative cost of ownership",
          subtitle: "Purchase, energy, maintenance, insurance and resale, accumulated by year.",
          labels,
          fmt: "money",
          series: [
            { name: "Gas", values: cumulative.Gas },
            { name: "Hybrid", values: cumulative.Hybrid, color: "var(--chart-2)" },
            { name: "EV", values: cumulative.EV, color: "var(--chart-3)" },
          ],
        },
      ],
      table: {
        title: "Line-by-line over the ownership period",
        columns: ["Cost", "Gas", "Hybrid", "EV"],
        rows: [
          ["Purchase price", money(gasCar), money(hybridCar), money(evCar)],
          ["Incentive / charger", "—", "—", money(incentive - charger)],
          ["Depreciation", money(gasCarResult.depreciation), money(hybridResult.depreciation), money(evResult.depreciation)],
          ["Energy", money(gasCarResult.energy), money(hybridResult.energy), money(evResult.energy)],
          ["Maintenance", money(gasCarResult.upkeep), money(hybridResult.upkeep), money(evResult.upkeep)],
          ["Insurance", money(gasCarResult.cover), money(hybridResult.cover), money(evResult.cover)],
          ["Total", money(gasCarResult.total), money(hybridResult.total), money(evResult.total)],
        ],
      },
      notes: [
        "Depreciation is modeled as the purchase price minus the resale percentage at the end of the period. Real resale values depend on mileage, condition, battery health, incentives and the used market.",
        "The EV incentive field covers state, utility or manufacturer incentives; the federal clean vehicle credit ended for purchases after September 30, 2025. The home charger is added to the EV's cost. Tax credits may not be refundable, and local incentives vary.",
        "Energy prices are held flat. Gasoline and electricity both move, and the EV's advantage depends heavily on the difference between them and on charging at home versus public fast chargers.",
        "Insurance, maintenance and resale are entered separately for the EV because they often differ. Tires, registration fees and taxes are not included.",
        "The CO₂ estimate uses 8.9 kg per gallon of gasoline and 0.386 kg per kWh of grid electricity. A cleaner grid improves the EV's number.",
        "This is a planning estimate, not a quote. Test-drive and price the actual vehicles, then check insurance and charging costs for your address.",
      ],
      links: [
        { label: "Fuel cost calculator", description: "Compare gas and charging on a per-mile basis.", href: "#/fuel-ev" },
        { label: "Total vehicle cost", description: "Add depreciation and ownership costs.", href: "#/vehicle-cost" },
        { label: "Car affordability", description: "See what fits the monthly budget.", href: "#/car-affordability" },
      ],
    };
  },
};
