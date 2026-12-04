import { escapeHTML } from "./format.js";

/**
 * Plain-language definitions for the abbreviations that show up across the
 * calculators. Keep entries short enough to read in a tooltip (one or two
 * sentences) and free of marketing language.
 */
export const GLOSSARY = {
  APY: "Annual percentage yield — the effective yearly return on a deposit after compounding. A 4% APY compounded monthly pays slightly more than a 4% simple annual rate.",
  APR: "Annual percentage rate — the yearly cost of borrowing including fees, expressed as a simple rate. Compare APR, not the monthly payment, when shopping for a loan.",
  CAGR: "Compound annual growth rate — the steady yearly rate that would take an investment from its starting value to its ending value over the period.",
  YTM: "Yield to maturity — the total annual return on a bond if you hold it to maturity and reinvest every coupon at that same yield.",
  YTC: "Yield to call — the return if the issuer redeems a callable bond on its call date instead of holding it to maturity.",
  YTW: "Yield to worst — the lowest yield among holding to maturity and every possible call date; a conservative comparison for callable bonds.",
  LTV: "Loan-to-value ratio — the loan balance divided by the property's value. A higher LTV usually means more risk and a higher rate.",
  DTI: "Debt-to-income ratio — all monthly debt payments divided by gross monthly income. Lenders use it to judge how much new debt you can carry.",
  NOI: "Net operating income — rental income minus operating expenses, before mortgage principal, interest, depreciation and income tax.",
  GRM: "Gross rent multiplier — property price divided by annual gross rent. A quick screening number, not a full return analysis.",
  PMI: "Private mortgage insurance — a monthly premium usually required when a conventional mortgage is above 80% loan-to-value.",
  HSA: "Health savings account — a tax-advantaged account available with a qualifying high-deductible health plan; contributions, growth and qualified withdrawals are tax-free.",
  FSA: "Flexible spending account — an employer account funded with pre-tax dollars. Health FSAs usually have a use-it-or-lose-it rule, limited by a carryover.",
  RMD: "Required minimum distribution — the minimum you must withdraw from a traditional IRA or 401(k) each year starting at age 73 or 75, depending on your birth year.",
  QBI: "Qualified business income — profit from a pass-through business eligible for the Section 199A deduction, generally 20% of QBI within income limits.",
  AGI: "Adjusted gross income — total income minus certain above-the-line adjustments such as pre-tax retirement contributions and student loan interest.",
  MAGI: "Modified adjusted gross income — AGI with selected items added back. Many tax breaks and Medicare surcharges use it.",
  NIIT: "Net investment income tax — a 3.8% surtax on investment income for taxpayers above the MAGI thresholds.",
  SALT: "State and local taxes — the deduction for state income, sales and property tax, capped annually by the federal SALT limit.",
  IDR: "Income-driven repayment — a student loan plan that sets payments from income and family size and forgives the remaining balance after 20–25 years.",
  PSLF: "Public Service Loan Forgiveness — tax-free forgiveness of federal Direct Loans after 120 qualifying payments while working for a qualifying employer.",
  TIPS: "Treasury Inflation-Protected Securities — Treasury bonds whose principal rises with inflation, so the real return is protected.",
  Beta: "Beta — how much a stock or portfolio tends to move when the market moves 1%. A beta of 1.2 suggests 20% larger swings than the benchmark; beta measures volatility, not quality.",
  VaR: "Value at risk — the loss a portfolio is expected to exceed only a small share of the time over a given horizon, such as 5% of days.",
  CVaR: "Conditional value at risk — the average loss in the worst tail beyond VaR. Also called expected shortfall.",
  XIRR: "Extended internal rate of return — an annualized return for cash flows on different dates, using an actual/365 day count.",
  NPV: "Net present value — the value today of future cash flows discounted at a required rate, minus the upfront cost.",
  IRR: "Internal rate of return — the discount rate that makes a project's net present value zero.",
  ARM: "Adjustable-rate mortgage — a loan whose rate is fixed for an initial period, then resets periodically based on an index plus a margin, subject to caps.",
  HELOC: "Home equity line of credit — a revolving, variable-rate loan secured by your home, with a draw period and a repayment period.",
  COBRA: "Consolidated Omnibus Budget Reconciliation Act — a law that lets you keep an employer health plan for a limited time after leaving, usually at full cost plus an administration fee.",
  WACC: "Weighted average cost of capital — the blended after-tax cost of a company's debt and equity, used as a discount rate for projects and valuations.",
  DAF: "Donor-advised fund — a charitable account you fund now for an immediate deduction, then recommend grants from over time.",
  AOTC: "American Opportunity Tax Credit — up to $2,500 per student for the first four years of college, partly refundable, subject to income phase-outs.",
  FRA: "Full retirement age — the age at which Social Security pays your full primary insurance amount, 66 to 67 for today's retirees.",
  PIA: "Primary insurance amount — your Social Security benefit at full retirement age, before any early or delayed claiming adjustment.",
  AIME: "Average indexed monthly earnings — your career earnings, indexed for wage growth, used to calculate the Social Security PIA.",
  IRMAA: "Income-related monthly adjustment amount — an extra Medicare Part B and D premium for higher-income beneficiaries, based on MAGI from two years earlier.",
  SEP: "Simplified Employee Pension — a retirement plan for self-employed people and small businesses, funded by employer contributions only.",
  SIMPLE: "Savings Incentive Match Plan for Employees — a small-business retirement plan with employee deferrals and an employer match or contribution.",
  HDHP: "High-deductible health plan — a plan with a deductible above the IRS minimum, which makes you eligible for an HSA.",
  LTC: "Long-term care — services such as nursing home, assisted living or home care; long-term care insurance helps pay for them.",
  EBITDA: "Earnings before interest, taxes, depreciation and amortization — a rough measure of operating cash earnings used in valuation multiples.",
  ROI: "Return on investment — the gain or loss divided by the amount invested, usually expressed as a percentage.",
  TCO: "Total cost of ownership — the full cost of an asset over its life, including purchase, financing, fuel, insurance, maintenance and resale.",
  "529": "A 529 plan — a state-sponsored education savings account whose growth is tax-free when used for qualified education costs.",
  "Adjusted basis": "Adjusted basis — cost basis plus improvements and certain costs, minus depreciation taken. It is the figure used to calculate gain when you sell.",
  "Cost basis": "Cost basis — the amount you paid for an asset, adjusted for reinvested dividends, splits and fees. Gain is sale proceeds minus basis.",
  "Wash sale": "Wash sale — selling a security at a loss and buying the same or a substantially identical security within 30 days before or after, which disallows the loss.",
  "Safe harbor": "Safe harbor — a payment level that protects you from an underpayment penalty even if the final tax turns out higher, usually 90% of this year's tax or 100–110% of last year's.",
  "Qualified dividend": "Qualified dividend — a dividend on US or qualifying foreign stock held long enough, taxed at long-term capital gains rates rather than ordinary rates.",
  "Marginal rate": "Marginal rate — the rate applied to your next dollar of income, which can differ from your average or effective rate.",
  "Effective rate": "Effective rate — total tax divided by income, the average share actually paid.",
  "Real return": "Real return — the return after inflation, showing how much purchasing power you actually gained.",
  "Sequence risk": "Sequence-of-returns risk — the danger that poor returns early in retirement permanently reduce a portfolio, even if long-run averages are fine.",
  Recast: "Recast — re-amortizing a loan after a lump-sum principal payment, which lowers the payment while keeping the remaining term.",
  Conforming: "Conforming loan — a mortgage within the limit set by Fannie Mae and Freddie Mac, which typically prices better than a jumbo loan.",
  Jumbo: "Jumbo loan — a mortgage above the conforming loan limit; it usually has stricter underwriting and a higher rate.",
  Points: "Discount points — an upfront fee that buys a lower mortgage rate; one point costs 1% of the loan.",
  Recapture: "Depreciation recapture — tax on prior depreciation deductions when you sell a property, generally at up to 25% for real estate.",
  "Step-up": "Step-up in basis — the tax rule that resets an inherited asset's cost basis to its value at the owner's death, erasing prior gains.",
  QCD: "Qualified charitable distribution — a direct transfer from an IRA to a charity, allowed from age 70½, that is excluded from taxable income.",
  "Amortization": "Amortization — spreading a loan into equal payments so the balance reaches zero at the end of the term; early payments are mostly interest.",
  Escrow: "Escrow — an account your lender uses to collect and pay property taxes and insurance along with your mortgage.",
};

