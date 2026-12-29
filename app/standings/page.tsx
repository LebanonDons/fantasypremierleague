import Link from "next/link";
import { getLeague } from "@/lib/league";
import { standings } from "@/lib/stats";
import Form from "@/components/Form";

export const metadata = { title: "Standings | League Hub" };
export const revalidate = 900;

export default async function StandingsPage() {
  const league = await getLeague();
  const rows = standings(league);
  const hasPA = rows.some((r) => r.pa !== null);
  const pct = (r: (typeof rows)[number]) => (r.played ? ((r.w + 0.5 * r.d) / r.played) * 100 : 0);
  const leader = rows[0];

  return (
    <>
      <section className="hero">
        <p className="eyebrow">After gameweek {league.playedWeeks}</p>
        <h1>Standings</h1>
        <p className="muted">
          The team on top of this table after gameweek {league.totalWeeks} wins the league. Ranked by{" "}
          {league.hasWeeklyScores ? "points" : "wins"}, with ties broken by points scored.
          {league.liveWeek ? ` Gameweek ${league.liveWeek} is still in progress, so records can change.` : ""}
        </p>
        {leader && (
          <p>
            🏆 <strong>{leader.team.name}</strong> lead the way.
          </p>
        )}
      </section>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Team</th>
              <th>P</th>
              <th>W</th>
              <th>D</th>
              <th>L</th>
              <th>GB</th>
              <th>PF</th>
              {hasPA && <th>PA</th>}
              <th>Avg</th>
              {league.hasWeeklyScores && <th>Pts</th>}
              <th>Win %</th>
              {league.hasWeeklyScores && <th>Form</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.team.id}>
                <td>{i + 1}</td>
                <td>
                  <Link href={`/teams/${r.team.slug}`}>{r.team.name}</Link>
                  {r.team.manager && <div className="muted" style={{ fontSize: 12 }}>{r.team.manager}</div>}
                </td>
                <td>{r.played}</td>
                <td>{r.w}</td>
                <td>{r.d}</td>
                <td>{r.l}</td>
                <td>{r.gb === 0 ? "–" : r.gb}</td>
                <td>{r.pf.toLocaleString("en-US")}</td>
                {hasPA && <td>{r.pa?.toLocaleString("en-US")}</td>}
                <td>{r.avg.toFixed(1)}</td>
                {league.hasWeeklyScores && (
                  <td>
                    <strong>{r.pts}</strong>
                  </td>
                )}
                <td>{pct(r).toFixed(1)}</td>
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
      <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
        GB is games behind the leader.
      </p>
    </>
  );
}
