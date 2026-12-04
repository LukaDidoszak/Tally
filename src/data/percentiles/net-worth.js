import dataset from "./net-worth-2025.js";
import { ageBandFor as ageBandForSource } from "./scf.js";

export {
  PERCENTILE_KEYS,
  ordinal,
  percentileFor,
  topPercent,
} from "./scf.js";

/** Net-worth callers that omit a source keep using the 2025 SCF dataset. */
export function ageBandFor(age, source = dataset) {
  return ageBandForSource(age, source);
}
