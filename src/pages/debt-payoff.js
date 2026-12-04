import { simulateDebts } from "../lib/finance.js";
import { chartHTML } from "../lib/chart.js";
import { dateFromNow, money, monthsLabel } from "../lib/format.js";

const DEFAULTS = [
  { name: "Credit card", balance: 4500, apr: 24.99, min: 120 },
  { name: "Car loan", balance: 11000, apr: 7.2, min: 280 },
  { name: "Personal loan", balance: 6000, apr: 11.5, min: 180 },
];

function numeric(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function balanceAt(timeline, month) {
  if (!timeline.length) return 0;
  if (month >= timeline.length) return timeline[timeline.length - 1].balance;
  return timeline[month]?.balance ?? 0;
}

export default {
  id: "debt-payoff",
  navTitle: "Debt payoff",
  title: "Debt Payoff Calculator",
  category: "saving",
  icon: "debt",
  blurb: "Avalanche vs. snowball across all your debts at once.",
  lede: "List your balances, rates and minimum payments. Then see which order clears them fastest, how much interest each strategy costs, and when you become debt-free.",

  render(view, pages) {
    const state = {
      debts: DEFAULTS.map((debt) => ({ ...debt })),
      extra: 300,
    };

    view.innerHTML = `<div class="page">
      <header class="page-head">
        <p class="eyebrow">Saving &amp; debt</p>
        <h1>Debt Payoff Calculator</h1>
        <p class="lede">${this.lede}</p>
      </header>

      <div class="calc-grid">
        <section class="panel form-panel">
          <h2 class="panel-title">Your debts</h2>
          <div class="debt-list" id="debt-list"></div>
          <button class="add-debt" id="add-debt" type="button">+ Add another debt</button>

          <div class="field-group">
            <h3 class="group-title">Extra each month</h3>
            <div class="field">
              <label for="debt-extra">Extra payment budget</label>
              <div class="control">
                <span class="affix">$</span>
                <input id="debt-extra" type="number" min="0" step="25" value="300" inputmode="decimal" />
              </div>
              <input class="range" id="debt-extra-range" type="range" min="0" max="3000" step="25" value="300" aria-label="Extra payment budget slider" />
              <p class="hint">On top of the minimums, aimed at one debt at a time.</p>
            </div>
          </div>
        </section>

        <section class="panel results-panel" aria-live="polite">
          <div id="debt-results"></div>
        </section>
      </div>

      <div class="charts" id="debt-charts"></div>
      <div id="debt-notes"></div>

      <nav class="page-nav" aria-label="More calculators">
        <a href="#/student-loan"><span class="dir">Previous</span>Student loan</a>
        <a class="next" href="#/retirement-withdrawal"><span class="dir">Next</span>Retirement withdrawals</a>
      </nav>
    </div>`;

    const list = view.querySelector("#debt-list");
    const results = view.querySelector("#debt-results");
    const chartsEl = view.querySelector("#debt-charts");
    const notesEl = view.querySelector("#debt-notes");
    const extraInput = view.querySelector("#debt-extra");
    const extraRange = view.querySelector("#debt-extra-range");
    const addButton = view.querySelector("#add-debt");

    function rowHTML(debt, index) {
      return `<div class="debt-row" data-index="${index}">
        <button class="remove" type="button" data-remove="${index}" aria-label="Remove ${debt.name || "debt"}">×</button>
        <div class="field debt-name">
          <label>Name</label>
          <div class="control"><input data-field="name" type="text" value="${debt.name}" /></div>
        </div>
        <div class="field">
          <label>Balance</label>
          <div class="control"><span class="affix">$</span><input data-field="balance" type="number" min="0" step="100" value="${debt.balance}" inputmode="decimal" /></div>
        </div>
        <div class="field">
          <label>APR</label>
          <div class="control"><input data-field="apr" type="number" min="0" step="0.01" value="${debt.apr}" inputmode="decimal" /><span class="affix">%</span></div>
        </div>
        <div class="field">
          <label>Minimum</label>
          <div class="control"><span class="affix">$</span><input data-field="min" type="number" min="0" step="5" value="${debt.min}" inputmode="decimal" /></div>
        </div>
      </div>`;
    }

    function paintRows() {
      list.innerHTML = state.debts.map(rowHTML).join("");
    }

    function collect() {
      state.debts = [...list.querySelectorAll(".debt-row")].map((row) => ({
        name: row.querySelector('[data-field="name"]').value.trim() || "Debt",
        balance: numeric(row.querySelector('[data-field="balance"]').value),
        apr: numeric(row.querySelector('[data-field="apr"]').value),
        min: numeric(row.querySelector('[data-field="min"]').value),
      }));
    }

    function update() {
      const avalanche = simulateDebts({
        debts: state.debts,
        extra: state.extra,
        strategy: "avalanche",
      });
      const snowball = simulateDebts({
        debts: state.debts,
        extra: state.extra,
        strategy: "snowball",
      });

      const avalancheWins = avalanche.totalInterest <= snowball.totalInterest;
      const totalMinimum = state.debts.reduce((sum, debt) => sum + Math.max(0, debt.min), 0);
      const startingBalance = state.debts.reduce((sum, debt) => sum + Math.max(0, debt.balance), 0);
      const stuck = !Number.isFinite(avalanche.months) || !Number.isFinite(snowball.months);
      const winner = avalancheWins ? avalanche : snowball;
      const loser = avalancheWins ? snowball : avalanche;

      const orderHTML = avalanche.order.length
        ? avalanche.order
            .map(
              (item) =>
                `<li><span>${item.name}</span><span class="when">${monthsLabel(item.month)}</span></li>`
            )
            .join("")
        : `<li><span>No payoff order yet — the payments do not reduce the balances.</span></li>`;

      results.innerHTML = `<div class="result-hero">
          <p class="rh-label">Debt-free in</p>
          <p class="rh-value">${Number.isFinite(avalanche.months) ? monthsLabel(avalanche.months) : "Not on this plan"}</p>
          <p class="rh-note">${
            Number.isFinite(avalanche.months)
              ? `Avalanche method, paying ${money(state.extra)} extra each month. Around ${dateFromNow(avalanche.months)}.`
              : "The minimum payments and extra budget are not enough to cover the interest. Increase the monthly amount."
          }</p>
        </div>
        ${
          stuck
            ? `<div class="callout"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 17H3z"/><path d="M12 9v5M12 17h.01"/></svg><span>These payments never clear the balances. The minimums may be below the monthly interest.</span></div>`
            : ""
        }
        <div class="strategy-grid">
          <div class="strategy ${avalancheWins ? "win" : ""}">
            <div class="name">Avalanche</div>
            <div class="big">${Number.isFinite(avalanche.months) ? monthsLabel(avalanche.months) : "Never"}</div>
            <div class="meta">${money(avalanche.totalInterest)} interest · highest APR first</div>
          </div>
          <div class="strategy ${!avalancheWins ? "win" : ""}">
            <div class="name">Snowball</div>
            <div class="big">${Number.isFinite(snowball.months) ? monthsLabel(snowball.months) : "Never"}</div>
            <div class="meta">${money(snowball.totalInterest)} interest · smallest balance first</div>
          </div>
        </div>
        <div class="breakdown">
          <h3>Payoff order (avalanche)</h3>
          <ul class="payoff-list">${orderHTML}</ul>
        </div>
        <div class="breakdown">
          <h3>The plan</h3>
          <div class="brow"><span>Starting debt</span><span class="val">${money(startingBalance)}</span></div>
          <div class="brow"><span>Monthly minimums</span><span class="val">${money(totalMinimum)}</span></div>
          <div class="brow"><span>Extra each month</span><span class="val">${money(state.extra)}</span></div>
          <div class="brow"><span>Debts listed</span><span class="val">${state.debts.length}</span></div>
          <div class="brow total"><span>${avalancheWins ? "Avalanche" : "Snowball"} saves vs. the other</span><span class="val">${money(Math.max(0, loser.totalInterest - winner.totalInterest))}</span></div>
        </div>`;

      const horizon = Math.min(
        360,
        Math.max(
          Number.isFinite(avalanche.months) ? avalanche.months : 60,
          Number.isFinite(snowball.months) ? snowball.months : 60
        )
      );
      const step = Math.max(1, Math.ceil(horizon / 10));
      const labels = [];
      const avValues = [];
      const snValues = [];
      for (let month = 0; month <= horizon; month += step) {
        labels.push(month === 0 ? "Now" : `Mo ${month}`);
        avValues.push(balanceAt(avalanche.timeline, month));
        snValues.push(balanceAt(snowball.timeline, month));
      }

      const width = Math.max(300, chartsEl.clientWidth || 720);
      chartsEl.innerHTML = chartHTML(
        {
          type: "line",
          title: "Total balance over time",
          subtitle: "Avalanche targets the highest rate first; snowball clears the smallest balance first.",
          labels,
          height: 260,
          fmt: "money",
          series: [
            { name: "Avalanche", values: avValues, fill: true },
            { name: "Snowball", values: snValues },
          ],
        },
        width
      );

      notesEl.innerHTML = `<section class="notes" aria-label="Assumptions and notes">
        <h2>Assumptions &amp; notes</h2>
        <ul>
          <li>Each month, every debt is charged interest at APR ÷ 12, then the minimums are paid, then the extra budget goes to the target debt.</li>
          <li>When a debt is cleared, its minimum payment rolls into the extra budget. That is the snowball effect, and both strategies get it here.</li>
          <li>Avalanche minimizes interest mathematically. Snowball clears small balances sooner, which some people find easier to stick with. The best plan is the one you finish.</li>
          <li>No new charges, fees, late payments or changing rates are modeled. Credit card minimums shrink as the balance falls in real life; this model holds them fixed.</li>
          <li>Consider a balance transfer or consolidation only after comparing fees and the promotional rate's expiration.</li>
        </ul>
        <p class="disclaimer">Estimates only. Tally runs entirely in your browser and this is not financial advice.</p>
      </section>`;
    }

    list.addEventListener("input", () => {
      collect();
      update();
    });

    list.addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove]");
      if (!button) return;
      collect();
      const index = Number(button.dataset.remove);
      state.debts.splice(index, 1);
      paintRows();
      update();
    });

    addButton.addEventListener("click", () => {
      if (state.debts.length >= 8) return;
      collect();
      state.debts.push({ name: `Debt ${state.debts.length + 1}`, balance: 2000, apr: 15, min: 50 });
      paintRows();
      update();
    });

    const setExtra = (value) => {
      state.extra = Math.max(0, numeric(value));
      extraInput.value = String(state.extra);
      extraRange.value = String(Math.min(3000, state.extra));
      update();
    };

    extraInput.addEventListener("input", () => setExtra(extraInput.value));
    extraRange.addEventListener("input", () => setExtra(extraRange.value));

    const onTheme = () => {
      if (!list.isConnected) {
        window.removeEventListener("tally:theme", onTheme);
        return;
      }
      update();
    };
    window.addEventListener("tally:theme", onTheme);

    paintRows();
    update();
  },
};
