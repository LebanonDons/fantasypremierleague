import Link from "next/link";
import { getLeague } from "@/lib/league";
import { gameOfTheWeek, standings, weekAwards } from "@/lib/stats";
import MatchCard from "@/components/MatchCard";
import GotwCard from "@/components/GotwCard";
import Form from "@/components/Form";

export const revalidate = 900;

export default async function Home() {
  const league = await getLeague();
  const week = league.playedWeeks;
  const live = league.liveWeek;
  const awards = league.hasWeeklyScores ? weekAwards(league, week) : null;
  const results = league.matches.filter((m) => m.week === week);
  const next = league.matches.filter((m) => m.week === week + 1);
  const table = standings(league);
  const gotw = gameOfTheWeek(league, week + 1);
  const left = league.totalWeeks - week;

  return (
    <>
      <section className="hero">
        <p className="eyebrow">{league.season}</p>
        <h1>{live ? `Gameweek ${live} is in progress` : `Gameweek ${week} is in the books`}</h1>
        <p className="muted">
          {left} gameweeks left in the regular season.
          {live ? " Records include this week's live results and can change until it ends." : ""}
        </p>
      </section>

      {gotw && <GotwCard gotw={gotw} week={week + 1} />}

      {awards && (
        <>
          <h2>
            Gameweek {week} awards <Link href="/awards">Season tally →</Link>
          </h2>
          <div className="grid awards">
            {awards.mvp && (
              <div className="card award">
                <div className="label">⭐ MVP</div>
                <div className="who">{awards.mvp.player.name}</div>
                <div className="detail">
                  {awards.mvp.player.pts} pts · {awards.mvp.player.pos} · {awards.mvp.team.name}
                </div>
              </div>
            )}
            {awards.topGun && (
              <div className="card award">
                <div className="label">🔫 Top Gun</div>
                <div className="who">
                  <Link href={`/teams/${awards.topGun.team.slug}`}>{awards.topGun.team.name}</Link>
                </div>
                <div className="detail">
                  {awards.topGun.score} pts vs {awards.topGun.opp.name}
                </div>
              </div>
            )}
            {awards.cupcake && (
              <div className="card award">
                <div className="label">🧁 Cupcake</div>
                <div className="who">
                  <Link href={`/teams/${awards.cupcake.team.slug}`}>{awards.cupcake.team.name}</Link>
                </div>
                <div className="detail">
                  {awards.cupcake.score} pts vs {awards.cupcake.opp.name}
                </div>
              </div>
            )}
            {awards.nailbiter && (
              <div className="card award">
                <div className="label">😬 Nailbiter</div>
                <div className="who">
                  <Link href={`/teams/${awards.nailbiter.winner.slug}`}>{awards.nailbiter.winner.name}</Link>
                </div>
                <div className="detail">
                  {awards.nailbiter.margin === 0 ? "Draw" : `by ${awards.nailbiter.margin}`} over {awards.nailbiter.loser.name}
                </div>
              </div>
            )}
            {awards.hammer && (
              <div className="card award">
                <div className="label">🔨 Hammer</div>
                <div className="who">
                  <Link href={`/teams/${awards.hammer.winner.slug}`}>{awards.hammer.winner.name}</Link>
                </div>
                <div className="detail">
                  by {awards.hammer.margin} over {awards.hammer.loser.name}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {(league.hasWeeklyScores || live) && (
        <>
          <h2>
            {league.hasWeeklyScores ? `Gameweek ${week} results` : `This week: Gameweek ${week}`}{" "}
            <Link href="/matchups">All weeks →</Link>
          </h2>
          <div className="grid matches">
            {results.map((m) => (
              <MatchCard key={`${m.home}-${m.away}`} league={league} match={m} />
            ))}
          </div>
        </>
      )}

      <h2>Up next: Gameweek {week + 1}</h2>
      <div className="grid matches">
        {next.map((m) => (
          <MatchCard key={`${m.home}-${m.away}`} league={league} match={m} />
        ))}
      </div>

      <h2>
        Standings <Link href="/standings">Full table →</Link>
      </h2>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Team</th>
              <th>Record</th>
              <th>PF</th>
              {league.hasWeeklyScores && <th>Form</th>}
            </tr>
          </thead>
          <tbody>
            {table.map((r, i) => (
              <tr key={r.team.id}>
                <td>{i + 1}</td>
                <td>
                  <Link href={`/teams/${r.team.slug}`}>{r.team.name}</Link>
                </td>
                <td>
                  {r.w}-{r.d}-{r.l}
                </td>
                <td>{r.pf.toLocaleString("en-US")}</td>
                {league.hasWeeklyScores && (
                  <td>
                    <Form results={r.form} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
