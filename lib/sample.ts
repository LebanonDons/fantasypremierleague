import type { Cup, CupRound, League, Match, PlayerLine, Pos, Team, Tie } from "./types";
import { winnerOf } from "./cups";
import { gauss, makeRng } from "./rng";
import { slugify } from "./text";

const TEAM_NAMES = [
  "Toffee Time FC",
  "Red Devils Anon",
  "Anfield Road Trip",
  "Blue Moon Rising",
  "Spurs Cry Club",
  "Magpie Madness",
  "Hammer Time",
  "Villa Vibes",
  "Seagull Squad",
  "Wolf Pack FC",
];
const MANAGERS = ["Ali", "Ben", "Cal", "Dan", "Eli", "Fay", "Gus", "Hal", "Ian", "Jo"];

const POOL: Record<Pos, string[]> = {
  GK: ["Raya", "Alisson", "Sels", "Pickford", "Henderson", "Martinez", "Flekken", "Leno", "Vicario", "Pope"],
  DEF: [
    "Saliba", "Gabriel", "Van Dijk", "Gvardiol", "Alexander-Arnold", "Konsa", "Porro", "Estupinan", "Mykolenko", "Trippier",
    "Munoz", "Lewis-Skelly", "Ait-Nouri", "White", "Dalot", "Shaw", "Guehi", "Hall", "Tarkowski", "Mitchell",
  ],
  MID: [
    "Salah", "Saka", "Palmer", "Rice", "Fernandes", "Odegaard", "Mbeumo", "Foden", "Wirtz", "Gordon",
    "Eze", "Diaz", "Maddison", "Madueke", "Semenyo", "Rogers", "Mac Allister", "Szoboszlai", "Cunha", "Kulusevski",
  ],
  FWD: [
    "Haaland", "Isak", "Watkins", "Solanke", "Wood", "Strand Larsen", "Mateta", "Welbeck", "Havertz", "Joao Pedro",
    "Calvert-Lewin", "Richarlison", "Muniz", "Evanilson", "Ekitike", "Delap", "Wissa", "Archer", "Kroupi", "Raul Jimenez",
  ],
};

const SHAPE: Pos[] = ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "FWD", "FWD"];
const BASE: Record<Pos, number> = { GK: 4, DEF: 4, MID: 5, FWD: 5.5 };

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Circle-method round robin: returns n-1 rounds of n/2 pairs. */
function roundRobin(ids: string[]): [string, string][][] {
  const n = ids.length;
  const arr = [...ids];
  const rounds: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) pairs.push([arr[i], arr[n - 1 - i]]);
    rounds.push(pairs);
    arr.splice(1, 0, arr.pop() as string);
  }
  return rounds;
}

/** Single-elimination bracket. Rounds on or before `played` get scores; later rounds are left to be played. */
function knockout(
  teamIds: string[],
  rounds: { name: string; week: number }[],
  played: number,
  rand: () => number,
): CupRound[] {
  let alive: (string | null)[] = teamIds;
  const out: CupRound[] = [];
  for (const r of rounds) {
    const ties: Tie[] = [];
    const next: (string | null)[] = [];
    for (let i = 0; i < alive.length; i += 2) {
      const home = alive[i] ?? null;
      const away = alive[i + 1] ?? null;
      let homeScore: number | null = null;
      let awayScore: number | null = null;
      if (home && away && r.week <= played) {
        homeScore = Math.round(95 + rand() * 70);
        awayScore = Math.round(95 + rand() * 70);
        if (homeScore === awayScore) homeScore += 1;
      }
      const tie: Tie = { home, away, homeScore, awayScore };
      ties.push(tie);
      next.push(winnerOf(tie));
    }
    out.push({ name: r.name, week: r.week, ties });
    alive = next;
  }
  return out;
}

