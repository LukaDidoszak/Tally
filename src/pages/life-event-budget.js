import { money, num, pct } from "../lib/format.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const LINE_KEYS = ["line1", "line2", "line3", "line4", "line5", "line6", "line7", "line8"];

export const EVENT_PRESETS = {
  wedding: {
    label: "Wedding",
    lines: [
      "Venue & rentals",
      "Food & drink",
      "Attire & beauty",
      "Travel & lodging",
      "Photography, music & flowers",
      "Deposits & fees",
      "Other vendors",
      "Tips & buffer",
    ],
    defaults: [12000, 8000, 2500, 1500, 3000, 1000, 2000, 1000],
    note: "A wedding is a stack of vendor contracts. The line items are editable planning buckets, not quotes.",
  },
  vacation: {
    label: "Vacation",
    lines: [
      "Flights & transport",
      "Lodging",
      "Food & drink",
      "Activities & tours",
      "Travel insurance & fees",
      "Baggage & local transit",
      "Shopping & extras",
      "Buffer",
    ],
    defaults: [3500, 1800, 500, 2500, 1200, 400, 800, 500],
    note: "Vacation costs depend on season, destination and how far ahead you book. The range is deliberately wide.",
  },
  renovation: {
    label: "Renovation",
    lines: [
      "Contractor & labor",
      "Materials & fixtures",
      "Design & permits",
      "Dumpster & site costs",
      "Appliances & furniture",
      "Contingency & fees",
      "Temporary housing",
      "Buffer",
    ],
    defaults: [18000, 2500, 1500, 800, 9000, 1200, 3000, 1500],
    note: "Renovation budgets need a construction contingency; the 15% high end is a planning range, not a contractor bid.",
  },
  pet: {
    label: "New pet (first year)",
    lines: [
      "Adoption or purchase",
      "Vet & vaccinations",
      "Food & treats",
      "Supplies & bed",
      "Training & boarding",
      "Insurance & fees",
      "Grooming & toys",
      "Emergency buffer",
    ],
    defaults: [800, 600, 300, 200, 1200, 300, 500, 300],
    note: "The first year usually costs more than later years. Breed, age, health and local prices change the total materially.",
  },
  child: {
    label: "Raising a child (first year)",
    lines: [
      "Childcare & postpartum care",
      "Housing & nursery",
      "Food & feeding",
      "Clothing & supplies",
      "Medical & insurance",
      "Gear & furniture",
      "Classes & activities",
      "Buffer",
    ],
    defaults: [6000, 3000, 2000, 1000, 4000, 500, 1500, 1000],
    note: "This is a first-year planning worksheet, not a lifetime cost of raising a child. Childcare and housing dominate in many cities.",
  },
  child18: {
    label: "Raising a child (through age 17)",
    lines: [
      "Ages 0–2 (3 years)",
      "Ages 3–5 (3 years)",
      "Ages 6–11 (6 years)",
      "Ages 12–14 (3 years)",
      "Ages 15–17 (3 years)",
      "Childcare above band average",
      "Activities & school extras",
      "Contingency & buffer",
    ],
    defaults: [60000, 45000, 84000, 48000, 54000, 24000, 12000, 30000],
    note: "This is an 18-year line-item worksheet, not a forecast. The age-band totals are editable planning examples; childcare, housing and local prices can move the total materially. College costs are separate.",
  },
};

