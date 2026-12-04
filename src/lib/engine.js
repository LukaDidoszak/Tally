import { chartHTML } from "./chart.js";
import { escapeHTML } from "./format.js";
import { decorateLabel } from "./glossary.js";
import { filterSelectOptions } from "./select.js";
import {
  applyStateToForm,
  clearSavedParams,
  decodeState,
  encodeState,
  loadSavedParams,
  saveParams,
} from "./scenario.js";

let cleanup = null;

/** Clamp a numeric field value, using its initial value when the input is blank. */
export function normalizeNumberValue(field, rawValue) {
  const fallback = Number(field.value);
  let value = rawValue === "" ? fallback : Number(rawValue);
  if (!Number.isFinite(value)) value = Number.isFinite(fallback) ? fallback : 0;

  const min = field.min ?? -Infinity;
  const max = field.max ?? Infinity;
  return Math.min(max, Math.max(min, value));
}

export function unmountCalculator() {
  if (cleanup) cleanup();
  cleanup = null;
}

function currentQuery() {
  const hash = window.location.hash || "";
  const index = hash.indexOf("?");
  return index === -1 ? "" : hash.slice(index + 1);
}

function baseHash(pageId) {
  const hash = window.location.hash || "";
  const index = hash.indexOf("?");
  return index === -1 ? hash || `#/${pageId}` : hash.slice(0, index);
}

