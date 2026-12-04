import { escapeHTML } from "../lib/format.js";
import { CATEGORIES } from "./categories.js";

/**
 * Nineteen decision presets. Each side points at a registered calculator; a
 * preset may use the same page twice with independent inputs when the choice
 * is a setting on one calculator (claiming age, loan term, and so on).
 */
export const COMPARE_SCENARIOS = [
  {
    id: "rent-vs-buy",
    label: "Rent vs. buy",
    left: { pageId: "rent-vs-buy", label: "Rent vs. buy model" },
    right: { pageId: "mortgage", label: "Mortgage payment" },
    note: "Compare the full rent-vs-buy model with the mortgage payment on its own.",
  },
  {
    id: "refinance-vs-keep",
    label: "Refinance vs. keep",
    left: { pageId: "mortgage-refinance", label: "Refinance" },
    right: { pageId: "mortgage-refinance", label: "Keep the current loan" },
    note: "Use the same balance and remaining term on both sides; change only the new rate and costs.",
  },
  {
    id: "cash-vs-finance",
    label: "Cash vs. finance",
    left: { pageId: "major-purchase", label: "Pay cash" },
    right: { pageId: "personal-loan", label: "Finance with a loan" },
    note: "A purchase funded from savings versus the same purchase financed with a personal loan.",
  },
  {
    id: "lease-vs-buy",
    label: "Lease vs. buy a car",
    left: { pageId: "auto-lease", label: "Lease" },
    right: { pageId: "auto-loan", label: "Buy with a loan" },
    note: "Compare monthly cash flow and the total cost of each route.",
  },
  {
    id: "traditional-vs-roth-ira",
    label: "Traditional vs. Roth IRA",
    left: { pageId: "roth-vs-traditional", label: "Traditional IRA" },
    right: { pageId: "roth-vs-traditional", label: "Roth IRA" },
    note: "The page computes both paths; use one side for the traditional assumption and one for Roth.",
  },
  {
    id: "roth-401k-vs-traditional",
    label: "Roth 401(k) vs. traditional",
    left: { pageId: "roth-401k", label: "Roth 401(k)" },
    right: { pageId: "roth-vs-traditional", label: "Traditional IRA" },
    note: "Compare the workplace Roth path with a traditional IRA using the same contribution budget.",
  },
  {
    id: "present-vs-future-value",
    label: "Present vs. future value",
    left: { pageId: "tvm", label: "Present value" },
    right: { pageId: "tvm", label: "Future value" },
    note: "Use the TVM workbench twice to compare a lump sum today with a value in the future.",
  },
  {
    id: "gas-vs-ev",
    label: "Gas vs. EV",
    left: { pageId: "fuel-ev", label: "Gas vehicle" },
    right: { pageId: "fuel-ev", label: "Electric vehicle" },
    note: "The fuel page models both; use one side for the gas assumptions and one for the EV assumptions.",
  },
  {
    id: "new-vs-used-car",
    label: "New vs. used car",
    left: { pageId: "vehicle-cost", label: "New vehicle" },
    right: { pageId: "vehicle-cost", label: "Used vehicle" },
    note: "Change purchase price, depreciation and expected resale on each side.",
  },
  {
    id: "high-vs-low-deductible",
    label: "High vs. low deductible health plan",
    left: { pageId: "health-plan", label: "Plan A" },
    right: { pageId: "health-plan", label: "Plan B" },
    note: "The health-plan page already compares two plans; use each side for one plan's inputs.",
  },
  {
    id: "529-vs-taxable",
    label: "529 vs. taxable investing",
    left: { pageId: "college-savings", label: "529 plan" },
    right: { pageId: "investing", label: "Taxable investing" },
    note: "Compare the education account with a taxable growth projection at the same contribution.",
  },
  {
    id: "claim-62-vs-70",
    label: "Social Security at 62 vs. 70",
    left: { pageId: "social-security", label: "Claim at 62" },
    right: { pageId: "social-security", label: "Claim at 70" },
    note: "Set claiming age to 62 on the left and 70 on the right; keep earnings and life expectancy equal.",
  },
  {
    id: "retire-early-vs-later",
    label: "Retire early vs. work longer",
    left: { pageId: "fire", label: "Retire early" },
    right: { pageId: "fire", label: "Work longer" },
    note: "Change the target age or spending on each side to see the trade-off.",
  },
  {
    id: "w2-vs-1099",
    label: "W-2 vs. 1099",
    left: { pageId: "self-employment", label: "W-2 employee" },
    right: { pageId: "self-employment", label: "1099 contractor" },
    note: "Compare salary and benefits with contractor revenue, expenses and self-employment tax.",
  },
  {
    id: "payoff-vs-invest",
    label: "Pay off the mortgage vs. invest",
    left: { pageId: "home-equity-decisions", label: "Pay off the mortgage" },
    right: { pageId: "home-equity-decisions", label: "Invest the cash" },
    note: "The home-equity decisions page models both paths; use one side for each assumption.",
  },
  {
    id: "standard-vs-idr",
    label: "Standard vs. income-driven repayment",
    left: { pageId: "student-loan-repayment", label: "Standard repayment" },
    right: { pageId: "student-loan-repayment", label: "Income-driven repayment" },
    note: "Keep the balance and income equal, then compare payments and total paid.",
  },
  {
    id: "term-vs-permanent",
    label: "Term vs. permanent life insurance",
    left: { pageId: "life-insurance", label: "Term coverage" },
    right: { pageId: "life-insurance", label: "Permanent coverage" },
    note: "Compare the coverage need with the cost assumptions for each policy type.",
  },
  {
    id: "15-vs-30-mortgage",
    label: "15-year vs. 30-year mortgage",
    left: { pageId: "mortgage", label: "15-year mortgage" },
    right: { pageId: "mortgage", label: "30-year mortgage" },
    note: "Use the same loan amount and rate; change only the term on each side.",
  },
  {
    id: "auto-refinance-vs-keep",
    label: "Auto refinance vs. keep",
    left: { pageId: "auto-refinance", label: "Refinance the auto loan" },
    right: { pageId: "auto-loan", label: "Keep the current auto loan" },
    note: "Compare the new payment and total interest with the loan you already have.",
  },
];

