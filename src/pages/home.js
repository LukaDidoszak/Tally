import { chartHTML } from "../lib/chart.js";
import { grow } from "../lib/finance.js";
import { escapeHTML, money } from "../lib/format.js";
import { searchPages } from "../lib/search.js";
import { CATEGORIES, icon } from "./categories.js";

export default {
  id: "home",

  render(view, pages) {
    const calculators = pages.filter((page) => page.id !== "home");
    const count = calculators.length;

    const cards = (category) =>
      pages
        .filter((page) => page.category === category.id)
        .map(
          (page) => `<a class="calc-card" href="#/${page.id}">
            <div class="card-top">
              <span class="card-icon">${icon(page.icon)}</span>
              <span class="card-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg></span>
            </div>
            <span class="card-title">${page.navTitle || page.title}</span>
            <span class="card-desc">${page.blurb}</span>
          </a>`
        )
        .join("");

    view.innerHTML = `
      <section class="hero">
        <div>
          <p class="eyebrow">Personal finance, worked out</p>
          <h1>Know the number <em>before</em> you say yes.</h1>
          <p class="hero-lede">
            Mortgages, rent vs. buy, retirement, savings, debt and taxes — ${count}
            calculators with live charts, real 2026 limits, and no sign-up.
          </p>
          <div class="hero-actions">
            <a class="btn" href="#/mortgage">Start with a mortgage
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>
            </a>
            <button class="btn ghost" type="button" id="browse-all">Browse all ${count}</button>
          </div>
          <ul class="hero-meta">
            <li><svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 6"/></svg>Free, no account</li>
            <li><svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 6"/></svg>Runs in your browser</li>
            <li><svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 6"/></svg>2026 federal figures</li>
          </ul>
        </div>
        <div class="preview" aria-label="Compound growth preview">
          <div class="preview-top">
            <span class="preview-kicker">If you invested steadily</span>
            <span class="preview-badge">7% a year</span>
          </div>
          <div class="preview-value" id="pv-value">$0</div>
          <p class="preview-sub" id="pv-sub"></p>
          <div class="preview-controls">
            <label class="preview-row">
              <span>Monthly contribution</span>
              <strong id="pv-monthly">$500</strong>
              <input class="range" id="pv-monthly-range" type="range" min="50" max="3000" step="50" value="500" aria-label="Monthly contribution" />
            </label>
            <label class="preview-row">
              <span>Years invested</span>
              <strong id="pv-years">30</strong>
              <input class="range" id="pv-years-range" type="range" min="5" max="40" step="1" value="30" aria-label="Years invested" />
            </label>
          </div>
          <div class="legend preview-legend">
            <span><i style="background:var(--chart-1)"></i>Balance</span>
            <span><i style="background:var(--chart-2)"></i>What you paid in</span>
          </div>
          <div class="preview-chart" id="pv-chart"></div>
        </div>
      </section>

      <section class="home-search" aria-labelledby="home-search-title">
        <div class="home-search-head">
          <p class="eyebrow">Find it fast</p>
          <h2 id="home-search-title">What do you need to work out?</h2>
          <p>Search all ${count} calculators by what you actually need — not just the name on the page.</p>
        </div>
        <form class="home-search-box" id="home-search-form" role="search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5L21 21"/></svg>
          <input id="home-search" type="search" placeholder="Try “house payment”, “paycheck”, “kid”…" autocomplete="off" aria-controls="home-search-results" aria-label="Search calculators" />
          <button type="submit">Search</button>
        </form>
        <div class="search-chips" aria-label="Popular searches">
          ${["mortgage", "retirement", "tax", "debt", "college", "car"]
            .map(
              (term) =>
                `<button type="button" class="search-chip" data-search-query="${term}">${term}</button>`
            )
            .join("")}
        </div>
        <p class="search-hint" id="home-search-hint">
          Not sure of the name? Type the problem instead — “house payment”, “paycheck”, “morgage”.
        </p>
        <div class="home-search-results" id="home-search-results" aria-live="polite"></div>
      </section>

      <section id="all-calculators" aria-label="All calculators">
        ${CATEGORIES.map(
          (category) => `
          <div class="section-head">
            <h2>${category.name}</h2>
            <p>${category.blurb}</p>
          </div>
          <div class="card-grid">${cards(category)}</div>
        `
        ).join("")}
      </section>

      <section class="home-notes" aria-label="About Tally">
        <div class="home-note">
          <span class="num">${count}</span>
          <h3>Questions covered</h3>
          <p>From a first mortgage to a 401(k) match to a credit-card balance that will not budge.</p>
        </div>
        <div class="home-note">
          <span class="num">2026</span>
          <h3>Current rules</h3>
          <p>Federal brackets, standard deductions and IRS contribution limits are built in, not from memory.</p>
        </div>
        <div class="home-note">
          <span class="num">Local</span>
          <h3>Nothing saved, nothing sent</h3>
          <p>The math runs in this tab. No account, no email, no spreadsheet to clean up later.</p>
        </div>
      </section>
    `;

    setupPreview(view);
    setupSearch(view, calculators);

    view.querySelector("#browse-all")?.addEventListener("click", () => {
      view.querySelector("#all-calculators")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  },
};

function setupSearch(view, calculators) {
  const form = view.querySelector("#home-search-form");
  const input = view.querySelector("#home-search");
  const results = view.querySelector("#home-search-results");
  const hint = view.querySelector("#home-search-hint");
  if (!form || !input || !results || !hint) return;

  const render = () => {
    const query = input.value.trim();
    if (!query) {
      results.innerHTML = "";
      results.hidden = true;
      hint.hidden = false;
      return;
    }

    const matches = searchPages(query, calculators, 8);
    hint.hidden = true;
    results.hidden = false;
    if (!matches.length) {
      results.innerHTML = `<p class="search-empty">No calculator matches “${escapeHTML(
        query
      )}”. Try a broader word like mortgage, tax, retirement or debt.</p>`;
      return;
    }

    results.innerHTML = `<p class="search-count">${matches.length} match${
      matches.length === 1 ? "" : "es"
    } for “${escapeHTML(query)}”</p><div class="card-grid search-grid">${matches
      .map((page) => {
        const category =
          CATEGORIES.find((entry) => entry.id === page.category)?.name || "Calculator";
        return `<a class="calc-card search-card" href="#/${page.id}">
          <div class="card-top">
            <span class="card-icon">${icon(page.icon)}</span>
            <span class="search-card-category">${escapeHTML(category)}</span>
            <span class="card-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg></span>
          </div>
          <span class="card-title">${escapeHTML(page.navTitle || page.title)}</span>
          <span class="card-desc">${escapeHTML(page.blurb)}</span>
        </a>`;
      })
      .join("")}</div>`;
  };

  input.addEventListener("input", render);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const first = results.querySelector(".search-card");
    if (first) window.location.hash = first.getAttribute("href").slice(1);
    else render();
  });

  view.querySelectorAll("[data-search-query]").forEach((chip) => {
    chip.addEventListener("click", () => {
      input.value = chip.dataset.searchQuery;
      render();
      input.focus();
    });
  });
}

