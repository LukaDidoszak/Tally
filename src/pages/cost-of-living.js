import {
  CATEGORIES,
  CITIES,
  findCity,
  monthlyBreakdown,
  budgetTotal,
  scaleBudget,
} from "../lib/city-costs.js";
import { escapeHTML, money, monthsLabel, pct } from "../lib/format.js";
import { estimateTakeHome, grossForTakeHome } from "../lib/take-home.js";
import { STATES } from "../lib/state-tax.js";
import { filterSelectOptions } from "../lib/select.js";

const CUSTOM_CITY_OPTION = { value: "custom", label: "Custom city…" };
const CITY_OPTIONS = [
  CUSTOM_CITY_OPTION,
  ...CITIES.map((city) => ({ value: city.id, label: city.name })),
];
const STATE_OPTIONS = [
  { value: "", label: "Select a state" },
  ...STATES.map((state) => ({ value: state.code, label: state.name })),
];
const CUSTOM_INDEX_HINT = "US average = 100. Used for housing and every other category.";
const CITY_FALLBACKS = { currentCity: "Your current city", newCity: "Your new city" };
const CITY_FIELD_KEYS = ["currentCity", "newCity"];
const BUDGET_KEYS = {
  housing: "currentHousing",
  groceries: "currentGroceries",
  transportation: "currentTransportation",
  utilities: "currentUtilities",
  healthcare: "currentHealthcare",
  other: "currentOther",
};
const BUDGET_DEFAULTS = {
  currentHousing: 1600,
  currentGroceries: 500,
  currentTransportation: 450,
  currentUtilities: 220,
  currentHealthcare: 250,
  currentOther: 350,
};

function customCityFields(prefix, sideLabel) {
  return [
    {
      key: `${prefix}CityName`,
      label: `${sideLabel} custom city name`,
      type: "text",
      value: "",
      placeholder: "e.g. Boise, ID",
      maxlength: 48,
      group: "The move",
    },
    {
      key: `${prefix}CityIndex`,
      label: `${sideLabel} custom overall cost index`,
      type: "number",
      value: 100,
      min: 1,
      max: 500,
      step: 1,
      normalizeOnChange: true,
      hintTone: "strong",
      hint: CUSTOM_INDEX_HINT,
      group: "The move",
    },
    {
      key: `${prefix}CityState`,
      label: `${sideLabel} state (for tax estimates)`,
      type: "select",
      value: "",
      cast: "string",
      options: STATE_OPTIONS,
      hint: "Used for state income tax in gross offers and for the estimated gross behind tax and home-affordability handoffs.",
      group: "The move",
    },
  ];
}

function cleanCityName(value, fallback) {
  const name = String(value || "").trim().replace(/\s+/g, " ").slice(0, 48);
  return name || fallback;
}

function clampIndex(value) {
  const index = Number(value);
  return Number.isFinite(index) ? Math.min(500, Math.max(1, index)) : 100;
}

function customCity(nameValue, indexValue, state, fallback) {
  const index = clampIndex(indexValue);
  return {
    id: "custom",
    name: cleanCityName(nameValue, fallback),
    state: state || "",
    overall: index,
    housing: index,
  };
}

function cityParts(key) {
  const prefix = key === "currentCity" ? "current" : "new";
  return {
    nameKey: `${prefix}CityName`,
    indexKey: `${prefix}CityIndex`,
    stateKey: `${prefix}CityState`,
    fallback: CITY_FALLBACKS[key],
  };
}

function resolveCity(id, name, index, state, fallback) {
  return id === "custom" ? customCity(name, index, state, fallback) : findCity(id);
}

function chartCityName(name) {
  return name.length > 20 ? `${name.slice(0, 19)}…` : name;
}

function signedMoney(value) {
  if (!Number.isFinite(Number(value))) return "—";
  const number = Number(value);
  if (Math.abs(number) < 1) return "$0";
  return `${number > 0 ? "+" : "-"}${money(Math.abs(number))}`;
}

function cityOptionMarkup(city, selected, size) {
  const annual = monthlyBreakdown(city, size).total * 12;
  const aliases = escapeHTML((city.aliases || []).join(" "));
  return `<option value="${city.id}" data-aliases="${aliases}"${
    city.id === selected ? " selected" : ""
  }>${city.name} — ${money(annual)}/yr</option>`;
}

function customOptionMarkup(selected) {
  return `<option value="${CUSTOM_CITY_OPTION.value}"${
    selected === CUSTOM_CITY_OPTION.value ? " selected" : ""
  }>${CUSTOM_CITY_OPTION.label}</option>`;
}

