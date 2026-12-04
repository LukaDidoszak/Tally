/**
 * A deliberately small arithmetic language for the custom calculator.
 *
 * Supported: + - * / ^, parentheses, unary signs, numeric variables and the
 * functions min, max, round and abs. There is no eval, Function constructor,
 * property access, assignment or statement syntax.
 */

const FUNCTIONS = new Set(["min", "max", "round", "abs"]);
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

class FormulaError extends Error {}

function tokenize(input) {
  const text = String(input ?? "");
  const tokens = [];
  let index = 0;

  while (index < text.length) {
    const character = text[index];
    if (/\s/.test(character)) {
      index += 1;
      continue;
    }

    if (/[0-9.]/.test(character)) {
      const match = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(text.slice(index));
      if (!match) throw new FormulaError(`Invalid number at position ${index + 1}.`);
      const value = Number(match[0]);
      if (!Number.isFinite(value)) throw new FormulaError("A number is too large.");
      tokens.push({ type: "number", value });
      index += match[0].length;
      continue;
    }

    if (/[A-Za-z_]/.test(character)) {
      const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(index));
      tokens.push({ type: "name", value: match[0] });
      index += match[0].length;
      continue;
    }

    if ("+-*/^(),".includes(character)) {
      tokens.push({
        type: character === "(" ? "lparen" : character === ")" ? "rparen" : character === "," ? "comma" : "operator",
        value: character,
      });
      index += 1;
      continue;
    }

    throw new FormulaError(`Unsupported character "${character}" at position ${index + 1}.`);
  }

  return tokens;
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.position = 0;
  }

  peek() {
    return this.tokens[this.position] || null;
  }

  take() {
    const token = this.peek();
    if (!token) throw new FormulaError("The formula ends unexpectedly.");
    this.position += 1;
    return token;
  }

  match(type, value) {
    const token = this.peek();
    if (!token || token.type !== type || (value !== undefined && token.value !== value)) return false;
    this.position += 1;
    return true;
  }

  parse() {
    const expression = this.parseExpression();
    if (this.peek()) throw new FormulaError("Unexpected token after the formula.");
    return expression;
  }

  parseExpression() {
    let node = this.parseTerm();
    while (this.peek()?.type === "operator" && ["+", "-"].includes(this.peek().value)) {
      const operator = this.take().value;
      node = { type: operator, left: node, right: this.parseTerm() };
    }
    return node;
  }

  parseTerm() {
    let node = this.parseUnary();
    while (this.peek()?.type === "operator" && ["*", "/"].includes(this.peek().value)) {
      const operator = this.take().value;
      node = { type: operator, left: node, right: this.parseUnary() };
    }
    return node;
  }

  parseUnary() {
    if (this.match("operator", "+")) return this.parseUnary();
    if (this.match("operator", "-")) return { type: "neg", value: this.parseUnary() };
    return this.parsePower();
  }

  parsePower() {
    let node = this.parsePrimary();
    if (this.match("operator", "^")) {
      // Right-associative, and the exponent may carry a sign.
      node = { type: "^", left: node, right: this.parseUnary() };
    }
    return node;
  }

  parsePrimary() {
    const token = this.take();
    if (token.type === "number") return { type: "number", value: token.value };

    if (token.type === "name") {
      if (this.match("lparen")) {
        if (!FUNCTIONS.has(token.value)) {
          throw new FormulaError(`Unknown function "${token.value}".`);
        }
        const args = [];
        if (!this.match("rparen")) {
          do {
            args.push(this.parseExpression());
          } while (this.match("comma"));
          if (!this.match("rparen")) throw new FormulaError(`Missing ")" after ${token.value}.`);
        }
        return { type: "call", name: token.value, args };
      }
      return { type: "variable", name: token.value };
    }

    if (token.type === "lparen") {
      const node = this.parseExpression();
      if (!this.match("rparen")) throw new FormulaError('Missing closing ")".');
      return node;
    }

    throw new FormulaError(`Unexpected "${token.value}" in the formula.`);
  }
}