const TERMS = Object.keys(GLOSSARY).sort((left, right) => right.length - left.length);

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Wrap the first glossary term in a label with a hover/focus definition.
 * Labels that already contain markup are returned untouched so a page can
 * supply its own emphasis without the decorator breaking the HTML.
 */
export function decorateLabel(label) {
  const text = String(label ?? "");
  if (!text || /[<>]/.test(text)) return text;

  for (const term of TERMS) {
    const pattern = new RegExp(
      `(^|[^A-Za-z0-9])(${escapeRegExp(term)})(?=$|[^A-Za-z0-9])`,
      "i"
    );
    const match = pattern.exec(text);
    if (!match) continue;
    const start = match.index + match[1].length;
    const found = match[2];
    return `${text.slice(0, start)}<span class="term" data-tip="${escapeHTML(
      GLOSSARY[term]
    )}" tabindex="0">${found}</span>${text.slice(start + found.length)}`;
  }

  return text;
}

/** The glossary entry for a label, or null when no term matches. */
export function glossaryFor(label) {
  const text = String(label ?? "");
  for (const term of TERMS) {
    const pattern = new RegExp(
      `(^|[^A-Za-z0-9])(${escapeRegExp(term)})(?=$|[^A-Za-z0-9])`,
      "i"
    );
    if (pattern.test(text)) return { term, definition: GLOSSARY[term] };
  }
  return null;
}