/** Render a page's inputs and wire live recalculation, charts and tables. */
export function mountCalculator(page) {
  const view = document.getElementById("view");
  const form = view.querySelector("#calc-form");
  const results = view.querySelector("#result-body");
  const charts = view.querySelector("#charts");
  const table = view.querySelector("#table");
  const notes = view.querySelector("#notes");

  if (!form || !results) return;

  const state = {};
  page.fields.forEach((field) => {
    state[field.key] = field.value;
  });

  const query = currentQuery();
  const urlState = decodeState(page.fields, query);
  let restoredSaved = false;

  if (Object.keys(urlState).length > 0) {
    Object.assign(state, urlState);
  } else if (!query) {
    const saved = loadSavedParams(page.id);
    if (saved) {
      const savedState = decodeState(page.fields, saved);
      if (Object.keys(savedState).length > 0) {
        Object.assign(state, savedState);
        restoredSaved = true;
      }
    }
  }

  applyStateToForm(form, page.fields, state);
  syncFieldVisibility();

  function syncFieldVisibility() {
    page.fields.forEach((field) => {
      if (typeof field.showWhen !== "function") return;
      const wrapper = form.querySelector(`[data-field-key="${field.key}"]`);
      if (wrapper) wrapper.hidden = !field.showWhen({ ...state });
    });
  }

  function syncFieldLabels() {
    if (typeof page.syncFields !== "function") return;
    try {
      page.syncFields({ form, state: { ...state } });
    } catch (error) {
      console.error("Field sync failed", error);
    }
  }

  syncFieldLabels();

  function syncPair(key, role, value) {
    form.querySelectorAll(`[data-key="${key}"]`).forEach((el) => {
      if (el.dataset.role === role) return;
      if (el.type === "number" || el.type === "range") {
        if (Number(el.value) !== Number(value)) el.value = String(value);
      }
    });
  }

  let urlTimer = 0;
  let statusTimer = 0;

  function setStatus(message) {
    const status = form.querySelector(".scenario-status");
    if (!status) return;
    status.textContent = message;
    window.clearTimeout(statusTimer);
    if (message) {
      statusTimer = window.setTimeout(() => {
        status.textContent = "";
      }, 2800);
    }
  }

  function flushUrl() {
    window.clearTimeout(urlTimer);
    urlTimer = 0;
    const params = encodeState(page.fields, state);
    const next = `${baseHash(page.id)}${params ? `?${params}` : ""}`;
    if (window.location.hash !== next) {
      try {
        window.history.replaceState(null, "", next);
      } catch (error) {
        /* history can be restricted; the calculator still works */
      }
    }
  }

  function scheduleUrl() {
    window.clearTimeout(urlTimer);
    urlTimer = window.setTimeout(flushUrl, 220);
  }

  form.addEventListener("input", (event) => {
    const el = event.target;
    if (el.dataset.filterFor) {
      const select = form.querySelector(`#${el.dataset.filterFor}`);
      filterSelectOptions(select, el.value);
      return;
    }

    const key = el.dataset.key;
    if (!key) return;
    const role = el.dataset.role;
    let value;

    if (role === "toggle") {
      value = el.checked;
    } else if (role === "text") {
      value = el.value;
    } else if (role === "select") {
      value = el.dataset.cast === "string" ? el.value : Number(el.value);
    } else if (role === "date") {
      value = el.value;
      if (!value) return;
    } else {
      if (el.value === "") return;
      const parsed = Number(el.value);
      if (!Number.isFinite(parsed)) return;
      value = parsed;
    }

    state[key] = value;
    if (role === "range" || role === "number") syncPair(key, role, value);
    syncFieldVisibility();
    syncFieldLabels();
    scheduleUrl();
    schedule();
  });

  form.addEventListener("change", (event) => {
    const el = event.target;
    const field = page.fields.find((entry) => entry.key === el?.dataset?.key);
    if (!field?.normalizeOnChange || (field.type !== "number" && field.type !== "money")) return;

    const value = normalizeNumberValue(field, el.value);

    if (el.value !== String(value)) {
      el.value = String(value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });

  let timer = 0;
  let lastOutput = null;
  let resizeTimer = 0;

  function paint(output) {
    results.innerHTML = resultsHTML(output);

    const width = Math.max(300, charts.clientWidth || 720);
    if (output.charts && output.charts.length) {
      charts.innerHTML = output.charts
        .map((chart) => chartHTML({ height: 246, ...chart }, width))
        .join("");
    } else {
      charts.innerHTML = "";
    }

    table.innerHTML =
      output.tables && output.tables.length
        ? output.tables.map(tableHTML).join("")
        : output.table
          ? tableHTML(output.table)
          : "";
    notes.innerHTML = notesHTML(output.notes);
  }

  function recompute() {
    timer = 0;
    let output;
    try {
      output = page.compute({ ...state });
    } catch (error) {
      console.error("Calculation failed", error);
      results.innerHTML = `<div class="callout">Something went wrong with those numbers. Try adjusting the inputs.</div>`;
      charts.innerHTML = "";
      table.innerHTML = "";
      return;
    }
    lastOutput = output;
    paint(output);
  }

  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(recompute, 40);
  }

  function resetState() {
    clearSavedParams(page.id);
    Object.keys(state).forEach((key) => {
      delete state[key];
    });
    page.fields.forEach((field) => {
      state[field.key] = field.value;
    });
    form.querySelectorAll("[data-filter-for]").forEach((input) => {
      input.value = "";
    });
    applyStateToForm(form, page.fields, state);
    form.querySelectorAll("select[data-key]").forEach((select) => {
      filterSelectOptions(select, "");
    });
    syncFieldVisibility();
    syncFieldLabels();
    schedule();
    flushUrl();
    setStatus("Reset to defaults");
  }

  function addScenarioControls() {
    if (form.querySelector(".scenario-actions")) return;
    const actions = document.createElement("div");
    actions.className = "scenario-actions";
    actions.innerHTML = `
      <button class="btn ghost btn-small" type="button" data-scenario="copy">Copy link</button>
      <button class="btn ghost btn-small" type="button" data-scenario="save">Save</button>
      <button class="btn ghost btn-small" type="button" data-scenario="reset">Reset</button>
      <span class="scenario-status" role="status" aria-live="polite"></span>
    `;
    const title = form.querySelector(".panel-title");
    if (title) title.insertAdjacentElement("afterend", actions);
    else form.prepend(actions);

    actions.querySelector('[data-scenario="copy"]')?.addEventListener("click", async () => {
      flushUrl();
      const url = window.location.href;
      const fallbackCopy = () => {
        const area = document.createElement("textarea");
        area.value = url;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        try {
          area.select();
          return document.execCommand("copy");
        } finally {
          area.remove();
        }
      };
      try {
        let copied = false;
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(url);
            copied = true;
          } catch (error) {
            copied = fallbackCopy();
          }
        } else {
          copied = fallbackCopy();
        }
        setStatus(copied ? "Link copied" : "Copy failed — select the address bar");
      } catch (error) {
        setStatus("Copy failed — select the address bar");
      }
    });

    actions.querySelector('[data-scenario="save"]')?.addEventListener("click", () => {
      const saved = saveParams(page.id, encodeState(page.fields, state));
      setStatus(saved ? "Saved on this device" : "Could not save");
    });

    actions.querySelector('[data-scenario="reset"]')?.addEventListener("click", resetState);

    if (restoredSaved) setStatus("Saved scenario restored");
  }

  addScenarioControls();
  flushUrl();

  function onResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (lastOutput) paint(lastOutput);
    }, 180);
  }

  function onTheme() {
    if (lastOutput) paint(lastOutput);
  }

  function openDetailsForPrint() {
    document.querySelectorAll("details").forEach((details) => {
      details.open = true;
    });
  }

  window.addEventListener("resize", onResize);
  window.addEventListener("tally:theme", onTheme);
  window.addEventListener("beforeprint", openDetailsForPrint);
  cleanup = () => {
    window.removeEventListener("resize", onResize);
    window.removeEventListener("tally:theme", onTheme);
    window.removeEventListener("beforeprint", openDetailsForPrint);
    window.clearTimeout(resizeTimer);
    window.clearTimeout(timer);
    window.clearTimeout(urlTimer);
    window.clearTimeout(statusTimer);
  };

  recompute();
}