function setupPreview(view) {
  const monthly = view.querySelector("#pv-monthly-range");
  const years = view.querySelector("#pv-years-range");
  if (!monthly || !years) return;

  const valueEl = view.querySelector("#pv-value");
  const subEl = view.querySelector("#pv-sub");
  const monthlyLabel = view.querySelector("#pv-monthly");
  const yearsLabel = view.querySelector("#pv-years");
  const chartEl = view.querySelector("#pv-chart");

  const render = () => {
    const monthlyAmount = Number(monthly.value);
    const yearCount = Number(years.value);
    const result = grow({ monthly: monthlyAmount, annualReturn: 7, years: yearCount });

    valueEl.textContent = money(result.balance);
    monthlyLabel.textContent = money(monthlyAmount);
    yearsLabel.textContent = String(yearCount);
    subEl.textContent = `${money(result.contributed)} contributed · ${money(result.growth)} from growth`;

    const labels = result.series.map((point) => (point.year === 0 ? "Now" : `Yr ${point.year}`));
    chartEl.innerHTML = chartHTML(
      {
        bare: true,
        height: 158,
        labels,
        fmt: "money",
        series: [
          { name: "Balance", values: result.series.map((point) => point.balance), fill: true },
          {
            name: "Contributed",
            values: result.series.map((point) => point.contributed),
            dash: true,
          },
        ],
      },
      Math.max(240, chartEl.clientWidth || 360)
    );
  };

  const onTheme = () => {
    if (!monthly.isConnected) {
      window.removeEventListener("tally:theme", onTheme);
      return;
    }
    render();
  };

  monthly.addEventListener("input", render);
  years.addEventListener("input", render);
  window.addEventListener("tally:theme", onTheme);
  render();
}