let tooltip = null;

function ensureTooltip() {
  if (tooltip && document.body.contains(tooltip)) return tooltip;
  tooltip = document.createElement("div");
  tooltip.className = "glossary-tip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.setAttribute("aria-hidden", "true");
  document.body.appendChild(tooltip);
  return tooltip;
}

function showTooltip(target) {
  const text = target.getAttribute("data-tip");
  if (!text || !document.body) return;
  const tip = ensureTooltip();
  tip.textContent = text;
  tip.classList.add("show");
  const rect = target.getBoundingClientRect();
  const bubble = tip.getBoundingClientRect();
  const margin = 10;
  let left = rect.left + rect.width / 2 - bubble.width / 2;
  left = Math.max(margin, Math.min(left, window.innerWidth - bubble.width - margin));
  let top = rect.top - bubble.height - 10;
  if (top < margin) top = rect.bottom + 10;
  top = Math.min(top, window.innerHeight - bubble.height - margin);
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function hideTooltip() {
  if (tooltip) tooltip.classList.remove("show");
}

/**
 * Event delegation for every [data-tip] label, including content that is
 * re-rendered after an input changes. Safe to call once at boot.
 */
export function initGlossaryTips() {
  if (typeof document === "undefined") return;
  document.addEventListener("mouseover", (event) => {
    const target = event.target.closest?.("[data-tip]");
    if (target) showTooltip(target);
  });
  document.addEventListener("mouseout", (event) => {
    const target = event.target.closest?.("[data-tip]");
    if (target) hideTooltip();
  });
  document.addEventListener("focusin", (event) => {
    const target = event.target.closest?.("[data-tip]");
    if (target) showTooltip(target);
  });
  document.addEventListener("focusout", hideTooltip);
  document.addEventListener("scroll", hideTooltip, true);
  window.addEventListener("resize", hideTooltip);
}