function evaluateNode(node, variables) {
  switch (node.type) {
    case "number":
      return node.value;
    case "variable": {
      if (!Object.prototype.hasOwnProperty.call(variables, node.name)) {
        throw new FormulaError(`Unknown name "${node.name}".`);
      }
      const value = Number(variables[node.name]);
      if (!Number.isFinite(value)) throw new FormulaError(`"${node.name}" is not a finite number.`);
      return value;
    }
    case "neg":
      return -evaluateNode(node.value, variables);
    case "+":
      return evaluateNode(node.left, variables) + evaluateNode(node.right, variables);
    case "-":
      return evaluateNode(node.left, variables) - evaluateNode(node.right, variables);
    case "*":
      return evaluateNode(node.left, variables) * evaluateNode(node.right, variables);
    case "/": {
      const denominator = evaluateNode(node.right, variables);
      if (denominator === 0) throw new FormulaError("Division by zero.");
      return evaluateNode(node.left, variables) / denominator;
    }
    case "^": {
      const value = Math.pow(evaluateNode(node.left, variables), evaluateNode(node.right, variables));
      if (!Number.isFinite(value)) throw new FormulaError("The exponent produces a non-finite result.");
      return value;
    }
    case "call": {
      const args = node.args.map((arg) => evaluateNode(arg, variables));
      if (node.name === "abs") {
        if (args.length !== 1) throw new FormulaError("abs() takes one argument.");
        return Math.abs(args[0]);
      }
      if (node.name === "round") {
        if (args.length < 1 || args.length > 2) throw new FormulaError("round() takes one or two arguments.");
        const decimals = args.length === 2 ? Math.min(10, Math.max(0, Math.trunc(args[1]))) : 0;
        const factor = 10 ** decimals;
        return Math.round(args[0] * factor) / factor;
      }
      if (args.length === 0) throw new FormulaError(`${node.name}() needs at least one argument.`);
      return node.name === "min" ? Math.min(...args) : Math.max(...args);
    }
    default:
      throw new FormulaError("Unsupported expression.");
  }
}

function substitute(node, variables) {
  switch (node.type) {
    case "number":
      return String(node.value);
    case "variable":
      return String(variables[node.name]);
    case "neg":
      return `-${substitute(node.value, variables)}`;
    case "call":
      return `${node.name}(${node.args.map((arg) => substitute(arg, variables)).join(", ")})`;
    case "+":
    case "-":
    case "*":
    case "/":
    case "^":
      return `(${substitute(node.left, variables)} ${node.type} ${substitute(node.right, variables)})`;
    default:
      return "";
  }
}

/** Parse `name = value` lines; comments start with # or //. */
export function parseVariables(input) {
  const values = {};
  const warnings = [];
  const lines = String(input ?? "").split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const line = rawLine.replace(/\s+(?:#|\/\/).*$/, "").trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) return;
    const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*$/.exec(line);
    if (!match) {
      warnings.push(`Line ${index + 1} is not a name = number pair and was skipped.`);
      return;
    }
    const value = Number(match[2]);
    if (!Number.isFinite(value)) {
      warnings.push(`Line ${index + 1} is not a finite number and was skipped.`);
      return;
    }
    values[match[1]] = value;
  });

  return { values, warnings };
}

/**
 * Evaluate a formula. Returns an error string instead of throwing so the UI
 * can show an inline message without losing the rest of the page.
 */
export function evaluateFormula(formula, variables = {}) {
  try {
    const tokens = tokenize(formula);
    if (tokens.length === 0) throw new FormulaError("Enter a formula.");
    const tree = new Parser(tokens).parse();
    const value = evaluateNode(tree, variables);
    if (!Number.isFinite(value)) throw new FormulaError("The result is not a finite number.");
    return {
      value,
      substituted: substitute(tree, variables),
      error: null,
    };
  } catch (error) {
    return {
      value: null,
      substituted: "",
      error: error instanceof FormulaError ? error.message : "The formula could not be evaluated.",
    };
  }
}

export { NAME };