export function getScenario(id) {
  return COMPARE_SCENARIOS.find((scenario) => scenario.id === id) || COMPARE_SCENARIOS[0];
}

export function scenarioPageIds(scenario) {
  return [scenario.left.pageId, scenario.right.pageId];
}

function categoryName(page) {
  return CATEGORIES.find((category) => category.id === page.category)?.name || "Calculator";
}

function fieldHTML(field, side) {
  const id = `cmp-${side}-${field.key}`;
  const prefix = field.prefix || (field.type === "money" ? "$" : "");
  const suffix = field.suffix ?? (field.type === "percent" ? "%" : "");
  const step = field.step ?? (field.type === "percent" ? 0.1 : 1);
  const min = field.min ?? (field.type === "percent" ? 0 : 0);
  let control;

  if (field.type === "select") {
    control = `<div class="control"><select id="${id}" data-cmp-side="${side}" data-cmp-key="${escapeHTML(
      field.key
    )}" data-cmp-role="select" ${field.cast ? `data-cast="${escapeHTML(field.cast)}"` : ""} aria-label="${escapeHTML(
      field.label
    )}">${(field.options || [])
      .map(
        (option) =>
          `<option value="${escapeHTML(option.value)}" ${
            String(option.value) === String(field.value) ? "selected" : ""
          }>${escapeHTML(option.label)}</option>`
      )
      .join("")}</select></div>`;
  } else if (field.type === "toggle") {
    control = `<label class="switch"><input type="checkbox" id="${id}" data-cmp-side="${side}" data-cmp-key="${escapeHTML(
      field.key
    )}" data-cmp-role="toggle" ${field.value ? "checked" : ""} aria-label="${escapeHTML(
      field.label
    )}" /><span class="track"></span></label>`;
  } else if (field.type === "textarea") {
    control = `<div class="control control-area"><textarea id="${id}" data-cmp-side="${side}" data-cmp-key="${escapeHTML(
      field.key
    )}" data-cmp-role="text" rows="${field.rows || 5}" spellcheck="false">${escapeHTML(
      field.value ?? ""
    )}</textarea></div>`;
  } else if (field.type === "text") {
    control = `<div class="control"><input id="${id}" data-cmp-side="${side}" data-cmp-key="${escapeHTML(
      field.key
    )}" data-cmp-role="text" type="text" value="${escapeHTML(field.value ?? "")}" maxlength="${
      field.maxlength || 80
    }" aria-label="${escapeHTML(field.label)}" /></div>`;
  } else if (field.type === "date") {
    control = `<div class="control"><input id="${id}" data-cmp-side="${side}" data-cmp-key="${escapeHTML(
      field.key
    )}" data-cmp-role="date" type="date" value="${escapeHTML(field.value ?? "")}" aria-label="${escapeHTML(
      field.label
    )}" /></div>`;
  } else {
    control = `<div class="control">${prefix ? `<span class="affix">${prefix}</span>` : ""}<input id="${id}" data-cmp-side="${side}" data-cmp-key="${escapeHTML(
      field.key
    )}" data-cmp-role="number" type="number" inputmode="decimal" value="${escapeHTML(
      field.value
    )}" step="${step}" ${min !== null ? `min="${min}"` : ""} ${
      field.max !== undefined ? `max="${field.max}"` : ""
    } aria-label="${escapeHTML(field.label)}" />${suffix ? `<span class="affix">${suffix}</span>` : ""}</div>`;
  }

  return `<div class="cmp-field"><label class="cmp-field-label" for="${id}">${escapeHTML(
    field.label
  )}</label>${control}</div>`;
}

