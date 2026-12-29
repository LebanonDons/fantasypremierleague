import Link from "next/link";
import type { League, Match, PlayerLine } from "@/lib/types";
import { matchOdds, teamById, teamModels } from "@/lib/stats";
import Odds from "./Odds";

function Lineup({ lines }: { lines: PlayerLine[] }) {
  return (
    <ul>
      {lines.map((p, i) => (
        <li key={`${p.name}-${i}`}>
          <span>
            <span className="pos">{p.pos}</span>
            {p.name}
          </span>
          <span className="pts">{p.pts}</span>
        </li>
      ))}
    </ul>
  );
}

export default function MatchCard({ league, match }: { league: League; match: Match }) {
  const home = teamById(league, match.home);
  const away = teamById(league, match.away);

  if (match.homeScore === null || match.awayScore === null) {
    const odds = match.week > league.playedWeeks ? matchOdds(teamModels(league), match) : null;
    return (
      <div className="card match">
        <div className="row">
          <Link href={`/teams/${home.slug}`}>{home.name}</Link>
          <span className="muted">vs</span>
          <Link href={`/teams/${away.slug}`}>{away.name}</Link>
        </div>
        {odds && <Odds odds={odds} />}
      </div>
    );
  }

  const hs = match.homeScore;
  const as = match.awayScore;
  const hl = league.lineups[`${match.week}:${home.id}`] ?? [];
  const al = league.lineups[`${match.week}:${away.id}`] ?? [];

  return (
    <div className="card match">
      <div className={`row ${hs > as ? "win" : hs < as ? "lose" : ""}`}>
        <Link href={`/teams/${home.slug}`}>{home.name}</Link>
        <span className="score">{hs}</span>
      </div>
      <div className={`row ${as > hs ? "win" : as < hs ? "lose" : ""}`}>
        <Link href={`/teams/${away.slug}`}>{away.name}</Link>
        <span className="score">{as}</span>
      </div>
      <div className="muted" style={{ fontSize: 13 }}>
        {hs === as ? "Draw" : `${hs > as ? home.name : away.name} wins by ${Math.abs(hs - as)}`}
      </div>
      {hl.length > 0 && (
        <details>
          <summary>Box score</summary>
          <div className="box">
            <Lineup lines={hl} />
            <Lineup lines={al} />
          </div>
        </details>
      )}
    </div>
  );
}
