import type { Cup, CupRound, Team, Tie } from "./types";
import { fixText } from "./text";

export const CUP_DEFS = [
  { slug: "league-cup", name: "League Cup" },
  { slug: "champions-league", name: "Champions League" },
  { slug: "fa-cup", name: "FA Cup" },
] as const;

interface RawTie {
  home: string | null;
  away: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
}
interface RawRound {
  name: string;
  week?: number;
  ties: RawTie[];
}
export type RawCups = Record<string, { champion?: string | null; rounds?: RawRound[] }>;

/** Team id of the winner of a decided tie, or null if undecided (or level). */
export function winnerOf(t: Tie): string | null {
  if (!t.home || !t.away || t.homeScore === null || t.awayScore === null) return null;
  if (t.homeScore === t.awayScore) return null;
  return t.homeScore > t.awayScore ? t.home : t.away;
}

/**
 * Turns data/cups.json into Cup objects. Teams can be written as a team name, short name or id.
 * A missing or empty entry just gives an empty cup.
 */
export function buildCups(raw: RawCups, teams: Team[]): Cup[] {
  const find = (ref: string | null | undefined): string | null => {
    if (!ref) return null;
    const key = fixText(ref).trim().toLowerCase();
    const t = teams.find(
      (x) => x.id.toLowerCase() === key || x.name.toLowerCase() === key || x.shortName?.toLowerCase() === key || x.slug === key,
    );
    if (!t) console.warn(`cups.json: unknown team "${ref}"`);
    return t?.id ?? null;
  };

  return CUP_DEFS.map((def) => {
    const entry = raw[def.slug] ?? {};
    const rounds: CupRound[] = (entry.rounds ?? []).map((r) => ({
      name: r.name,
      week: r.week,
      ties: r.ties.map((t) => ({
        home: find(t.home),
        away: find(t.away),
        homeScore: t.homeScore ?? null,
        awayScore: t.awayScore ?? null,
      })),
    }));
    let champion = find(entry.champion ?? null);
    if (!champion) {
      const last = rounds[rounds.length - 1];
      if (last && last.ties.length === 1) champion = winnerOf(last.ties[0]);
    }
    return { slug: def.slug, name: def.name, rounds, champion };
  });
}
