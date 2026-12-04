export function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]
  );
}

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const usdCentsFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function money(value, decimals = 0) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  const n = Number(value);
  if (decimals > 0) return usdCentsFormatter.format(n);
  return usdFormatter.format(n);
}

export function signedMoney(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  const n = Number(value);
  if (Math.abs(n) < 1) return "$0";
  return `${n > 0 ? "+" : "-"}${money(Math.abs(n))}`;
}

export function clampAge(value) {
  return Math.max(18, Math.min(100, Math.round(Number(value) || 0)));
}

export function moneyCompact(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  const n = Number(value);
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs < 1000) return `${sign}$${Math.round(abs)}`;
  if (abs < 10000) return `${sign}$${(abs / 1000).toFixed(abs < 2000 ? 1 : 0)}k`;
  if (abs < 1000000) return `${sign}$${Math.round(abs / 1000)}k`;
  if (abs < 10000000) return `${sign}$${(abs / 1000000).toFixed(1)}M`;
  if (abs < 1000000000) return `${sign}$${Math.round(abs / 1000000)}M`;
  return `${sign}$${(abs / 1000000000).toFixed(1)}B`;
}

export function pct(value, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  return `${Number(value).toFixed(decimals)}%`;
}

export function num(value, decimals = 0) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  return Number(value).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function round(value, decimals = 0) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function monthsLabel(months) {
  if (!Number.isFinite(months)) return "Never";
  const m = Math.max(0, Math.round(months));
  if (m === 0) return "Now";
  if (m < 12) return `${m} mo`;
  const years = Math.floor(m / 12);
  const rest = m % 12;
  const yLabel = `${years} yr${years === 1 ? "" : "s"}`;
  return rest === 0 ? yLabel : `${yLabel} ${rest} mo`;
}

export function dateFromNow(months) {
  if (!Number.isFinite(months)) return "—";
  const d = new Date();
  d.setMonth(d.getMonth() + Math.max(0, Math.round(months)));
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function percentOf(part, whole) {
  if (!whole) return 0;
  return (part / whole) * 100;
}
