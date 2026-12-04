/**
 * HHS poverty guidelines for 2026, 48 contiguous states and the District of
 * Columbia.
 *
 * The Federal Register notice of January 15, 2026 sets the guideline at
 * $15,960 for a one-person household and adds $5,680 for each additional
 * person ($21,640 for two, $33,000 for four). Alaska ($19,950 base, $7,100
 * add-on) and Hawaii ($18,360 base, $6,530 add-on) are higher and are not
 * modeled here.
 *
 * Refresh procedure:
 * 1. HHS publishes the next guidelines each January. Create poverty-2027.js
 *    rather than editing this file in place.
 * 2. Update the imports in the PSLF tracker and student-loan repayment pages
 *    and their tests.
 * 3. Run `bun test tests/ && bun run build`.
 */
export const meta = {
  id: "hhs-poverty-guidelines-2026",
  label: "HHS poverty guidelines",
  year: 2026,
  basis: "2026 guidelines",
  unit: "USD",
  source: "HHS ASPE 2026 poverty guidelines (Federal Register, January 15, 2026)",
  sourceUrl: "https://aspe.hhs.gov/topics/poverty-economic-mobility/poverty-guidelines",
  reportUrl:
    "https://www.federalregister.gov/documents/2026/01/15/2026-00755/annual-update-of-the-hhs-poverty-guidelines",
  extractUrl:
    "https://aspe.hhs.gov/sites/default/files/documents/b1bfa16b20ae9b89d525bc35de7c1643/detailed-guidelines-2026.pdf",
  released: "2026-01-15",
  retrieved: "2026-12-04",
  cadence: "annual",
  nextExpected: "2027-01",
  method:
    "The 48-contiguous-state guideline is $15,960 for a one-person household and $5,680 for each additional person. Alaska and Hawaii use separate, higher figures and are not included.",
};

export const POVERTY_2026 = {
  base: 15960,
  additionalPerson: 5680,
  // Published 48-state table for one to eight people. The helper extends it
  // above eight with the same per-person add-on.
  household: {
    1: 15960,
    2: 21640,
    3: 27320,
    4: 33000,
    5: 38680,
    6: 44360,
    7: 50040,
    8: 55720,
  },
};

/**
 * 48-state guideline for a household size. Uses the published one-to-eight
 * table and extends it with the HHS add-on above eight people.
 */
export function povertyGuideline(familySize) {
  const parsed = Number(familySize);
  const size = Number.isFinite(parsed) ? Math.max(1, Math.trunc(parsed)) : 1;
  if (size <= 8) return POVERTY_2026.household[size];
  return POVERTY_2026.household[8] + POVERTY_2026.additionalPerson * (size - 8);
}

export const data = { guidelines: POVERTY_2026 };

export default { meta, data };
