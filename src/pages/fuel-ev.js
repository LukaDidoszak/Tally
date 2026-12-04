import energy2026, { ENERGY_2026 } from "../data/energy/energy-2026.js";
import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default {
  id: "fuel-ev",
  navTitle: "Gas vs EV",
  title: "Gas vs EV Fuel Cost Calculator",
  category: "home",
  icon: "car",
  blurb: "Annual fuel and charging costs, plus the break-even on an EV premium.",
  lede: "An EV can cost less to fuel, but the premium, home charger and public charging change the payback. Compare annual energy costs and see how many years it takes for the savings to cover the upfront difference.",

  sources: [
    { label: "EIA retail gasoline", url: energy2026.meta.sourceUrl },
    { label: "EIA Electric Power Monthly", url: energy2026.meta.reportUrl },
  ],

  fields: [
    {
      key: "milesPerYear",
      label: "Miles per year",
      type: "number",
      value: 12000,
      min: 0,
      max: 60000,
      step: 500,
      suffix: "mi",
      group: "How you drive",
      slider: { min: 0, max: 30000, step: 500 },
    },
    {
      key: "gasPrice",
      label: "Gas price",
      type: "money",
      value: ENERGY_2026.gasoline.yearToDateAverage,
      min: 0,
      step: 0.01,
      hint: "Per gallon. The default is EIA's 2026 national average.",
      group: "Gas vehicle",
    },
    {
      key: "mpg",
      label: "Fuel economy",
      type: "number",
      value: ENERGY_2026.efficiency.gasMpg,
      min: 0,
      max: 150,
      step: 1,
      suffix: "mpg",
      group: "Gas vehicle",
    },
    {
      key: "electricity",
      label: "Home electricity price",
      type: "money",
      value: ENERGY_2026.electricity.residentialCentsPerKwh / 100,
      min: 0,
      step: 0.01,
      hint: "Per kWh. The default is EIA's 2026 residential average, 18.19¢.",
      group: "EV",
    },
    {
      key: "miPerKwh",
      label: "EV efficiency",
      type: "number",
      value: ENERGY_2026.efficiency.evMiPerKwh,
      min: 0,
      max: 10,
      step: 0.1,
      suffix: "mi/kWh",
      group: "EV",
    },
    {
      key: "publicChargingShare",
      label: "Share of charging in public",
      type: "percent",
      value: 10,
      min: 0,
      max: 100,
      step: 1,
      hint: "The rest is assumed to be home charging.",
      group: "EV",
    },
    {
      key: "publicRate",
      label: "Public charging price",
      type: "money",
      value: ENERGY_2026.publicChargingPerKwh,
      min: 0,
      step: 0.01,
      hint: "Per kWh. A planning assumption, not an EIA series.",
      group: "EV",
    },
    {
      key: "evPremium",
      label: "EV purchase premium",
      type: "money",
      value: 5000,
      min: 0,
      step: 500,
      hint: "What the EV costs above a comparable gas vehicle.",
      group: "Upfront difference",
    },
    {
      key: "homeCharger",
      label: "Home charger installation",
      type: "money",
      value: 1000,
      min: 0,
      step: 100,
      group: "Upfront difference",
    },
    {
      key: "maintenanceSavings",
      label: "Annual maintenance savings",
      type: "money",
      value: 500,
      min: 0,
      step: 50,
      hint: "EVs usually need less routine service. Tires and repairs still happen.",
      group: "Upfront difference",
    },
    {
      key: "years",
      label: "Years you keep the car",
      type: "number",
      value: 5,
      min: 1,
      max: 15,
      step: 1,
      suffix: "yrs",
      group: "Upfront difference",
    },
  ],

  compute(v) {
    const miles = Math.max(0, toNumber(v.milesPerYear));
    const gasPrice = Math.max(0, toNumber(v.gasPrice));
    const mpg = Math.max(0, toNumber(v.mpg));
    const electricity = Math.max(0, toNumber(v.electricity));
    const miPerKwh = Math.max(0, toNumber(v.miPerKwh));
    const publicShare = clamp(toNumber(v.publicChargingShare), 0, 100);
    const publicRate = Math.max(0, toNumber(v.publicRate));
    const evPremium = Math.max(0, toNumber(v.evPremium));
    const homeCharger = Math.max(0, toNumber(v.homeCharger));
    const maintenanceSavings = Math.max(0, toNumber(v.maintenanceSavings));
    const years = clamp(Math.round(toNumber(v.years)), 1, 15);

    const gasAnnual = mpg > 0 ? (miles / mpg) * gasPrice : 0;
    const evKwh = miPerKwh > 0 ? miles / miPerKwh : 0;
    const homeKwh = evKwh * (1 - publicShare / 100);
    const publicKwh = evKwh * (publicShare / 100);
    const homeCost = homeKwh * electricity;
    const publicCost = publicKwh * publicRate;
    const evAnnual = homeCost + publicCost;
    const fuelSavings = gasAnnual - evAnnual;
    const upfront = evPremium + homeCharger;
    const annualAdvantage = fuelSavings + maintenanceSavings;
    const breakEven = upfront <= 0 ? 0 : annualAdvantage > 0 ? upfront / annualAdvantage : Infinity;
    const netSavings = annualAdvantage * years - upfront;
    const gasPerMile = miles > 0 ? gasAnnual / miles : 0;
    const evPerMile = miles > 0 ? evAnnual / miles : 0;
    const monthlyGas = gasAnnual / 12;
    const monthlyEv = evAnnual / 12;

    const warnings = [];
    if (mpg <= 0) {
      warnings.push("Enter fuel economy above zero to estimate gas costs.");
    }
    if (miPerKwh <= 0) {
      warnings.push("Enter EV efficiency above zero to estimate charging costs.");
    }
    if (miles === 0) {
      warnings.push("With no miles driven, there is no fuel or charging cost to compare.");
    }
    if (fuelSavings < 0) {
      warnings.push(
        "At these inputs the EV costs more to fuel than the gas vehicle. Home electricity prices, public charging and efficiency all matter."
      );
    }
    if (publicShare > 50) {
      warnings.push(
        "Most charging is assumed to be public, which is usually much more expensive than charging at home. A garage or reliable home charging changes the math."
      );
    }
    if (annualAdvantage <= 0) {
      warnings.push(
        "The EV does not save enough on fuel and maintenance to recover the upfront premium at these assumptions."
      );
    }
    if (maintenanceSavings > 0) {
      warnings.push(
        "Maintenance savings are an assumption. EVs avoid oil changes and some service, but tires, repairs, insurance and depreciation can differ."
      );
    }

    const chartLabels = Array.from({ length: years + 1 }, (_, year) => `Yr ${year}`);
    const chartGas = chartLabels.map((_, year) => gasAnnual * year);
    const chartEv = chartLabels.map((_, year) =>
      Math.max(0, upfront + evAnnual * year - maintenanceSavings * year)
    );

    const savingsLabel = netSavings >= 0 ? "Net savings" : "Net extra cost";

    return {
      hero:
        netSavings >= 0
          ? {
              label: `${years}-year net savings with the EV`,
              value: money(netSavings),
              note: `${money(fuelSavings)} a year in fuel, ${money(maintenanceSavings)} in maintenance, minus ${money(upfront)} upfront.`,
            }
          : {
              label: `${years}-year net extra cost with the EV`,
              value: money(Math.abs(netSavings)),
              note: `${money(fuelSavings)} a year in fuel, ${money(maintenanceSavings)} in maintenance, against ${money(upfront)} upfront.`,
            },
      kpis: [
        {
          label: "Gas annual fuel",
          value: money(gasAnnual),
          note: `${money(monthlyGas)} a month at ${money(gasPrice, 2)}/gal`,
        },
        {
          label: "EV annual charging",
          value: money(evAnnual),
          note: `${money(monthlyEv)} a month, ${money(homeCost)} home + ${money(publicCost)} public`,
        },
        {
          label: "Break-even",
          value: Number.isFinite(breakEven) ? `${breakEven.toFixed(1)} yrs` : "Never",
          note: Number.isFinite(breakEven) ? "To recover the EV premium and charger" : "The EV never catches up at these inputs",
        },
        {
          label: "Fuel savings per mile",
          value: money(gasPerMile - evPerMile, 3),
          note: `${money(gasPerMile, 3)} gas vs ${money(evPerMile, 3)} EV`,
        },
      ],
      rows: [
        { label: "Miles per year", value: miles.toLocaleString("en-US") },
        { label: "Gas cost per year", value: money(gasAnnual) },
        { label: "EV home charging per year", value: money(homeCost) },
        { label: "EV public charging per year", value: money(publicCost) },
        { label: "EV charging total per year", value: money(evAnnual), total: true },
        {
          label: "Annual fuel savings",
          value: fuelSavings >= 0 ? money(fuelSavings) : `-${money(Math.abs(fuelSavings))}`,
        },
        { label: "EV premium + home charger", value: money(upfront) },
        { label: "Annual maintenance savings", value: money(maintenanceSavings) },
        {
          label: "Total annual advantage",
          value: annualAdvantage >= 0 ? money(annualAdvantage) : `-${money(Math.abs(annualAdvantage))}`,
        },
        {
          label: "Break-even",
          value: Number.isFinite(breakEven) ? `${breakEven.toFixed(1)} years` : "Never",
        },
        {
          label: `${years}-year ${savingsLabel.toLowerCase()}`,
          value: money(Math.abs(netSavings)),
          total: true,
        },
      ],
      breakdownTitle: "The fuel and charging math",
      warnings,
      charts: [
        {
          type: "line",
          title: `Cumulative cost over ${years} years: gas vs. EV`,
          subtitle: "The EV line includes the purchase premium and home charger at year 0, then fuel and maintenance savings.",
          labels: chartLabels,
          fmt: "money",
          series: [
            { name: "Gas vehicle", values: chartGas, color: "var(--chart-2)", dash: true },
            { name: "EV total", values: chartEv, fill: true },
          ],
        },
        {
          type: "bar",
          title: "Annual energy cost",
          subtitle: `At ${miles.toLocaleString("en-US")} miles a year, with ${pct(publicShare, 0)} of EV charging in public.`,
          labels: ["Gas", "EV"],
          fmt: "money",
          series: [{ name: "Annual cost", values: [gasAnnual, evAnnual] }],
        },
      ],
      table: {
        title: "Cumulative cost over the years you keep it",
        columns: ["Year", "Gas cumulative", "EV cumulative", "EV advantage"],
        rows: chartLabels.map((label, year) => {
          const gas = chartGas[year];
          const ev = chartEv[year];
          const advantage = gas - ev;
          return [
            label,
            money(gas),
            money(ev),
            advantage >= 0 ? money(advantage) : `-${money(Math.abs(advantage))}`,
          ];
        }),
      },
      links: [
        {
          label: "Add the full ownership costs",
          description: "Depreciation, insurance, maintenance and resale change the comparison.",
          href: "#/vehicle-cost",
        },
        {
          label: "Price the auto loan",
          description: "See the payment and interest on either vehicle.",
          href: "#/auto-loan",
        },
        {
          label: "Check local electricity costs",
          description: "Compare the cost of living in two cities.",
          href: "#/cost-of-living",
        },
      ],
      notes: [
        "Gasoline defaults to EIA's 2026 U.S. regular retail average, about $3.87 a gallon. Electricity defaults to EIA's 2026 residential average, 18.19¢ per kWh. Both vary by region and season.",
        "The EV calculation splits charging between home and public. Public fast charging is often much more expensive per kWh than home charging; the default is a planning assumption, not an EIA series.",
        "Vehicle efficiency is a user input. Real gas mileage and EV miles per kWh vary with speed, temperature, terrain, driving style and payload. Use the EPA/DOE ratings for the specific models you are comparing.",
        "The EV purchase premium and home charger are upfront costs. The break-even divides them by annual fuel plus maintenance savings and ignores financing, incentives, taxes and fees.",
        "Maintenance savings are an assumption. EVs avoid oil changes and some routine service, but tires, repairs, insurance and depreciation can differ. The page does not model resale value or total cost of ownership.",
        "The chart and table include the EV premium and home charger, but not the purchase price of either car, depreciation, insurance or resale. Add those separately before treating the net savings as a full ownership comparison.",
        "This is a planning estimate, not a dealer quote or a guarantee of savings. Compare the specific models, local electricity rates and charging access before deciding.",
      ],
    };
  },
};