export function cityPresentation(key, state, size) {
  const { nameKey, indexKey, stateKey, fallback } = cityParts(key);
  const selected = String(state[key] ?? "");

  if (selected !== "custom") {
    return {
      selected,
      visible: false,
      indexKey,
      stateKey,
      optionText: CUSTOM_CITY_OPTION.label,
      title: "",
      hintText: "",
    };
  }

  const city = customCity(state[nameKey], state[indexKey], state[stateKey], fallback);
  const annual = monthlyBreakdown(city, size).total * 12;
  const costLabel = `${city.name} — ${money(annual)}/yr`;

  return {
    selected,
    visible: true,
    indexKey,
    stateKey,
    optionText: costLabel,
    title: costLabel,
    hintText: `US average = 100. At index ${city.overall}, about ${money(annual)} a year for a household of ${size}. This index drives housing and every other category.`,
  };
}

function setFieldHidden(form, key, hidden) {
  const field = form.querySelector(`[data-key="${key}"]`)?.closest(".field");
  if (field) field.hidden = hidden;
}

function setFieldLabel(form, key, text) {
  const field = form.querySelector(`[data-key="${key}"]`)?.closest(".field");
  const label = field?.querySelector("label");
  if (label) label.textContent = text;
}

function setCustomFieldVisibility(form, state) {
  for (const key of CITY_FIELD_KEYS) {
    const { nameKey, indexKey, stateKey } = cityParts(key);
    const visible = state[key] === "custom";
    for (const fieldKey of [nameKey, indexKey, stateKey]) {
      setFieldHidden(form, fieldKey, !visible);
    }
  }
}

function setIncomeModeVisibility(form, state) {
  const mode = state.incomeMode || "same";
  const grossMode = mode === "gross";
  const different = mode === "different";

  setFieldHidden(form, "income", grossMode);
  setFieldHidden(form, "newIncome", !different);
  setFieldHidden(form, "currentGross", !grossMode);
  setFieldHidden(form, "newGross", !grossMode);
  setFieldHidden(form, "filingStatus", !grossMode);
  setFieldHidden(form, "includeFica", !grossMode);

  setFieldLabel(form, "income", different ? "Current annual take-home pay" : "Annual take-home pay");
}

function setBudgetModeVisibility(form, state) {
  const custom = state.budgetMode === "custom";
  for (const key of Object.values(BUDGET_KEYS)) setFieldHidden(form, key, !custom);
  setFieldHidden(form, "newHousingOverride", !custom);
  setFieldHidden(form, "newHousing", !custom || !state.newHousingOverride);
}

function refreshGroupVisibility(form) {
  form.querySelectorAll(".field-group").forEach((group) => {
    const fields = Array.from(group.querySelectorAll(".field"));
    group.hidden = fields.length > 0 && fields.every((field) => field.hidden);
  });
}

function setCityHint(form, key, budgetMode) {
  const hint = form.querySelector(`#f-${key}-hint`);
  if (!hint) return;
  hint.textContent =
    budgetMode === "custom"
      ? "Menu estimates use the modeled basket; your budget below drives the results."
      : "Choose Custom city… to enter your own name and cost index. Menu costs use the modeled basket.";
}

function syncCityOptions(select, selected, size, sizeKey) {
  if (select.dataset.costSize === sizeKey) return;
  select.innerHTML = [
    customOptionMarkup(selected),
    ...CITIES.map((city) => cityOptionMarkup(city, selected, size)),
  ].join("");
  select.value = selected;
  select.dataset.costSize = sizeKey;
}

function budgetFromState(v, currentCity, newCity) {
  const amounts = {
    housing: Math.max(0, Number(v.currentHousing) || 0),
    groceries: Math.max(0, Number(v.currentGroceries) || 0),
    transportation: Math.max(0, Number(v.currentTransportation) || 0),
    utilities: Math.max(0, Number(v.currentUtilities) || 0),
    healthcare: Math.max(0, Number(v.currentHealthcare) || 0),
    other: Math.max(0, Number(v.currentOther) || 0),
    childcare: Math.max(0, Number(v.currentChildcare) || 0),
  };
  const current = { ...amounts, total: budgetTotal(amounts) };
  const next = scaleBudget(amounts, currentCity, newCity);
  const newHousing = Number(v.newHousing);
  if (v.newHousingOverride && Number.isFinite(newHousing) && newHousing >= 0) {
    next.housing = newHousing;
    next.total = budgetTotal(next);
  }
  return { current, next };
}

function handoffHref(path, params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  });
  return `#/${path}${query.toString() ? `?${query}` : ""}`;
}

