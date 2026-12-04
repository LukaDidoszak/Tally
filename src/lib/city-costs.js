import { CITIES, REGIONS, CATEGORIES } from "../data/cost/cities-2026.js";

export { CITIES, REGIONS, CATEGORIES };

/**
 * Approximate 2025–26 metro cost indices, with the US average set to 100.
 * These are rounded planning figures compiled for the calculator, not official
 * BLS or ACCRA data. Housing is indexed separately from other spending.
 *
 * `state` lets the tax model work out take-home pay for a city. `region` powers
 * the "where can I afford to live" filter. `aliases` makes the city picker
 * forgiving about common short names (NYC, SF, DC, Philly and so on).
 */




/**
 * A household of four does not need 2.2 times a studio apartment. These
 * category-specific factors are rougher than a real family budget, but they
 * keep housing from ballooning while food and healthcare grow faster.
 */
const SIZE_MULTIPLIERS = {
  1: { housing: 1, groceries: 1, transportation: 1, utilities: 1, healthcare: 1, other: 1 },
  2: { housing: 1.25, groceries: 1.65, transportation: 1.4, utilities: 1.3, healthcare: 1.6, other: 1.45 },
  3: { housing: 1.45, groceries: 2.2, transportation: 1.7, utilities: 1.45, healthcare: 1.8, other: 1.75 },
  4: { housing: 1.6, groceries: 2.65, transportation: 1.9, utilities: 1.55, healthcare: 2, other: 2 },
  5: { housing: 1.75, groceries: 3, transportation: 2.1, utilities: 1.65, healthcare: 2.2, other: 2.2 },
};

export function findCity(id) {
  return CITIES.find((city) => city.id === id) || CITIES[0];
}

export function multiplierFor(size, category) {
  const factors = SIZE_MULTIPLIERS[size] || SIZE_MULTIPLIERS[1];
  return factors[category] ?? 1;
}

/**
 * Monthly costs for a city and household size. `options.childcare` is added
 * on top as a user-supplied monthly amount; the caller scales it for the
 * destination city when appropriate.
 */
export function monthlyBreakdown(city, size, options = {}) {
  const childcare = Math.max(0, Number(options.childcare) || 0);
  const result = {};
  let total = 0;

  CATEGORIES.forEach((category) => {
    const value =
      (category.base *
        (category.key === "housing" ? city.housing : city.overall) *
        multiplierFor(size, category.key)) /
      100;
    result[category.key] = value;
    total += value;
  });

  result.childcare = childcare;
  total += childcare;
  return { ...result, total };
}

/** Scale a set of actual monthly amounts from one city's indices to another. */
export function scaleBudget(amounts, fromCity, toCity) {
  const result = {};
  CATEGORIES.forEach((category) => {
    const fromIndex = category.key === "housing" ? fromCity.housing : fromCity.overall;
    const toIndex = category.key === "housing" ? toCity.housing : toCity.overall;
    result[category.key] = Math.max(0, Number(amounts[category.key]) || 0) * (toIndex / (fromIndex || 100));
  });
  result.childcare =
    Math.max(0, Number(amounts.childcare) || 0) * (toCity.overall / (fromCity.overall || 100));
  result.total = CATEGORIES.reduce((sum, category) => sum + result[category.key], 0) + result.childcare;
  return result;
}

export function budgetTotal(amounts) {
  return (
    CATEGORIES.reduce((sum, category) => sum + Math.max(0, Number(amounts[category.key]) || 0), 0) +
    Math.max(0, Number(amounts.childcare) || 0)
  );
}