function initialState(page) {
  return Object.fromEntries((page.fields || []).map((field) => [field.key, field.value]));
}

function readField(field, input) {
  if (field.type === "toggle") return Boolean(input.checked);
  if (field.type === "select") {
    if (field.cast === "string") return String(input.value);
    const number = Number(input.value);
    return Number.isFinite(number) ? number : field.value;
  }
  if (field.type === "text" || field.type === "textarea" || field.type === "date") return input.value;
  if (input.value === "") return field.value;
  const number = Number(input.value);
  return Number.isFinite(number) ? number : field.value;
}

function outputHTML(page, state) {
  let output;
  try {
    output = page.compute({ ...state });
  } catch (error) {
    return `<div class="callout">This calculator could not run with those inputs.</div>`;
  }

  const warning = (output.warnings || [])[0];
  return `<div class="cmp-output">
    <p class="cmp-output-label">${escapeHTML(output.hero?.label || "Result")}</p>
    <p class="cmp-output-value">${escapeHTML(output.hero?.value || "—")}</p>
    ${output.hero?.note ? `<p class="cmp-output-note">${escapeHTML(output.hero.note)}</p>` : ""}
    ${
      warning
        ? `<p class="cmp-warning">${escapeHTML(warning)}</p>`
        : ""
    }
    <div class="breakdown cmp-breakdown">
      ${(output.rows || [])
        .slice(0, 3)
        .map(
          (row) =>
            `<div class="brow"><span>${escapeHTML(row.label)}</span><span class="val">${escapeHTML(
              row.value
            )}</span></div>`
        )
        .join("")}
    </div>
  </div>`;
}

function sideHTML(page, scenarioSide, side) {
  if (!page) {
    return `<section class="panel compare-side"><p class="callout">This calculator is not available yet.</p></section>`;
  }

  return `<section class="panel compare-side" data-cmp-side-panel="${side}">
    <div class="cmp-side-head">
      <span class="cmp-kicker">${side === "left" ? "OPTION A" : "OPTION B"}</span>
      <h3>${escapeHTML(scenarioSide.label)}</h3>
      <a class="cmp-open" href="#/${escapeHTML(page.id)}">${escapeHTML(
        page.navTitle || page.title
      )} <span aria-hidden="true">↗</span></a>
    </div>
    <form class="cmp-form" autocomplete="off" onsubmit="return false">
      ${(page.fields || []).map((field) => fieldHTML(field, side)).join("")}
    </form>
    <div class="cmp-output-wrap" id="cmp-output-${side}">${outputHTML(
      page,
      initialState(page)
    )}</div>
  </section>`;
}

