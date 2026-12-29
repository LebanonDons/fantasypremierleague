import Link from "next/link";
import { getLeague } from "@/lib/league";
import { seasonAwards } from "@/lib/stats";

export const metadata = { title: "Awards | League Hub" };
export const revalidate = 900;

export default async function AwardsPage() {
  const league = await getLeague();

  if (!league.hasWeeklyScores) {
    return (
      <section className="hero">
        <h1>Season award tally</h1>
        <p className="muted">
          Awards like Top Gun and Cupcake need each team&apos;s score for every gameweek, which isn&apos;t connected yet.
        </p>
      </section>
    );
  }

  const rows = seasonAwards(league);

  return (
    <>
      <section className="hero">
        <p className="eyebrow">After gameweek {league.playedWeeks}</p>
        <h1>Season award tally</h1>
        <p className="muted">
          Top Gun is the highest score of the week, Cupcake the lowest, Nailbiter the closest win, Hammer the biggest
          win, and MVP the best single player score.
        </p>
      </section>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Team</th>
              <th>⭐ MVP</th>
              <th>🔫 Top Gun</th>
              <th>🧁 Cupcake</th>
              <th>😬 Nailbiter</th>
              <th>🔨 Hammer</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.team.id}>
                <td>{i + 1}</td>
                <td>
                  <Link href={`/teams/${r.team.slug}`}>{r.team.name}</Link>
                </td>
                <td>{r.mvp}</td>
                <td>{r.topGun}</td>
                <td>{r.cupcake}</td>
                <td>{r.nailbiter}</td>
                <td>{r.hammer}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
