const PATHS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.6V21h14V9.6"/><path d="M9.8 21v-5.6h4.4V21"/>',
  scale: '<path d="M12 3v18M5 7h14"/><path d="M8 7l-3 7h6z"/><path d="M16 7l-3 7h6z"/><path d="M9 21h6"/>',
  car: '<path d="M4.5 16.5v-3.2l1.9-5h11.2l1.9 5v3.2"/><path d="M4.5 16.5h15"/><circle cx="7.5" cy="17" r="1.6"/><circle cx="16.5" cy="17" r="1.6"/><path d="M5 13h14"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M7 15.5l4-5 3 3 5-6.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.2A2.2 2.2 0 0 1 11.2 3h1.6A2.2 2.2 0 0 1 15 5.2V7"/><path d="M3 12.2h18"/>',
  split: '<path d="M5 4v5a4 4 0 0 0 4 4h10"/><path d="M15 9l4 4-4 4"/><path d="M5 20v-4"/>',
  coins: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v5.5c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 11.5V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-5.5"/>',
  bank: '<path d="M3 9l9-5 9 5"/><path d="M5.5 9v8.5M9.8 9v8.5M14.2 9v8.5M18.5 9v8.5"/><path d="M3 21h18"/>',
  target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M7 15h4"/>',
  shield: '<path d="M12 3l7.2 3v6c0 4.9-3.4 7.6-7.2 9-3.8-1.4-7.2-4.1-7.2-9V6z"/><path d="M9 12l2 2 4-4"/>',
  cap: '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11.5V16c0 1.6 2.2 3 5 3s5-1.4 5-3v-4.5"/><path d="M21 9v5"/>',
  debt: '<path d="M4 7l5 5-5 5"/><path d="M11 7l5 5-5 5"/><path d="M20 7v10"/>',
  inflation: '<path d="M4 17.5l5.5-5.5 3.5 3.5L20 7"/><path d="M15 7h5v5"/>',
  withdraw: '<path d="M12 3.5v11"/><path d="M8 11l4 4 4-4"/><path d="M4.5 19.5h15"/>',
  doc: '<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14.5 3v5H19"/><path d="M9 12h7M9 16h7"/>',
  percent: '<path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5z"/><path d="M4 8h16"/><path d="M15.5 12.5h2.5"/>',
  swap: '<path d="M4 8h13"/><path d="M14 5l3 3-3 3"/><path d="M20 16H7"/><path d="M10 13l-3 3 3 3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${PATHS[name] || PATHS.chart}</svg>`;
}

export const CATEGORIES = [
  {
    id: "home",
    name: "Home & property",
    blurb: "The biggest line item most people ever sign.",
  },
  {
    id: "investing",
    name: "Investing & retirement",
    blurb: "Compounding, employer matches and tax-advantaged accounts.",
  },
  {
    id: "saving",
    name: "Saving & debt",
    blurb: "Where cash sits, what it earns, and what debt really costs.",
  },
  {
    id: "budgeting",
    name: "Budgeting & living",
    blurb: "Where the paycheck goes, and what life costs.",
  },
  {
    id: "planning",
    name: "Planning & taxes",
    blurb: "Net worth, income, tax, salary math, insurance and withdrawals.",
  },
];