export function buildHandoffLinks({
  grossMode,
  newCity,
  next,
  newTakeHome,
  newGross,
  filingStatus,
  includeFica = true,
}) {
  const links = [];
  const takeHome = Math.max(0, Number(newTakeHome) || 0);
  const status = filingStatus || "single";
  const stateText = newCity.state ? `${newCity.state} income tax` : "no state income tax";
  const statusText =
    { single: "single", married: "married filing jointly", hoh: "head of household" }[status] ||
    "single";
  const grossEquivalent = grossMode
    ? Math.max(0, Number(newGross) || 0)
    : takeHome > 0
      ? grossForTakeHome(takeHome, {
          state: newCity.state,
          status,
          includeFica: Boolean(includeFica),
        })
      : 0;

  if (grossEquivalent > 0) {
    links.push({
      label: "Check the tax math",
      description: grossMode
        ? `Prefilled with ${money(grossEquivalent)} gross and ${stateText}.`
        : `Estimated from ${money(takeHome)} take-home; assumes ${statusText}, ${
            includeFica ? "FICA included" : "FICA excluded"
          }, no pre-tax contributions and ${stateText}.`,
      href: handoffHref("federal-tax", {
        grossIncome: Math.round(grossEquivalent),
        state: newCity.state || "none",
        status,
        k401: 0,
        ira: 0,
        hsa: 0,
        includeFica: includeFica ? 1 : 0,
      }),
    });
  }

  if (takeHome > 0) {
    links.push({
      label: `Build a monthly budget for ${newCity.name}`,
      description: "Prefilled with the new city's modeled housing, food, transport and utilities.",
      href: handoffHref("budget", {
        income: Math.round(takeHome / 12),
        housing: Math.round(next.housing),
        utilities: Math.round(next.utilities),
        groceries: Math.round(next.groceries),
        transportation: Math.round(next.transportation),
      }),
    });
  }

  links.push({
    label: `Size an emergency fund for ${newCity.name}`,
    description: "Prefilled with the modeled monthly essentials in the new city.",
    href: handoffHref("emergency-fund", {
      expenses: Math.round(next.total),
      months: 6,
    }),
  });

  if (grossEquivalent > 0) {
    links.push({
      label: "See what house that salary supports",
      description: grossMode
        ? `Prefilled with the new gross offer of ${money(grossEquivalent)}.`
        : `Uses an estimated ${money(grossEquivalent)} gross equivalent of your ${money(
            takeHome
          )} take-home (${statusText}, ${
            includeFica ? "FICA included" : "FICA excluded"
          }, no pre-tax contributions).`,
      href: handoffHref("home-affordability", { income: Math.round(grossEquivalent) }),
    });
  }

  return links;
}

