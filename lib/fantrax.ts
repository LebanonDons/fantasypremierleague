import type { League, Match, TableEntry, Team } from "./types";
import { fixText, slugify } from "./text";
import infoSnapshot from "../data/league-info.json";
import standingsSnapshot from "../data/standings.json";
import cupsData from "../data/cups.json";
import { buildCups, type RawCups } from "./cups";

const BASE = "https://www.fantrax.com/fxea/general";
export const FANTRAX_LEAGUE_ID = process.env.FANTRAX_LEAGUE_ID ?? "ts7qs6lkmrr7xya6";

interface RawSide {
  id: string;
  name: string;
  shortName?: string;
}
interface RawInfo {
  leagueName: string;
  endDate?: string;
  matchups: { period: number; matchupList: { home: RawSide; away: RawSide }[] }[];
  teamInfo: Record<string, { id: string; name: string }>;
  scoringPeriods?: { number: number; startDate: string; endDate: string }[];
}
interface RawStanding {
  teamName: string;
  teamId: string;
  totalPointsFor: number;
  points: string; // "W-D-L"
  rank: number;
}

async function get<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${BASE}/${endpoint}?leagueId=${FANTRAX_LEAGUE_ID}`, {
    next: { revalidate: 900 }, // refresh at most every 15 minutes
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Fantrax ${endpoint} failed: ${res.status}`);
  return (await res.json()) as T;
}

/** Fantrax dates look like 2026-11-27T14:59:59.0-0500; make the offset ISO-friendly. */
function parseDate(s: string): number {
  return Date.parse(s.replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
}

export function buildLeague(info: RawInfo, standings: RawStanding[], source: "live" | "snapshot"): League {
  if (!Array.isArray(standings) || !info?.matchups || !info?.teamInfo) {
    throw new Error("Unexpected Fantrax response shape");
  }

  const short = new Map<string, string>();
  for (const p of info.matchups) {
    for (const m of p.matchupList) {
      if (m.home.shortName) short.set(m.home.id, m.home.shortName);
      if (m.away.shortName) short.set(m.away.id, m.away.shortName);
    }
  }

  const teams: Team[] = Object.values(info.teamInfo).map((t) => {
    const name = fixText(t.name).trim();
    return { id: t.id, name, shortName: short.get(t.id), slug: slugify(name) };
  });
  const known = new Set(teams.map((t) => t.id));

  const table: TableEntry[] = [];
  for (const s of standings) {
    if (!known.has(s.teamId)) continue;
    const [w, d, l] = s.points.split("-").map(Number);
    if ([w, d, l].some((n) => Number.isNaN(n))) throw new Error(`Bad record "${s.points}"`);
    table.push({ teamId: s.teamId, w, d, l, pf: s.totalPointsFor, pa: null });
  }

  const matches: Match[] = [];
  for (const p of info.matchups) {
    for (const m of p.matchupList) {
      matches.push({ week: p.period, home: m.home.id, away: m.away.id, homeScore: null, awayScore: null });
    }
  }

  const playedWeeks = Math.max(0, ...table.map((e) => e.w + e.d + e.l));

  // If the standings already count a gameweek that has not finished, flag it.
  let liveWeek: number | null = null;
  const now = Date.now();
  for (const sp of info.scoringPeriods ?? []) {
    if (parseDate(sp.startDate) <= now && now < parseDate(sp.endDate) && sp.number <= playedWeeks) {
      liveWeek = sp.number;
    }
  }

  const endYear = info.endDate ? Number(info.endDate.slice(0, 4)) : new Date().getFullYear();

  return {
    name: fixText(info.leagueName).trim(),
    season: `${endYear - 1}/${String(endYear).slice(2)} season`,
    teams,
    matches,
    lineups: {},
    totalWeeks: info.matchups.length,
    playedWeeks,
    liveWeek,
    table,
    hasWeeklyScores: false,
    winPts: 1,
    drawPts: 0.5,
    cups: buildCups(cupsData as unknown as RawCups, teams),
    source,
    isSample: false,
  };
}

/** Try Fantrax live; if anything goes wrong, fall back to the saved copy in /data. */
export async function loadFantraxLeague(): Promise<League> {
  try {
    const [info, standings] = await Promise.all([
      get<RawInfo>("getLeagueInfo"),
      get<RawStanding[]>("getStandings"),
    ]);
    return buildLeague(info, standings, "live");
  } catch {
    return buildLeague(infoSnapshot as unknown as RawInfo, standingsSnapshot as unknown as RawStanding[], "snapshot");
  }
}
