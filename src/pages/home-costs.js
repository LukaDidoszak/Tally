import { irr } from "../lib/irr.js";
import { money, moneyCompact, pct } from "../lib/format.js";

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export default {
  id: "home-costs",
  navTitle: "Home running costs",
  title: "Home Maintenance, Solar, Commute & Relocation Costs",
  category: "home",
  icon: "home",
  blurb: "The costs that come after the mortgage: upkeep, energy, commuting and moving.",
  lede: "Owning a home is a stream of costs, not a single purchase. Use the mode selector to budget for maintenance, test a solar payback, price a commute or decide whether a move pays for itself.",

  fields: [
    {
      key: "mode",
      label: "What do you want to model?",
      type: "select",
      value: "maintenance",
      cast: "string",
      options: [
        { value: "maintenance", label: "Maintenance and repairs" },
        { value: "solar", label: "Solar panels" },
        { value: "commute", label: "Commute cost" },
        { value: "relocation", label: "Relocation payback" },
      ],
      group: "Mode",
    },
    {
      key: "homeValue",
      label: "Home value",
      type: "money",
      value: 500000,
      min: 0,
      step: 5000,
      group: "Maintenance",
      showWhen: (v) => v.mode === "maintenance",
    },
    {
      key: "homeAge",
      label: "Home age",
      type: "number",
      value: 20,
      min: 0,
      max: 150,
      suffix: "yrs",
      group: "Maintenance",
      showWhen: (v) => v.mode === "maintenance",
    },
    {
      key: "maintenancePct",
      label: "Annual maintenance budget",
      type: "percent",
      value: 1,
      min: 0.2,
      max: 4,
      step: 0.1,
      hint: "A common rule of thumb is 1% of home value per year, higher for older homes.",
      group: "Maintenance",
      showWhen: (v) => v.mode === "maintenance",
      slider: { min: 0.5, max: 3, step: 0.1 },
    },
    {
      key: "bigTicketReserve",
      label: "Big-ticket reserve",
      type: "money",
      value: 10000,
      min: 0,
      step: 1000,
      hint: "Roof, HVAC, water heater and other lumpy replacements.",
      group: "Maintenance",
      showWhen: (v) => v.mode === "maintenance",
    },
    {
      key: "maintenanceYears",
      label: "Years to project",
      type: "number",
      value: 10,
      min: 1,
      max: 30,
      suffix: "yrs",
      group: "Maintenance",
      showWhen: (v) => v.mode === "maintenance",
    },
    {
      key: "systemCost",
      label: "Solar system cost before incentives",
      type: "money",
      value: 25000,
      min: 0,
      step: 500,
      group: "Solar",
      showWhen: (v) => v.mode === "solar",
    },
    {
      key: "incentivePct",
      label: "State, local and utility incentives",
      type: "percent",
      value: 0,
      hint: "The federal residential solar credit expired after 2025. Enter any state, local or utility incentive you qualify for.",
      min: 0,
      max: 70,
      step: 1,
      group: "Solar",
      showWhen: (v) => v.mode === "solar",
    },
    {
      key: "annualProduction",
      label: "Annual production",
      type: "number",
      value: 10000,
      min: 0,
      max: 30000,
      suffix: "kWh",
      group: "Solar",
      showWhen: (v) => v.mode === "solar",
    },
    {
      key: "electricRate",
      label: "Electricity rate",
      type: "number",
      value: 0.18,
      min: 0,
      max: 1,
      step: 0.01,
      prefix: "$",
      suffix: "/kWh",
      group: "Solar",
      showWhen: (v) => v.mode === "solar",
    },
    {
      key: "rateEscalation",
      label: "Electricity price growth",
      type: "percent",
      value: 3,
      min: 0,
      max: 10,
      step: 0.1,
      group: "Solar",
      showWhen: (v) => v.mode === "solar",
    },
    {
      key: "solarMaintenance",
      label: "Annual solar maintenance",
      type: "money",
      value: 150,
      min: 0,
      step: 25,
      group: "Solar",
      showWhen: (v) => v.mode === "solar",
    },
    {
      key: "solarYears",
      label: "Years to evaluate",
      type: "number",
      value: 25,
      min: 1,
      max: 40,
      suffix: "yrs",
      group: "Solar",
      showWhen: (v) => v.mode === "solar",
    },
    {
      key: "roundTripMiles",
      label: "Round-trip commute",
      type: "number",
      value: 30,
      min: 0,
      max: 300,
      suffix: "mi",
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
    },
    {
      key: "commuteDays",
      label: "Days per week",
      type: "number",
      value: 5,
      min: 0,
      max: 7,
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
    },
    {
      key: "commuteWeeks",
      label: "Weeks per year",
      type: "number",
      value: 50,
      min: 1,
      max: 52,
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
    },
    {
      key: "mpg",
      label: "Vehicle fuel economy",
      type: "number",
      value: 28,
      min: 1,
      max: 150,
      suffix: "mpg",
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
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
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
    },
    {
      key: "tollsPerDay",
      label: "Tolls per commuting day",
      type: "money",
      value: 4,
      min: 0,
      step: 0.5,
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
    },
    {
      key: "parkingMonthly",
      label: "Parking per month",
      type: "money",
      value: 80,
      min: 0,
      step: 10,
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
    },
    {
      key: "commuteHours",
      label: "Commute time each way",
      type: "number",
      value: 1,
      min: 0,
      max: 5,
      step: 0.25,
      suffix: "hrs",
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
    },
    {
      key: "hourlyValue",
      label: "Value of your time",
      type: "money",
      value: 30,
      min: 0,
      step: 1,
      prefix: "$",
      suffix: "/hr",
      group: "Commute",
      showWhen: (v) => v.mode === "commute",
    },
    {
      key: "salaryChange",
      label: "Salary change from moving",
      type: "money",
      value: 20000,
      min: -100000,
      step: 1000,
      group: "Relocation",
      showWhen: (v) => v.mode === "relocation",
    },
    {
      key: "currentHousing",
      label: "Current housing cost per year",
      type: "money",
      value: 24000,
      min: 0,
      step: 500,
      group: "Relocation",
      showWhen: (v) => v.mode === "relocation",
    },
    {
      key: "newHousing",
      label: "New housing cost per year",
      type: "money",
      value: 30000,
      min: 0,
      step: 500,
      group: "Relocation",
      showWhen: (v) => v.mode === "relocation",
    },
    {
      key: "otherCostChange",
      label: "Other annual cost change",
      type: "money",
      value: 3000,
      min: -50000,
      step: 500,
      hint: "Positive means the new place costs more for food, taxes, insurance and so on.",
      group: "Relocation",
      showWhen: (v) => v.mode === "relocation",
    },
    {
      key: "stateTaxChange",
      label: "Annual state tax change",
      type: "money",
      value: 2000,
      min: -50000,
      step: 500,
      group: "Relocation",
      showWhen: (v) => v.mode === "relocation",
    },
    {
      key: "movingCost",
      label: "One-time moving cost",
      type: "money",
      value: 8000,
      min: 0,
      step: 500,
      group: "Relocation",
      showWhen: (v) => v.mode === "relocation",
    },
  ],

  compute(v) {
    const mode = ["maintenance", "solar", "commute", "relocation"].includes(v.mode)
      ? v.mode
      : "maintenance";

    if (mode === "solar") {
      const cost = positive(v.systemCost);
      const incentive = Math.max(0, Math.min(70, Number(v.incentivePct) || 0)) / 100;
      const production = positive(v.annualProduction);
      const rate = positive(v.electricRate);
      const escalation = Math.max(0, Math.min(0.2, Number(v.rateEscalation) || 0)) / 100;
      const maintenance = positive(v.solarMaintenance);
      const years = Math.max(1, Math.min(40, Math.round(Number(v.solarYears) || 25)));
      const netCost = cost * (1 - incentive);
      const yearOneSavings = production * rate;
      const annualNet = yearOneSavings - maintenance;
      const payback = annualNet > 0 ? netCost / annualNet : null;

      const labels = ["Year 0"];
      const cumulative = [-netCost];
      const flows = [-netCost];
      let running = -netCost;
      for (let year = 1; year <= years; year += 1) {
        const savings = yearOneSavings * Math.pow(1 + escalation, year - 1) - maintenance;
        running += savings;
        flows.push(savings);
        labels.push(`Yr ${year}`);
        cumulative.push(running);
      }
      const lifetime = running;
      const annualized = irr(flows);
      const monthlyAverage = lifetime / years / 12;

      const warnings = [];
      if (payback === null) warnings.push("Annual savings do not cover maintenance, so the system never pays back.");
      else if (payback > 15) warnings.push(`Payback is ${payback.toFixed(1)} years. Check the system's expected life and degradation before committing.`);
      if (production <= 0) warnings.push("With no production, the system has no electricity savings.");

      return {
        hero: {
          label: "Solar payback period",
          value: payback === null ? "Never" : `${payback.toFixed(1)} years`,
          note: `${money(netCost)} net cost after incentives, saving ${money(yearOneSavings)} in the first year.`,
        },
        kpis: [
          { label: "Net cost", value: money(netCost), note: `${pct(incentive * 100, 0)} incentives` },
          { label: "First-year savings", value: money(yearOneSavings), note: `${production.toLocaleString()} kWh` },
          { label: `Savings over ${years} years`, value: money(lifetime), note: `${money(monthlyAverage)}/mo average` },
          { label: "Annualized return", value: annualized === null ? "—" : pct(annualized, 1), note: "IRR of the cash flows" },
        ],
        rows: [
          { label: "Gross system cost", value: money(cost) },
          { label: "Incentives", value: `−${money(cost * incentive)}` },
          { label: "Net cost", value: money(netCost), total: true },
          { label: "First-year electricity savings", value: money(yearOneSavings) },
          { label: "Annual maintenance", value: money(maintenance) },
          { label: "Net first-year savings", value: money(annualNet) },
          { label: "Payback", value: payback === null ? "Never" : `${payback.toFixed(1)} years` },
          { label: `Net savings over ${years} years`, value: money(lifetime), total: true },
          { label: "Average monthly benefit", value: money(monthlyAverage) },
          { label: "Break-even year", value: payback === null ? "—" : String(Math.ceil(payback)) },
        ],
        breakdownTitle: "Solar economics",
        warnings,
        charts: [
          {
            type: "line",
            title: "Cumulative solar savings",
            subtitle: "Starts at the net cost and crosses zero at the payback year.",
            labels,
            fmt: "money",
            series: [{ name: "Cumulative net", values: cumulative, fill: true }],
          },
        ],
        table: {
          title: "Every fifth year",
          columns: ["Year", "Annual savings", "Cumulative net"],
          rows: labels
            .map((label, index) => [label, index === 0 ? "—" : money(flows[index]), money(cumulative[index])])
            .filter((_, index) => index === 0 || index % 5 === 0 || index === labels.length - 1),
        },
        notes: [
          "The federal residential solar credit expired after 2025, so the default incentive is zero. State, utility and local incentives are treated as a simple percentage of the gross cost; they vary and may have caps or tax consequences.",
          "Production is assumed to be flat. Panels degrade slowly (often 0.3–0.7% a year), and weather, shading and roof orientation can change output materially.",
          "The electricity rate is assumed to escalate each year. If your utility uses net metering with changing rules or time-of-use rates, the value of production can differ.",
          "The IRR treats the net cost as the initial investment and each year's savings minus maintenance as the return. It does not include roof repairs, inverter replacement or the time value of incentives.",
        ],
        links: [
          { label: "Compare gas and EV running costs", description: "Another large household energy decision.", href: "#/fuel-ev" },
          { label: "Check inflation", description: "See how rising prices change a long-run savings stream.", href: "#/inflation" },
          { label: "Home affordability", description: "Keep the housing budget in balance.", href: "#/home-affordability" },
        ],
      };
    }

    if (mode === "commute") {
      const miles = positive(v.roundTripMiles);
      const days = positive(v.commuteDays);
      const weeks = positive(v.commuteWeeks);
      const mpg = Math.max(1, positive(v.mpg) || 1);
      const gas = positive(v.gasPrice);
      const tolls = positive(v.tollsPerDay);
      const parking = positive(v.parkingMonthly);
      const hours = positive(v.commuteHours);
      const hourly = positive(v.hourlyValue);

      const annualMiles = miles * days * weeks;
      const fuel = (annualMiles / mpg) * gas;
      const tollCost = tolls * days * weeks;
      const parkingCost = parking * 12;
      const cash = fuel + tollCost + parkingCost;
      const timeCost = hours * 2 * days * weeks * hourly;
      const total = cash + timeCost;
      const perMile = annualMiles > 0 ? cash / annualMiles : 0;

      return {
        hero: {
          label: "Annual cost of the commute",
          value: money(total),
          note: `${money(cash)} in cash plus ${money(timeCost)} of time, or ${money(total / 12)} a month.`,
        },
        kpis: [
          { label: "Fuel", value: money(fuel), note: `${Math.round(annualMiles).toLocaleString()} miles` },
          { label: "Tolls and parking", value: money(tollCost + parkingCost), note: "Cash out of pocket" },
          { label: "Time cost", value: money(timeCost), note: `${hours * 2} hours per day` },
          { label: "Cost per mile", value: `${money(perMile, 2)}`, note: "Cash only" },
        ],
        rows: [
          { label: "Annual commuting miles", value: Math.round(annualMiles).toLocaleString() },
          { label: "Fuel cost", value: money(fuel) },
          { label: "Tolls", value: money(tollCost) },
          { label: "Parking", value: money(parkingCost) },
          { label: "Cash cost", value: money(cash), total: true },
          { label: "Hours in the car", value: `${Math.round(hours * 2 * days * weeks)} hrs` },
          { label: "Value of that time", value: money(timeCost) },
          { label: "Total annual cost", value: money(total), total: true },
          { label: "Monthly cost", value: money(total / 12) },
          { label: "Cash cost per mile", value: `${money(perMile, 2)}` },
        ],
        breakdownTitle: "Where the commute money goes",
        warnings:
          total > 15000
            ? ["The commute is a large recurring cost. A move, a hybrid, transit or remote days may be worth comparing."]
            : [],
        charts: [
          {
            type: "bar",
            title: "Annual commute cost",
            subtitle: "Cash costs and the value of your time, shown separately.",
            labels: ["Fuel", "Tolls", "Parking", "Time"],
            fmt: "money",
            series: [{ name: "Annual cost", values: [fuel, tollCost, parkingCost, timeCost], color: "var(--chart-2)" }],
          },
        ],
        table: {
          title: "Monthly and annual view",
          columns: ["Item", "Per month", "Per year"],
          rows: [
            ["Fuel", money(fuel / 12), money(fuel)],
            ["Tolls", money(tollCost / 12), money(tollCost)],
            ["Parking", money(parkingCost / 12), money(parkingCost)],
            ["Time value", money(timeCost / 12), money(timeCost)],
            ["Total", money(total / 12), money(total)],
          ],
        },
        notes: [
          "Fuel is the only driving cost included. Depreciation, tires, maintenance, insurance and registration also rise with miles; the IRS business mileage rate is a broader proxy.",
          "The time value is an opportunity cost, not cash leaving your account. It matters when comparing a longer commute with a higher-paying job or a more expensive home.",
          "Tolls and parking are assumed to be constant for every commuting day and month. Remote days, carpooling and transit would reduce them.",
        ],
        links: [
          { label: "Total vehicle cost", description: "Add depreciation, insurance and maintenance.", href: "#/vehicle-cost" },
          { label: "EV vs gas", description: "Fuel is a big part of the commute decision.", href: "#/fuel-ev" },
          { label: "Where to live", description: "Compare housing and commuting together.", href: "#/affordability" },
        ],
      };
    }

    if (mode === "relocation") {
      const salary = Number(v.salaryChange) || 0;
      const currentHousing = positive(v.currentHousing);
      const newHousing = positive(v.newHousing);
      const other = Number(v.otherCostChange) || 0;
      const stateTax = Number(v.stateTaxChange) || 0;
      const moving = positive(v.movingCost);
      const annualChange = salary - (newHousing - currentHousing) - other - stateTax;
      const breakeven = annualChange > 0 ? moving / annualChange : null;
      const fiveYear = annualChange * 5 - moving;
      const labels = ["Now"];
      const cumulative = [-moving];
      for (let year = 1; year <= 10; year += 1) {
        labels.push(`Yr ${year}`);
        cumulative.push(-moving + annualChange * year);
      }

      return {
        hero: {
          label: "Annual net change from moving",
          value: `${annualChange >= 0 ? "+" : "−"}${money(Math.abs(annualChange))}`,
          note:
            breakeven === null
              ? "The move does not pay back its one-time cost at these assumptions."
              : `The ${money(moving)} moving cost is recovered in about ${breakeven.toFixed(1)} years.`,
        },
        kpis: [
          { label: "Salary change", value: `${salary >= 0 ? "+" : "−"}${money(Math.abs(salary))}`, note: "Per year" },
          { label: "Housing change", value: `${newHousing - currentHousing >= 0 ? "+" : "−"}${money(Math.abs(newHousing - currentHousing))}`, note: "Per year" },
          { label: "Payback", value: breakeven === null ? "Never" : `${breakeven.toFixed(1)} yrs`, note: "On moving costs" },
          { label: "5-year net", value: money(fiveYear), note: "After the move" },
        ],
        rows: [
          { label: "Salary change", value: `${salary >= 0 ? "+" : "−"}${money(Math.abs(salary))}` },
          { label: "Housing cost change", value: `${newHousing - currentHousing >= 0 ? "+" : "−"}${money(Math.abs(newHousing - currentHousing))}` },
          { label: "Other cost change", value: `${other >= 0 ? "+" : "−"}${money(Math.abs(other))}` },
          { label: "State tax change", value: `${stateTax >= 0 ? "+" : "−"}${money(Math.abs(stateTax))}` },
          { label: "Net annual change", value: money(annualChange), total: true },
          { label: "One-time moving cost", value: money(moving) },
          { label: "Payback", value: breakeven === null ? "Never" : `${breakeven.toFixed(1)} years` },
          { label: "3-year net", value: money(annualChange * 3 - moving) },
          { label: "5-year net", value: money(fiveYear) },
          { label: "10-year net", value: money(annualChange * 10 - moving) },
        ],
        breakdownTitle: "What changes with the move",
        warnings:
          annualChange < 0
            ? ["The move costs more every year than it adds in salary. It may still be worth it for non-financial reasons, but it is not a financial win at these numbers."]
            : [],
        charts: [
          {
            type: "line",
            title: "Cumulative net benefit of moving",
            subtitle: "Starts with the moving cost and grows by the annual net change.",
            labels,
            fmt: "money",
            series: [{ name: "Net benefit", values: cumulative, fill: true }],
          },
        ],
        table: {
          title: "Net benefit by year",
          columns: ["Year", "Cumulative net"],
          rows: labels.slice(1).map((label, index) => [label, money(cumulative[index + 1])]),
        },
        notes: [
          "The annual net change is salary change minus any increase in housing, other living costs and state taxes. A positive number means the move improves the annual cash flow.",
          "One-time costs beyond moving — home sale commissions, lease break fees, new furniture, commuting changes — are not included unless you add them to the moving cost.",
          "State tax is entered as a dollar change, not a rate. Property tax, sales tax and local income tax can all shift with a move.",
          "Salary growth, career options and quality of life are not modeled. A move that breaks even financially can still be the right decision.",
        ],
        links: [
          { label: "Cost of living by city", description: "Compare the wider basket, not just housing.", href: "#/cost-of-living" },
          { label: "Where can I afford to live?", description: "Turn a salary into a city budget.", href: "#/affordability" },
          { label: "Take-home pay", description: "See how state tax changes the paycheck.", href: "#/federal-tax" },
        ],
      };
    }

    const homeValue = positive(v.homeValue);
    const age = positive(v.homeAge);
    const pctRate = Math.max(0.2, Math.min(4, Number(v.maintenancePct) || 1));
    const reserve = positive(v.bigTicketReserve);
    const years = Math.max(1, Math.min(50, Math.round(Number(v.maintenanceYears) || 10)));
    const base = homeValue * (pctRate / 100);
    const ageLoad = Math.max(0, (age - 20) / 10) * 0.001 * homeValue;
    const annual = base + ageLoad;
    const monthly = annual / 12;
    const labels = ["Year 1"];
    const annualSeries = [annual];
    let cumulative = 0;
    for (let year = 1; year <= years; year += 1) {
      const cost = annual * Math.pow(1.03, year - 1);
      cumulative += cost;
      if (year > 1) {
        labels.push(`Year ${year}`);
        annualSeries.push(cost);
      }
    }
    const recommended = annual + reserve / Math.max(1, years);

    return {
      hero: {
        label: "Annual maintenance budget",
        value: money(annual),
        note: `${money(monthly)} a month for a ${money(homeValue)} home, plus a ${money(reserve)} big-ticket reserve.`,
      },
      kpis: [
        { label: "Monthly set-aside", value: money(monthly), note: "Smooth the irregular bills" },
        { label: `Total over ${years} years`, value: money(cumulative), note: "With 3% inflation" },
        { label: "Big-ticket reserve", value: money(reserve), note: "Roof, HVAC, appliances" },
        { label: "Recommended annual", value: money(recommended), note: "Maintenance plus reserve" },
      ],
      rows: [
        { label: "Home value", value: money(homeValue) },
        { label: "Base maintenance rate", value: pct(pctRate, 1) },
        { label: "Base annual cost", value: money(base) },
        { label: "Age adjustment", value: money(ageLoad) },
        { label: "Annual maintenance", value: money(annual), total: true },
        { label: "Monthly equivalent", value: money(monthly) },
        { label: "Big-ticket reserve", value: money(reserve) },
        { label: `Total over ${years} years`, value: money(cumulative) },
        { label: "Recommended annual budget", value: money(recommended) },
      ],
      breakdownTitle: "Maintenance budget",
      warnings:
        age >= 40
          ? ["A home this age often needs roof, window, plumbing or HVAC work that a 1% budget may not cover. Get a current inspection and keep the reserve liquid."]
          : [],
      charts: [
        {
          type: "bar",
          title: "Annual maintenance cost",
          subtitle: "The base budget grows with 3% annual inflation.",
          labels,
          fmt: "money",
          series: [{ name: "Annual cost", values: annualSeries, color: "var(--chart-3)" }],
        },
      ],
      table: {
        title: "Maintenance by year",
        columns: ["Year", "Annual cost", "Cumulative"],
        rows: labels.map((label, index) => {
          const value = annualSeries[index];
          const total = annualSeries.slice(0, index + 1).reduce((sum, item) => sum + item, 0);
          return [label, money(value), money(total)];
        }),
      },
      notes: [
        "The 1%-of-value rule is a starting point, not a guarantee. Maintenance varies enormously with climate, construction, age and how much work you do yourself.",
        "The age adjustment adds 0.1% of home value for every decade over 20. It is a rough allowance for older roofs, systems and finishes.",
        "The big-ticket reserve is a separate sinking fund for lumpy replacements. Keeping it in cash or a high-yield savings account avoids financing a roof with a credit card.",
        "This page covers maintenance, not property tax, insurance, HOA dues or utilities. Those belong in the housing budget.",
      ],
      links: [
        { label: "Full housing budget", description: "Put maintenance alongside the mortgage and taxes.", href: "#/budget" },
        { label: "Emergency fund", description: "A home repair is a common reason people need one.", href: "#/emergency-fund" },
        { label: "Home affordability", description: "Leave room for upkeep when choosing a price.", href: "#/home-affordability" },
      ],
    };
  },
};
