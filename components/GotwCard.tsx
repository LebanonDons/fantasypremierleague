import Link from "next/link";
import type { Gotw } from "@/lib/stats";
import Odds from "./Odds";

export default function GotwCard({ gotw, week }: { gotw: Gotw; week: number }) {
  return (
    <div className="card gotw">
      <div className="label">⭐ Game of the Week · Gameweek {week}</div>
      <div className="gotw-teams">
        <div>
          <div className="who">
            <Link href={`/teams/${gotw.home.slug}`}>{gotw.home.name}</Link>
          </div>
          <div className="muted small">
            #{gotw.homeRank} · {gotw.homeRecord}
          </div>
        </div>
        <span className="vs">vs</span>
        <div className="right">
          <div className="who">
            <Link href={`/teams/${gotw.away.slug}`}>{gotw.away.name}</Link>
          </div>
          <div className="muted small">
            #{gotw.awayRank} · {gotw.awayRecord}
          </div>
        </div>
      </div>
      <Odds odds={gotw.odds} />
      <div className="muted small" style={{ marginTop: 8 }}>
        Picked for team strength, a close forecast and tight table positions. Odds come from each team&apos;s scoring
        average and typical weekly swing. Moneyline: a minus number is the favorite.
      </div>
    </div>
  );
}
