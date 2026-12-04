/**
 * Metro cost indices for planning comparisons, US average = 100.
 *
 * These are rounded planning figures, not official BLS or ACCRA data. Housing
 * is indexed separately because it varies more than the rest of a budget.
 * `state` lets the tax model work out take-home pay for a city; `region`
 * powers the affordability filter.
 *
 * Refresh procedure:
 * 1. Pull the latest BLS CPI metro index (all items and shelter), HUD Fair
 *    Market Rents, and Census ACS median gross rent for each metro.
 * 2. Rebase the basket so the US average is 100. Keep housing on its own
 *    index and update both the overall and housing values.
 * 3. Create cities-2027.js; keep this file immutable. Update the import in
 *    src/lib/city-costs.js and run `bun test tests/ && bun run build`.
 * Until a metro has a documented source, leave the curated value and keep the
 * caveat in the page notes.
 */
export const meta = {
  id: "metro-cost-indices-2026",
  label: "Metro cost indices",
  year: 2026,
  basis: "2025–26 planning indices, US average = 100",
  unit: "index",
  source: "BLS CPI metro indices, HUD Fair Market Rents, Census ACS; curated",
  sourceUrl: "https://www.bls.gov/cpi/regional-resources.htm",
  reportUrl: "https://www.huduser.gov/portal/datasets/fmr.html",
  extractUrl: "https://www.census.gov/programs-surveys/acs/data.html",
  released: "2026-01-01",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2027-01",
  method:
    "Rounded planning indices compiled from metro price, rent and income data. Not official BLS or ACCRA data; housing is indexed separately.",
};

