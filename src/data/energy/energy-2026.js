/**
 * National fuel and electricity prices for 2026 planning.
 *
 * Gasoline is EIA's weekly U.S. regular retail average. The 2026 year-to-date
 * average is about $3.87 a gallon; the latest week in the source is $3.51.
 * Electricity is EIA's 2026 year-to-date residential average, 18.19 cents per
 * kWh. Public fast charging is a user-editable planning assumption, not an EIA
 * series. Vehicle efficiency defaults are typical values, not a specific model.
 *
 * Refresh procedure:
 * 1. EIA publishes weekly gasoline and monthly Electric Power Monthly data.
 *    Update the year-to-date averages and as-of dates in a new energy-2027.js.
 * 2. Update the import in the fuel-ev page and its tests.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "energy-prices-2026",
  label: "Fuel and electricity prices",
  year: 2026,
  basis: "2026 national averages",
  unit: "USD",
  source: "EIA weekly retail gasoline and Electric Power Monthly",
  sourceUrl: "https://www.eia.gov/dnav/pet/pet_pri_gnd_a_epmr_pte_dpgal_w.htm",
  reportUrl: "https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_5_3",
  extractUrl: "https://www.eia.gov/opendata/",
  released: "2026-11-24",
  retrieved: "2026-12-03",
  cadence: "monthly",
  nextExpected: "2026-12",
  method:
    "Gasoline: U.S. regular retail average, taxes included. Electricity: residential average price, cents per kWh. Public charging and vehicle efficiency are planning assumptions.",
};

export const ENERGY_2026 = {
  gasoline: {
    yearToDateAverage: 3.87,
    latestWeek: 3.51,
    asOf: "2026-11-30",
  },
  electricity: {
    residentialCentsPerKwh: 18.19,
    asOf: "2026-09",
  },
  publicChargingPerKwh: 0.45,
  efficiency: {
    gasMpg: 30,
    evMiPerKwh: 3.2,
  },
};

export const data = { energy: ENERGY_2026 };

export default { meta, data };
