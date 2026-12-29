import Link from "next/link";
import { getLeague } from "@/lib/league";
import MatchCard from "@/components/MatchCard";
import GotwCard from "@/components/GotwCard";
import { gameOfTheWeek } from "@/lib/stats";

export const metadata = { title: "Matchups | League Hub" };

export default async function MatchupsPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const league = await getLeague();
  const { week: weekParam } = await searchParams;
  const parsed = Number(weekParam);
  const fallback = league.hasWeeklyScores
    ? league.playedWeeks
    : Math.min(league.playedWeeks + 1, league.totalWeeks);
  const week =
    Number.isInteger(parsed) && parsed >= 1 && parsed <= league.totalWeeks ? parsed : fallback;
  const ms = league.matches.filter((m) => m.week === week);
  const noScores = !league.hasWeeklyScores && week <= league.playedWeeks;
  const gotw = week > league.playedWeeks ? gameOfTheWeek(league, week) : null;

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{league.season}</p>
        <h1>Gameweek {week} matchups</h1>
        {noScores && (
          <p className="muted">
            Scores for this gameweek aren&apos;t connected yet, so only the pairings are shown.
          </p>
        )}
      </section>
      <div className="weeks">
        {Array.from({ length: league.totalWeeks }, (_, i) => i + 1).map((w) => (
          <Link key={w} href={`/matchups?week=${w}`} className={w === week ? "on" : ""}>
            {w}
          </Link>
        ))}
      </div>
      {gotw && <GotwCard gotw={gotw} week={week} />}
      <div className="grid matches" style={gotw ? { marginTop: 12 } : undefined}>
        {ms.map((m) => (
          <MatchCard key={`${m.home}-${m.away}`} league={league} match={m} />
        ))}
      </div>
    </>
  );
}
