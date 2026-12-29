export type Pos = "GK" | "DEF" | "MID" | "FWD";

export interface Team {
  id: string;
  name: string;
  shortName?: string;
  manager?: string;
  slug: string;
}

export interface PlayerLine {
  name: string;
  pos: Pos;
  pts: number;
}

export interface Match {
  week: number;
  home: string;
  away: string;
  homeScore: number | null;
  awayScore: number | null;
}

/** Official standings line, used when per-match scores are not available. */
export interface TableEntry {
  teamId: string;
  w: number;
  d: number;
  l: number;
  pf: number;
  pa: number | null;
}

/** One cup tie. A null team means "to be decided". */
export interface Tie {
  home: string | null;
  away: string | null;
  homeScore: number | null;
  awayScore: number | null;
}

export interface CupRound {
  name: string;
  week?: number;
  ties: Tie[];
}

export interface Cup {
  slug: string;
  name: string;
  rounds: CupRound[];
  /** Team id of the winner, once the final is decided. */
  champion: string | null;
}

export interface League {
  name: string;
  season: string;
  teams: Team[];
  matches: Match[];
  /** Player-by-player scoring, keyed by `${week}:${teamId}` */
  lineups: Record<string, PlayerLine[]>;
  totalWeeks: number;
  playedWeeks: number;
  /** Gameweek currently being played, if the standings already include it. */
  liveWeek: number | null;
  /** Official standings; used when hasWeeklyScores is false. */
  table: TableEntry[] | null;
  /** True when every match has a score (needed for form, awards, box scores). */
  hasWeeklyScores: boolean;
  /** Standings points for a win and a draw. */
  winPts: number;
  drawPts: number;
  cups: Cup[];
  source: "sample" | "live" | "snapshot";
  isSample: boolean;
}
