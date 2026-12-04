export const PERCENTILE_KEYS = [10, 25, 50, 75, 90, 95, 99];

/** Find the SCF age band containing an integer age. */
export function ageBandFor(age, source) {
  const value = Number(age);
  if (!Number.isFinite(value)) return null;
  const bands = source?.data?.ageBands || source?.ageBands || [];
  return bands.find((band) => value >= band.minAge && value <= band.maxAge) || null;
}

/**
 * Estimate a percentile by linear interpolation between the published
 * anchors. Values below p10 and at/above p99 are reported as capped ranges
 * rather than extrapolated.
 */
export function percentileFor(value, band) {
  const amount = Number(value);
  if (!band?.percentiles || !Number.isFinite(amount)) {
    return { percentile: 50, capped: null, label: "50th percentile", anchor: null };
  }

  const anchors = PERCENTILE_KEYS.map((percentile) => ({
    percentile,
    value: band.percentiles[`p${percentile}`],
  })).filter((anchor) => Number.isFinite(anchor.value));

  if (anchors.length === 0) {
    return { percentile: 50, capped: null, label: "50th percentile", anchor: null };
  }

  if (amount < anchors[0].value) {
    return {
      percentile: anchors[0].percentile,
      capped: "below",
      label: `${ordinal(anchors[0].percentile)} percentile or below`,
      anchor: anchors[0],
    };
  }

  if (amount >= anchors[anchors.length - 1].value) {
    const top = anchors[anchors.length - 1];
    return {
      percentile: top.percentile,
      capped: "above",
      label: `${ordinal(top.percentile)} percentile or above`,
      anchor: top,
    };
  }

  for (let index = 0; index < anchors.length - 1; index += 1) {
    const lower = anchors[index];
    const upper = anchors[index + 1];
    if (amount <= upper.value) {
      const span = upper.value - lower.value;
      const percentile =
        span === 0
          ? lower.percentile
          : lower.percentile +
            ((amount - lower.value) / span) * (upper.percentile - lower.percentile);
      return {
        percentile,
        capped: null,
        label: `${ordinal(percentile)} percentile`,
        anchor: null,
      };
    }
  }

  return { percentile: 50, capped: null, label: "50th percentile", anchor: null };
}

/** The share of families above this position, rounded for display. */
export function topPercent(rank) {
  if (!rank) return 50;
  if (rank.capped === "above") return 1;
  if (rank.capped === "below") return 90;
  return Math.max(1, Math.min(99, 100 - Math.round(rank.percentile)));
}

export function ordinal(value) {
  const number = Math.round(Number(value));
  const mod100 = number % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${number}th`;
  switch (number % 10) {
    case 1:
      return `${number}st`;
    case 2:
      return `${number}nd`;
    case 3:
      return `${number}rd`;
    default:
      return `${number}th`;
  }
}