export default {
  id: "life-event-budget",
  navTitle: "Life-event budget",
  title: "Life-Event Budget Worksheet",
  category: "budgeting",
  icon: "wallet",
  blurb: "An editable worksheet for weddings, trips, renovations, pets and a first child.",
  lede: "Big life events are not one formula. Build the number from editable line items, add a contingency, and read the result as a planning range instead of a single authoritative total.",

  sources: [
    {
      label: "BLS Consumer Expenditure Survey",
      url: "https://www.bls.gov/cex/",
    },
  ],

  fields: [
    {
      key: "event",
      label: "What are you planning?",
      type: "select",
      value: "wedding",
      cast: "string",
      options: Object.entries(EVENT_PRESETS).map(([value, preset]) => ({
        value,
        label: preset.label,
      })),
      group: "The event",
    },
    {
      key: "guestCount",
      label: "Guests or attendees",
      type: "number",
      value: 100,
      min: 0,
      max: 1000,
      step: 1,
      suffix: "people",
      hint: "Used for a per-person view. Set it to 0 if it does not apply.",
      group: "The event",
    },
    {
      key: "contingencyPct",
      label: "Contingency",
      type: "percent",
      value: 10,
      min: 0,
      max: 30,
      step: 1,
      hint: "Added to the line-item subtotal before the range is shown.",
      group: "The event",
    },
    ...LINE_KEYS.map((key, index) => ({
      key,
      label: EVENT_PRESETS.wedding.lines[index],
      type: "money",
      value: EVENT_PRESETS.wedding.defaults[index],
      min: 0,
      step: 100,
      group: "Line items",
    })),
  ],

  syncFields({ form, state }) {
    const event = EVENT_PRESETS[state.event] ? state.event : "wedding";
    const preset = EVENT_PRESETS[event];

    LINE_KEYS.forEach((key, index) => {
      const field = form.querySelector(`[data-key="${key}"]`)?.closest(".field");
      const label = field?.querySelector("label");
      if (label) label.textContent = preset.lines[index];
    });

    const previous = form.dataset.lastEvent;
    form.dataset.lastEvent = event;

    // A deep link can open with event=child18 while the fields still hold the
    // wedding defaults. Load the linked preset once, unless the reader already
    // supplied custom line values.
    if (!previous) {
      if (event === "wedding") return;
      const atWeddingDefaults = EVENT_PRESETS.wedding.defaults.every((value, index) => {
        const input = form.querySelector(`[data-key="${LINE_KEYS[index]}"]`);
        return input && Number(input.value) === value;
      });
      if (!atWeddingDefaults) return;
    } else if (previous === event || !EVENT_PRESETS[previous]) {
      return;
    } else {
      const oldPreset = EVENT_PRESETS[previous];
      const allOldDefaults = oldPreset.defaults.every((value, index) => {
        const input = form.querySelector(`[data-key="${LINE_KEYS[index]}"]`);
        return input && Number(input.value) === value;
      });
      if (!allOldDefaults) return;
    }

    queueMicrotask(() => {
      if (form.querySelector("#f-event")?.value !== event) return;
      LINE_KEYS.forEach((key, index) => {
        const input = form.querySelector(`[data-key="${key}"]`);
        if (!input) return;
        input.value = String(preset.defaults[index]);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
  },

  compute(v) {
    const event = EVENT_PRESETS[v.event] ? v.event : "wedding";
    const preset = EVENT_PRESETS[event];
    const guestCount = clamp(toNumber(v.guestCount), 0, 1000);
    // A wedding or trip has a meaningful per-person view; a child, pet or
    // renovation does not, even if the shared guest field still has a value.
    const guestRelevant = event === "wedding" || event === "vacation";
    const guests = guestRelevant ? guestCount : 0;
    const contingencyPct = clamp(toNumber(v.contingencyPct), 0, 30);

    const lines = LINE_KEYS.map((key, index) => ({
      key,
      label: preset.lines[index],
      value: nonNegative(v[key]),
    }));
    const subtotal = lines.reduce((sum, line) => sum + line.value, 0);
    const contingency = subtotal * (contingencyPct / 100);
    const base = subtotal + contingency;
    const low = base * 0.85;
    const high = base * 1.15;
    const perGuest = guests > 0 ? base / guests : 0;

    const rows = [
      ...lines.map((line, index) => ({
        label: line.label,
        value: money(line.value),
        note: `${pct(subtotal > 0 ? (line.value / subtotal) * 100 : 0, 1)} of line items`,
        key: `line${index + 1}`,
      })),
      { label: "Line-item subtotal", value: money(subtotal), total: true },
      { label: `Contingency (${pct(contingencyPct, 0)})`, value: money(contingency) },
      { label: "Planning estimate", value: money(base), total: true, tone: "positive" },
      { label: "Low end (-15%)", value: money(low) },
      { label: "High end (+15%)", value: money(high) },
      ...(guests > 0 ? [{ label: "Per guest", value: money(perGuest) }] : []),
    ];

    const warnings = [];
    if (base <= 0) {
      warnings.push("Add at least one line item above $0 to build a planning range.");
    }
    if (subtotal > 0 && contingencyPct === 0) {
      warnings.push(
        "No contingency is included. Weddings, renovations and trips commonly run over the line-item budget; add a buffer before committing."
      );
    }
    if (guests > 0 && perGuest > 1000) {
      warnings.push(
        `The planning estimate is ${money(perGuest)} per guest. Check whether the guest count and the venue/food lines are driving the total.`
      );
    }
    if (event === "renovation" && contingencyPct < 10) {
      warnings.push(
        "Renovation budgets often need a 10–20% construction contingency for surprises behind walls. The selected contingency is below that range."
      );
    }

    return {
      hero: {
        label: `${preset.label} planning estimate`,
        value: money(base),
        note: `Line items plus ${pct(contingencyPct, 0)} contingency. The planning range is ${money(low)}–${money(high)}${
          guests > 0 ? `, or ${money(perGuest)} per guest` : ""
        }. This is an estimate, not a quote.`,
      },
      kpis: [
        { label: "Line items", value: money(subtotal), note: `${lines.filter((line) => line.value > 0).length} active lines` },
        { label: "Contingency", value: money(contingency), note: pct(contingencyPct, 0) },
        { label: "Planning range", value: `${money(low)}–${money(high)}`, note: "±15% around the base" },
        {
          label: "Per guest",
          value: guests > 0 ? money(perGuest) : "—",
          note: guests > 0 ? `${num(guests)} guests` : "Not used for this event",
        },
      ],
      rows,
      breakdownTitle: `${preset.label} worksheet`,
      warnings,
      charts: [
        {
          type: "bar",
          title: "Planning range",
          subtitle: preset.note,
          labels: ["Low end", "Planning estimate", "High end"],
          fmt: "money",
          series: [{ name: "Estimate", values: [low, base, high] }],
        },
      ],
      table: {
        title: "Editable line items",
        columns: ["Line item", "Amount", "Share"],
        rows: lines.map((line) => [
          line.label,
          money(line.value),
          pct(subtotal > 0 ? (line.value / subtotal) * 100 : 0, 1),
        ]),
      },
      notes: [
        "This is a line-item planning worksheet, not a quote, vendor estimate or prediction. Replace every default with your own research and written quotes.",
        "The range is a simple ±15% planning band around the line items plus contingency. It is not a statistical confidence interval and does not capture a true worst case.",
        "The event buttons change the labels and, when the previous lines are still at their defaults, load a new starting set. Edit any line to make the worksheet yours.",
        "Taxes, tips, gratuities, permits, insurance, cancellation penalties and financing costs may sit outside the lines you enter. Add them explicitly if they matter.",
        "BLS Consumer Expenditure Survey data is linked for broad context only. The amounts here are user-entered and are not derived from that survey.",
        "For a renovation, get a written scope and a construction contingency. For a wedding or trip, track deposits and cancellation terms. For a child or pet, revisit the budget after the first few months.",
      ],
      links: [
        {
          label: "Build a monthly budget",
          description: "Turn the annual plan into a monthly saving target.",
          href: "#/budget",
        },
        {
          label: "Start a sinking fund",
          description: "Set aside the planning estimate before the event arrives.",
          href: "#/sinking-fund",
        },
        {
          label: "Size an emergency fund",
          description: "Keep the event from draining the cash buffer.",
          href: "#/emergency-fund",
        },
      ],
    };
  },
};