export default {
  id: "compare-scenarios",
  navTitle: "Compare scenarios",
  title: "Compare Two Financial Scenarios",
  category: "planning",
  icon: "scale",
  blurb: "Put two calculators or two sets of assumptions side by side.",
  lede: "A decision is easier when the alternatives sit next to each other. Pick one of 19 common money decisions, then edit either side independently. The comparison shows each calculator's headline result and first few rows, with a link to the full page for the assumptions.",

  render(view, pages) {
    const byId = new Map(pages.map((page) => [page.id, page]));
    const initial = getScenario(location.hash.split("?")[1]?.replace(/^scenario=/, ""));

    view.innerHTML = `<div class="page compare-page">
      <style>
        .compare-page .compare-picker { margin: 0 0 18px; }
        .compare-page .compare-picker .control { max-width: 560px; }
        .compare-page .compare-grid { display: grid; grid-template-columns: 1fr; gap: 18px; align-items: start; }
        .compare-page .compare-side { padding: 20px; min-width: 0; }
        .compare-page .cmp-side-head { display: flex; flex-direction: column; gap: 4px; padding-bottom: 12px; border-bottom: 1px solid var(--line); margin-bottom: 12px; }
        .compare-page .cmp-kicker { font-size: 10px; letter-spacing: 0.14em; font-weight: 600; color: var(--green); }
        .compare-page .cmp-side-head h3 { font-family: var(--serif); font-size: 26px; font-weight: 400; margin: 0; }
        .compare-page .cmp-open { font-size: 12px; color: var(--muted); text-decoration: none; }
        .compare-page .cmp-open:hover { color: var(--green); }
        .compare-page .cmp-form { display: grid; gap: 10px; }
        .compare-page .cmp-field { display: grid; gap: 5px; min-width: 0; }
        .compare-page .cmp-field-label { font-size: 12px; font-weight: 500; color: var(--ink-soft); }
        .compare-page .cmp-field .control { height: auto; min-height: 40px; }
        .compare-page .cmp-field textarea { min-height: 110px; resize: vertical; }
        .compare-page .cmp-output { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); }
        .compare-page .cmp-output-label { font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); margin: 0 0 2px; }
        .compare-page .cmp-output-value { font-family: var(--serif); font-size: 38px; line-height: 1; margin: 0 0 4px; }
        .compare-page .cmp-output-note { font-size: 12px; color: var(--muted); margin: 0 0 10px; }
        .compare-page .cmp-warning { font-size: 11.5px; color: var(--amber-ink); background: var(--amber-soft); border: 1px solid var(--amber-line); border-radius: 8px; padding: 8px 10px; margin: 8px 0; }
        .compare-page .cmp-breakdown { margin-top: 8px; }
        .compare-page .compare-note { margin: 0 0 18px; color: var(--ink-soft); font-size: 13px; max-width: 76ch; }
        .compare-page .compare-help { margin-top: 18px; font-size: 12px; color: var(--muted); }
        @media (min-width: 900px) {
          .compare-page .compare-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
      </style>

      <header class="page-head">
        <p class="eyebrow">${escapeHTML(categoryNameByPage(pages, "compare-scenarios"))}</p>
        <h1>Compare two financial scenarios</h1>
        <p class="lede">Pick a common decision, then edit each side independently. Both calculators run locally; nothing is sent anywhere.</p>
      </header>

      <section class="panel compare-picker" aria-label="Choose a comparison">
        <label for="compare-scenario" class="group-title">Comparison</label>
        <div class="control" style="margin-top: 6px">
          <select id="compare-scenario">${COMPARE_SCENARIOS.map(
            (scenario) =>
              `<option value="${escapeHTML(scenario.id)}" ${
                scenario.id === initial.id ? "selected" : ""
              }>${escapeHTML(scenario.label)}</option>`
          ).join("")}</select>
        </div>
        <p class="compare-note" id="compare-note" style="margin: 10px 0 0">${escapeHTML(
          initial.note
        )}</p>
      </section>

      <div class="compare-grid" id="compare-grid"></div>
      <p class="compare-help">The two sides are independent. Matching the inputs you want held constant — income, balance, years, tax rate — is what makes the comparison meaningful. Each result keeps the assumptions of its own calculator.</p>
    </div>`;

    const select = view.querySelector("#compare-scenario");
    const note = view.querySelector("#compare-note");
    const grid = view.querySelector("#compare-grid");
    let scenario = initial;
    let pagesState = {
      left: byId.get(scenario.left.pageId),
      right: byId.get(scenario.right.pageId),
    };
    let state = {
      left: pagesState.left ? initialState(pagesState.left) : {},
      right: pagesState.right ? initialState(pagesState.right) : {},
    };

    function paint() {
      scenario = getScenario(select.value);
      pagesState = {
        left: byId.get(scenario.left.pageId),
        right: byId.get(scenario.right.pageId),
      };
      state = {
        left: pagesState.left ? initialState(pagesState.left) : {},
        right: pagesState.right ? initialState(pagesState.right) : {},
      };
      note.textContent = scenario.note;
      grid.innerHTML =
        sideHTML(pagesState.left, scenario.left, "left") +
        sideHTML(pagesState.right, scenario.right, "right");
    }

    function sync(event) {
      const input = event.target.closest("[data-cmp-key]");
      if (!input || !grid.contains(input)) return;
      const side = input.dataset.cmpSide;
      const page = pagesState[side];
      const field = page?.fields?.find((entry) => entry.key === input.dataset.cmpKey);
      if (!page || !field) return;
      state[side][field.key] = readField(field, input);
      const output = grid.querySelector(`#cmp-output-${side}`);
      if (output) output.innerHTML = outputHTML(page, state[side]);
    }

    select.addEventListener("change", paint);
    grid.addEventListener("input", sync);
    grid.addEventListener("change", sync);
    paint();
  },
};

function categoryNameByPage(pages, id) {
  const page = pages.find((entry) => entry.id === id);
  return page ? categoryName(page) : "Planning & taxes";
}
