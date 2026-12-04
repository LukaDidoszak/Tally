import { chartHTML } from "../lib/chart.js";
import { tableHTML } from "../lib/engine.js";
import { escapeHTML, money, pct } from "../lib/format.js";

const SPEND = [
  { key: "dining", label: "Dining" },
  { key: "groceries", label: "Groceries" },
  { key: "gas", label: "Gas" },
  { key: "travel", label: "Travel" },
  { key: "other", label: "Other" },
];

const DEFAULTS = [
  {
    name: "Flat 2% cash back",
    fee: 0,
    rates: { dining: 2, groceries: 2, gas: 2, travel: 2, other: 2 },
  },
  {
    name: "Dining & travel",
    fee: 95,
    rates: { dining: 3, groceries: 1, gas: 1, travel: 3, other: 1 },
  },
  {
    name: "Premium travel",
    fee: 550,
    rates: { dining: 4, groceries: 1, gas: 1, travel: 5, other: 1 },
  },
];

const DEFAULT_SPEND = { dining: 3600, groceries: 6000, gas: 2400, travel: 3000, other: 12000 };

function numeric(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function chartName(name) {
  const clean = String(name || "Card").trim() || "Card";
  return escapeHTML(clean.length > 16 ? `${clean.slice(0, 15)}…` : clean);
}

export default {
  id: "card-rewards",
  navTitle: "Card rewards",
  title: "Credit Card Rewards Comparison",
  category: "saving",
  icon: "card",
  blurb: "Compare cards by category rewards, fees and breakeven spending.",
  lede: "Enter your annual spending by category, then describe each card's earn rates and annual fee. Tally works out what every card returns, which one wins on your spending mix, and how much you would need to spend to cover the fee.",

  render(view) {
    const state = {
      spend: { ...DEFAULT_SPEND },
      cards: DEFAULTS.map((card) => ({ ...card, rates: { ...card.rates } })),
    };

    const spendHTML = SPEND.map(
      (category) => `<div class="field">
        <label for="spend-${category.key}">${category.label}</label>
        <div class="control"><span class="affix">$</span><input id="spend-${category.key}" data-spend="${category.key}" type="number" min="0" step="100" value="${state.spend[category.key]}" inputmode="decimal" /></div>
      </div>`
    ).join("");

    view.innerHTML = `<div class="page">
      <header class="page-head">
        <p class="eyebrow">Saving &amp; debt</p>
        <h1>${this.title}</h1>
        <p class="lede">${this.lede}</p>
      </header>

      <div class="calc-grid">
        <section class="panel form-panel">
          <h2 class="panel-title">Your annual spending</h2>
          <div class="field-grid-2" id="spend-grid">${spendHTML}</div>

          <div class="field-group">
            <h3 class="group-title">Cards to compare</h3>
            <div class="card-list" id="card-list"></div>
            <button class="add-debt" id="add-card" type="button">+ Add another card</button>
            <p class="hint">Earn rates are percent back in each category.</p>
          </div>
        </section>

        <section class="panel results-panel" aria-label="Results">
          <div id="card-results" aria-live="polite"></div>
        </section>
      </div>

      <div class="charts" id="card-charts"></div>
      <div id="card-tables"></div>
      <div id="card-notes"></div>

      <nav class="page-nav" aria-label="More calculators">
        <a href="#/credit-card"><span class="dir">Previous</span>Credit card payoff</a>
        <a class="next" href="#/student-loan"><span class="dir">Next</span>Student loan</a>
      </nav>
    </div>`;

    const spendGrid = view.querySelector("#spend-grid");
    const cardList = view.querySelector("#card-list");
    const results = view.querySelector("#card-results");
    const chartsEl = view.querySelector("#card-charts");
    const tablesEl = view.querySelector("#card-tables");
    const notesEl = view.querySelector("#card-notes");
    const addButton = view.querySelector("#add-card");

    function rowHTML(card, index, removable) {
      const ratesHTML = SPEND.map(
        (category) => `<div class="field">
          <label>${category.label}</label>
          <div class="control"><input data-rate="${category.key}" type="number" min="0" max="20" step="0.1" value="${card.rates[category.key]}" inputmode="decimal" /><span class="affix">%</span></div>
        </div>`
      ).join("");

      return `<div class="card-row" data-index="${index}">
        ${
          removable
            ? `<button class="remove" type="button" data-remove="${index}" aria-label="Remove card">×</button>`
            : ""
        }
        <div class="card-row-head">
          <div class="field">
            <label>Card name</label>
            <div class="control"><input data-field="name" type="text" value="${escapeHTML(card.name)}" /></div>
          </div>
          <div class="field">
            <label>Annual fee</label>
            <div class="control"><span class="affix">$</span><input data-field="fee" type="number" min="0" step="5" value="${card.fee}" inputmode="decimal" /></div>
          </div>
        </div>
        <div class="rate-grid">${ratesHTML}</div>
      </div>`;
    }

    function paintRows() {
      cardList.innerHTML = state.cards
        .map((card, index) => rowHTML(card, index, state.cards.length > 1))
        .join("");
    }

    function collect() {
      state.cards = [...cardList.querySelectorAll(".card-row")].map((row) => {
        const rates = {};
        SPEND.forEach((category) => {
          rates[category.key] = numeric(row.querySelector(`[data-rate="${category.key}"]`).value);
        });
        return {
          name: row.querySelector('[data-field="name"]').value.trim() || "Card",
          fee: numeric(row.querySelector('[data-field="fee"]').value),
          rates,
        };
      });
    }

    function evaluate(card, totalSpend) {
      const byCategory = {};
      let rewards = 0;

      SPEND.forEach((category) => {
        const rate = Math.max(0, Number(card.rates[category.key]) || 0);
        const value = (Math.max(0, state.spend[category.key]) * rate) / 100;
        byCategory[category.key] = value;
        rewards += value;
      });

      const fee = Math.max(0, card.fee);
      const net = rewards - fee;
      const effective = totalSpend > 0 ? (rewards / totalSpend) * 100 : 0;
      const breakeven = fee === 0 ? 0 : effective > 0 ? (fee / effective) * 100 : Infinity;

      return { card, byCategory, rewards, fee, net, effective, breakeven };
    }

    function update() {
      const totalSpend = SPEND.reduce((sum, category) => sum + Math.max(0, state.spend[category.key]), 0);
      const evaluated = state.cards.map((card) => evaluate(card, totalSpend));
      const ranked = [...evaluated].sort((a, b) => b.net - a.net || b.rewards - a.rewards);
      const best = ranked[0];
      const noFee = best.fee === 0;

      const heroNote =
        totalSpend === 0
          ? "Add annual spending to see what each card returns."
          : `${escapeHTML(best.card.name)} earns ${money(best.rewards)} on ${money(totalSpend)} of spending${
              noFee ? " with no annual fee" : `, and ${money(best.fee)} of that goes to the annual fee`
            }.`;

      const warning =
        totalSpend > 0 && best.net < 0
          ? `<div class="callout"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 17H3z"/><path d="M12 9v5M12 17h.01"/></svg><span>At this spending level no card earns back its annual fee. Raise the spending, lower the fee, or pick a no-fee card.</span></div>`
          : "";

      results.innerHTML = `<div class="result-hero">
          <p class="rh-label">Best net value</p>
          <p class="rh-value">${money(best.net)}<small>a year</small></p>
          <p class="rh-note">${heroNote}</p>
        </div>
        ${warning}
        <div class="kpis">
          <div class="kpi">
            <div class="kpi-label">Best rewards</div>
            <div class="kpi-value">${money(best.rewards)}</div>
            <div class="kpi-note">Before the fee</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Effective rate</div>
            <div class="kpi-value">${pct(best.effective, 2)}</div>
            <div class="kpi-note">On all spending</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Annual spending</div>
            <div class="kpi-value">${money(totalSpend)}</div>
            <div class="kpi-note">Across every category</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Cards compared</div>
            <div class="kpi-value">${evaluated.length}</div>
            <div class="kpi-note">Best net value first</div>
          </div>
        </div>
        <div class="breakdown">
          <h3>Best card</h3>
          <div class="brow"><span>Card</span><span class="val">${escapeHTML(best.card.name)}</span></div>
          <div class="brow"><span>Rewards earned</span><span class="val">${money(best.rewards)}</span></div>
          <div class="brow"><span>Annual fee</span><span class="val">${money(best.fee)}</span></div>
          <div class="brow"><span>Effective rewards rate</span><span class="val">${pct(best.effective, 2)}</span></div>
          <div class="brow"><span>Spend to cover the fee</span><span class="val">${
            best.fee === 0 ? "No fee" : Number.isFinite(best.breakeven) ? money(best.breakeven) : "Never"
          }</span></div>
          <div class="brow total"><span>Net value</span><span class="val">${money(best.net)}</span></div>
        </div>`;

      const width = Math.max(300, chartsEl.clientWidth || 720);

      if (totalSpend > 0) {
        chartsEl.innerHTML = [
          chartHTML(
            {
              type: "stacked",
              title: "Rewards by category",
              subtitle: `${money(totalSpend)} of annual spending, split by card and category.`,
              labels: evaluated.map((entry) => chartName(entry.card.name)),
              fmt: "money",
              series: SPEND.map((category) => ({
                name: category.label,
                values: evaluated.map((entry) => entry.byCategory[category.key]),
              })),
            },
            width
          ),
          chartHTML(
            {
              type: "bar",
              title: "Net value after the annual fee",
              subtitle: "Rewards minus the fee. Bars below zero cost more than they return.",
              labels: evaluated.map((entry) => chartName(entry.card.name)),
              fmt: "money",
              series: [{ name: "Net value", values: evaluated.map((entry) => entry.net) }],
            },
            width
          ),
        ].join("");
      } else {
        chartsEl.innerHTML = "";
      }

      tablesEl.innerHTML = [
        tableHTML({
          title: "Card comparison (best net value first)",
          columns: ["Card", "Annual fee", "Rewards", "Net value", "Effective rate", "Breakeven spend"],
          rows: ranked.map((entry) => [
            escapeHTML(entry.card.name),
            money(entry.fee),
            money(entry.rewards),
            money(entry.net),
            pct(entry.effective, 2),
            entry.fee === 0 ? "No fee" : Number.isFinite(entry.breakeven) ? money(entry.breakeven) : "Never",
          ]),
        }),
        tableHTML({
          title: "Rewards by category per year",
          columns: ["Card", ...SPEND.map((category) => category.label), "Total"],
          rows: evaluated.map((entry) => [
            escapeHTML(entry.card.name),
            ...SPEND.map((category) => money(entry.byCategory[category.key])),
            money(entry.rewards),
          ]),
        }),
      ].join("");

      notesEl.innerHTML = `<section class="notes" aria-label="Assumptions and notes">
        <h2>Assumptions &amp; notes</h2>
        <ul>
          <li>Earn rates are treated as cash-back percentages. Points and miles are valued at one cent each here; transfer partners can be worth more or less depending on how you use them.</li>
          <li>Every dollar of the spending above is assumed to go on each card, with no category caps, rotating quarterly categories or spending limits. Real cards often cap bonus categories.</li>
          <li>Breakeven spend is the annual fee divided by the card's effective rewards rate on your spending mix. A card with no annual fee has nothing to break even.</li>
          <li>No interest is modeled because carrying a balance costs far more than most rewards pay. Paying the statement balance in full each month is assumed.</li>
          <li>Sign-up bonuses, statement credits, lounge access, insurance, foreign transaction fees and other perks are not included. Those can change the first-year math a lot.</li>
          <li>Category definitions vary by issuer and merchant coding changes. Check the current terms, caps and exclusions before applying.</li>
          <li>Rewards are not tax advice and may have tax consequences in some situations. This is an estimate for comparing offers.</li>
        </ul>
        <p class="disclaimer">Estimates only. Tally runs entirely in your browser and this is not financial advice.</p>
      </section>`;
    }

    spendGrid.addEventListener("input", (event) => {
      const input = event.target.closest("[data-spend]");
      if (!input) return;
      state.spend[input.dataset.spend] = Math.max(0, numeric(input.value));
      update();
    });

    cardList.addEventListener("input", () => {
      collect();
      update();
    });

    cardList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove]");
      if (!button || state.cards.length <= 1) return;
      collect();
      state.cards.splice(Number(button.dataset.remove), 1);
      paintRows();
      update();
    });

    addButton.addEventListener("click", () => {
      if (state.cards.length >= 6) return;
      collect();
      state.cards.push({
        name: `Card ${state.cards.length + 1}`,
        fee: 0,
        rates: { dining: 1, groceries: 1, gas: 1, travel: 1, other: 1 },
      });
      paintRows();
      update();
    });

    const onTheme = () => {
      if (!view.isConnected) {
        window.removeEventListener("tally:theme", onTheme);
        return;
      }
      update();
    };
    window.addEventListener("tally:theme", onTheme);

    let resizeTimer = 0;
    const onResize = () => {
      if (!view.isConnected) {
        window.removeEventListener("resize", onResize);
        window.clearTimeout(resizeTimer);
        return;
      }
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(update, 180);
    };
    window.addEventListener("resize", onResize);

    paintRows();
    update();
  },
};
