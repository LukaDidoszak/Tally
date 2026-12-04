import "./style.css";
import { pages } from "./pages/index.js";
import { CATEGORIES } from "./pages/categories.js";
import { fieldsHTML, mountCalculator, unmountCalculator } from "./lib/engine.js";
import { escapeHTML } from "./lib/format.js";
import { initTheme } from "./lib/theme.js";
import { initGlossaryTips } from "./lib/glossary.js";
import { searchPages } from "./lib/search.js";

const view = document.getElementById("view");
const nav = document.getElementById("nav");
const sidebar = document.getElementById("sidebar");
const menuBtn = document.getElementById("menu-btn");
const navClose = document.getElementById("nav-close");
const scrim = document.getElementById("scrim");
const topbarTitle = document.querySelector(".topbar-title");
let navSearch = null;

function buildNav() {
  const countLabel = document.querySelector("#calc-count");
  if (countLabel) countLabel.textContent = `${pages.length - 1} calculators`;

  nav.innerHTML = `
    <a class="nav-link nav-home" href="#/" data-id="home"><span class="dot"></span>Overview</a>
    ${CATEGORIES.map(
      (category) => `
      <p class="nav-label">${category.name}</p>
      ${pages
        .filter((page) => page.category === category.id)
        .map(
          (page) =>
            `<a class="nav-link" href="#/${page.id}" data-id="${page.id}"><span class="dot"></span>${page.navTitle || page.title}</a>`
        )
        .join("")}
    `
    ).join("")}
  `;
}

function setActive(id) {
  nav.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.id === id);
  });
}

function sourceLine(sources = []) {
  if (!sources.length) return "";
  const links = sources
    .map(
      (source) =>
        `<a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.label}</a>`
    )
    .join(" · ");
  return `<p class="page-sources">Source: ${links}</p>`;
}

function pageShell(page) {
  const tour = pages.filter((item) => item.id !== "home");
  const index = tour.indexOf(page);
  const prev = tour[(index - 1 + tour.length) % tour.length];
  const next = tour[(index + 1) % tour.length];
  const category = CATEGORIES.find((item) => item.id === page.category);

  return `<div class="page">
    <header class="page-head">
      <p class="eyebrow">${category ? category.name : "Calculator"}</p>
      <h1>${page.title}</h1>
      <p class="lede">${page.lede}</p>
      ${sourceLine(page.sources)}
    </header>

    <div class="calc-grid">
      <form class="panel form-panel" id="calc-form" autocomplete="off" novalidate>
        <h2 class="panel-title">Your numbers</h2>
        ${fieldsHTML(page.fields)}
      </form>
      <section class="panel results-panel" aria-label="Results">
        <div id="result-body" aria-live="polite"></div>
      </section>
    </div>

    <div class="charts" id="charts"></div>
    <div id="table"></div>
    <div id="notes"></div>

    <nav class="page-nav" aria-label="More calculators">
      <a href="#/${prev.id}"><span class="dir">Previous</span>${prev.navTitle || prev.title}</a>
      <a class="next" href="#/${next.id}"><span class="dir">Next</span>${next.navTitle || next.title}</a>
    </nav>
  </div>`;
}