/** The editable input list for a calculator page. */
export function fieldsHTML(fields) {
  const groups = [];
  for (const field of fields) {
    const name = field.group || "Inputs";
    let group = groups.find((g) => g.name === name);
    if (!group) {
      group = { name, fields: [] };
      groups.push(group);
    }
    group.fields.push(field);
  }

  return groups
    .map(
      (group) => `<div class="field-group">
        <h3 class="group-title">${group.name}</h3>
        ${group.fields.map(fieldHTML).join("")}
      </div>`
    )
    .join("");
}

function fieldHTML(field) {
  const id = `f-${field.key}`;
  const prefix = field.prefix || (field.type === "money" ? "$" : "");
  const suffix = field.suffix ?? (field.type === "percent" ? "%" : "");
  const step = field.step ?? (field.type === "percent" ? 0.1 : 1);
  const min = field.min ?? (field.type === "percent" ? 0 : 0);
  const hintClass = field.hintTone === "strong" ? " hint-strong" : "";
  const search = field.searchable
    ? `<input class="select-search" type="search" data-filter-for="${id}" placeholder="${escapeHTML(
        field.searchPlaceholder || "Search options…"
      )}" aria-label="Search ${escapeHTML(field.label)}" autocomplete="off" />`
    : "";

  let control;
  if (field.type === "select") {
    control = `<div class="control"><select id="${id}" data-key="${field.key}" data-role="select" ${
      field.cast ? `data-cast="${field.cast}"` : ""
    } aria-label="${field.label}">${field.options
      .map(
        (option) =>
          `<option value="${option.value}" ${String(option.value) === String(field.value) ? "selected" : ""}>${option.label}</option>`
      )
      .join("")}</select></div>`;
  } else if (field.type === "date") {
    control = `<div class="control"><input id="${id}" data-key="${field.key}" data-role="date" type="date" value="${field.value}" aria-label="${field.label}" aria-describedby="${field.hint ? id + "-hint" : ""}" /></div>`;
  } else if (field.type === "text") {
    control = `<div class="control"><input id="${id}" data-key="${field.key}" data-role="text" type="text" value="${escapeHTML(field.value ?? "")}" placeholder="${escapeHTML(field.placeholder || "")}" maxlength="${field.maxlength || 60}" autocomplete="off" aria-label="${field.label}" ${
      field.hint ? `aria-describedby="${id}-hint"` : ""
    } /></div>`;
  } else if (field.type === "textarea") {
    control = `<div class="control control-area"><textarea id="${id}" data-key="${field.key}" data-role="text" rows="${field.rows || 6}" placeholder="${escapeHTML(field.placeholder || "")}" maxlength="${field.maxlength || 4000}" spellcheck="false" aria-label="${field.label}" ${
      field.hint ? `aria-describedby="${id}-hint"` : ""
    }>${escapeHTML(field.value ?? "")}</textarea></div>`;
  } else if (field.type === "toggle") {
    return `<div class="field" data-field-key="${field.key}"${field.showWhen ? " hidden" : ""}>
      <div class="switch-row">
        <span id="${id}-label">${decorateLabel(field.label)}</span>
        <label class="switch">
          <input type="checkbox" id="${id}" data-key="${field.key}" data-role="toggle" ${
            field.value ? "checked" : ""
          } aria-labelledby="${id}-label" />
          <span class="track"></span>
        </label>
      </div>
      ${field.hint ? `<p class="hint${hintClass}">${field.hint}</p>` : ""}
    </div>`;
  } else {
    control = `<div class="control">
      ${prefix ? `<span class="affix">${prefix}</span>` : ""}
      <input
        id="${id}"
        data-key="${field.key}"
        data-role="number"
        type="number"
        inputmode="decimal"
        value="${field.value}"
        step="${step}"
        ${min !== null ? `min="${min}"` : ""}
        ${field.max !== undefined ? `max="${field.max}"` : ""}
        aria-describedby="${field.hint ? `${id}-hint` : ""}"
      />
      ${suffix ? `<span class="affix">${suffix}</span>` : ""}
    </div>`;
  }

  return `<div class="field" data-field-key="${field.key}"${field.showWhen ? " hidden" : ""}>
    <label for="${id}">${decorateLabel(field.label)}</label>
    ${search}
    ${control}
    ${
      field.slider
        ? `<input class="range" type="range" data-key="${field.key}" data-role="range" min="${field.slider.min}" max="${field.slider.max}" step="${field.slider.step ?? step}" value="${field.value}" aria-label="${field.label} slider" />`
        : ""
    }
    ${field.hint ? `<p class="hint${hintClass}" id="${id}-hint">${field.hint}</p>` : ""}
  </div>`;
}

