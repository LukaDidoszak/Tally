const SAVED_PREFIX = "tally-scenario:";

function defaultValue(field) {
  return field.value;
}

function isToggle(field) {
  return field.type === "toggle";
}

function isNumeric(field) {
  return field.type === "number" || field.type === "money" || field.type === "percent";
}

function valuesMatch(field, left, right) {
  if (isToggle(field)) return Boolean(left) === Boolean(right);
  if (isNumeric(field)) {
    const a = Number(left);
    const b = Number(right);
    return Number.isFinite(a) && Number.isFinite(b) ? a === b : String(left) === String(right);
  }
  return String(left ?? "") === String(right ?? "");
}

/** Serialize only values that differ from the page defaults. */
export function encodeState(fields, state) {
  const params = new URLSearchParams();
  fields.forEach((field) => {
    if (!(field.key in state)) return;
    const value = state[field.key];
    if (valuesMatch(field, value, defaultValue(field))) return;

    if (isToggle(field)) {
      params.set(field.key, value ? "1" : "0");
    } else if (isNumeric(field)) {
      const number = Number(value);
      if (Number.isFinite(number)) params.set(field.key, String(number));
    } else {
      params.set(field.key, String(value ?? ""));
    }
  });
  return params.toString();
}

function decodeValue(field, raw) {
  if (isToggle(field)) {
    if (raw === "1" || raw === "true" || raw === "on") return true;
    if (raw === "0" || raw === "false" || raw === "off") return false;
    return undefined;
  }

  if (isNumeric(field)) {
    const number = Number(raw);
    if (!Number.isFinite(number)) return undefined;
    const min = field.min ?? -Infinity;
    const max = field.max ?? Infinity;
    return Math.min(max, Math.max(min, number));
  }

  if (field.type === "select") {
    const option = (field.options || []).find((entry) => String(entry.value) === raw);
    if (!option) return undefined;
    if (field.cast === "string") return String(option.value);
    const number = Number(option.value);
    return Number.isFinite(number) ? number : option.value;
  }

  if (field.type === "date") {
    return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : undefined;
  }

  const text = String(raw ?? "");
  return field.maxlength ? text.slice(0, field.maxlength) : text;
}

/** Decode a query string into a partial state object, ignoring invalid values. */
export function decodeState(fields, search) {
  const params = new URLSearchParams(search || "");
  const state = {};

  fields.forEach((field) => {
    if (!params.has(field.key)) return;
    const value = decodeValue(field, params.get(field.key));
    if (value !== undefined) state[field.key] = value;
  });

  return state;
}

/** Push a decoded state into the rendered form controls. */
export function applyStateToForm(form, fields, state) {
  if (!form) return;
  fields.forEach((field) => {
    if (!(field.key in state)) return;
    const value = state[field.key];
    form.querySelectorAll(`[data-key="${field.key}"]`).forEach((element) => {
      if (element.type === "checkbox") {
        element.checked = Boolean(value);
      } else if (element.tagName === "SELECT") {
        element.value = String(value);
      } else {
        element.value = value === null || value === undefined ? "" : String(value);
      }
    });
  });
}

export function scenarioKey(pageId) {
  return `${SAVED_PREFIX}${pageId}`;
}

export function loadSavedParams(pageId) {
  try {
    if (typeof localStorage === "undefined") return "";
    return localStorage.getItem(scenarioKey(pageId)) || "";
  } catch (error) {
    return "";
  }
}

export function saveParams(pageId, params) {
  try {
    if (typeof localStorage === "undefined") return false;
    localStorage.setItem(scenarioKey(pageId), params || "");
    return true;
  } catch (error) {
    return false;
  }
}

export function clearSavedParams(pageId) {
  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem(scenarioKey(pageId));
  } catch (error) {
    /* storage can be blocked; the page still works */
  }
}
