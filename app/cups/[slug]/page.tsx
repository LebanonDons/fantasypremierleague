import Link from "next/link";
import { notFound } from "next/navigation";
import { getLeague } from "@/lib/league";
import { CUP_DEFS, winnerOf } from "@/lib/cups";
import { teamById } from "@/lib/stats";
import type { League, Tie } from "@/lib/types";

export const revalidate = 900;

export function generateStaticParams() {
  return CUP_DEFS.map((c) => ({ slug: c.slug }));
}

function Side({ league, id, score, won }: { league: League; id: string | null; score: number | null; won: boolean }) {
  if (!id) {
    return (
      <div className="row lose">
        <span>To be decided</span>
        <span className="score">–</span>
      </div>
    );
  }
  const team = teamById(league, id);
  return (
    <div className={`row ${won ? "win" : score !== null ? "lose" : ""}`}>
      <Link href={`/teams/${team.slug}`}>{team.name}</Link>
      <span className="score">{score ?? "–"}</span>
    </div>
  );
}

function TieCard({ league, tie }: { league: League; tie: Tie }) {
  const w = winnerOf(tie);
  return (
    <div className="card match">
      <Side league={league} id={tie.home} score={tie.homeScore} won={w !== null && w === tie.home} />
      <Side league={league} id={tie.away} score={tie.awayScore} won={w !== null && w === tie.away} />
    </div>
  );
}

export default async function CupPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const league = await getLeague();
  const cup = league.cups.find((c) => c.slug === slug);
  if (!cup) notFound();

  const champion = cup.champion ? teamById(league, cup.champion) : null;

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{league.season}</p>
        <h1>{cup.name}</h1>
        {champion && (
          <p>
            🏆 <strong>{champion.name}</strong> are the champions.
          </p>
        )}
      </section>

      {cup.rounds.length === 0 ? (
        <div className="card">
          <strong>Nothing here yet.</strong>
          <p className="muted" style={{ margin: "6px 0 0" }}>
            The {cup.name} draw hasn&apos;t been added to the site. Add the rounds and ties to
            <code> data/cups.json</code> and they will show up here.
          </p>
        </div>
      ) : (
        cup.rounds.map((round) => (
          <div key={round.name}>
            <h2>
              {round.name}
              {round.week ? <span className="muted">Gameweek {round.week}</span> : null}
            </h2>
            <div className="grid matches">
              {round.ties.map((tie, i) => (
                <TieCard key={i} league={league} tie={tie} />
              ))}
            </div>
          </div>
        ))
      )}
    </>
  );
}