export function sampleLeague(): League {
  const rand = makeRng(2026);
  const TOTAL = 38;
  const PLAYED = 12;

  const teams: Team[] = TEAM_NAMES.map((name, i) => ({
    id: `t${i + 1}`,
    name,
    manager: MANAGERS[i],
    slug: slugify(name),
  }));

  const skill = teams.map(() => (rand() - 0.5) * 2);

  const shuffled: Record<Pos, string[]> = {
    GK: shuffle(POOL.GK, rand),
    DEF: shuffle(POOL.DEF, rand),
    MID: shuffle(POOL.MID, rand),
    FWD: shuffle(POOL.FWD, rand),
  };
  const need: Record<Pos, number> = { GK: 1, DEF: 4, MID: 4, FWD: 2 };

  const rosters = teams.map((_, t) => {
    const seen: Record<Pos, number> = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
    return SHAPE.map((pos) => {
      const pool = shuffled[pos];
      const name = pool[(t * need[pos] + seen[pos]) % pool.length];
      seen[pos] += 1;
      return { name, pos };
    });
  });

  const lineupFor = (teamIdx: number): PlayerLine[] =>
    rosters[teamIdx].map(({ name, pos }) => {
      let pts = BASE[pos] + skill[teamIdx] * 1.2 + gauss(rand) * 3;
      if (rand() < 0.1) pts += 6 + rand() * 4;
      return { name, pos, pts: Math.max(-2, Math.round(pts)) };
    });

  const rounds = roundRobin(teams.map((t) => t.id));
  const idx = (id: string) => teams.findIndex((t) => t.id === id);

  const matches: Match[] = [];
  const lineups: Record<string, PlayerLine[]> = {};

  for (let week = 1; week <= TOTAL; week++) {
    const cycle = Math.floor((week - 1) / rounds.length);
    const round = rounds[(week - 1) % rounds.length];
    for (const pair of round) {
      const [home, away] = cycle % 2 === 0 ? pair : [pair[1], pair[0]];
      if (week <= PLAYED) {
        const hl = lineupFor(idx(home));
        const al = lineupFor(idx(away));
        lineups[`${week}:${home}`] = hl;
        lineups[`${week}:${away}`] = al;
        matches.push({
          week,
          home,
          away,
          homeScore: hl.reduce((s, p) => s + p.pts, 0),
          awayScore: al.reduce((s, p) => s + p.pts, 0),
        });
      } else {
        matches.push({ week, home, away, homeScore: null, awayScore: null });
      }
    }
  }

  // Cups are generated after the league season so they don't change any league results.
  const order = shuffle(teams.map((t) => t.id), rand);
  const makeCup = (slug: string, name: string, ids: string[], rounds: { name: string; week: number }[]): Cup => {
    const r = knockout(ids, rounds, PLAYED, rand);
    const final = r[r.length - 1];
    return { slug, name, rounds: r, champion: final.ties.length === 1 ? winnerOf(final.ties[0]) : null };
  };
  const cups: Cup[] = [
    makeCup("league-cup", "League Cup", order.slice(0, 8), [
      { name: "Quarter-finals", week: 4 },
      { name: "Semi-finals", week: 8 },
      { name: "Final", week: 13 },
    ]),
    makeCup("champions-league", "Champions League", order.slice(2, 6), [
      { name: "Semi-finals", week: 6 },
      { name: "Final", week: 12 },
    ]),
    makeCup("fa-cup", "FA Cup", order.slice(1, 9), [
      { name: "Quarter-finals", week: 5 },
      { name: "Semi-finals", week: 9 },
      { name: "Final", week: 14 },
    ]),
  ];

  return {
    name: "Premier League Fantasy",
    season: "2026/27 season",
    teams,
    matches,
    lineups,
    totalWeeks: TOTAL,
    playedWeeks: PLAYED,
    liveWeek: null,
    table: null,
    hasWeeklyScores: true,
    winPts: 3,
    drawPts: 1,
    cups,
    source: "sample",
    isSample: true,
  };
}
