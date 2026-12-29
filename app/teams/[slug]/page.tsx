import Link from "next/link";
import { notFound } from "next/navigation";
import { getLeague } from "@/lib/league";
import { matchOdds, standings, teamById, teamModels } from "@/lib/stats";
import Form from "@/components/Form";

export const revalidate = 900;

export async function generateStaticParams() {
  const league = await getLeague();
  return league.teams.map((t) => ({ slug: t.slug }));
}

export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const league = await getLeague();
  const team = league.teams.find((t) => t.slug === slug);
  if (!team) notFound();

  const rows = standings(league);
  const pos = rows.findIndex((r) => r.team.id === team.id);
  const row = rows[pos];
  const nextMatch = league.matches.find(
    (m) => m.week > league.playedWeeks && (m.home === team.id || m.away === team.id),
  );
  const nextOdds = nextMatch ? matchOdds(teamModels(league), nextMatch) : null;
  const nextIsHome = nextMatch?.home === team.id;
  const nextOpp = nextMatch ? teamById(league, nextIsHome ? nextMatch.away : nextMatch.home) : null;
  const nextWinP = nextOdds ? Math.round((nextIsHome ? nextOdds.homeP : nextOdds.awayP) * 100) : null;

  const games = league.matches
    .filter((m) => m.home === team.id || m.away === team.id)
    .map((m) => {
      const isHome = m.home === team.id;
      const f = isHome ? m.homeScore : m.awayScore;
      const a = isHome ? m.awayScore : m.homeScore;
      return { week: m.week, home: isHome, opp: teamById(league, isHome ? m.away : m.home), f, a };
    });

  const lineup = league.lineups[`${league.playedWeeks}:${team.id}`] ?? [];

  return (
    <>
      <section className="hero">
        {team.manager && <p className="eyebrow">Managed by {team.manager}</p>}
        <h1>{team.name}</h1>
        {league.hasWeeklyScores && <Form results={row.form} />}
      </section>

      <div className="stats">
        <div className="card stat">
          <div className="n">{pos + 1}</div>
          <div className="l">League position</div>
        </div>
        <div className="card stat">
          <div className="n">
            {row.w}-{row.d}-{row.l}
          </div>
          <div className="l">Record</div>
        </div>
        <div className="card stat">
          <div className="n">{row.pf.toLocaleString("en-US")}</div>
          <div className="l">Points for</div>
        </div>
        <div className="card stat">
          <div className="n">{row.avg.toFixed(1)}</div>
          <div className="l">Avg per week</div>
        </div>
        <div className="card stat">
          <div className="n">{row.gb === 0 ? "–" : row.gb}</div>
          <div className="l">Games back</div>
        </div>
        {nextOpp && nextWinP !== null && (
          <div className="card stat">
            <div className="n">{nextWinP}%</div>
            <div className="l">
              Win odds vs {nextOpp.name} (GW{nextMatch?.week})
            </div>
          </div>
        )}
      </div>

      {lineup.length > 0 && (
        <>
          <h2>Gameweek {league.playedWeeks} lineup</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Pos</th>
                  <th>Player</th>
                  <th>Pts</th>
                </tr>
              </thead>
              <tbody>
                {lineup.map((p, i) => (
                  <tr key={`${p.name}-${i}`}>
                    <td>{p.pos}</td>
                    <td>{p.name}</td>
                    <td>{p.pts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2>Schedule</h2>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>GW</th>
              <th>Opponent</th>
              <th>H/A</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {games.map((g) => {
              const done = g.f !== null && g.a !== null;
              const res = done ? (g.f! > g.a! ? "W" : g.f! < g.a! ? "L" : "D") : null;
              return (
                <tr key={g.week}>
                  <td>{g.week}</td>
                  <td>
                    <Link href={`/teams/${g.opp.slug}`}>{g.opp.name}</Link>
                  </td>
                  <td>{g.home ? "H" : "A"}</td>
                  <td>
                    {done ? (
                      <>
                        <span className={`dot ${res}`}>{res}</span> {g.f}-{g.a}
                      </>
                    ) : (
                      <span className="muted">{g.week <= league.playedWeeks ? "Score n/a" : "Upcoming"}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
