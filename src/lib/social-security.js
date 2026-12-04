import { data as SS } from "../data/benefits/social-security-2026.js";

/**
 * Full retirement age for a birth year. The table starts at 1900 and treats
 * 1960 and later as age 67, which is the current statutory schedule.
 */
export function fullRetirementAge(birthYear) {
  const year = Math.min(2100, Math.max(1900, Math.trunc(Number(birthYear) || 1960)));
  const band =
    SS.fullRetirementAge.find(
      (entry) => year >= entry.minBirthYear && year <= entry.maxBirthYear
    ) || SS.fullRetirementAge[SS.fullRetirementAge.length - 1];
  return { years: band.years, months: band.months, monthsTotal: band.years * 12 + band.months };
}

/**
 * Primary insurance amount from average annual earnings. AIME uses covered
 * earnings capped at the wage base, divided by 12. The PIA is rounded down to
 * the next dime, as SSA does, and capped at the published maximum for someone
 * retiring at full retirement age in 2026.
 */
export function primaryInsuranceAmount(averageAnnualEarnings) {
  const annual = Math.max(0, Number(averageAnnualEarnings) || 0);
  const aime = Math.min(annual, SS.wageBase) / 12;
  const [firstRate, secondRate, thirdRate] = SS.piaRates;
  const { first, second } = SS.bendPoints;
  const rawPia =
    firstRate * Math.min(aime, first) +
    secondRate * Math.min(Math.max(aime - first, 0), second - first) +
    thirdRate * Math.max(aime - second, 0);
  const capped = rawPia > SS.maxBenefitAtFra;
  const pia = Math.floor((capped ? SS.maxBenefitAtFra : rawPia) * 10) / 10;
  return { aime, rawPia, pia, capped };
}

/**
 * Claiming factor: 5/9 of 1% per month for the first 36 months before FRA and
 * 5/12 of 1% for additional months; 2/3 of 1% per month after FRA, capped at
 * age 70. Ages are converted to whole months.
 */
export function claimingFactor(claimAge, birthYear) {
  const fra = fullRetirementAge(birthYear);
  const age = Math.min(70, Math.max(62, Number(claimAge) || 67));
  const months = Math.round(age * 12);
  const difference = months - fra.monthsTotal;

  if (difference < 0) {
    const early = -difference;
    const reduction =
      early <= 36
        ? (early * 5) / 9 / 100
        : (36 * 5) / 9 / 100 + ((early - 36) * 5) / 12 / 100;
    return {
      factor: Math.max(0, 1 - reduction),
      monthsEarly: early,
      monthsLate: 0,
      adjustmentPct: -reduction * 100,
    };
  }

  if (difference > 0) {
    const late = Math.min(36, difference);
    const increase = (late * 2) / 3 / 100;
    return {
      factor: 1 + increase,
      monthsEarly: 0,
      monthsLate: late,
      adjustmentPct: increase * 100,
    };
  }

  return { factor: 1, monthsEarly: 0, monthsLate: 0, adjustmentPct: 0 };
}

/** A full benefit profile at a selected claiming age. */
export function benefitProfile({ birthYear, averageAnnualEarnings, claimAge }) {
  const fra = fullRetirementAge(birthYear);
  const pia = primaryInsuranceAmount(averageAnnualEarnings);
  const claim = claimingFactor(claimAge, birthYear);
  const monthly = pia.pia * claim.factor;
  const displayMonthly = Math.floor(monthly);
  return {
    fra,
    ...pia,
    ...claim,
    monthly,
    annual: displayMonthly * 12,
    displayMonthly,
  };
}

/** Cumulative benefits received by an age for a monthly benefit starting at claimAge. */
export function cumulativeBenefit(monthly, claimAge, age) {
  const start = Math.max(62, Number(claimAge) || 62);
  const end = Math.max(start, Number(age) || start);
  return Math.max(0, Number(monthly) || 0) * Math.round((end - start) * 12);
}