export default {
  id: "cost-of-living",
  navTitle: "Cost of living",
  title: "Cost of Living & City Comparison",
  category: "budgeting",
  icon: "pin",
  blurb: "What life costs in two cities, and the salary that keeps pace.",
  lede:
    "The same salary buys very different lives in different places. Compare two cities, an offer, or your own monthly budget, and see the income needed to keep your standard of living. Every city menu shows a modeled annual cost, or you can enter your own city and cost index.",

  fields: [
    {
      key: "currentCity",
      label: "Current city",
      type: "select",
      value: "austin",
      cast: "string",
      options: CITY_OPTIONS,
      searchable: true,
      searchPlaceholder: `Search ${CITIES.length - 1} cities…`,
      hint: "Choose Custom city… to enter your own name and cost index. Menu costs use the modeled basket.",
      hintTone: "strong",
      group: "The move",
    },
    ...customCityFields("current", "Current"),
    {
      key: "newCity",
      label: "City you are considering",
      type: "select",
      value: "new-york",
      cast: "string",
      options: CITY_OPTIONS,
      searchable: true,
      searchPlaceholder: `Search ${CITIES.length - 1} cities…`,
      hint: "Choose Custom city… to enter your own name and cost index. Menu costs use the modeled basket.",
      group: "The move",
    },
    ...customCityFields("new", "New"),
    {
      key: "movingCosts",
      label: "One-time moving costs",
      type: "money",
      value: 0,
      min: 0,
      step: 250,
      normalizeOnChange: true,
      hint: "Add movers, deposits, travel, furnishing and a lease break to see the payback.",
      group: "The move",
    },

    {
      key: "incomeMode",
      label: "How are you comparing pay?",
      type: "select",
      value: "same",
      cast: "string",
      options: [
        { value: "same", label: "Same take-home pay in both cities" },
        { value: "different", label: "Different take-home pay in each city" },
        { value: "gross", label: "Compare gross offers after tax" },
      ],
      group: "Your income",
    },
    {
      key: "income",
      label: "Annual take-home pay",
      type: "money",
      value: 72000,
      min: 0,
      step: 1000,
      normalizeOnChange: true,
      hint: "After tax, in today's dollars.",
      group: "Your income",
      slider: { min: 20000, max: 300000, step: 1000 },
    },
    {
      key: "newIncome",
      label: "Take-home pay in the new city",
      type: "money",
      value: 72000,
      min: 0,
      step: 1000,
      normalizeOnChange: true,
      hint: "The amount you would actually receive after tax.",
      group: "Your income",
    },
    {
      key: "currentGross",
      label: "Current gross salary",
      type: "money",
      value: 95000,
      min: 0,
      step: 1000,
      normalizeOnChange: true,
      group: "Your income",
    },
    {
      key: "newGross",
      label: "New gross offer",
      type: "money",
      value: 110000,
      min: 0,
      step: 1000,
      normalizeOnChange: true,
      group: "Your income",
    },
    {
      key: "filingStatus",
      label: "Filing status",
      type: "select",
      value: "single",
      cast: "string",
      options: [
        { value: "single", label: "Single" },
        { value: "married", label: "Married filing jointly" },
        { value: "hoh", label: "Head of household" },
      ],
      group: "Your income",
    },
    {
      key: "includeFica",
      label: "Include FICA",
      type: "toggle",
      value: true,
      hint: "Social Security and Medicare, employee share.",
      group: "Your income",
    },

    {
      key: "householdSize",
      label: "Household size",
      type: "select",
      value: 1,
      options: [
        { value: 1, label: "1 person" },
        { value: 2, label: "2 people" },
        { value: 3, label: "3 people" },
        { value: 4, label: "4 people" },
        { value: 5, label: "5 people" },
      ],
      group: "Your budget",
    },
    {
      key: "budgetMode",
      label: "What should drive the costs?",
      type: "select",
      value: "modeled",
      cast: "string",
      options: [
        { value: "modeled", label: "Use the modeled basket" },
        { value: "custom", label: "Use my monthly budget" },
      ],
      hint: "Switching preloads the current city's modeled costs; replace them with what you actually pay. Custom amounts are household totals, so household size does not rescale them.",
      group: "Your budget",
    },
    {
      key: "currentChildcare",
      label: "Childcare (optional)",
      type: "money",
      value: 0,
      min: 0,
      step: 50,
      normalizeOnChange: true,
      hint: "Monthly. In the new city it scales with the overall index.",
      group: "Your budget",
    },
    {
      key: "currentHousing",
      label: "Housing",
      type: "money",
      value: BUDGET_DEFAULTS.currentHousing,
      min: 0,
      step: 50,
      normalizeOnChange: true,
      group: "Current city budget",
    },
    {
      key: "currentGroceries",
      label: "Groceries",
      type: "money",
      value: BUDGET_DEFAULTS.currentGroceries,
      min: 0,
      step: 25,
      normalizeOnChange: true,
      group: "Current city budget",
    },
    {
      key: "currentTransportation",
      label: "Transportation",
      type: "money",
      value: BUDGET_DEFAULTS.currentTransportation,
      min: 0,
      step: 25,
      normalizeOnChange: true,
      group: "Current city budget",
    },
    {
      key: "currentUtilities",
      label: "Utilities",
      type: "money",
      value: BUDGET_DEFAULTS.currentUtilities,
      min: 0,
      step: 10,
      normalizeOnChange: true,
      group: "Current city budget",
    },
    {
      key: "currentHealthcare",
      label: "Healthcare",
      type: "money",
      value: BUDGET_DEFAULTS.currentHealthcare,
      min: 0,
      step: 10,
      normalizeOnChange: true,
      group: "Current city budget",
    },
    {
      key: "currentOther",
      label: "Other spending",
      type: "money",
      value: BUDGET_DEFAULTS.currentOther,
      min: 0,
      step: 25,
      normalizeOnChange: true,
      group: "Current city budget",
    },
    {
      key: "newHousingOverride",
      label: "Set new-city housing separately",
      type: "toggle",
      value: false,
      hint: "Turn on to enter rent or mortgage, including $0.",
      group: "New city budget",
    },
    {
      key: "newHousing",
      label: "Housing in the new city",
      type: "money",
      value: 0,
      min: 0,
      step: 50,
      normalizeOnChange: true,
      hint: "Enter the rent or mortgage you expect to pay.",
      group: "New city budget",
    },
  ],

  syncFields({ form, state }) {
    const size = Number(state.householdSize) || 1;
    const sizeKey = String(size);

    setCustomFieldVisibility(form, state);
    setIncomeModeVisibility(form, state);
    setBudgetModeVisibility(form, state);
    refreshGroupVisibility(form);
    setCityHint(form, "currentCity", state.budgetMode);
    setCityHint(form, "newCity", state.budgetMode);

    const mode = String(state.budgetMode || "modeled");
    const previousMode = form.dataset.lastBudgetMode;
    form.dataset.lastBudgetMode = mode;
    if (mode === "custom" && previousMode && previousMode !== "custom") {
      const allDefault = Object.entries(BUDGET_DEFAULTS).every(([key, value]) => {
        const field = form.querySelector(`#f-${key}`);
        return field && Number(field.value) === value;
      });
      if (allDefault) {
        const currentCity = resolveCity(
          state.currentCity,
          state.currentCityName,
          state.currentCityIndex,
          state.currentCityState,
          CITY_FALLBACKS.currentCity
        );
        const modeled = monthlyBreakdown(currentCity, Number(state.householdSize) || 1);
        queueMicrotask(() => {
          if (form.querySelector("#f-budgetMode")?.value !== "custom") return;
          Object.entries(BUDGET_KEYS).forEach(([category, key]) => {
            const field = form.querySelector(`#f-${key}`);
            if (!field) return;
            field.value = String(Math.round(modeled[category]));
            field.dispatchEvent(new Event("input", { bubbles: true }));
          });
        });
      }
    }

    for (const key of CITY_FIELD_KEYS) {
      const select = form.querySelector(`[data-key="${key}"]`);
      if (!select) continue;

      const selected = String(state[key] ?? select.value);
      const presentation = cityPresentation(key, state, size);
      syncCityOptions(select, selected, size, sizeKey);

      if (presentation.visible) {
        const hint = form.querySelector(`#f-${presentation.indexKey}-hint`);
        if (hint) hint.textContent = presentation.hintText;
        select.title = presentation.title;
      } else {
        select.title = select.options[select.selectedIndex]?.textContent || "";
      }

      const customOption = select.querySelector(`option[value="${CUSTOM_CITY_OPTION.value}"]`);
      if (customOption) customOption.textContent = presentation.optionText;

      const filter = form.querySelector(`[data-filter-for="f-${key}"]`);
      if (filter) filterSelectOptions(select, filter.value);
    }
  },

  compute(v) {
    const currentCity = resolveCity(
      v.currentCity,
      v.currentCityName,
      v.currentCityIndex,
      v.currentCityState,
      CITY_FALLBACKS.currentCity
    );
    const newCity = resolveCity(
      v.newCity,
      v.newCityName,
      v.newCityIndex,
      v.newCityState,
      CITY_FALLBACKS.newCity
    );
    const currentName = escapeHTML(currentCity.name);
    const newName = escapeHTML(newCity.name);
    const currentChartName = escapeHTML(chartCityName(currentCity.name));
    const newChartName = escapeHTML(chartCityName(newCity.name));
    const size = Number(v.householdSize) || 1;
    const budgetMode = v.budgetMode === "custom";
    const grossMode = v.incomeMode === "gross";
    const different = v.incomeMode === "different";

    let current;
    let next;
    if (budgetMode) {
      const custom = budgetFromState(v, currentCity, newCity);
      current = custom.current;
      next = custom.next;
    } else {
      const childcare = Math.max(0, Number(v.currentChildcare) || 0);
      current = monthlyBreakdown(currentCity, size, { childcare });
      next = monthlyBreakdown(newCity, size, {
        childcare: childcare * (newCity.overall / (currentCity.overall || 100)),
      });
    }

    let currentTax = null;
    let newTax = null;
    let currentTakeHome;
    let newTakeHome;

    if (grossMode) {
      currentTax = estimateTakeHome({
        gross: v.currentGross,
        state: currentCity.state,
        status: v.filingStatus,
        includeFica: v.includeFica,
      });
      newTax = estimateTakeHome({
        gross: v.newGross,
        state: newCity.state,
        status: v.filingStatus,
        includeFica: v.includeFica,
      });
      currentTakeHome = currentTax.takeHome;
      newTakeHome = newTax.takeHome;
    } else {
      currentTakeHome = Math.max(0, v.income);
      newTakeHome = different ? Math.max(0, v.newIncome) : currentTakeHome;
    }

    const currentAnnual = current.total * 12;
    const nextAnnual = next.total * 12;
    const annualDifference = nextAnnual - currentAnnual;
    const monthlyIncome = currentTakeHome / 12;
    const newMonthlyIncome = newTakeHome / 12;
    const leftoverCurrent = monthlyIncome - current.total;
    const leftoverNew = newMonthlyIncome - next.total;
    const incomeGain = newTakeHome - currentTakeHome;
    const netAnnualGain = incomeGain - annualDifference;
    const movingCosts = Math.max(0, Number(v.movingCosts) || 0);
    const firstYearNet = netAnnualGain - movingCosts;
    const paybackMonths =
      movingCosts <= 0
        ? 0
        : netAnnualGain > 0
          ? movingCosts / (netAnnualGain / 12)
          : Infinity;
    const paybackLabel =
      movingCosts <= 0
        ? netAnnualGain > 0
          ? "Now"
          : "—"
        : Number.isFinite(paybackMonths)
          ? monthsLabel(paybackMonths)
          : "No payback";
    const savingsRate =
      newTakeHome > 0 ? (leftoverNew * 12 * 100) / newTakeHome : null;

    const sameLifestyleTakeHome =
      currentTakeHome > 0 && current.total > 0
        ? currentTakeHome * (next.total / current.total)
        : null;
    const sameDollarsTakeHome =
      currentTakeHome > 0 ? nextAnnual + (currentTakeHome - currentAnnual) : null;
    const paceGross =
      grossMode && sameLifestyleTakeHome !== null
        ? grossForTakeHome(sameLifestyleTakeHome, {
            state: newCity.state,
            status: v.filingStatus,
            includeFica: v.includeFica,
          })
        : null;
    const sameDollarsGross =
      grossMode && sameDollarsTakeHome !== null
        ? grossForTakeHome(sameDollarsTakeHome, {
            state: newCity.state,
            status: v.filingStatus,
            includeFica: v.includeFica,
          })
        : null;

    const sameCity =
      currentCity.id === newCity.id &&
      (currentCity.id !== "custom" ||
        (currentCity.name === newCity.name &&
          currentCity.overall === newCity.overall &&
          currentCity.housing === newCity.housing &&
          currentCity.state === newCity.state));

    const annualSummary =
      annualDifference === 0
        ? `The modeled annual cost is the same as in ${currentName}.`
        : `${annualDifference > 0 ? "Up" : "Down"} ${money(Math.abs(annualDifference))} a year from ${currentName}.`;
    const paceSummary =
      sameLifestyleTakeHome === null
        ? "Add take-home pay to see the salary needed to keep pace."
        : `You would need about ${money(sameLifestyleTakeHome)} take-home${
            grossMode && paceGross !== null ? ` (about ${money(paceGross)} gross)` : ""
          } to keep the same share of income left over.`;

    const hasChildcare = current.childcare > 0 || next.childcare > 0;
    const chartCategories = [
      ...CATEGORIES,
      ...(hasChildcare ? [{ key: "childcare", label: "Childcare" }] : []),
    ];
    const tableCategories = chartCategories;

    const costRows = tableCategories.map((category) => [
      category.label,
      money(current[category.key]),
      money(next[category.key]),
      `${next[category.key] - current[category.key] >= 0 ? "+" : "-"}${money(
        Math.abs(next[category.key] - current[category.key])
      )}`,
    ]);

    const costTable = {
      title: "Monthly cost by category",
      columns: ["Category", currentName, newName, "Monthly change"],
      rows: costRows,
    };

    const tables = [costTable];
    if (grossMode && currentTax && newTax) {
      tables.push({
        title: "Estimated taxes on the offers",
        columns: ["Line", currentName, newName],
        rows: [
          ["Gross salary", money(currentTax.gross), money(newTax.gross)],
          ["Federal income tax", money(currentTax.federal.tax), money(newTax.federal.tax)],
          [
            "State income tax",
            money(currentTax.state.tax),
            money(newTax.state.tax),
          ],
          ["FICA", money(currentTax.fica), money(newTax.fica)],
          ["Take-home pay", money(currentTax.takeHome), money(newTax.takeHome)],
        ],
      });
    }

    const rows = [
      { label: "Overall cost index", value: `${currentCity.overall} → ${newCity.overall}` },
      { label: "Housing index", value: `${currentCity.housing} → ${newCity.housing}` },
      ...tableCategories.map((category) => ({
        label: `${category.label} per month`,
        value: `${money(current[category.key])} → ${money(next[category.key])}`,
      })),
      { label: "Total monthly cost", value: `${money(current.total)} → ${money(next.total)}` },
      { label: "Total annual cost", value: `${money(currentAnnual)} → ${money(nextAnnual)}` },
      {
        label: "Annual cost change",
        value: annualDifference === 0 ? "No change" : signedMoney(annualDifference),
      },
      {
        label: grossMode ? "Current gross salary" : "Annual take-home pay",
        value: money(grossMode ? v.currentGross : currentTakeHome),
      },
      ...(grossMode
        ? [
            { label: "New gross offer", value: money(v.newGross) },
            { label: "Current take-home pay", value: money(currentTakeHome) },
            { label: "New take-home pay", value: money(newTakeHome) },
            { label: "Taxes on current salary", value: money(currentTax.totalTax) },
            { label: "Taxes on new offer", value: money(newTax.totalTax) },
          ]
        : [
            ...(different
              ? [{ label: "Take-home pay in the new city", value: money(newTakeHome) }]
              : []),
          ]),
      { label: "Monthly take-home (current)", value: money(monthlyIncome) },
      { label: "Monthly take-home (new)", value: money(newMonthlyIncome) },
      { label: "Left over in current city", value: money(leftoverCurrent) },
      { label: "Left over in the new city", value: money(leftoverNew) },
      {
        label: "Take-home to keep pace",
        value: sameLifestyleTakeHome === null ? "—" : money(sameLifestyleTakeHome),
      },
      {
        label: "Take-home for same dollars left over",
        value: sameDollarsTakeHome === null ? "—" : money(sameDollarsTakeHome),
      },
      ...(grossMode
        ? [
            {
              label: "Gross offer to keep pace",
              value: paceGross === null ? "—" : money(paceGross),
            },
            {
              label: "Gross offer for same dollars left over",
              value: sameDollarsGross === null ? "—" : money(sameDollarsGross),
            },
          ]
        : []),
      { label: "Annual income change", value: signedMoney(incomeGain) },
      { label: "Annual net change", value: signedMoney(netAnnualGain) },
      { label: "One-time moving costs", value: money(movingCosts) },
      {
        label: "First-year net after moving",
        value: signedMoney(firstYearNet),
        total: true,
      },
      { label: "Move pays back in", value: paybackLabel },
    ];

    const charts = [
      {
        type: "stacked",
        title: "Estimated monthly costs",
        subtitle: budgetMode
          ? "Your current-city budget, with the new city scaled by its indices."
          : "Housing uses the local housing index; the rest use the overall index and household size.",
        labels: [currentChartName, newChartName],
        fmt: "money",
        series: chartCategories.map((category) => ({
          name: category.label,
          values: [current[category.key], next[category.key]],
        })),
      },
      {
        type: "bar",
        title: "Annual take-home vs. modeled cost",
        subtitle: grossMode
          ? "Take-home is after estimated federal, state and FICA taxes."
          : "Take-home is the amount you entered.",
        labels: [currentChartName, newChartName],
        fmt: "money",
        series: [
          { name: "Take-home pay", values: [currentTakeHome, newTakeHome] },
          { name: "Modeled cost", values: [currentAnnual, nextAnnual], color: "var(--chart-2)" },
        ],
      },
    ];

    if (movingCosts > 0) {
      const paybackHorizon = Number.isFinite(paybackMonths)
        ? Math.ceil(paybackMonths / 6) * 6 + 6
        : 36;
      const horizon = Math.min(600, Math.max(12, paybackHorizon));
      const showsPayback = netAnnualGain > 0 && paybackMonths <= horizon;
      const labels = [];
      const values = [];
      for (let month = 0; month <= horizon; month += 6) {
        labels.push(month === 0 ? "Now" : `${month} mo`);
        values.push(-movingCosts + (netAnnualGain / 12) * month);
      }
      charts.push({
        type: "line",
        title: showsPayback ? "When the move pays back" : "Cumulative net after moving costs",
        subtitle: showsPayback
          ? `Cumulative net after ${money(movingCosts)} of one-time costs.`
          : netAnnualGain > 0
            ? `The payback is beyond the 50-year chart horizon. Cumulative net after ${money(movingCosts)} of one-time costs.`
            : `The line stays below zero: these numbers do not recover the ${money(movingCosts)} one-time cost.`,
        labels,
        fmt: "money",
        reference: { value: 0, label: "Break even" },
        series: [{ name: "Net after moving", values, fill: true }],
      });
    }

    const warnings = [
      ...(sameCity ? ["Both selects point to the same city. Choose a different city to compare."] : []),
      ...(newTakeHome <= 0
        ? [
            grossMode
              ? "Enter a gross salary above $0 to estimate new-city take-home pay."
              : "Enter take-home pay above $0 to see what is left over in the new city.",
          ]
        : []),
      ...(currentTakeHome > 0 && leftoverNew < 0
        ? [`At ${money(newTakeHome)} of take-home pay, the estimated costs in ${newName} exceed your income by ${money(Math.abs(leftoverNew))} a month.`]
        : []),
      ...(grossMode && !currentCity.state
        ? [
            currentCity.id === "us-average"
              ? "The US average is not a state, so state income tax is not included. Pick a specific current city or add a custom city with a state."
              : "Pick a state for your custom current city to include state income tax; this estimate assumes none.",
          ]
        : []),
      ...(grossMode && !newCity.state
        ? [
            newCity.id === "us-average"
              ? "The US average is not a state, so state income tax is not included. Pick a specific new city or add a custom city with a state."
              : "Pick a state for your custom new city to include state income tax; this estimate assumes none.",
          ]
        : []),
      ...(movingCosts > 0 && netAnnualGain <= 0
        ? ["At these numbers, the move does not pay back from income and cost changes alone. The one-time cost is still real."]
        : []),
    ];

    return {
      hero: {
        label: `Monthly cost in ${newName}`,
        value: money(next.total),
        note: sameCity ? "Pick two different cities to compare." : `${annualSummary} ${paceSummary}`,
      },
      kpis: [
        {
          label: "Monthly difference",
          value:
            annualDifference === 0
              ? "$0"
              : `${annualDifference > 0 ? "+" : "-"}${money(Math.abs(annualDifference) / 12)}`,
          note:
            annualDifference === 0
              ? `same as ${currentName}`
              : `${annualDifference > 0 ? "more" : "less"} than ${currentName}`,
        },
        {
          label: "Take-home to keep pace",
          value: sameLifestyleTakeHome === null ? "—" : money(sameLifestyleTakeHome),
          note:
            grossMode && paceGross !== null
              ? `${money(paceGross)} gross · same share left over`
              : "Same share of income left over",
        },
        {
          label: "Left over each month",
          value: newTakeHome > 0 ? money(leftoverNew) : "—",
          note:
            newTakeHome > 0
              ? `In ${newName} at ${money(newTakeHome)} take-home${
                  savingsRate !== null ? ` · ${pct(savingsRate, 0)} saved` : ""
                }`
              : "Add take-home pay",
        },
        {
          label: "Move payback",
          value: paybackLabel,
          note:
            movingCosts > 0
              ? `After ${money(movingCosts)} in one-time costs`
              : "Add one-time costs to see payback",
        },
        { label: "Cost index", value: `${newCity.overall}`, note: "US average = 100" },
      ],
      rows,
      breakdownTitle: "The two cities",
      warnings,
      charts,
      table: costTable,
      tables,
      links: buildHandoffLinks({
        grossMode,
        newCity,
        next,
        newTakeHome,
        newGross: v.newGross,
        filingStatus: v.filingStatus,
        includeFica: v.includeFica,
      }),
      notes: [
        `The city list covers ${CITIES.length - 1} metros plus the US average. Indices are approximate 2025–26 planning figures compiled for this calculator, not official BLS or ACCRA data. Actual costs vary by neighborhood, commute, housing type and lifestyle.`,
        "The modeled basket starts from a single adult renting a modest apartment. Household-size factors vary by category: housing grows more slowly than food, healthcare and other spending, because a couple or family does not need a second apartment for every person.",
        "When you use your own budget, the current-city amounts are treated as household totals. New-city categories are scaled by the ratio of the two cities' indices. Housing follows the housing index unless you turn on the new-city housing override, which uses the amount you enter, including $0. Childcare is scaled by the overall index.",
        "Gross-offer mode uses 2026 federal brackets, each state's brackets and standard deduction, and 2026 FICA: 6.2% Social Security up to the $184,500 wage base, 1.45% Medicare on all wages, and the 0.9% additional Medicare tax above $200,000 single or $250,000 married. Local and city income taxes — New York City, Maryland counties, Ohio and Pennsylvania municipalities, for example — are not included, as are credits, itemized deductions and pre-tax 401(k), IRA or HSA contributions. In take-home modes, the tax and home-affordability handoffs derive an estimated gross using the current filing status and FICA setting; pre-tax contributions are assumed zero.",
        "Two keep-pace targets are shown. Same share of income left over scales your take-home by the cost ratio. Same dollars left over adds the new city's annual cost to your current annual surplus or deficit. The first preserves your savings rate; the second preserves the dollar amount.",
        "One-time moving costs are your estimate and are not scaled by city. The payback uses the change in annual take-home pay minus the change in modeled annual costs.",
        "The household-size factors and childcare line are planning aids, not a detailed family budget. Childcare is optional; in modeled mode it is added to the current city and scaled by the new city's overall index. Childcare, school costs, extra bedrooms and health insurance for dependents can change the picture substantially.",
        "Cost indices do not capture weather, commute time, safety, schools, job market, family proximity and lifestyle. For a serious move, build a detailed budget from actual rent listings, utility quotes, insurance quotes and commuting costs in the specific neighborhoods you are considering.",
      ],
    };
  },
};
