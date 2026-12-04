import { money, pct, round } from "../lib/format.js";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function positive(value) {
  return Math.max(0, toNumber(value));
}

export default {
  id: "dividend",
  navTitle: "Dividend income",
  title: "Dividend Yield, Income & DRIP Calculator",
  category: "investing",
  icon: "coins",
  blurb: "What a dividend pays now, and what reinvesting it could build.",
  lede: "Dividend investing is income plus compounding. Enter a share price, the shares you own and the annual dividend to see the current yield, the income it throws off, and what reinvesting those dividends could grow into.",

  fields: [
    {
      key: "price",
      label: "Share price",
      type: "money",
      value: 50,
      min: 1,
      step: 0.01,
      hint: "The current market price per share.",
      group: "The position",
      slider: { min: 1, max: 500, step: 1 },
    },
    {
      key: "shares",
      label: "Shares owned",
      type: "number",
      value: 200,
      min: 0,
      step: 1,
      suffix: "sh",
      group: "The position",
      slider: { min: 0, max: 2000, step: 10 },
    },
    {
      key: "dps",
      label: "Annual dividend per share",
      type: "money",
      value: 2,
      min: 0,
      step: 0.01,
      hint: "The total dividend paid over the next twelve months, not the quarterly amount.",
      group: "The position",
    },
    {
      key: "costBasis",
      label: "Cost basis per share",
      type: "money",
      value: 40,
      min: 0,
      step: 0.01,
      hint: "What you paid. Used for yield on cost.",
      group: "The position",
    },
    {
      key: "dividendGrowth",
      label: "Dividend growth",
      type: "percent",
      value: 3,
      min: -20,
      max: 20,
      step: 0.1,
      hint: "Assumed annual increase in the dividend per share.",
      group: "Projection",
      slider: { min: -5, max: 12, step: 0.1 },
    },
    {
      key: "priceGrowth",
      label: "Share price growth",
      type: "percent",
      value: 4,
      min: -20,
      max: 20,
      step: 0.1,
      hint: "Assumed annual price change. It sets the reinvestment price.",
      group: "Projection",
      slider: { min: -5, max: 12, step: 0.1 },
    },
    {
      key: "years",
      label: "Years to project",
      type: "number",
      value: 10,
      min: 1,
      max: 40,
      step: 1,
      suffix: "yrs",
      group: "Projection",
      slider: { min: 1, max: 30, step: 1 },
    },
    {
      key: "reinvest",
      label: "Reinvest dividends (DRIP)",
      type: "toggle",
      value: true,
      hint: "Buys more shares with each dividend instead of paying it out.",
      group: "Projection",
    },
  ],

  compute(v) {
    const price = Math.max(1, toNumber(v.price) || 1);
    const shares = positive(v.shares);
    const dps = positive(v.dps);
    const costBasis = positive(v.costBasis);
    const dividendGrowth = Math.max(-20, Math.min(20, toNumber(v.dividendGrowth)));
    const priceGrowth = Math.max(-20, Math.min(20, toNumber(v.priceGrowth)));
    const years = Math.max(1, Math.min(40, Math.round(toNumber(v.years) || 1)));
    const reinvest = Boolean(v.reinvest);

    const yieldPct = (dps / price) * 100;
    const income = dps * shares;
    const positionValue = price * shares;
    const yieldOnCost = costBasis > 0 ? (dps / costBasis) * 100 : null;

    const rows = [];
    const incomePath = [income];
    const dripValuePath = [positionValue];
    const plainValuePath = [positionValue];
    const plainIncomePath = [income];

    let dripShares = shares;
    let plainShares = shares;
    let dividend = dps;
    let sharePrice = price;
    let totalDividends = 0;
    let totalPlainDividends = 0;

    for (let year = 1; year <= years; year += 1) {
      const incomeThisYear = dividend * dripShares;
      const plainIncomeThisYear = dividend * plainShares;
      totalDividends += incomeThisYear;
      totalPlainDividends += plainIncomeThisYear;

      if (reinvest && sharePrice > 0) dripShares += incomeThisYear / sharePrice;

      dividend *= 1 + dividendGrowth / 100;
      sharePrice *= 1 + priceGrowth / 100;
      const endPrice = Math.max(0, sharePrice);

      rows.push({
        year,
        shares: dripShares,
        plainShares,
        dividend,
        income: incomeThisYear,
        plainIncome: plainIncomeThisYear,
        dripValue: endPrice * dripShares,
        plainValue: endPrice * plainShares,
      });

      incomePath.push(incomeThisYear);
      plainIncomePath.push(plainIncomeThisYear);
      dripValuePath.push(endPrice * dripShares);
      plainValuePath.push(endPrice * plainShares);
    }

    const last = rows[rows.length - 1];
    const projectedIncome = last.income;
    const projectedShares = last.shares;
    const projectedValue = last.dripValue;
    const projectedPlainValue = last.plainValue;
    const totalReturn = projectedValue - positionValue;
    const labels = ["Now", ...rows.map((row) => `Yr ${row.year}`)];

    const warnings = [];
    if (dps === 0) {
      warnings.push(
        "No dividend is entered, so the income and reinvestment projections stay at $0. Capital gains could still produce a return, but this page does not model them beyond the price-growth assumption."
      );
    }
    if (yieldPct > 10) {
      warnings.push(
        `A ${pct(yieldPct, 1)} yield is far above the market average. High yields can signal a falling share price or a dividend that is about to be cut; check the payout ratio and the business.`
      );
    }
    if (priceGrowth < 0 && reinvest) {
      warnings.push(
        "With a falling share price, reinvested dividends buy more shares but the position value can still shrink. Reinvestment is not a hedge against price losses."
      );
    }
    if (dividendGrowth < 0) {
      warnings.push(
        "A negative dividend growth rate assumes the company cuts its dividend. That is possible, but it is not a forecast."
      );
    }

    return {
      hero: {
        label: "Annual dividend income",
        value: money(income),
        note:
          yieldOnCost === null
            ? `${pct(yieldPct, 2)} yield on a ${money(price, 2)} share price. Add a cost basis to see yield on cost.`
            : `${pct(yieldPct, 2)} yield on a ${money(price, 2)} share price; ${pct(yieldOnCost, 2)} on your ${money(costBasis, 2)} cost basis.`,
      },
      kpis: [
        { label: "Current yield", value: pct(yieldPct, 2), note: "Annual dividend ÷ price" },
        {
          label: "Yield on cost",
          value: yieldOnCost === null ? "—" : pct(yieldOnCost, 2),
          note: "Based on what you paid",
        },
        {
          label: `Income in year ${years}`,
          value: money(projectedIncome),
          note: reinvest ? "With dividends reinvested" : "Without reinvestment",
        },
        {
          label: "Total dividends",
          value: money(reinvest ? totalDividends : totalPlainDividends),
          note: `Over ${years} ${years === 1 ? "year" : "years"}`,
        },
      ],
      rows: [
        { label: "Share price", value: money(price, 2) },
        { label: "Shares owned", value: `${round(shares, 0).toLocaleString("en-US")}` },
        { label: "Position value", value: money(positionValue) },
        { label: "Annual dividend per share", value: money(dps, 2) },
        { label: "Current yield", value: pct(yieldPct, 2) },
        { label: "Yield on cost", value: yieldOnCost === null ? "—" : pct(yieldOnCost, 2) },
        { label: "Annual income", value: money(income), total: true },
        { label: "Average monthly income", value: money(income / 12) },
        { label: `Projected income in year ${years}`, value: money(projectedIncome) },
        {
          label: "Projected shares",
          value: `${round(projectedShares, 1).toLocaleString("en-US")}`,
          note: reinvest ? "Dividends reinvested" : "No reinvestment",
        },
        { label: `Projected value in year ${years}`, value: money(projectedValue) },
        { label: "Total dividends collected", value: money(reinvest ? totalDividends : totalPlainDividends) },
        {
          label: "Projected total return",
          value: money(totalReturn),
          note: reinvest ? "Price change plus reinvested dividends" : "Price change only",
        },
      ],
      breakdownTitle: "Income and growth",
      warnings,
      charts: [
        {
          type: "line",
          title: "Annual dividend income",
          subtitle: reinvest
            ? "Dividends grow with the payout and with the extra shares a DRIP buys."
            : "Dividends grow only with the dividend per share; the share count stays fixed.",
          labels,
          fmt: "money",
          series: [
            { name: reinvest ? "With DRIP" : "Your income", values: incomePath, fill: true },
            ...(reinvest
              ? [{ name: "Without DRIP", values: plainIncomePath, color: "var(--chart-2)", dash: true }]
              : []),
          ],
        },
        {
          type: "line",
          title: "Portfolio value",
          subtitle: `A ${pct(priceGrowth, 1)} annual price change, with dividends ${reinvest ? "reinvested" : "paid out"}.`,
          labels,
          fmt: "money",
          series: [
            { name: reinvest ? "With DRIP" : "Portfolio value", values: dripValuePath, fill: true },
            ...(reinvest
              ? [{ name: "Without DRIP", values: plainValuePath, color: "var(--chart-2)", dash: true }]
              : []),
          ],
        },
      ],
      table: {
        title: "Year-by-year projection",
        columns: ["Year", "Shares (year end)", "Dividend/share (year end)", "Income earned", "Value (year end)"],
        rows: rows.map((row) => [
          `Year ${row.year}`,
          round(row.shares, 1).toLocaleString("en-US"),
          money(row.dividend, 2),
          money(row.income),
          money(row.dripValue),
        ]),
      },
      notes: [
        "Dividends are not guaranteed. A company can cut, suspend or eliminate its payout, and the share price can fall at the same time.",
        "The projection assumes the dividend per share and the share price grow at the rates you enter, smoothly, every year. Real dividends are set by boards and real prices move for many reasons.",
        "A DRIP buys shares at the projected share price at the start of each year, and fractional shares are allowed. Real plans may reinvest at a discount, at the average price, or only on the payment date.",
        "Total dividends collected counts the income received along the way; with a DRIP that money is also reflected in the ending share count, so it is not additional cash on top of the projected value.",
        "Dividends are taxable in the year they are paid, even when reinvested. Qualified dividends are taxed at capital-gains rates, while ordinary dividends are taxed as income; this page does not deduct either.",
        "The yield on cost uses your cost basis per share. It is a personal return measure, not a comparison with the current yield other investors see.",
        "A high current yield can be a warning sign. Check the payout ratio, the dividend history and whether the price has fallen because the business is deteriorating.",
      ],
      links: [
        {
          label: "Project total return",
          description: "The compound growth page models a full portfolio with contributions and price returns.",
          href: "#/investing",
        },
        {
          label: "See the income tax effect",
          description: "Estimate federal and state tax on the income these dividends produce.",
          href: "#/federal-tax",
        },
        {
          label: "Build an emergency fund first",
          description: "Dividend income is variable; cash reserves cover the months it does not arrive.",
          href: "#/emergency-fund",
        },
      ],
    };
  },
};