export const CITIES = [
  { id: "us-average", name: "US average", state: "", region: "all", overall: 100, housing: 100, aliases: ["united states", "national", "average"] },
  { id: "new-york", name: "New York, NY", state: "NY", region: "northeast", overall: 136, housing: 180, aliases: ["nyc", "new york city", "manhattan", "brooklyn"] },
  { id: "san-francisco", name: "San Francisco, CA", state: "CA", region: "west", overall: 179, housing: 265, aliases: ["sf", "bay area"] },
  { id: "los-angeles", name: "Los Angeles, CA", state: "CA", region: "west", overall: 149, housing: 205, aliases: ["la"] },
  { id: "san-diego", name: "San Diego, CA", state: "CA", region: "west", overall: 145, housing: 198 },
  { id: "seattle", name: "Seattle, WA", state: "WA", region: "west", overall: 148, housing: 195 },
  { id: "boston", name: "Boston, MA", state: "MA", region: "northeast", overall: 150, housing: 205 },
  { id: "washington-dc", name: "Washington, DC", state: "DC", region: "northeast", overall: 148, housing: 195, aliases: ["dc", "washington"] },
  { id: "chicago", name: "Chicago, IL", state: "IL", region: "midwest", overall: 121, housing: 130, aliases: ["chi"] },
  { id: "denver", name: "Denver, CO", state: "CO", region: "west", overall: 124, housing: 148 },
  { id: "austin", name: "Austin, TX", state: "TX", region: "south", overall: 120, housing: 150 },
  { id: "miami", name: "Miami, FL", state: "FL", region: "south", overall: 124, housing: 158 },
  { id: "atlanta", name: "Atlanta, GA", state: "GA", region: "south", overall: 110, housing: 120, aliases: ["atl"] },
  { id: "dallas", name: "Dallas, TX", state: "TX", region: "south", overall: 105, housing: 108 },
  { id: "houston", name: "Houston, TX", state: "TX", region: "south", overall: 101, housing: 100 },
  { id: "phoenix", name: "Phoenix, AZ", state: "AZ", region: "west", overall: 105, housing: 115 },
  { id: "portland", name: "Portland, OR", state: "OR", region: "west", overall: 122, housing: 145, aliases: ["pdx"] },
  { id: "philadelphia", name: "Philadelphia, PA", state: "PA", region: "northeast", overall: 115, housing: 125, aliases: ["philly"] },
  { id: "minneapolis", name: "Minneapolis, MN", state: "MN", region: "midwest", overall: 110, housing: 122, aliases: ["twin cities"] },
  { id: "nashville", name: "Nashville, TN", state: "TN", region: "south", overall: 108, housing: 122 },
  { id: "charlotte", name: "Charlotte, NC", state: "NC", region: "south", overall: 102, housing: 108 },
  { id: "columbus", name: "Columbus, OH", state: "OH", region: "midwest", overall: 96, housing: 96 },
  { id: "kansas-city", name: "Kansas City, MO", state: "MO", region: "midwest", overall: 94, housing: 92, aliases: ["kc"] },
  { id: "st-louis", name: "St. Louis, MO", state: "MO", region: "midwest", overall: 92, housing: 86 },
  { id: "detroit", name: "Detroit, MI", state: "MI", region: "midwest", overall: 93, housing: 88 },
  { id: "pittsburgh", name: "Pittsburgh, PA", state: "PA", region: "northeast", overall: 95, housing: 90 },
  { id: "salt-lake-city", name: "Salt Lake City, UT", state: "UT", region: "west", overall: 104, housing: 120, aliases: ["slc"] },
  { id: "raleigh", name: "Raleigh, NC", state: "NC", region: "south", overall: 101, housing: 110 },
  { id: "baltimore", name: "Baltimore, MD", state: "MD", region: "northeast", overall: 118, housing: 130 },
  { id: "richmond", name: "Richmond, VA", state: "VA", region: "south", overall: 103, housing: 112 },
  { id: "virginia-beach", name: "Virginia Beach, VA", state: "VA", region: "south", overall: 102, housing: 110, aliases: ["vb"] },
  { id: "jacksonville", name: "Jacksonville, FL", state: "FL", region: "south", overall: 100, housing: 105, aliases: ["jax"] },
  { id: "orlando", name: "Orlando, FL", state: "FL", region: "south", overall: 106, housing: 118 },
  { id: "tampa", name: "Tampa, FL", state: "FL", region: "south", overall: 104, housing: 115 },
  { id: "new-orleans", name: "New Orleans, LA", state: "LA", region: "south", overall: 101, housing: 105, aliases: ["nola"] },
  { id: "memphis", name: "Memphis, TN", state: "TN", region: "south", overall: 92, housing: 85 },
  { id: "louisville", name: "Louisville, KY", state: "KY", region: "south", overall: 95, housing: 92 },
  { id: "indianapolis", name: "Indianapolis, IN", state: "IN", region: "midwest", overall: 95, housing: 90, aliases: ["indy"] },
  { id: "cincinnati", name: "Cincinnati, OH", state: "OH", region: "midwest", overall: 96, housing: 92 },
  { id: "cleveland", name: "Cleveland, OH", state: "OH", region: "midwest", overall: 92, housing: 82 },
  { id: "milwaukee", name: "Milwaukee, WI", state: "WI", region: "midwest", overall: 99, housing: 98 },
  { id: "omaha", name: "Omaha, NE", state: "NE", region: "midwest", overall: 94, housing: 88 },
  { id: "oklahoma-city", name: "Oklahoma City, OK", state: "OK", region: "south", overall: 92, housing: 85, aliases: ["okc"] },
  { id: "albuquerque", name: "Albuquerque, NM", state: "NM", region: "west", overall: 96, housing: 96, aliases: ["abq"] },
  { id: "tucson", name: "Tucson, AZ", state: "AZ", region: "west", overall: 97, housing: 102 },
  { id: "las-vegas", name: "Las Vegas, NV", state: "NV", region: "west", overall: 104, housing: 120, aliases: ["vegas"] },
  { id: "sacramento", name: "Sacramento, CA", state: "CA", region: "west", overall: 125, housing: 155, aliases: ["sac"] },
  { id: "san-jose", name: "San Jose, CA", state: "CA", region: "west", overall: 190, housing: 300, aliases: ["silicon valley"] },
  { id: "oakland", name: "Oakland, CA", state: "CA", region: "west", overall: 170, housing: 240 },
  { id: "fresno", name: "Fresno, CA", state: "CA", region: "west", overall: 110, housing: 120 },
  { id: "honolulu", name: "Honolulu, HI", state: "HI", region: "west", overall: 190, housing: 260 },
  { id: "anchorage", name: "Anchorage, AK", state: "AK", region: "west", overall: 120, housing: 130 },
  { id: "boise", name: "Boise, ID", state: "ID", region: "west", overall: 105, housing: 125 },
  { id: "buffalo", name: "Buffalo, NY", state: "NY", region: "northeast", overall: 92, housing: 80 },
  { id: "hartford", name: "Hartford, CT", state: "CT", region: "northeast", overall: 110, housing: 115 },
  { id: "providence", name: "Providence, RI", state: "RI", region: "northeast", overall: 112, housing: 120 },
  { id: "newark", name: "Newark, NJ", state: "NJ", region: "northeast", overall: 130, housing: 160 },
  { id: "charleston", name: "Charleston, SC", state: "SC", region: "south", overall: 108, housing: 125 },
  { id: "birmingham", name: "Birmingham, AL", state: "AL", region: "south", overall: 91, housing: 82 },
  { id: "des-moines", name: "Des Moines, IA", state: "IA", region: "midwest", overall: 92, housing: 86 },
  { id: "madison", name: "Madison, WI", state: "WI", region: "midwest", overall: 104, housing: 112 },
  { id: "colorado-springs", name: "Colorado Springs, CO", state: "CO", region: "west", overall: 100, housing: 115, aliases: ["the springs"] },
  { id: "el-paso", name: "El Paso, TX", state: "TX", region: "south", overall: 90, housing: 82 },
  { id: "san-antonio", name: "San Antonio, TX", state: "TX", region: "south", overall: 96, housing: 95 },
  { id: "grand-rapids", name: "Grand Rapids, MI", state: "MI", region: "midwest", overall: 95, housing: 95 },
  { id: "portland-me", name: "Portland, ME", state: "ME", region: "northeast", overall: 110, housing: 125 },
  { id: "manchester", name: "Manchester, NH", state: "NH", region: "northeast", overall: 108, housing: 120 },
  { id: "burlington", name: "Burlington, VT", state: "VT", region: "northeast", overall: 110, housing: 130 },
];

export const REGIONS = [
  { id: "all", name: "Any region" },
  { id: "northeast", name: "Northeast" },
  { id: "south", name: "South" },
  { id: "midwest", name: "Midwest" },
  { id: "west", name: "West" },
];

export const CATEGORIES = [
  { key: "housing", label: "Housing", base: 1600 },
  { key: "groceries", label: "Groceries", base: 500 },
  { key: "transportation", label: "Transportation", base: 450 },
  { key: "utilities", label: "Utilities", base: 220 },
  { key: "healthcare", label: "Healthcare", base: 250 },
  { key: "other", label: "Other", base: 350 },
];

export const data = { cities: CITIES, regions: REGIONS, categories: CATEGORIES };

export default { meta, data };
