/**
 * Deterministic Monte Carlo helpers.
 *
 * The random generator is local to this module so a seeded projection can be
 * reproduced exactly in a test or by a reader who shares the same inputs.
 * Returns are modelled as independent annual normal draws; this is a teaching
 * model, not a market forecast.
 */

export function mulberry32(seed) {
  let state = Math.trunc(Number(seed)) || 0;
  state = state >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal draw using Box–Muller. Never returns ±Infinity. */
export function normalDraw(random) {
  let u = 0;
  let v = 0;
  while (u === 0) u = random();
  while (v === 0) v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function percentile(values, fraction) {
  if (!Array.isArray(values) || values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const clamped = Math.min(1, Math.max(0, Number(fraction) || 0));
  const position = (sorted.length - 1) * clamped;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function clamp(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

/**
 * Run a seeded retirement projection.
 *
 * Each year adds the contribution, applies the sampled return, then spends the
 * withdrawal at the end of the year. The first withdrawal is in year 1 and
 * grows with inflation. A portfolio that reaches zero stays depleted.
 */
export function simulateMonteCarlo({
  startingPortfolio = 750000,
  annualContribution = 0,
  years = 30,
  expectedReturn = 6.5,
  volatility = 15,
  inflation = 2.5,
  annualWithdrawal = 40000,
  trials = 2000,
  seed = 42,
} = {}) {
  const start = Math.max(0, Number(startingPortfolio) || 0);
  const contribution = Math.max(0, Number(annualContribution) || 0);
  const horizon = Math.round(clamp(years, 1, 60));
  const mean = clamp(expectedReturn, -20, 30) / 100;
  const vol = clamp(volatility, 0, 80) / 100;
  const inflationRate = clamp(inflation, 0, 20) / 100;
  const withdrawal = Math.max(0, Number(annualWithdrawal) || 0);
  const runCount = Math.round(clamp(trials, 100, 5000));
  const random = mulberry32(seed);

  const ending = [];
  const yearly = Array.from({ length: horizon + 1 }, () => []);
  let depletedCount = 0;

  for (let trial = 0; trial < runCount; trial += 1) {
    let balance = start;
    let depleted = false;
    yearly[0].push(balance);

    for (let year = 1; year <= horizon; year += 1) {
      const sampled = mean + vol * normalDraw(random);
      const annualReturn = Math.max(-0.99, sampled);
      balance += contribution;
      balance *= 1 + annualReturn;
      balance -= withdrawal * Math.pow(1 + inflationRate, year - 1);
      if (balance <= 0.005) {
        balance = 0;
        depleted = true;
      }
      yearly[year].push(balance);
    }

    if (depleted) depletedCount += 1;
    ending.push(balance);
  }

  // A path that was depleted and later refilled by contributions is still a
  // failed retirement path; success means never depleted.
  const successCount = runCount - depletedCount;
  const successRate = runCount > 0 ? (successCount / runCount) * 100 : 0;
  const p10 = percentile(ending, 0.1);
  const median = percentile(ending, 0.5);
  const p90 = percentile(ending, 0.9);
  const maxEnding = Math.max(0, ...ending);
  const minEnding = Math.min(...ending);

  const binCount = 16;
  const binWidth = maxEnding > 0 ? maxEnding / binCount : 1;
  const histogram = Array.from({ length: binCount }, (_, index) => ({
    from: index * binWidth,
    to: index === binCount - 1 ? maxEnding : (index + 1) * binWidth,
    count: 0,
  }));
  for (const value of ending) {
    const index = Math.min(binCount - 1, Math.floor(value / binWidth));
    histogram[Math.max(0, index)].count += 1;
  }

  const bands = yearly.map((values, year) => ({
    year,
    p10: percentile(values, 0.1),
    p50: percentile(values, 0.5),
    p90: percentile(values, 0.9),
  }));

  return {
    years: horizon,
    trials: runCount,
    seed: Math.trunc(Number(seed)) || 0,
    successRate,
    successCount,
    depletedCount,
    ending,
    p10,
    median,
    p90,
    maxEnding,
    minEnding,
    histogram,
    bands,
    expectedReturn: mean * 100,
    volatility: vol * 100,
    inflation: inflationRate * 100,
    startingPortfolio: start,
    annualContribution: contribution,
    annualWithdrawal: withdrawal,
  };
}
