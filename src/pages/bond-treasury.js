import { money, pct } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function positive(value, fallback = 0) {
  const number = toNumber(value);
  return number > 0 ? number : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, toNumber(value)));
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
  let low = -0.9;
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
  id: "bond-treasury",
  navTitle: "Treasuries & TIPS",
  title: "Treasury Bills, Notes and TIPS Calculator",
  category: "investing",
  icon: "bank",
  blurb: "T-bill yields, note yields and the real return on TIPS.",
  lede: "Treasuries are quoted in several different yields, and the differences are not cosmetic. This page converts a T-bill discount into an investment yield, solves a Treasury note's yield to maturity from its price, and turns a TIPS real yield into the nominal return and inflation break-even it implies.",

  sources: [
    {
      label: "TreasuryDirect: Treasury bills",
      url: "https://www.treasurydirect.gov/marketable-securities/treasury-bills/",
    },
    {
      label: "TreasuryDirect: TIPS",
      url: "https://www.treasurydirect.gov/marketable-securities/tips/",
    },
    {
      label: "IRS Publication 550: interest income",
      url: "https://www.irs.gov/publications/p550",
    },
  ],

  fields: [
    {
      key: "mode",
      label: "Treasury type",
      type: "select",
      value: "bill",
      cast: "string",
      options: [
        { value: "bill", label: "Treasury bill (short term, no coupon)" },
        { value: "note", label: "Treasury note or bond (coupon)" },
        { value: "tips", label: "TIPS (inflation-protected)" },
      ],
      group: "The security",
    },
    {
      key: "face",
      label: "Face value",
      type: "money",
      value: 10000,
      min: 100,
      step: 100,
      hint: "The amount repaid at maturity. Bills are commonly bought in $1,000 increments.",
      group: "The security",
    },
    {
      key: "price",
      label: "Purchase price",
      type: "money",
      value: 9800,
      min: 1,
      step: 10,
      hint: "For a bill, the discounted price you pay. For a note, the clean price.",
      group: "The security",
      showWhen: (state) => state.mode !== "tips",
    },
    {
      key: "days",
      label: "Days to maturity",
      type: "number",
      value: 182,
      min: 1,
      max: 365,
      step: 1,
      suffix: "days",
      hint: "Bills mature in 4, 8, 13, 17, 26 or 52 weeks. Use 182 for a 26-week bill.",
      group: "The security",
      showWhen: (state) => state.mode === "bill",
    },
    {
      key: "coupon",
      label: "Coupon rate",
      type: "percent",
      value: 4.25,
      min: 0,
      max: 15,
      step: 0.05,
      hint: "The fixed annual rate printed on the note or TIPS.",
      group: "The security",
      showWhen: (state) => state.mode !== "bill",
    },
    {
      key: "years",
      label: "Years to maturity",
      type: "number",
      value: 10,
      min: 1,
      max: 30,
      step: 1,
      suffix: "yrs",
      group: "The security",
      showWhen: (state) => state.mode !== "bill",
    },
    {
      key: "frequency",
      label: "Coupon payments per year",
      type: "select",
      value: 2,
      options: [
        { value: 2, label: "Semiannual (2)" },
        { value: 1, label: "Annual (1)" },
      ],
      group: "The security",
      showWhen: (state) => state.mode === "note",
    },
    {
      key: "realYield",
      label: "TIPS real yield",
      type: "percent",
      value: 2.1,
      min: -5,
      max: 15,
      step: 0.05,
      hint: "The yield above inflation. It is the number quoted for TIPS.",
      group: "Inflation assumptions",
      showWhen: (state) => state.mode === "tips",
    },
    {
      key: "inflation",
      label: "Expected inflation",
      type: "percent",
      value: 2.5,
      min: -5,
      max: 20,
      step: 0.1,
      hint: "The average annual increase in the CPI over the term.",
      group: "Inflation assumptions",
      showWhen: (state) => state.mode === "tips",
    },
    {
      key: "taxRate",
      label: "Marginal federal tax rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 1,
      hint: "Treasury interest is taxable federally but exempt from state and local income tax.",
      group: "After-tax view",
    },
  ],

  compute(v) {
    const mode = ["bill", "note", "tips"].includes(v.mode) ? v.mode : "bill";
    const face = positive(v.face, 1000);
    const price = positive(v.price, face);
    const taxRate = clamp(v.taxRate, 0, 60) / 100;

    if (mode === "bill") {
      const days = Math.round(clamp(v.days, 1, 365));
      const discount = face - price;
      const discountYield = (discount / face) * (360 / days) * 100;
      const investmentYield = (discount / price) * (365 / days) * 100;
      const effectiveRaw = (Math.pow(face / price, 365 / days) - 1) * 100;
      const effectiveCapped = !Number.isFinite(effectiveRaw);
      const effectiveYield = effectiveCapped ? 999999 : effectiveRaw;
      const afterTaxYield = investmentYield * (1 - taxRate);
      const annualizedDiscount = discount * (365 / days);
      const taxableInterest = Math.max(0, discount);

      const warnings = [];
      if (price > face) {
        warnings.push(
          `The purchase price is above face value, so every yield on this page is negative. A bill bought at a premium locks in a loss if held to maturity.`
        );
      }
      if (discount > 0 && days < 30) {
        warnings.push(
          "Very short bills can look dramatic when annualized. A 4-week bill's yield is a snapshot, not a forecast for the year."
        );
      }
      if (taxRate > 0) {
        warnings.push(
          "Treasury interest is exempt from state and local income tax but not federal tax. The after-tax yield here applies only the federal rate you entered."
        );
      }
      if (effectiveCapped) {
        warnings.push(
          "At this price and term the effective annual yield compounds beyond the range a calculator can show. The figure is capped; the investment yield is the more useful comparison."
        );
      }

      return {
        hero: {
          label: "Investment yield (bond equivalent)",
          value: pct(investmentYield, 3),
          note: `A ${money(face)} bill bought for ${money(price)} with ${days} days to maturity. The quoted bank discount yield is ${pct(
            discountYield,
            3
          )}.`,
        },
        kpis: [
          {
            label: "Bank discount yield",
            value: pct(discountYield, 3),
            note: "The convention dealers quote, based on face value and a 360-day year",
          },
          {
            label: "Investment yield",
            value: pct(investmentYield, 3),
            note: "Based on the price you actually pay and a 365-day year",
          },
          {
            label: "Effective annual yield",
            value: pct(effectiveYield, 3),
            note: "Compounds the holding-period return over a full year",
          },
          {
            label: "After-tax yield",
            value: pct(afterTaxYield, 3),
            note: `At a ${pct(taxRate * 100, 0)} federal rate`,
          },
        ],
        rows: [
          { label: "Face value", value: money(face) },
          { label: "Purchase price", value: money(price) },
          { label: "Discount at purchase", value: money(discount) },
          { label: "Days to maturity", value: `${days}` },
          { label: "Bank discount yield", value: pct(discountYield, 3) },
          { label: "Investment yield", value: pct(investmentYield, 3), total: true },
          { label: "Effective annual yield", value: pct(effectiveYield, 3) },
          { label: "Annualized discount dollars", value: money(annualizedDiscount) },
          { label: "Taxable interest at maturity", value: money(taxableInterest) },
          { label: "After-tax investment yield", value: pct(afterTaxYield, 3) },
          {
            label: "After-tax dollars at maturity",
            value: money(face - taxableInterest * taxRate),
          },
        ],
        breakdownTitle: "The three bill yields",
        warnings,
        charts: [
          {
            type: "bar",
            title: "Same bill, different yield conventions",
            subtitle: "The discount yield understates the return because it divides by face value and uses 360 days.",
            labels: ["Discount yield", "Investment yield", "Effective annual", "After-tax"],
            fmt: "percent",
            series: [
              {
                name: "Yield",
                values: [discountYield, investmentYield, effectiveYield, afterTaxYield],
              },
            ],
          },
        ],
        table: {
          title: "Bill cash flows",
          columns: ["Milestone", "Cash flow", "Cumulative"],
          rows: [
            ["Buy the bill", `−${money(price)}`, `−${money(price)}`],
            ["Hold to maturity", money(face), money(face - price)],
          ],
        },
        notes: [
          "Treasury bills are sold at a discount and pay no coupon. The bank discount yield divides the discount by face value and annualizes with a 360-day year; the investment yield divides by the price you paid and uses 365 days. The investment yield is the better comparison with a savings account or CD.",
          "The effective annual yield compounds the holding-period return to a full year. For a bill shorter than a year it assumes the same rate can be repeated, which may not happen.",
          "Treasury interest is subject to federal income tax but exempt from state and local income tax. The after-tax yield applies the federal marginal rate you entered and ignores the state-tax benefit, which makes it conservative for high-tax states.",
          "Bills are backed by the full faith and credit of the US government. They have no credit risk, but they do have interest-rate risk if sold before maturity and reinvestment risk at maturity.",
          "The page assumes the bill is held to maturity. A secondary-market sale can produce a gain or loss that differs from the yields shown.",
        ],
        links: [
          {
            label: "Build a portfolio",
            description: "See how a short Treasury fits alongside longer bonds and stocks.",
            href: "#/investing",
          },
          {
            label: "Price a corporate bond",
            description: "Add credit risk, call features and duration to the picture.",
            href: "#/bond",
          },
          {
            label: "Compare a bank CD",
            description: "A CD is FDIC-insured and may pay a different rate for the same term.",
            href: "#/cd",
          },
          {
            label: "Check inflation",
            description: "A nominal Treasury yield only buys as much as inflation leaves behind.",
            href: "#/inflation",
          },
        ],
      };
    }

    if (mode === "note") {
      const couponPct = clamp(v.coupon, 0, 15);
      const years = Math.round(clamp(v.years, 1, 30));
      const frequency = Number(v.frequency) === 1 ? 1 : 2;
      const periods = years * frequency;
      const couponPayment = (face * (couponPct / 100)) / frequency;
      const annualCoupon = couponPayment * frequency;
      const periodYield = solvePeriodYield({
        price,
        face,
        couponPct,
        years,
        frequency,
      });
      const ytm = periodYield * frequency * 100;
      const effectiveYield = (Math.pow(1 + periodYield, frequency) - 1) * 100;
      const currentYield = (annualCoupon / price) * 100;
      const afterTaxYield = ytm * (1 - taxRate);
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
      const priceUp = priceAtPeriodYield({
        face,
        couponPct,
        years,
        frequency,
        periodYield: periodYield + 0.01 / frequency,
      });
      const priceDown = priceAtPeriodYield({
        face,
        couponPct,
        years,
        frequency,
        periodYield: Math.max(-0.8, periodYield - 0.01 / frequency),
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

      const warnings = [];
      if (price > face) {
        warnings.push(
          `The note trades at a premium: ${money(price)} for ${money(face)} of face value. The yield to maturity is below the ${pct(
            couponPct,
            2
          )} coupon because the premium is lost at maturity.`
        );
      }
      if (price < face) {
        warnings.push(
          `The note trades at a discount: ${money(price)} for ${money(face)} of face value. Part of the yield comes from the ${money(
            capitalGain
          )} gain at maturity.`
        );
      }
      if (ytm < 0) {
        warnings.push("The price implies a negative yield to maturity. Held to maturity, that is a guaranteed loss.");
      }

      return {
        hero: {
          label: "Yield to maturity",
          value: pct(ytm, 3),
          note: `A ${money(face)} ${pct(couponPct, 2)} note maturing in ${years} years, priced at ${money(
            price
          )}.`,
        },
        kpis: [
          {
            label: "Current yield",
            value: pct(currentYield, 3),
            note: "Annual coupon divided by the price",
          },
          {
            label: "Effective annual yield",
            value: pct(effectiveYield, 3),
            note: frequency === 2 ? "Semiannual compounding" : "Annual compounding",
          },
          {
            label: "Macaulay duration",
            value: `${macaulay.toFixed(2)} yrs`,
            note: "Present-value-weighted time to cash flows",
          },
          {
            label: "After-tax yield",
            value: pct(afterTaxYield, 3),
            note: `At a ${pct(taxRate * 100, 0)} federal rate`,
          },
        ],
        rows: [
          { label: "Face value", value: money(face) },
          { label: "Coupon rate", value: pct(couponPct, 2) },
          { label: "Annual coupon", value: money(annualCoupon) },
          { label: "Purchase price", value: money(price) },
          { label: "Years to maturity", value: `${years}` },
          { label: "Payments per year", value: `${frequency}` },
          { label: "Current yield", value: pct(currentYield, 3) },
          { label: "Yield to maturity", value: pct(ytm, 3), total: true },
          { label: "Effective annual yield", value: pct(effectiveYield, 3) },
          { label: "After-tax yield to maturity", value: pct(afterTaxYield, 3) },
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
        breakdownTitle: "Price, yield and duration",
        warnings,
        charts: [
          {
            type: "line",
            title: "Price vs. yield",
            subtitle: "The note's price falls as the yield rises; the pull to face value steepens the curve near maturity.",
            labels: curveLabels,
            fmt: "money",
            reference: { value: price, label: "Your price" },
            series: [{ name: "Note price", values: curvePrices, fill: true }],
          },
        ],
        table: {
          title: "Cash flows at the yield to maturity",
          columns: ["Year", "Coupons", "Present value", "Cumulative coupons"],
          rows: Array.from({ length: years }, (_, index) => {
            const year = index + 1;
            let yearPv = 0;
            for (let installment = 0; installment < frequency; installment += 1) {
              const period = (year - 1) * frequency + installment + 1;
              const cashFlow = couponPayment + (period === periods ? face : 0);
              yearPv += cashFlow / Math.pow(1 + periodYield, period);
            }
            return [
              `Year ${year}`,
              money(couponPayment * frequency),
              money(yearPv),
              money(couponPayment * frequency * year),
            ];
          }),
        },
        notes: [
          "The yield to maturity is the single constant rate that makes the present value of every coupon and the face value equal the market price. It assumes each coupon is reinvested at that same rate, which is not guaranteed.",
          "The current yield only compares the annual coupon with the price. It ignores the gain or loss from buying at a discount or premium, so it is not a total return.",
          "Treasury notes and bonds pay semiannual coupons by convention. Annual compounding is offered for comparison and for non-US conventions.",
          "Treasury interest is taxable federally and exempt from state and local income tax. The after-tax yield applies the federal marginal rate you entered; it does not model the state-tax exemption.",
          "Macaulay duration is the present-value-weighted average time until cash flows arrive. Modified duration approximates the percentage price change for a one-point yield move; convexity makes large moves slightly asymmetric.",
          "Treasury notes carry no credit risk, but they do carry interest-rate risk if sold before maturity and reinvestment risk on the coupons.",
        ],
        links: [
          {
            label: "Build a portfolio",
            description: "See how a Treasury note fits alongside other assets.",
            href: "#/investing",
          },
          {
            label: "Full bond analytics",
            description: "Add a callable corporate bond and compare credit spreads.",
            href: "#/bond",
          },
          {
            label: "Compare a CD",
            description: "A bank CD may pay more or less for the same maturity, with FDIC insurance.",
            href: "#/cd",
          },
          {
            label: "Inflation calculator",
            description: "See what a nominal Treasury yield is worth after inflation.",
            href: "#/inflation",
          },
        ],
      };
    }

    const couponPct = clamp(v.coupon, 0, 15);
    const years = Math.round(clamp(v.years, 1, 30));
    const realYield = clamp(v.realYield, -5, 15);
    const inflation = clamp(v.inflation, -5, 20);
    const real = realYield / 100;
    const infl = inflation / 100;
    const nominalYield = ((1 + real) * (1 + infl) - 1) * 100;
    const afterTaxReal = realYield * (1 - taxRate);
    const adjustedPrincipal = face * Math.pow(1 + infl, years);
    const firstYearCoupon = face * (couponPct / 100);
    const finalYearCoupon = face * Math.pow(1 + infl, Math.max(0, years - 1)) * (couponPct / 100);
    let totalCoupons = 0;
    for (let year = 0; year < years; year += 1) {
      totalCoupons += face * Math.pow(1 + infl, year) * (couponPct / 100);
    }

    const warnings = [];
    if (inflation < 0) {
      warnings.push(
        "Negative inflation reduces the TIPS principal. At maturity the investor still receives at least the original face value, so deflation protects the principal but not the coupon."
      );
    }
    if (realYield < 0) {
      warnings.push(
        "A negative real yield means the TIPS is guaranteed to lose purchasing power if held to maturity, before taxes. Investors sometimes accept that for safety or liquidity."
      );
    }
    warnings.push(
      "TIPS are taxed on the annual inflation adjustment even though it is not paid out until maturity. That phantom income can make TIPS a poor fit for a taxable account."
    );

    return {
      hero: {
        label: "Nominal-equivalent yield",
        value: pct(nominalYield, 3),
        note: `A ${pct(realYield, 2)} real yield plus ${pct(
          inflation,
          2
        )} expected inflation. The quoted TIPS yield is the real yield.`,
      },
      kpis: [
        {
          label: "Real yield",
          value: pct(realYield, 3),
          note: "The return above inflation, quoted by the market",
        },
        {
          label: "Inflation break-even",
          value: pct(inflation, 2),
          note: "Inflation needed for TIPS to match the nominal equivalent",
        },
        {
          label: "Adjusted principal at maturity",
          value: money(adjustedPrincipal),
          note: `${money(face)} face value grown with inflation`,
        },
        {
          label: "After-tax real yield",
          value: pct(afterTaxReal, 3),
          note: "Approximate; ignores tax on phantom inflation income",
        },
      ],
      rows: [
        { label: "Face value", value: money(face) },
        { label: "Coupon rate", value: pct(couponPct, 2) },
        { label: "Years to maturity", value: `${years}` },
        { label: "Real yield", value: pct(realYield, 3) },
        { label: "Expected inflation", value: pct(inflation, 2) },
        { label: "Nominal-equivalent yield", value: pct(nominalYield, 3), total: true },
        { label: "Adjusted principal at maturity", value: money(adjustedPrincipal) },
        { label: "First-year coupon", value: money(firstYearCoupon) },
        { label: "Final-year coupon", value: money(finalYearCoupon) },
        { label: "Total nominal coupons", value: money(totalCoupons) },
        { label: "After-tax real yield", value: pct(afterTaxReal, 3) },
        {
          label: "Cumulative inflation over the term",
          value: pct((Math.pow(1 + infl, years) - 1) * 100, 1),
        },
      ],
      breakdownTitle: "Real, nominal and inflation",
      warnings,
      charts: [
        {
          type: "bar",
          title: "The yield stack",
          subtitle: "The nominal-equivalent yield combines the real yield and expected inflation; the after-tax real yield is what the investor keeps before phantom-income tax.",
          labels: ["Real yield", "Expected inflation", "Nominal equivalent", "After-tax real"],
          fmt: "percent",
          series: [
            {
              name: "Yield",
              values: [realYield, inflation, nominalYield, afterTaxReal],
            },
          ],
        },
      ],
      table: {
        title: "TIPS cash flows in nominal dollars",
        columns: ["Year", "Adjusted principal", "Coupon", "Cumulative coupons"],
        rows: Array.from({ length: Math.min(10, years) }, (_, index) => {
          const year = index + 1;
          const principal = face * Math.pow(1 + infl, year);
          const coupon = face * Math.pow(1 + infl, year - 1) * (couponPct / 100);
          let cumulative = 0;
          for (let prior = 0; prior < year; prior += 1) {
            cumulative += face * Math.pow(1 + infl, prior) * (couponPct / 100);
          }
          return [String(year), money(principal), money(coupon), money(cumulative)];
        }),
      },
      notes: [
        "TIPS pay a fixed coupon rate on a principal that is adjusted for inflation. If the CPI rises, the principal and each coupon rise with it; if the CPI falls, the principal falls, but the investor still receives at least the original face value at maturity.",
        "The real yield is the return above inflation and is the yield quoted for TIPS. Adding expected inflation gives a rough nominal-equivalent yield that can be compared with a nominal Treasury of the same maturity.",
        "The inflation break-even is the average inflation rate at which TIPS and a nominal Treasury of the same maturity would produce the same nominal return. If actual inflation is higher, TIPS wins; if lower, the nominal bond wins.",
        "TIPS are taxed on the annual inflation adjustment even though the extra principal is not paid until maturity. That phantom income is why TIPS are often held in tax-advantaged accounts. The after-tax real yield shown here is a rough approximation that ignores the timing and tax on phantom income.",
        "The page assumes the TIPS is held to maturity and that the coupon is fixed. It does not model the accrued inflation adjustment at purchase, deflation at maturity, the secondary market, or the spread between TIPS and nominal Treasury yields.",
        "Treasury securities are backed by the full faith and credit of the US government and are exempt from state and local income tax. Federal tax still applies.",
      ],
      links: [
        {
          label: "Build a portfolio",
          description: "See how TIPS fit alongside stocks and nominal bonds.",
          href: "#/investing",
        },
        {
          label: "Inflation calculator",
          description: "See how inflation changes purchasing power over time.",
          href: "#/inflation",
        },
        {
          label: "Full bond analytics",
          description: "Add duration, credit risk and price sensitivity.",
          href: "#/bond",
        },
        {
          label: "Compare a CD",
          description: "A CD may offer a fixed nominal rate with FDIC insurance.",
          href: "#/cd",
        },
      ],
    };
  },
};
