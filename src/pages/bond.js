import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function positive(value) {
  return Math.max(0, toNumber(value));
}

function priceAtPeriodYield({ face, couponPct, years, frequency, periodYield }) {
  const periods = Math.max(1, Math.round(years * frequency));
  const coupon = (face * (couponPct / 100)) / frequency;
  const y = periodYield;
  if (Math.abs(y) < 1e-12) return coupon * periods + face;
  const discount = Math.pow(1 + y, -periods);
  return (coupon * (1 - discount)) / y + face * discount;
}

function solvePeriodYield({ price, face, couponPct, years, frequency }) {
  let low = -0.99;
  let high = 1;
  const priceAt = (periodYield) =>
    priceAtPeriodYield({ face, couponPct, years, frequency, periodYield });

  if (priceAt(low) < price) return low;
  if (priceAt(high) > price) return high;

  for (let index = 0; index < 200; index += 1) {
    const mid = (low + high) / 2;
    if (priceAt(mid) > price) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export default {
  id: "bond",
  navTitle: "Bond price & YTM",
  title: "Bond Price, Yield & Duration Calculator",
  category: "investing",
  icon: "coins",
  blurb: "Price, yield to maturity and interest-rate sensitivity in one view.",
  lede: "A bond's price moves opposite its yield. Enter the face value, coupon, maturity and the price you would pay to see the yield to maturity, the current yield, and how much the price is likely to move when rates change.",

  fields: [
    {
      key: "face",
      label: "Face value",
      type: "money",
      value: 1000,
      min: 1,
      step: 100,
      hint: "The amount repaid at maturity, usually $1,000 per bond.",
      group: "The bond",
    },
    {
      key: "coupon",
      label: "Annual coupon rate",
      type: "percent",
      value: 4.5,
      min: 0,
      max: 20,
      step: 0.05,
      hint: "The annual interest rate printed on the bond, paid in installments.",
      group: "The bond",
      slider: { min: 0, max: 12, step: 0.05 },
    },
    {
      key: "years",
      label: "Years to maturity",
      type: "number",
      value: 10,
      min: 1,
      max: 50,
      step: 1,
      suffix: "yrs",
      group: "The bond",
      slider: { min: 1, max: 30, step: 1 },
    },
    {
      key: "price",
      label: "Market price",
      type: "money",
      value: 950,
      min: 1,
      step: 1,
      hint: "The clean price you would pay, excluding accrued interest.",
      group: "The bond",
      slider: { min: 500, max: 1500, step: 5 },
    },
    {
      key: "frequency",
      label: "Payments per year",
      type: "select",
      value: 2,
      options: [
        { value: 2, label: "Semiannual (2)" },
        { value: 1, label: "Annual (1)" },
      ],
      group: "The bond",
    },
  ],

  compute(v) {
    const face = Math.max(1, toNumber(v.face) || 1);
    const couponPct = Math.max(0, Math.min(20, toNumber(v.coupon)));
    const years = Math.max(1, Math.min(50, Math.round(toNumber(v.years) || 1)));
    const price = Math.max(1, toNumber(v.price) || 1);
    const frequency = Number(v.frequency) === 1 ? 1 : 2;
    const periods = years * frequency;
    const couponPayment = (face * (couponPct / 100)) / frequency;
    const annualCoupon = couponPayment * frequency;

    const periodYield = solvePeriodYield({ price, face, couponPct, years, frequency });
    const ytm = periodYield * frequency * 100;
    const effectiveYield = (Math.pow(1 + periodYield, frequency) - 1) * 100;
    const currentYield = (annualCoupon / price) * 100;
    const totalCoupons = couponPayment * periods;
    const capitalGain = face - price;

    let pvTotal = 0;
    let weighted = 0;
    for (let period = 1; period <= periods; period += 1) {
      const cashFlow = couponPayment + (period === periods ? face : 0);
      const pv = cashFlow / Math.pow(1 + periodYield, period);
      pvTotal += pv;
      weighted += period * pv;
    }
    const macaulay = pvTotal > 0 ? weighted / pvTotal / frequency : 0;
    const modified = macaulay / (1 + periodYield);

    const shiftedUp = ((ytm + 1) / 100 / frequency);
    const shiftedDown = ((ytm - 1) / 100 / frequency);
    const priceUp = priceAtPeriodYield({
      face,
      couponPct,
      years,
      frequency,
      periodYield: shiftedUp,
    });
    const priceDown = priceAtPeriodYield({
      face,
      couponPct,
      years,
      frequency,
      periodYield: shiftedDown,
    });

    const curveLabels = [];
    const curvePrices = [];
    for (let annual = 0.5; annual <= 10.0001; annual += 0.5) {
      curveLabels.push(`${annual.toFixed(1)}%`);
      curvePrices.push(
        priceAtPeriodYield({
          face,
          couponPct,
          years,
          frequency,
          periodYield: annual / 100 / frequency,
        })
      );
    }

    const cashRows = [];
    let cumulativeCoupons = 0;
    let cumulativePv = 0;
    for (let year = 1; year <= years; year += 1) {
      let yearPv = 0;
      for (let installment = 0; installment < frequency; installment += 1) {
        const period = (year - 1) * frequency + installment + 1;
        const cashFlow = couponPayment + (period === periods ? face : 0);
        yearPv += cashFlow / Math.pow(1 + periodYield, period);
      }
      const couponsThisYear = couponPayment * frequency;
      cumulativeCoupons += couponsThisYear;
      cumulativePv += yearPv;
      cashRows.push([
        `Year ${year}`,
        money(couponsThisYear),
        money(yearPv),
        money(cumulativeCoupons),
      ]);
    }

    const warnings = [];
    if (price > face) {
      warnings.push(
        `The bond trades at a premium: ${money(price)} for ${money(face)} of face value. The yield to maturity is below the ${pct(couponPct, 2)} coupon because the premium is lost at maturity.`
      );
    }
    if (price < face) {
      warnings.push(
        `The bond trades at a discount: ${money(price)} for ${money(face)} of face value. Part of the yield to maturity comes from the ${money(capitalGain)} gain at maturity, not from the coupon.`
      );
    }
    if (ytm < 0) {
      warnings.push(
        "The price implies a negative yield to maturity. That can happen when safety or liquidity is worth more than the coupon, but it means a guaranteed loss if held to maturity."
      );
    }
    if (couponPct === 0) {
      warnings.push(
        "A zero-coupon bond pays no interest along the way. All of the return comes from buying below face value and holding to maturity."
      );
    }

    return {
      hero: {
        label: "Yield to maturity",
        value: pct(ytm, 2),
        note: `At a ${money(price)} price for a ${money(face)} face value bond paying ${pct(couponPct, 2)} ${frequency === 2 ? "semiannually" : "annually"}.`,
      },
      kpis: [
        { label: "Current yield", value: pct(currentYield, 2), note: "Annual coupon ÷ market price" },
        {
          label: "Macaulay duration",
          value: `${macaulay.toFixed(2)} yrs`,
          note: "Weighted average time to cash flows",
        },
        {
          label: "Modified duration",
          value: `${modified.toFixed(2)} yrs`,
          note: "Price sensitivity to a 1-point rate move",
        },
        { label: "Total coupons", value: money(totalCoupons), note: `Over ${years} years` },
      ],
      rows: [
        { label: "Face value", value: money(face) },
        { label: "Coupon rate", value: pct(couponPct, 2) },
        { label: "Market price", value: money(price) },
        { label: "Annual coupon", value: money(annualCoupon) },
        { label: "Payments per year", value: `${frequency}` },
        { label: "Years to maturity", value: `${years}` },
        { label: "Yield to maturity (nominal)", value: pct(ytm, 2), total: true },
        { label: "Effective annual yield", value: pct(effectiveYield, 2) },
        { label: "Current yield", value: pct(currentYield, 2) },
        { label: "Total coupons", value: money(totalCoupons) },
        {
          label: capitalGain >= 0 ? "Capital gain at maturity" : "Capital loss at maturity",
          value: money(Math.abs(capitalGain)),
        },
        { label: "Macaulay duration", value: `${macaulay.toFixed(2)} years` },
        { label: "Modified duration", value: `${modified.toFixed(2)} years` },
        { label: "Price if yield rises 1 point", value: money(priceUp) },
        { label: "Price if yield falls 1 point", value: money(priceDown) },
      ],
      breakdownTitle: "Price and yield",
      warnings,
      charts: [
        {
          type: "line",
          title: "Price vs. yield",
          subtitle: "The price falls as the yield rises. The shape steepens as the coupon gets smaller.",
          labels: curveLabels,
          fmt: "money",
          reference: { value: price, label: "Market price" },
          series: [{ name: "Bond price", values: curvePrices, fill: true }],
        },
      ],
      table: {
        title: "Cash flows at the yield to maturity",
        columns: ["Year", "Coupons", "Present value", "Cumulative coupons"],
        rows: cashRows,
      },
      notes: [
        "The yield to maturity is the single constant rate that makes the present value of every future coupon and the face value equal to the market price. The price is a clean price: accrued interest between coupon dates is not included.",
        "Coupons are discounted at the yield to maturity, which assumes every coupon is reinvested at that same rate until maturity. In practice reinvestment rates change, so a held-to-maturity return can differ.",
        "Macaulay duration is the present-value-weighted average time until the bond's cash flows arrive. Modified duration approximates the percentage price change for a one percentage-point change in yield; the approximation is less accurate for large moves.",
        "The ±1 point prices are calculated by re-pricing the same cash flows at the shifted yield. Convexity means the gain from a yield fall is slightly larger than the loss from an equal rise.",
        "A bond's total return has three parts: coupons, reinvestment of those coupons, and the price change between purchase and sale or maturity. This page shows the cash flows and the pull to face value, not the reinvestment path.",
        "Credit risk, call provisions, liquidity, inflation and taxes are not modeled. A bond that can be called away early may not deliver the quoted yield to maturity.",
        "Semiannual compounding is the US convention for most bonds. Annual compounding is included for comparison and for bonds that pay once a year.",
      ],
      links: [
        {
          label: "Compare a bank CD",
          description: "A CD is a simpler fixed-income promise: a known rate, a known term and FDIC insurance.",
          href: "#/cd",
        },
        {
          label: "Project a portfolio",
          description: "See how a steady return compounds when contributions are added along the way.",
          href: "#/investing",
        },
        {
          label: "Check inflation",
          description: "A nominal bond yield only buys as much as inflation leaves behind.",
          href: "#/inflation",
        },
      ],
    };
  },
};