function route() {
  unmountCalculator();
  clearSearch();

  const slug = location.hash.replace(/^#\/?/, "").split("?")[0];
  const page = pages.find((item) => item.id === slug) || pages[0];

  view.innerHTML = "";

  if (typeof page.render === "function") {
    page.render(view, pages);
  } else {
    view.innerHTML = pageShell(page);
    mountCalculator(page);
  }

  document.title =
    page.id === "home"
      ? "Tally — Financial calculators that show their work"
      : `${page.title} — Tally`;
  if (topbarTitle) {
    topbarTitle.textContent = page.id === "home" ? "Financial calculators" : page.title;
  }

  setActive(page.id);
  closeNav();
  window.scrollTo(0, 0);
  view.focus({ preventScroll: true });
}

function openNav() {
  sidebar.scrollTop = 0;
  document.body.classList.add("nav-open");
  menuBtn.setAttribute("aria-expanded", "true");
}

function closeNav() {
  document.body.classList.remove("nav-open");
  menuBtn.setAttribute("aria-expanded", "false");
}

function clearSearch() {
  if (!navSearch) return;
  navSearch.input.value = "";
  navSearch.results.hidden = true;
  navSearch.results.innerHTML = "";
  navSearch.nav.hidden = false;
  navSearch.active = -1;
  navSearch.input.setAttribute("aria-expanded", "false");
  navSearch.input.removeAttribute("aria-activedescendant");
}

function setupSearch() {
  const input = document.getElementById("calc-search");
  const results = document.getElementById("search-results");
  if (!input || !results) return;

  const status = document.getElementById("search-status");
  navSearch = { input, results, nav, status, active: -1 };

  const options = () => [...results.querySelectorAll(".nav-result")];

  function setActive(index, scroll = false) {
    const items = options();
    if (!items.length) {
      navSearch.active = -1;
      input.removeAttribute("aria-activedescendant");
      return;
    }
    navSearch.active = (index + items.length) % items.length;
    items.forEach((item, itemIndex) => {
      const selected = itemIndex === navSearch.active;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-selected", selected ? "true" : "false");
    });
    const current = items[navSearch.active];
    if (!current.id) current.id = `search-result-${navSearch.active}`;
    input.setAttribute("aria-activedescendant", current.id);
    if (status) {
      status.textContent = `${current.querySelector(".nav-result-title")?.textContent || "Calculator"}, ${
        navSearch.active + 1
      } of ${items.length}`;
    }
    // Scrolling on hover moves the row out from under the pointer, which can
    // cancel the click entirely. Only keyboard navigation should scroll.
    if (scroll) current.scrollIntoView({ block: "nearest" });
  }

  function render() {
    const query = input.value.trim();
    navSearch.active = -1;
    input.removeAttribute("aria-activedescendant");
    if (!query) {
      results.hidden = true;
      results.innerHTML = "";
      nav.hidden = false;
      input.setAttribute("aria-expanded", "false");
      if (status) status.textContent = "";
      return;
    }

    const matches = searchPages(query, pages, 8);
    nav.hidden = true;
    results.hidden = false;
    input.setAttribute("aria-expanded", "true");
    if (!matches.length) {
      results.innerHTML = `<p class="nav-search-count">No matches for “${escapeHTML(
        query
      )}”.</p><p class="nav-empty">Try a broader word — mortgage, car, retirement, tax, college, debt.</p>`;
      if (status) status.textContent = `No calculators match ${query}`;
      return;
    }
    if (status) {
      status.textContent = `${matches.length} calculator${matches.length === 1 ? "" : "s"} match ${query}`;
    }

    results.innerHTML = `<p class="nav-search-count">${matches.length} match${
      matches.length === 1 ? "" : "es"
    }</p>${matches
      .map((page, index) => {
        const category =
          CATEGORIES.find((entry) => entry.id === page.category)?.name || "Calculator";
        return `<a class="nav-result" id="search-result-${index}" role="option" aria-selected="false" href="#/${escapeHTML(
          page.id
        )}" data-search-index="${index}">
          <span class="nav-result-title">${escapeHTML(page.navTitle || page.title)}</span>
          <span class="nav-result-meta">${escapeHTML(category)} · ${escapeHTML(page.blurb)}</span>
        </a>`;
      })
      .join("")}`;
  }

  input.addEventListener("input", render);
  input.addEventListener("focus", () => {
    if (input.value.trim()) render();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(navSearch.active + 1, true);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(navSearch.active - 1, true);
    } else if (event.key === "Enter") {
      const items = options();
      if (!items.length) return;
      event.preventDefault();
      const target = items[navSearch.active >= 0 ? navSearch.active : 0];
      target.click();
    } else if (event.key === "Escape") {
      clearSearch();
      input.blur();
    }
  });

  results.addEventListener("mousemove", (event) => {
    const item = event.target.closest(".nav-result");
    if (!item) return;
    const index = Number(item.dataset.searchIndex);
    if (Number.isInteger(index) && index !== navSearch.active) setActive(index);
  });
}

menuBtn.addEventListener("click", () => {
  if (document.body.classList.contains("nav-open")) closeNav();
  else openNav();
});

navClose.addEventListener("click", closeNav);
scrim.addEventListener("click", closeNav);

document.getElementById("search-btn")?.addEventListener("click", () => {
  openNav();
  window.setTimeout(() => document.getElementById("calc-search")?.focus(), 40);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (navSearch?.input.value) clearSearch();
    else closeNav();
    return;
  }
  if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
  const active = document.activeElement;
  const tag = active?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || active?.isContentEditable) return;
  event.preventDefault();
  openNav();
  document.getElementById("calc-search")?.focus();
});

window.addEventListener("hashchange", route);

initTheme();
initGlossaryTips();
buildNav();
setupSearch();
route();
