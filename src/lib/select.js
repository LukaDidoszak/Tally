/**
 * Filter a native select's options by a search string. Native selects do not
 * support a real combobox, but hiding and disabling non-matches plus a search
 * field above the control is reliable, keyboard-friendly and works on mobile.
 * The selected option and the custom option always stay visible.
 */
export function filterSelectOptions(select, query) {
  if (!select) return 0;
  const needle = String(query || "").trim().toLowerCase();
  let matches = 0;

  Array.from(select.options).forEach((option) => {
    const alwaysVisible = option.selected || option.value === "custom";
    const haystack = `${option.textContent || ""} ${option.dataset.aliases || ""} ${option.value}`.toLowerCase();
    const show = !needle || alwaysVisible || haystack.includes(needle);
    option.hidden = !show;
    option.disabled = !show;
    if (show) matches += 1;
  });

  return matches;
}