function warnIcon() {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 17H3z"/><path d="M12 9v5M12 17h.01"/></svg>`;
}

function linksHTML(links = []) {
  if (!links.length) return "";
  return `<section class="next-steps" aria-label="Take this further">
    <h3>Take this further</h3>
    <div class="next-grid">
      ${links
        .map((link) => {
          const external = /^https?:\/\//i.test(String(link.href));
          return `<a class="next-card" href="${escapeHTML(link.href)}"${
            external ? ' target="_blank" rel="noopener noreferrer"' : ""
          }>
            <span>${escapeHTML(link.label)}</span>
            ${link.description ? `<small>${escapeHTML(link.description)}</small>` : ""}
          </a>`;
        })
        .join("")}
    </div>
  </section>`;
}

function resultsHTML(output) {
  const warnings = (output.warnings || [])
    .map((warning) => `<div class="callout">${warnIcon()}<span>${warning}</span></div>`)
    .join("");

  const kpis = (output.kpis || [])
    .map(
      (kpi) => `<div class="kpi">
        <div class="kpi-label">${decorateLabel(kpi.label)}</div>
        <div class="kpi-value">${kpi.value}</div>
        ${kpi.note ? `<div class="kpi-note">${kpi.note}</div>` : ""}
      </div>`
    )
    .join("");

  const rows = (output.rows || [])
    .map(
      (row) =>
        `<div class="brow ${row.total ? "total" : ""} ${row.tone || ""}"><span>${decorateLabel(row.label)}</span><span class="val">${row.value}</span></div>`
    )
    .join("");

  return `    <div class="result-hero">
      <p class="rh-label">${decorateLabel(output.hero.label)}</p>
      <p class="rh-value">${output.hero.value}${
        output.hero.unit ? ` <small>${output.hero.unit}</small>` : ""
      }</p>
      ${output.hero.note ? `<p class="rh-note">${output.hero.note}</p>` : ""}
    </div>
    ${warnings}
    ${kpis ? `<div class="kpis${(output.kpis || []).length > 4 ? " kpis-wide" : ""}">${kpis}</div>` : ""}
    ${
      rows
        ? `<div class="breakdown"><h3>${output.breakdownTitle || "Breakdown"}</h3>${rows}</div>`
        : ""
    }
    ${linksHTML(output.links)}`;
}

export function tableHTML(table) {
  const columns = table.columns.map((column) =>
    decorateLabel(typeof column === "string" ? column : column.label)
  );
  const head = columns.map((label) => `<th scope="col">${label}</th>`).join("");
  const body = table.rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
    .join("");

  return `<details class="panel table-panel">
    <summary>
      <span>${table.title || "Yearly schedule"}</span>
      <span class="summary-right">${table.rows.length} rows
        <svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
      </span>
    </summary>
    <div class="table-scroll">
      <table>
        <thead><tr>${head}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  </details>`;
}

function notesHTML(notes = []) {
  if (!notes.length) {
    return `<p class="disclaimer">Estimates only. Nothing here is financial, tax or investment advice.</p>`;
  }
  return `<section class="notes" aria-label="Assumptions and notes">
    <h2>Assumptions &amp; notes</h2>
    <ul>${notes.map((note) => `<li>${note}</li>`).join("")}</ul>
    <p class="disclaimer">
      Tally runs entirely in your browser. Estimates depend on the assumptions above and are not a quote,
      guarantee or recommendation. Consider talking to a qualified financial, tax or legal professional
      before acting on these figures.
    </p>
  </section>`;
}
