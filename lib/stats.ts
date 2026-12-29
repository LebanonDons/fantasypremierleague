import type { League, Match, PlayerLine, Team } from "./types";

export type Result = "W" | "D" | "L";

export interface Row {
  team: Team;
  played: number;
  w: number;
  d: number;
  l: number;
  pts: number;
  pf: number;
  pa: number | null;
  avg: number;
  /** Games behind the leader. */
  gb: number;
  form: Result[];
}

/** Without weekly scores we can't measure week-to-week swings, so assume +/-16% of a team's average. */
export const ASSUMED_SD_PCT = 0.16;

export function teamById(league: League, id: string): Team {
  const t = league.teams.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown team ${id}`);
  return t;
}

export function playedMatches(league: League, upTo: number = league.playedWeeks): Match[] {
  return league.matches.filter((m) => m.week <= upTo && m.homeScore !== null && m.awayScore !== null);
}

export function weeklyScores(league: League, teamId: string, upTo: number = league.playedWeeks): number[] {
  const out: number[] = [];
  for (const m of playedMatches(league, upTo)) {
    if (m.home === teamId) out.push(m.homeScore as number);
    else if (m.away === teamId) out.push(m.awayScore as number);
  }
  return out;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const stdev = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};

/** Sort by points (wins first), ties broken by points scored, then work out games back. */
function finish(list: Row[]): Row[] {
  list.sort((a, b) => b.pts - a.pts || b.pf - a.pf);
  const lead = list[0];
  return list.map((r) => ({ ...r, gb: lead ? (lead.w - r.w + (r.l - lead.l)) / 2 : 0 }));
}

/** Head-to-head table. The leader after the final gameweek wins the league. */
export function standings(league: League, upTo: number = league.playedWeeks): Row[] {
  if (!league.hasWeeklyScores && league.table) {
    return finish(
      league.table.map((e) => {
        const played = e.w + e.d + e.l;
        return {
          team: teamById(league, e.teamId),
          played,
          w: e.w,
          d: e.d,
          l: e.l,
          pts: e.w * league.winPts + e.d * league.drawPts,
          pf: e.pf,
          pa: e.pa,
          avg: played ? e.pf / played : 0,
          gb: 0,
          form: [],
        };
      }),
    );
  }

  const rows = new Map<string, Row>();
  for (const team of league.teams) {
    rows.set(team.id, { team, played: 0, w: 0, d: 0, l: 0, pts: 0, pf: 0, pa: 0, avg: 0, gb: 0, form: [] as Result[] });
  }
  const apply = (id: string, f: number, a: number) => {
    const r = rows.get(id) as Row;
    r.played += 1;
    r.pf += f;
    r.pa = (r.pa ?? 0) + a;
    if (f > a) {
      r.w += 1;
      r.pts += league.winPts;
      r.form.push("W");
    } else if (f < a) {
      r.l += 1;
      r.form.push("L");
    } else {
      r.d += 1;
      r.pts += league.drawPts;
      r.form.push("D");
    }
  };
  for (const m of playedMatches(league, upTo)) {
    apply(m.home, m.homeScore as number, m.awayScore as number);
    apply(m.away, m.awayScore as number, m.homeScore as number);
  }
  return finish(
    [...rows.values()].map((r) => ({
      ...r,
      avg: r.played ? r.pf / r.played : 0,
      form: r.form.slice(-5),
    })),
  );
}

// ---------- Match odds and Game of the Week ----------

export interface TeamModel {
  mu: number;
  sd: number;
}

/** Each team's expected score and typical weekly swing. */
export function teamModels(league: League): Map<string, TeamModel> {
  const out = new Map<string, TeamModel>();
  for (const r of standings(league)) {
    const mu = r.avg;
    const scores = league.hasWeeklyScores ? weeklyScores(league, r.team.id) : [];
    const sd = league.hasWeeklyScores ? Math.max(8, stdev(scores)) : Math.max(8, mu * ASSUMED_SD_PCT);
    out.set(r.team.id, { mu, sd });
  }
  return out;
}

function normCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

/** American-style moneyline for a win probability, rounded to the nearest 5. */
function moneyline(p: number): string {
  if (p >= 0.5) return `-${Math.round((100 * p) / (1 - p) / 5) * 5}`;
  return `+${Math.round((100 * (1 - p)) / p / 5) * 5}`;
}

export interface MatchOdds {
  homeP: number;
  awayP: number;
  homeML: string;
  awayML: string;
}

/** Win probability from each team's scoring average and swing. Draws are ignored (they are very rare). */
export function matchOdds(models: Map<string, TeamModel>, m: Match): MatchOdds {
  const h = models.get(m.home) as TeamModel;
  const a = models.get(m.away) as TeamModel;
  const z = (h.mu - a.mu) / Math.sqrt(h.sd ** 2 + a.sd ** 2);
  const homeP = Math.min(0.97, Math.max(0.03, normCdf(z)));
  return { homeP, awayP: 1 - homeP, homeML: moneyline(homeP), awayML: moneyline(1 - homeP) };
}

export interface Gotw {
  match: Match;
  home: Team;
  away: Team;
  homeRank: number;
  awayRank: number;
  homeRecord: string;
  awayRecord: string;
  odds: MatchOdds;
}

/**
 * Picks the most interesting matchup of a gameweek by blending three things:
 * strength of the two teams (50%), how close the forecast is (30%) and how close they are in the table (20%).
 */
export function gameOfTheWeek(league: League, week: number): Gotw | null {
  const ms = league.matches.filter((m) => m.week === week);
  if (ms.length === 0) return null;

  const rows = standings(league);
  const rank = new Map(rows.map((r, i) => [r.team.id, i + 1]));
  const rec = new Map(rows.map((r) => [r.team.id, `${r.w}-${r.d}-${r.l}`]));
  const models = teamModels(league);
  const mus = [...models.values()].map((m) => m.mu);
  const lo = Math.min(...mus);
  const span = Math.max(...mus) - lo || 1;
  const n = Math.max(rows.length - 1, 1);

  let best: { m: Match; odds: MatchOdds; score: number } | null = null;
  for (const m of ms) {
    const odds = matchOdds(models, m);
    const h = models.get(m.home) as TeamModel;
    const a = models.get(m.away) as TeamModel;
    const quality = ((h.mu - lo) / span + (a.mu - lo) / span) / 2;
    const closeness = 1 - Math.abs(2 * odds.homeP - 1);
    const tableGap = 1 - Math.abs((rank.get(m.home) as number) - (rank.get(m.away) as number)) / n;
    const score = 0.5 * quality + 0.3 * closeness + 0.2 * tableGap;
    if (!best || score > best.score) best = { m, odds, score };
  }
  if (!best) return null;

  return {
    match: best.m,
    home: teamById(league, best.m.home),
    away: teamById(league, best.m.away),
    homeRank: rank.get(best.m.home) as number,
    awayRank: rank.get(best.m.away) as number,
    homeRecord: rec.get(best.m.home) as string,
    awayRecord: rec.get(best.m.away) as string,
    odds: best.odds,
  };
}

// ---------- Weekly awards (need weekly scores) ----------

export interface AwardSet {
  week: number;
  mvp?: { player: PlayerLine; team: Team };
  topGun?: { team: Team; opp: Team; score: number };
  cupcake?: { team: Team; opp: Team; score: number };
  nailbiter?: { winner: Team; loser: Team; margin: number };
  hammer?: { winner: Team; loser: Team; margin: number };
}

export function weekAwards(league: League, week: number): AwardSet {
  const ms = playedMatches(league, week).filter((m) => m.week === week);
  const out: AwardSet = { week };
  if (ms.length === 0) return out;

  let top = { id: "", opp: "", score: -Infinity };
  let low = { id: "", opp: "", score: Infinity };
  let close = { w: "", l: "", margin: Infinity };
  let big = { w: "", l: "", margin: -Infinity };
  let best: { player: PlayerLine; teamId: string } | null = null;

  for (const m of ms) {
    const hs = m.homeScore as number;
    const as = m.awayScore as number;
    const sides = [
      { id: m.home, opp: m.away, score: hs },
      { id: m.away, opp: m.home, score: as },
    ];
    for (const s of sides) {
      if (s.score > top.score) top = s;
      if (s.score < low.score) low = s;
      for (const p of league.lineups[`${week}:${s.id}`] ?? []) {
        if (!best || p.pts > best.player.pts) best = { player: p, teamId: s.id };
      }
    }
    const margin = Math.abs(hs - as);
    const winner = hs >= as ? m.home : m.away;
    const loser = winner === m.home ? m.away : m.home;
    if (margin < close.margin) close = { w: winner, l: loser, margin };
    if (margin > big.margin) big = { w: winner, l: loser, margin };
  }

  const t = (id: string) => teamById(league, id);
  out.topGun = { team: t(top.id), opp: t(top.opp), score: top.score };
  out.cupcake = { team: t(low.id), opp: t(low.opp), score: low.score };
  out.nailbiter = { winner: t(close.w), loser: t(close.l), margin: close.margin };
  out.hammer = { winner: t(big.w), loser: t(big.l), margin: big.margin };
  if (best) out.mvp = { player: best.player, team: t(best.teamId) };
  return out;
}

export interface Tally {
  team: Team;
  mvp: number;
  topGun: number;
  cupcake: number;
  nailbiter: number;
  hammer: number;
}

export function seasonAwards(league: League): Tally[] {
  const tally = new Map<string, Tally>();
  for (const team of league.teams) {
    tally.set(team.id, { team, mvp: 0, topGun: 0, cupcake: 0, nailbiter: 0, hammer: 0 });
  }
  for (let w = 1; w <= league.playedWeeks; w++) {
    const a = weekAwards(league, w);
    if (a.mvp) (tally.get(a.mvp.team.id) as Tally).mvp += 1;
    if (a.topGun) (tally.get(a.topGun.team.id) as Tally).topGun += 1;
    if (a.cupcake) (tally.get(a.cupcake.team.id) as Tally).cupcake += 1;
    if (a.nailbiter) (tally.get(a.nailbiter.winner.id) as Tally).nailbiter += 1;
    if (a.hammer) (tally.get(a.hammer.winner.id) as Tally).hammer += 1;
  }
  return [...tally.values()].sort(
    (x, y) => y.topGun + y.mvp - (x.topGun + x.mvp) || y.hammer - x.hammer,
  );
}
