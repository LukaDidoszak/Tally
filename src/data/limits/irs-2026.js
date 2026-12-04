/**
 * IRS contribution limits and inflation-adjusted amounts for 2026.
 *
 * 401(k) and IRA figures come from the retirement plan module (IRS Notice
 * 2025-67) so they have one owner. HSA and HDHP figures are from IRS Rev.
 * Proc. 2025-19. Health FSA and dependent-care FSA caps are from Rev. Proc.
 * 2025-32 and IRC §129 as amended by P.L. 119-21 (§70404).
 *
 * Refresh procedure:
 * 1. In October or November, create irs-2027.js with the new limits.
 * 2. Update the import in src/lib/finance.js (or the page that needs it) and
 *    the tests that assert the year's caps.
 * 3. Run `bun test tests/ && bun run build`.
 */
import { RETIREMENT_PLANS_2026 } from "./retirement-plans-2026.js";

export const meta = {
  id: "irs-limits-2026",
  label: "IRS contribution limits",
  year: 2026,
  basis: "2026 plan year",
  unit: "USD",
  source: "IRS Notice 2025-67, Rev. Proc. 2025-19 and Rev. Proc. 2025-32",
  sourceUrl: "https://www.irs.gov/pub/irs-drop/rp-25-19.pdf",
  reportUrl: "https://www.irs.gov/newsroom/401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500",
  extractUrl: "https://www.irs.gov/pub/irs-drop/rp-25-19.pdf",
  released: "2025-11-13",
  retrieved: "2026-12-03",
  cadence: "annual",
  nextExpected: "2026-10",
  method:
    "Statutory contribution limits, catch-up amounts and FSA caps for the 2026 plan year. The 401(k) and IRA limits come from IRS Notice 2025-67, the HSA and HDHP figures from Rev. Proc. 2025-19, and the FSA caps from Rev. Proc. 2025-32. The HSA catch-up is available at age 55; the 401(k) super catch-up applies to ages 60–63.",
};

export const IRS_2026 = {
  deferral401k: RETIREMENT_PLANS_2026.deferral401k,
  catchUp401k: RETIREMENT_PLANS_2026.catchUp401k,
  superCatchUp401k: RETIREMENT_PLANS_2026.superCatchUp401k,
  ira: RETIREMENT_PLANS_2026.ira,
  iraCatchUp: RETIREMENT_PLANS_2026.iraCatchUp,
  hsaSelf: 4400,
  hsaFamily: 8750,
  hsaCatchUp: 1000,
  fsaHealth: 3400,
  fsaDependentCare: 7500,
  fsaCarryover: 680,
  hdhpSelfMin: 1700,
  hdhpFamilyMin: 3400,
  hdhpSelfMax: 8500,
  hdhpFamilyMax: 17000,
};

export const data = { limits: IRS_2026 };

export default { meta, data };
