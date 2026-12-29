import type { League } from "./types";
import { sampleLeague } from "./sample";
import { loadFantraxLeague } from "./fantrax";

/**
 * Single entry point every page uses to get league data.
 * Real Fantrax data by default. Set USE_SAMPLE=1 to preview the full design with generated data,
 * including the pages that need weekly scores (awards, box scores, form).
 */
export async function getLeague(): Promise<League> {
  if (process.env.USE_SAMPLE === "1") return sampleLeague();
  return loadFantraxLeague();
}
