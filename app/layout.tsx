import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getLeague } from "@/lib/league";

export const metadata: Metadata = {
  title: "League Hub",
  description: "Standings, Game of the Week, matchup odds and cups for our Premier League fantasy league.",
};

export const revalidate = 900;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const league = await getLeague();
  return (
    <html lang="en">
      <body>
        {league.source === "sample" && (
          <div className="banner">Showing generated sample data, not your real league.</div>
        )}
        {league.source === "snapshot" && (
          <div className="banner">Showing a saved copy of your Fantrax standings from Nov 25, 2026. Live updates are not connected.</div>
        )}
        <nav className="nav">
          <div className="wrap">
            <Link href="/" className="brand">
              League<span>Hub</span>
            </Link>
            <Link href="/" className="link">Home</Link>
            <Link href="/standings" className="link">Standings</Link>
            <Link href="/matchups" className="link">Matchups</Link>
            <Link href="/cups/league-cup" className="link">League Cup</Link>
            <Link href="/cups/champions-league" className="link">Champions League</Link>
            <Link href="/cups/fa-cup" className="link">FA Cup</Link>
            {league.hasWeeklyScores && <Link href="/awards" className="link">Awards</Link>}
          </div>
        </nav>
        <main className="wrap">{children}</main>
      </body>
    </html>
  );
}
