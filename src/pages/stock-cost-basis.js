import { money, num, pct } from "../lib/format.js";

function parseLots(text) {
  const lots = [];
  const invalid = [];
  const lines = String(text ?? "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const line of lines) {
    const parts = line.split(/[,;\t]+/).map((part) => part.trim());
    const shares = Number(parts[0]);
    const basis = Number(parts[1]);
    if (Number.isFinite(shares) && Number.isFinite(basis) && shares > 0 && basis >= 0) {
      lots.push({ shares, basis, original: lots.length });
    } else {
      invalid.push(line);
    }
  }
  return { lots, invalid };
}

function sellLots(lots, sharesToSell, method) {
  const ordered = [...lots];
  if (method === "lifo") ordered.reverse();
  if (method === "hifo") ordered.sort((a, b) => b.basis - a.basis || a.original - b.original);
  let remaining = sharesToSell;
  let basis = 0;
  let sold = 0;
  const used = [];
  for (const lot of ordered) {
    if (remaining <= 0) break;
    const take = Math.min(lot.shares, remaining);
    basis += take * lot.basis;
    sold += take;
    remaining -= take;
    used.push({ ...lot, sold: take });
  }
  return { basis, sold, remaining, used };
}

export default {
  id: "stock-cost-basis",
  navTitle: "Stock cost basis",
  title: "Stock Cost Basis & Lot Selection",
  category: "investing",
  icon: "swap",
  blurb: "FIFO, LIFO or highest-cost lots: see the gain and tax before you sell.",
  lede: "When you sell part of a position, the lots you choose determine the cost basis, the realized gain and the tax. Enter each lot and compare the common methods before placing the order.",

  fields: [
    {
      key: "lots",
      label: "Your lots (shares, cost per share)",
      type: "textarea",
      value: "100, 30\n200, 45\n200, 60",
      rows: 5,
      hint: "One lot per line: number of shares, then your cost per share. Fractions are allowed.",
      group: "The position",
    },
    {
      key: "shares",
      label: "Shares to sell",
      type: "number",
      value: 250,
      min: 0,
      step: 1,
      group: "The sale",
      slider: { min: 0, max: 1000, step: 1 },
    },
    {
      key: "salePrice",
      label: "Sale price per share",
      type: "number",
      value: 55,
      min: 0,
      step: 0.01,
      prefix: "$",
      group: "The sale",
    },
    {
      key: "method",
      label: "Lot method",
      type: "select",
      cast: "string",
      value: "fifo",
      options: [
        { value: "fifo", label: "FIFO — oldest lots first" },
        { value: "lifo", label: "LIFO — newest lots first" },
        { value: "hifo", label: "HIFO — highest cost first" },
      ],
      group: "The sale",
    },
    {
      key: "longTerm",
      label: "Held more than one year",
      type: "toggle",
      value: true,
      hint: "Long-term gains use the capital gains rate; short-term gains use ordinary income rates.",
      group: "Taxes",
    },
    {
      key: "ltcgRate",
      label: "Long-term capital gains rate",
      type: "percent",
      value: 15,
      min: 0,
      max: 30,
      step: 1,
      group: "Taxes",
      showWhen: (v) => Boolean(v.longTerm),
    },
    {
      key: "ordinaryRate",
      label: "Ordinary income rate",
      type: "percent",
      value: 24,
      min: 0,
      max: 50,
      step: 1,
      group: "Taxes",
      showWhen: (v) => !v.longTerm,
    },
    {
      key: "stateRate",
      label: "State tax rate on gains",
      type: "percent",
      value: 5,
      min: 0,
      max: 15,
      step: 0.1,
      group: "Taxes",
    },
  ],

  compute(v) {
    const { lots, invalid } = parseLots(v.lots);
    const totalShares = lots.reduce((sum, lot) => sum + lot.shares, 0);
    const totalBasis = lots.reduce((sum, lot) => sum + lot.shares * lot.basis, 0);
    const requested = Math.max(0, Number(v.shares) || 0);
    const shares = Math.min(requested, totalShares);
    const price = Math.max(0, Number(v.salePrice) || 0);
    const longTerm = Boolean(v.longTerm);
    const federalRate = longTerm
      ? Math.max(0, Number(v.ltcgRate) || 0)
      : Math.max(0, Number(v.ordinaryRate) || 0);
    const stateRate = Math.max(0, Number(v.stateRate) || 0);
    const proceeds = shares * price;

    const methods = ["fifo", "lifo", "hifo"].map((method) => {
      const result = sellLots(lots, shares, method);
      const gain = proceeds - result.basis;
      const federal = gain * (federalRate / 100);
      const state = gain * (stateRate / 100);
      return {
        method,
        name: { fifo: "FIFO", lifo: "LIFO", hifo: "HIFO" }[method],
        ...result,
        gain,
        federal,
        state,
        afterTax: gain - federal - state,
      };
    });

    const chosen = methods.find((item) => item.method === v.method) || methods[0];
    const best = [...methods].sort((a, b) => b.afterTax - a.afterTax)[0];
    const warnings = [];
    if (invalid.length) {
      warnings.push(`These lot lines could not be read: ${invalid.slice(0, 4).join("; ")}. Use "shares, cost per share".`);
    }
    if (requested > totalShares) {
      warnings.push(`You asked to sell ${num(requested)} shares but the lots hold ${num(totalShares)}. The sale is capped at the shares you own.`);
    }
    if (chosen.gain < 0) {
      warnings.push("This sale realizes a loss. Buying the same or a substantially identical security within 30 days before or after would trigger the wash-sale rule and disallow the loss.");
    }
    if (shares === 0) {
      warnings.push("Enter at least one share to sell to see a gain and tax estimate.");
    }

    const chartLabels = methods.map((item) => item.name);
    const chartGains = methods.map((item) => item.afterTax);

    return {
      hero: {
        label: `${chosen.name} realized gain`,
        value: money(chosen.gain),
        note: `${num(chosen.sold)} shares sold at ${money(price, 2)} with a ${money(chosen.basis)} cost basis.`,
      },
      kpis: [
        { label: "Proceeds", value: money(proceeds), note: `${num(shares)} shares` },
        { label: "Cost basis used", value: money(chosen.basis), note: `${money(shares > 0 ? chosen.basis / shares : 0, 2)} per share` },
        {
          label: "Federal tax",
          value: money(chosen.federal),
          note: `${pct(federalRate, 1)} ${longTerm ? "long-term" : "ordinary"} rate`,
        },
        { label: "After-tax gain", value: money(chosen.afterTax), note: `Best method: ${best.name}` },
      ],
      rows: [
        { label: "Lots entered", value: num(lots.length) },
        { label: "Total shares", value: num(totalShares) },
        { label: "Average cost per share", value: money(totalShares > 0 ? totalBasis / totalShares : 0, 2) },
        { label: "Shares sold", value: num(shares) },
        { label: "Sale proceeds", value: money(proceeds) },
        { label: "Cost basis used", value: money(chosen.basis) },
        { label: "Realized gain", value: money(chosen.gain), total: true },
        { label: "Federal tax", value: money(chosen.federal) },
        { label: "State tax", value: money(chosen.state) },
        { label: "After-tax gain", value: money(chosen.afterTax), total: true },
        { label: "Effective cost basis per share", value: money(shares > 0 ? chosen.basis / shares : 0, 2) },
        { label: "Shares remaining", value: num(Math.max(0, totalShares - shares)) },
        { label: "Remaining basis", value: money(Math.max(0, totalBasis - chosen.basis)) },
        { label: "Best method for this sale", value: best.name, total: true },
      ],
      breakdownTitle: "The sale at a glance",
      warnings,
      charts: [
        {
          type: "bar",
          title: "After-tax gain by lot method",
          subtitle: `Same ${num(shares)} shares and ${money(price, 2)} sale price, different basis rules.`,
          labels: chartLabels,
          fmt: "money",
          series: [{ name: "After-tax gain", values: chartGains, color: "var(--chart-2)" }],
        },
      ],
      tables: [
        {
          title: "Method comparison",
          columns: ["Method", "Basis", "Gain", "Federal tax", "State tax", "After-tax"],
          rows: methods.map((item) => [
            item.name,
            money(item.basis),
            money(item.gain),
            money(item.federal),
            money(item.state),
            money(item.afterTax),
          ]),
        },
        {
          title: "Lots used by the selected method",
          columns: ["Lot", "Shares", "Cost/share", "Shares sold", "Basis sold"],
          rows: chosen.used.map((lot) => [
            `Lot ${lot.original + 1}`,
            num(lot.shares),
            money(lot.basis, 2),
            num(lot.sold),
            money(lot.sold * lot.basis),
          ]),
        },
      ],
      notes: [
        "FIFO sells the oldest lots first and is the IRS default when you do not specify a method. LIFO sells the newest. HIFO sells the highest-cost lots first, usually minimizing the gain.",
        "Specific identification lets you choose particular lots, but you must tell the broker before the trade and keep records. HIFO is a useful approximation of that choice.",
        "The holding period is applied to the whole sale here. In reality each lot has its own purchase date, so a sale can produce both short-term and long-term gains.",
        "The wash-sale rule disallows a loss if you buy the same or a substantially identical security within 30 days before or after the sale. The disallowed loss is added to the replacement shares' basis.",
        "State tax rates and rules vary. Some states tax capital gains as ordinary income; others have their own rates or exclusions.",
        "This page does not fetch prices or tax lots from a broker. Confirm the basis and holding period on your 1099-B or broker statement.",
      ],
      links: [
        { label: "Capital gains tax", description: "Stack the gain on your other income and check NIIT.", href: "#/capital-gains" },
        { label: "Tax-loss harvesting", description: "Use losses carefully without triggering a wash sale.", href: "#/tax-loss-harvesting" },
        { label: "Dividend tax", description: "Qualified dividends get similar rate treatment.", href: "#/dividend-tax" },
      ],
    };
  },
};
