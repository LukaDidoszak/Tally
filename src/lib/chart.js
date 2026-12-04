import { money, moneyCompact, num, pct } from "./format.js";

const PALETTE = ["#17745a", "#c2813f", "#4f7593", "#8a5f86", "#a94b3e", "#6d7f3e"];

function themeToken(name, fallback) {
  if (typeof getComputedStyle !== "function") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** Colours come from theme tokens so the same chart reads well in both modes. */
function paletteColor(index) {
  const fallback = PALETTE[index % PALETTE.length];
  return themeToken(`--chart-${(index % PALETTE.length) + 1}`, fallback);
}

/** Resolve an explicit `var(--chart-n)` color to its current theme value. */
function resolveColor(color, index) {
  const fallback = paletteColor(index);
  if (!color) return fallback;
  const match = /^var\((--[\w-]+)\)$/.exec(String(color).trim());
  if (!match) return color;
  return themeToken(match[1], fallback);
}

function niceStep(raw) {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const exp = Math.floor(Math.log10(raw));
  const f = raw / 10 ** exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * 10 ** exp;
}

function axisFormat(value, fmt) {
  if (fmt === "percent") return `${num(value, Math.abs(value) < 10 ? 1 : 0)}%`;
  if (fmt === "number") return num(value, 0);
  return moneyCompact(value);
}

function valueFormat(value, fmt) {
  if (fmt === "percent") return pct(value, 1);
  if (fmt === "number") return num(value, 0);
  return money(value, 0);
}

function legendHTML(series) {
  if (series.length < 2) return "";
  return `<div class="legend">${series
    .map(
      (s) =>
        `<span><i style="background:${s.color}"></i>${s.name}</span>`
    )
    .join("")}</div>`;
}

function tooltipRows(series, index, fmt) {
  return series
    .map((s) => {
      const value = s.values?.[index];
      if (!Number.isFinite(value)) return null;
      return { name: s.name, text: valueFormat(value, fmt), color: s.color };
    })
    .filter(Boolean);
}

/**
 * Render a responsive SVG line, area, grouped bar or stacked bar chart.
 * The SVG includes hover bands with native tooltips, so no JS mount step is needed.
 */
export function chartHTML(config, width = 760) {
  const {
    type = "line",
    labels = [],
    series = [],
    height = 250,
    fmt = "money",
    title = "",
    subtitle = "",
    reference = null,
    bare = false,
    allLabels = false,
    referenceOnTop = false,
  } = config;

  const refColor = themeToken("--muted", "#8f9a92");
  const dotRing = themeToken("--skin-nav-active-bg", "#fffdf8");

  const cleanSeries = (series || []).map((s, index) => ({
    name: s.name || `Series ${index + 1}`,
    values: s.values || [],
    color: resolveColor(s.color, index),
    fill: Boolean(s.fill),
    dash: Boolean(s.dash),
  }));

  const W = Math.max(300, Math.round(width));
  const compact = W < 540;
  const pad = { t: 16, r: compact ? 10 : 16, b: 30, l: compact ? 46 : 60 };
  const plotW = W - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const n = labels.length;

  const legend = legendHTML(cleanSeries);
  const headParts = `${title || subtitle ? `<div>${title ? `<h3>${title}</h3>` : ""}${subtitle ? `<p>${subtitle}</p>` : ""}</div>` : ""}${legend}`;
  const figHead = headParts ? `<figcaption class="chart-head">${headParts}</figcaption>` : "";

  if (!n || cleanSeries.length === 0) {
    if (bare) return `<div class="chart-empty">No data for these inputs yet.</div>`;
    return `<figure class="chart-card">${figHead}<div class="chart-empty">No data for these inputs yet.</div></figure>`;
  }

  const allValues = [];
  for (const s of cleanSeries) {
    for (const v of s.values) {
      if (Number.isFinite(v)) allValues.push(v);
    }
  }
  if (allValues.length === 0) {
    if (bare) return `<div class="chart-empty">No data for these inputs yet.</div>`;
    return `<figure class="chart-card">${figHead}<div class="chart-empty">No data for these inputs yet.</div></figure>`;
  }

  let maxValue;
  let minValue;
  if (type === "stacked") {
    const totals = labels.map((_, i) =>
      cleanSeries.reduce((sum, s) => sum + Math.max(0, Number(s.values[i]) || 0), 0)
    );
    maxValue = Math.max(...totals, 0);
    minValue = 0;
  } else {
    maxValue = Math.max(...allValues, 0);
    minValue = Math.min(...allValues, 0);
  }

  const span = maxValue - minValue || Math.max(1, Math.abs(maxValue));
  let step = niceStep(span / 4);
  let yMin = Math.floor(minValue / step) * step;
  let yMax = Math.ceil(maxValue / step) * step;
  if (yMax === yMin) yMax = yMin + step;
  let tickCount = Math.round((yMax - yMin) / step);
  while (tickCount > 7) {
    step *= 2;
    yMin = Math.floor(minValue / step) * step;
    yMax = Math.ceil(maxValue / step) * step;
    tickCount = Math.round((yMax - yMin) / step);
  }

  const y = (value) => pad.t + plotH - ((value - yMin) / (yMax - yMin)) * plotH;
  const isBar = type === "bar" || type === "stacked";
  const bandW = plotW / n;
  const xAt = (i) =>
    isBar
      ? pad.l + bandW * (i + 0.5)
      : n === 1
        ? pad.l + plotW / 2
        : pad.l + (i * plotW) / (n - 1);
  const zeroY = Math.min(pad.t + plotH, Math.max(pad.t, y(0)));

  let grid = "";
  for (let t = 0; t <= tickCount; t += 1) {
    const value = yMin + t * step;
    const yy = y(value);
    grid += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/>`;
    grid += `<text x="${pad.l - 8}" y="${yy + 3.5}" text-anchor="end">${axisFormat(value, fmt)}</text>`;
  }

  let xLabels = "";
  const every = allLabels ? 1 : Math.max(1, Math.ceil(n / (compact ? 4 : 8)));
  labels.forEach((label, i) => {
    const isLast = i === n - 1;
    if (i % every === 0 || (isLast && (n - 1) % every >= every * 0.5)) {
      xLabels += `<text x="${xAt(i)}" y="${height - 9}" text-anchor="middle">${label}</text>`;
    }
  });

  let marks = "";
  if (type === "line" || type === "area") {
    cleanSeries.forEach((s, seriesIndex) => {
      const pts = s.values.map((v, i) => (Number.isFinite(v) ? [xAt(i), y(v)] : null));
      let d = "";
      let open = false;
      pts.forEach((pt) => {
        if (!pt) {
          open = false;
          return;
        }
        d += `${open ? "L" : "M"}${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`;
        open = true;
      });
      if ((s.fill || (type === "area" && seriesIndex === 0)) && d) {
        const first = pts.find(Boolean);
        const last = [...pts].reverse().find(Boolean);
        if (first && last) {
          const areaPath = `${d}L${last[0].toFixed(1)} ${zeroY.toFixed(1)}L${first[0].toFixed(1)} ${zeroY.toFixed(1)}Z`;
          marks += `<path d="${areaPath}" fill="${s.color}" opacity="0.11"/>`;
        }
      }
      marks += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ""}/>`;
    });
  } else if (type === "bar") {
    const count = cleanSeries.length;
    const groupPad = bandW * 0.16;
    const barW = Math.max(2, (bandW - groupPad * 2) / count);
    cleanSeries.forEach((s, si) => {
      s.values.forEach((value, i) => {
        if (!Number.isFinite(value)) return;
        const top = y(Math.max(0, value));
        const bottom = y(Math.min(0, value));
        const h = Math.max(1, Math.abs(top - bottom));
        const xPos = pad.l + i * bandW + groupPad + si * barW;
        marks += `<rect x="${xPos.toFixed(1)}" y="${Math.min(top, bottom).toFixed(1)}" width="${Math.max(2, barW - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${s.color}"/>`;
      });
    });
  } else if (type === "stacked") {
    const barW = Math.max(3, bandW * 0.62);
    labels.forEach((_, i) => {
      let cum = 0;
      cleanSeries.forEach((s) => {
        const value = Math.max(0, Number(s.values[i]) || 0);
        if (value <= 0) return;
        const top = y(cum + value);
        const bottom = y(cum);
        const xPos = pad.l + i * bandW + (bandW - barW) / 2;
        marks += `<rect x="${xPos.toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, bottom - top).toFixed(1)}" fill="${s.color}"/>`;
        cum += value;
      });
    });
  }

  let refMark = "";
  if (reference && Number.isFinite(reference.value)) {
    const yy = y(reference.value);
    if (yy >= pad.t && yy <= pad.t + plotH) {
      refMark = `<line x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}" stroke="${refColor}" stroke-width="1" stroke-dasharray="4 4"/><text x="${W - pad.r}" y="${yy - 5}" text-anchor="end" fill="${refColor}" font-size="9.5">${reference.label || ""}</text>`;
    }
  }

  const hoverBand =
    type === "line" || type === "area" ? Math.max(plotW / Math.max(1, n - 1), 8) : bandW;

  let hover = "";
  labels.forEach((label, i) => {
    const center = xAt(i);
    const x0 = Math.max(pad.l, center - hoverBand / 2);
    const w = Math.min(hoverBand, W - pad.r - x0);
    if (w <= 0) return;

    const rows = tooltipRows(cleanSeries, i, fmt);
    if (rows.length === 0) return;
    const tipRows = [{ name: label, text: "", color: null }, ...rows];
    const widest = Math.max(
      ...tipRows.map((r) => (r.text ? `${r.name}  ${r.text}` : r.name).length)
    );
    const tipW = Math.min(compact ? 168 : 220, Math.max(104, widest * 5.9 + 22));
    const tipH = 16 + tipRows.length * 13.5;
    const tipX = Math.min(Math.max(center - tipW / 2, pad.l), W - pad.r - tipW);
    const tipY = pad.t + 4;

    let tipText = `<text x="9" y="13" class="tip-title">${label}</text>`;
    rows.forEach((row, ri) => {
      tipText += `<text x="9" y="${26 + ri * 13.5}"><tspan fill="${row.color}">●</tspan><tspan dx="5">${row.name}</tspan><tspan x="${tipW - 9}" text-anchor="end">${row.text}</tspan></text>`;
    });

    let dots = "";
    cleanSeries.forEach((s) => {
      const value = s.values?.[i];
      if (!Number.isFinite(value)) return;
      dots += `<circle class="dot" cx="${center.toFixed(1)}" cy="${y(value).toFixed(1)}" r="3.2" fill="${s.color}" stroke="${dotRing}" stroke-width="1.5"/>`;
    });

    hover += `<g class="hit" aria-hidden="true"><rect x="${x0.toFixed(1)}" y="${pad.t}" width="${w.toFixed(1)}" height="${plotH}" fill="transparent"/><line class="guide" x1="${center.toFixed(1)}" x2="${center.toFixed(1)}" y1="${pad.t}" y2="${pad.t + plotH}"/>${dots}<g class="tip" transform="translate(${tipX.toFixed(1)},${tipY.toFixed(1)})"><rect width="${tipW.toFixed(1)}" height="${tipH.toFixed(1)}" rx="7"/>${tipText}</g></g>`;
  });

  const axisLine = `<line class="zero" x1="${pad.l}" x2="${W - pad.r}" y1="${zeroY}" y2="${zeroY}"/>`;

  const marksLayer = referenceOnTop ? `${marks}${refMark}` : `${refMark}${marks}`;
  const svg = `<div class="chart"><svg viewBox="0 0 ${W} ${height}" role="img" aria-label="${title || "Chart"}"><g class="grid">${grid}</g><g class="axis">${xLabels}</g>${axisLine}${marksLayer}${hover}</svg></div>`;

  if (bare) return svg;
  return `<figure class="chart-card">${figHead}${svg}</figure>`;
}
