import { money, pct } from "../lib/format.js";

const ASSETS = [
  { key: "usStock", targetKey: "usTarget", label: "US stocks", ticker: "VTI" },
  {
    key: "intlStock",
    targetKey: "intlTarget",
    label: "International stocks",
    ticker: "VXUS",
  },
  { key: "bonds", targetKey: "bondTarget", label: "Bonds", ticker: "BND" },
];

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function tradeLabel(trade) {
  if (trade > 0.5) return `Buy ${money(trade)}`;
  if (trade < -0.5) return `Sell ${money(-trade)}`;
  return "—";
}

export default {
  id: "portfolio-rebalance",
  navTitle: "Rebalance portfolio",
  title: "Portfolio Rebalancing Calculator",
  category: "investing",
  icon: "scale",
  blurb: "Find the drift, the trades and the tax cost of getting back to target.",
  lede: "A target allocation only works if you maintain it. Enter what you hold and what you want, and this page shows how far each sleeve has drifted, the dollars to buy or sell, and what the sales could cost in tax. New contributions are put to work before anything is sold.",

  fields: [
    {
      key: "usStock",
      label: "US stock value",
      type: "money",
      value: 60000,
      min: 0,
      step: 500,
      group: "What you hold",
    },
    {
      key: "intlStock",
      label: "International stock value",
      type: "money",
      value: 25000,
      min: 0,
      step: 500,
      group: "What you hold",
    },
    {
      key: "bonds",
      label: "Bond value",
      type: "money",
      value: 15000,
      min: 0,
      step: 500,
      group: "What you hold",
    },
    {
      key: "usTarget",
      label: "US stock target",
      type: "percent",
      value: 60,
      min: 0,
      max: 100,
      step: 1,
      group: "What you want",
      slider: { min: 0, max: 100, step: 1 },
    },
    {
      key: "intlTarget",
      label: "International stock target",
      type: "percent",
      value: 25,
      min: 0,
      max: 100,
      step: 1,
      group: "What you want",
      slider: { min: 0, max: 100, step: 1 },
    },
    {
      key: "bondTarget",
      label: "Bond target",
      type: "percent",
      value: 15,
      min: 0,
      max: 100,
      step: 1,
      group: "What you want",
      slider: { min: 0, max: 100, step: 1 },
    },
    {
      key: "contribution",
      label: "New contribution to invest",
      type: "money",
      value: 0,
      min: 0,
      step: 500,
      hint: "Cash going in now. It is used to top up underweight sleeves before any sales.",
      group: "Getting back to target",
    },
    {
      key: "unrealizedGain",
      label: "Unrealized gain in the account",
      type: "percent",
      value: 20,
      min: 0,
      max: 90,
      step: 1,
      hint: "Used only to estimate tax on the dollars you sell.",
      group: "Getting back to target",
    },
    {
      key: "taxRate",
      label: "Tax rate on gains",
      type: "percent",
      value: 15,
      min: 0,
      max: 40,
      step: 1,
      group: "Getting back to target",
    },
    {
      key: "band",
      label: "Rebalancing band",
      type: "percent",
      value: 5,
      min: 1,
      max: 20,
      step: 1,
      hint: "Many investors only trade when a sleeve drifts more than 5 percentage points from target.",
      group: "Getting back to target",
    },
  ],

  compute(v) {
    const values = ASSETS.map((asset) => positive(v[asset.key]));
    const total = values.reduce((sum, value) => sum + value, 0);
    const contribution = positive(v.contribution);
    const gainShare = Math.min(90, Math.max(0, Number(v.unrealizedGain) || 0));
    const taxRate = Math.min(40, Math.max(0, Number(v.taxRate) || 0));
    const band = Math.min(20, Math.max(1, Number(v.band) || 5));

    const rawTargets = ASSETS.map((asset) =>
      Math.min(100, Math.max(0, Number(v[asset.targetKey]) || 0))
    );
    const rawSum = rawTargets.reduce((sum, value) => sum + value, 0);
    const targets =
      rawSum > 0.001
        ? rawTargets.map((value) => (value / rawSum) * 100)
        : ASSETS.map(() => 100 / ASSETS.length);

    const currentPct = values.map((value) => (total > 0 ? (value / total) * 100 : 0));
    const drift = currentPct.map((value, index) => value - targets[index]);
    const totalAfter = total + contribution;
    const targetDollars = targets.map((target) => (totalAfter * target) / 100);

    // Put the new contribution into underweight sleeves first. Because the
    // target dollars are based on the post-contribution total, the remaining
    // trades still net to zero.
    const post = [...values];
    let remaining = contribution;
    for (let index = 0; index < post.length; index += 1) {
      if (remaining <= 0) break;
      const gap = targetDollars[index] - post[index];
      if (gap <= 0) continue;
      const add = Math.min(remaining, gap);
      post[index] += add;
      remaining -= add;
    }
    // Floating-point dust from the loop: place any remainder proportionally.
    if (remaining > 0.01 && totalAfter > 0) {
      for (let index = 0; index < post.length; index += 1) {
        const add = (remaining * targets[index]) / 100;
        post[index] += add;
      }
    }

    const trades = targetDollars.map((target, index) => target - post[index]);
    const sells = trades.reduce((sum, trade) => sum + Math.max(0, -trade), 0);
    const buys = trades.reduce((sum, trade) => sum + Math.max(0, trade), 0);
    const turnover = (sells + buys) / 2;
    const estimatedTax = sells * (gainShare / 100) * (taxRate / 100);
    const maxDrift = Math.max(...drift.map((value) => Math.abs(value)));
    const withinBand = maxDrift <= band;

    const rows = [];
    ASSETS.forEach((asset, index) => {
      rows.push({
        label: `${asset.label} (${asset.ticker})`,
        value: `${money(values[index])} · ${pct(currentPct[index], 1)} → ${pct(
          targets[index],
          0
        )}`,
      });
    });
    ASSETS.forEach((asset, index) => {
      rows.push({
        label: `${asset.label} drift`,
        value: `${drift[index] >= 0 ? "+" : ""}${drift[index].toFixed(1)} pts`,
        tone: Math.abs(drift[index]) > band ? "warn" : "",
      });
    });
    ASSETS.forEach((asset, index) => {
      rows.push({
        label: `${asset.label} trade`,
        value: tradeLabel(trades[index]),
      });
    });
    rows.push(
      { label: "Portfolio value", value: money(total) },
      { label: "New contribution", value: money(contribution) },
      { label: "Value after contribution", value: money(totalAfter) },
      { label: "Largest drift", value: `${maxDrift.toFixed(1)} pts` },
      {
        label: `Inside the ±${pct(band, 0)} band?`,
        value: withinBand ? "Yes" : "No",
      },
      { label: "One-way turnover", value: money(turnover), total: true },
      { label: "Estimated tax on sales", value: money(estimatedTax) }
    );

    const labels = ASSETS.map((asset) => asset.ticker);

    const warnings = [];
    if (total <= 0) {
      warnings.push(
        "Add at least one account balance to see the current allocation and the trades."
      );
    }
    if (rawSum > 0 && Math.abs(rawSum - 100) > 0.5) {
      warnings.push(
        `The targets add up to ${pct(rawSum, 1)}, so they were normalized to 100%. Check that the three target fields reflect the allocation you actually want.`
      );
    }
    if (!withinBand && total > 0) {
      warnings.push(
        `The largest drift is ${pct(maxDrift, 1)} from target, outside your ${pct(
          band,
          0
        )} band. That is the case for a trade — or for directing the next contribution to the lagging sleeve.`
      );
    }
    if (estimatedTax > 0) {
      warnings.push(
        `Selling ${money(sells)} could realize about ${money(
          sells * (gainShare / 100)
        )} of gain and ${money(
          estimatedTax
        )} of tax at your assumed rate. Rebalancing inside a tax-advantaged account avoids that bill.`
      );
    }
    if (contribution > 0 && sells > 0) {
      warnings.push(
        `The ${money(
          contribution
        )} contribution is used first, but the remaining drift still requires about ${money(
          sells
        )} of sales to reach the targets exactly.`
      );
    }

    return {
      hero:
        total <= 0
          ? {
              label: "Add your portfolio balances",
              value: "$0",
              note: "Enter the value of each sleeve to see the current allocation and the trades needed.",
            }
          : {
              label: withinBand ? "Portfolio is inside its band" : "Dollars to trade",
              value: withinBand ? "No trade needed" : money(turnover),
              note: withinBand
                ? `The largest drift is ${pct(maxDrift, 1)}, within your ±${pct(band, 0)} band. Direct new money to the lagging sleeve when you add it.`
                : `Sell ${money(sells)} and buy ${money(
                    buys
                  )} across the sleeves to return to the target mix.`,
            },
      kpis: [
        {
          label: "Portfolio value",
          value: money(total),
          note:
            contribution > 0
              ? `Plus ${money(contribution)} of new cash`
              : "Current holdings",
        },
        {
          label: "Largest drift",
          value: `${maxDrift.toFixed(1)} pts`,
          note: `Band is ±${pct(band, 0)}`,
        },
        {
          label: "Dollars to trade",
          value: money(turnover),
          note: `${money(sells)} sold · ${money(buys)} bought`,
        },
        {
          label: "Estimated tax",
          value: money(estimatedTax),
          note: `${pct(gainShare, 0)} of sales assumed to be gain`,
        },
      ],
      rows,
      breakdownTitle: "Current mix, target and trades",
      warnings,
      charts: [
        {
          type: "bar",
          title: "Current vs. target allocation",
          subtitle: "Percentage of the portfolio in each sleeve.",
          labels,
          fmt: "percent",
          series: [
            { name: "Current", values: currentPct, color: "var(--chart-1)" },
            { name: "Target", values: targets, color: "var(--chart-2)" },
          ],
        },
      ],
      table: {
        title: "Trade list",
        columns: ["Sleeve", "Current", "Current %", "Target %", "Drift", "Trade"],
        rows: [
          ...ASSETS.map((asset, index) => [
            asset.label,
            money(values[index]),
            pct(currentPct[index], 1),
            pct(targets[index], 1),
            `${drift[index] >= 0 ? "+" : ""}${drift[index].toFixed(1)} pts`,
            tradeLabel(trades[index]),
          ]),
          [
            "Total",
            money(total),
            total > 0 ? "100.0%" : "—",
            "100.0%",
            "—",
            turnover > 0 ? `${money(turnover)} one-way` : "—",
          ],
        ],
      },
      notes: [
        "The three sleeves are a simplification. A real portfolio may hold several funds per sleeve, and each fund has its own expense ratio, tracking difference and tax characteristics.",
        "Targets are normalized to 100% if the three fields do not add up. The drift is measured in percentage points, not percent: a 60% target held at 68% is +8 points, not +8%.",
        "New contributions are allocated to underweight sleeves first, which is the cheapest way to rebalance. Sales are only calculated for the remaining drift after that contribution.",
        "The tax estimate assumes a fixed share of every sale is unrealized gain and applies one flat rate. Actual lots have different bases and holding periods, and selling inside a 401(k) or IRA does not trigger capital-gains tax.",
        "Trading costs, bid-ask spreads, market impact and fund minimums are not included. In a taxable account, rebalancing with new money and dividends usually beats selling and paying tax.",
        "A band of 5 percentage points is a common rule of thumb. Wider bands trade less and drift more; narrower bands track the target more closely but generate more transactions.",
        "This page does not recommend a specific allocation. The right mix depends on your horizon, risk tolerance, other accounts and tax situation.",
      ],
      links: [
        {
          label: "Measure the portfolio's risk",
          description: "Volatility, Sharpe, Sortino and drawdown from a pasted return series.",
          href: "#/portfolio-analytics",
        },
        {
          label: "Compare rebalancing with staying put",
          description: "See how a target mix and a drifting mix behave over time.",
          href: "#/investing",
        },
        {
          label: "Understand bond duration",
          description: "Bonds are not risk-free; duration explains their rate sensitivity.",
          href: "#/bond",
        },
        {
          label: "Plan for the tax on sales",
          description: "Estimate the capital-gains bill before you trade.",
          href: "#/capital-gains",
        },
      ],
    };
  },
};
