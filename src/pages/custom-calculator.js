import { evaluateFormula, parseVariables } from "../lib/formula.js";
import { escapeHTML, money, num, pct } from "../lib/format.js";

function formatResult(value, unit) {
  if (!Number.isFinite(Number(value))) return "—";
  if (unit === "money") return money(value, 2);
  if (unit === "percent") return pct(value, 2);
  if (unit === "years") return `${num(value, 2)} yrs`;
  return num(value, 2);
}

export default {
  id: "custom-calculator",
  navTitle: "Custom calculator",
  title: "Custom Formula Calculator",
  category: "planning",
  icon: "percent",
  blurb: "Build a safe arithmetic formula with named variables and see the result.",
  lede: "For the calculation that does not have its own page: name a few numbers, write an arithmetic formula, and Tally evaluates it locally. The parser supports +, −, ×, ÷, powers, parentheses and min, max, round and abs — never JavaScript execution.",

  fields: [
    {
      key: "formula",
      label: "Formula",
      type: "text",
      value: "principal * (1 + rate / 100) ^ years",
      maxlength: 240,
      placeholder: "e.g. principal * (1 + rate / 100) ^ years",
      hint: "Use variable names, numbers, + − * / ^, parentheses, min(), max(), round() or abs().",
      group: "The formula",
    },
    {
      key: "variables",
      label: "Variables",
      type: "textarea",
      value: "principal = 1000\nrate = 5\nyears = 10",
      rows: 6,
      maxlength: 2000,
      placeholder: "principal = 1000\nrate = 5",
      hint: "One name = number pair per line. Comments start with # or //.",
      group: "The formula",
    },
    {
      key: "resultLabel",
      label: "Result label",
      type: "text",
      value: "Future value",
      maxlength: 50,
      group: "Output",
    },
    {
      key: "unit",
      label: "Display as",
      type: "select",
      value: "money",
      cast: "string",
      options: [
        { value: "money", label: "Dollars" },
        { value: "percent", label: "Percent" },
        { value: "number", label: "Number" },
        { value: "years", label: "Years" },
      ],
      group: "Output",
    },
  ],

  compute(v) {
    const formula = String(v.formula ?? "").trim();
    const parsed = parseVariables(v.variables);
    const evaluated = evaluateFormula(formula, parsed.values);
    const warnings = parsed.warnings.map((warning) => escapeHTML(warning));

    if (evaluated.error) warnings.push(escapeHTML(evaluated.error));
    if (Object.keys(parsed.values).length === 0 && !formula) {
      warnings.push("Enter a formula and at least one variable.");
    }

    const rows = [
      { label: "Formula", value: escapeHTML(formula || "—") },
      {
        label: "Substituted expression",
        value: escapeHTML(evaluated.substituted || "—"),
      },
      { label: "Variables", value: num(Object.keys(parsed.values).length) },
      {
        label: "Result",
        value: evaluated.error ? "—" : formatResult(evaluated.value, v.unit),
        total: true,
      },
    ];

    const table = Object.keys(parsed.values).length
      ? {
          title: "Variable values",
          columns: ["Variable", "Value"],
          rows: Object.entries(parsed.values).map(([name, value]) => [name, num(value, 4)]),
        }
      : null;

    return {
      hero: {
        label: escapeHTML(String(v.resultLabel || "Result").trim() || "Result"),
        value: evaluated.error ? "—" : formatResult(evaluated.value, v.unit),
        note: evaluated.error
          ? escapeHTML(evaluated.error)
          : `The formula was evaluated locally with ${Object.keys(parsed.values).length} variable${
              Object.keys(parsed.values).length === 1 ? "" : "s"
            }.`,
      },
      kpis: [
        {
          label: "Result",
          value: evaluated.error ? "—" : formatResult(evaluated.value, v.unit),
          note: evaluated.error ? "Fix the formula to see a number" : "Raw arithmetic result",
        },
        {
          label: "Variables used",
          value: num(Object.keys(parsed.values).length),
          note: parsed.warnings.length ? `${parsed.warnings.length} skipped line(s)` : "All lines parsed",
        },
        {
          label: "Operators",
          value: "+ − × ÷ ^",
          note: "No JavaScript execution",
        },
        {
          label: "Functions",
          value: "4",
          note: "min, max, round, abs",
        },
      ],
      rows,
      breakdownTitle: "Formula detail",
      warnings,
      table,
      notes: [
        "The formula language is arithmetic only: numbers, named variables, +, -, *, /, ^, parentheses, unary signs and min(), max(), round() and abs(). There is no eval, Function constructor, assignment, property access or statement syntax.",
        "Variables are one name = number pair per line. Names may contain letters, digits and underscores but must start with a letter or underscore. Comments start with # or //.",
        "Multiplication and division bind before addition and subtraction. Powers bind before unary signs, so -2^2 is -4, and powers are right-associative, so 2^3^2 is 512.",
        "round(value) rounds to a whole number; round(value, decimals) accepts 0–10 decimal places. min() and max() accept one or more arguments.",
        "The display unit changes formatting only. It does not convert a decimal rate into a percentage; enter 5 for 5% and divide by 100 inside the formula when needed.",
        "This is a calculation tool, not a programming environment. Save the URL to keep the formula and variables on this device. Check the arithmetic before relying on the result.",
      ],
    };
  },
};