/**
 * Age where a later, larger benefit catches up with an earlier, smaller one.
 * Returns null when it does not catch up by age 100.
 */
export function breakEvenAge(earlier, later) {
  const first = {
    monthly: Math.max(0, Number(earlier?.monthly) || 0),
    startAge: Math.max(62, Number(earlier?.startAge) || 62),
  };
  const second = {
    monthly: Math.max(0, Number(later?.monthly) || 0),
    startAge: Math.max(62, Number(later?.startAge) || 62),
  };
  if (second.monthly <= first.monthly) return null;

  for (let month = 0; month <= (100 - second.startAge) * 12; month += 1) {
    const age = second.startAge + month / 12;
    const earlierTotal = cumulativeBenefit(first.monthly, first.startAge, age);
    const laterTotal = cumulativeBenefit(second.monthly, second.startAge, age);
    if (laterTotal >= earlierTotal) return age;
  }
  return null;
}

export function ageLabel(age) {
  if (!Number.isFinite(age)) return "After age 100";
  const years = Math.floor(age);
  const months = Math.round((age - years) * 12);
  if (months === 12) return `${years + 1}`;
  if (months === 0) return `${years}`;
  return `${years} yr ${months} mo`;
}

/** Provisional income for Social Security taxation. */
export function provisionalIncome({ ssBenefit = 0, otherIncome = 0, taxExemptInterest = 0 }) {
  return (
    Math.max(0, Number(otherIncome) || 0) +
    Math.max(0, Number(taxExemptInterest) || 0) +
    0.5 * Math.max(0, Number(ssBenefit) || 0)
  );
}

/**
 * Taxable Social Security under the two-tier provisional-income formula.
 * Married filing jointly uses the higher thresholds; single and head of
 * household use the individual thresholds.
 */
export function taxableSocialSecurity({
  ssBenefit = 0,
  otherIncome = 0,
  taxExemptInterest = 0,
  filingStatus = "single",
}) {
  const benefit = Math.max(0, Number(ssBenefit) || 0);
  const pi = provisionalIncome({ ssBenefit: benefit, otherIncome, taxExemptInterest });
  const thresholds =
    SS.provisionalIncome[filingStatus === "married" ? "married" : "single"];
  let taxable = 0;

  if (pi > thresholds.base1) {
    if (pi <= thresholds.base2) {
      taxable = Math.min(0.5 * (pi - thresholds.base1), 0.5 * benefit);
    } else {
      taxable = Math.min(
        0.85 * benefit,
        0.85 * (pi - thresholds.base2) +
          Math.min(0.5 * (thresholds.base2 - thresholds.base1), 0.5 * benefit)
      );
    }
  }

  return {
    provisionalIncome: pi,
    taxable,
    base1: thresholds.base1,
    base2: thresholds.base2,
  };
}

/** The IRMAA band for a MAGI and filing status. */
export function irmaaBand(magi, filingStatus = "single") {
  const income = Math.max(0, Number(magi) || 0);
  const married = filingStatus === "married";
  const bands = SS.medicare.irmaa;
  const index = bands.findIndex((band, bandIndex) => {
    const limit = married ? band.marriedMax : band.singleMax;
    if (limit === null) return true;
    // The second-to-last band is "under $500,000/$750,000"; the top band
    // starts at exactly that amount.
    return bandIndex === bands.length - 2 ? income < limit : income <= limit;
  });
  const safeIndex = index === -1 ? bands.length - 1 : index;
  const band = bands[safeIndex];
  return {
    ...band,
    index: safeIndex,
    annualPartB: band.partB * 12,
    annualPartD: band.partD * 12,
    annualTotal: (band.partB + band.partD) * 12,
    annualSurcharge:
      (Math.max(0, band.partB - SS.medicare.standardPartB) + band.partD) * 12,
  };
}

export { SS as SOCIAL_SECURITY_DATA };
