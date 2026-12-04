/**
 * Light/dark theme, visual skin and accent handling.
 * The first paint is set by an inline script in index.html; this module keeps
 * the controls in sync and persists each choice independently.
 */

const STORAGE_KEY = "tally-theme";
const ACCENT_KEY = "tally-accent";
const SKIN_KEY = "tally-skin";
const ACCENTS = ["forest", "ocean", "plum", "rose", "amber", "slate"];
const SKINS = ["classic", "neon", "retro", "web1", "future", "cartoon", "anime", "terminal"];

function readStored(key) {
  try {
    const value = localStorage.getItem(key);
    return value || null;
  } catch {
    return null;
  }
}

function store(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing can block storage; the choice still works for this visit.
  }
}

function storedTheme() {
  const value = readStored(STORAGE_KEY);
  return value === "dark" || value === "light" ? value : null;
}

function storedAccent() {
  const value = readStored(ACCENT_KEY);
  return ACCENTS.includes(value) ? value : null;
}

function storedSkin() {
  const value = readStored(SKIN_KEY);
  return SKINS.includes(value) ? value : null;
}

function systemTheme() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function currentAccent() {
  const value = document.documentElement.dataset.accent;
  return ACCENTS.includes(value) ? value : "forest";
}

export function currentSkin() {
  const value = document.documentElement.dataset.skin;
  return SKINS.includes(value) ? value : "classic";
}

function syncControls(theme) {
  const isDark = theme === "dark";
  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    button.setAttribute("aria-pressed", String(isDark));
    button.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  });
}

function syncAccentControls(accent) {
  document.querySelectorAll("[data-accent-option]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.accentOption === accent));
  });
}

function syncSkinControls(skin) {
  document.querySelectorAll("[data-skin-select]").forEach((select) => {
    select.value = skin;
  });
}

function syncMeta() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const paper = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  if (paper) meta.setAttribute("content", paper);
}

function announce() {
  window.dispatchEvent(
    new CustomEvent("tally:theme", {
      detail: { theme: currentTheme(), accent: currentAccent(), skin: currentSkin() },
    })
  );
}

export function applyTheme(theme, { persist = false } = {}) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;

  syncMeta();
  syncControls(next);
  if (persist) store(STORAGE_KEY, next);
  announce();
}

export function toggleTheme() {
  applyTheme(currentTheme() === "dark" ? "light" : "dark", { persist: true });
}

export function applyAccent(accent, { persist = false } = {}) {
  const next = ACCENTS.includes(accent) ? accent : "forest";
  document.documentElement.dataset.accent = next;
  syncAccentControls(next);
  if (persist) store(ACCENT_KEY, next);
  announce();
}

export function applySkin(skin, { persist = false } = {}) {
  const next = SKINS.includes(skin) ? skin : "classic";
  document.documentElement.dataset.skin = next;
  syncSkinControls(next);
  if (persist) store(SKIN_KEY, next);
  syncMeta();
  announce();
}

export function initTheme() {
  applySkin(storedSkin() || document.documentElement.dataset.skin || "classic");
  applyAccent(storedAccent() || document.documentElement.dataset.accent || "forest");
  applyTheme(storedTheme() || document.documentElement.dataset.theme || systemTheme());

  document.addEventListener("click", (event) => {
    const accentButton = event.target.closest?.("[data-accent-option]");
    if (accentButton) {
      applyAccent(accentButton.dataset.accentOption, { persist: true });
      return;
    }
    if (event.target.closest?.("[data-theme-toggle]")) toggleTheme();
  });

  document.addEventListener("change", (event) => {
    const skinSelect = event.target.closest?.("[data-skin-select]");
    if (skinSelect) {
      applySkin(skinSelect.value, { persist: true });
    }
  });

  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  media?.addEventListener?.("change", (event) => {
    if (!storedTheme()) applyTheme(event.matches ? "dark" : "light");
  });
}
