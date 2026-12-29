import type { MatchOdds } from "@/lib/stats";

export default function Odds({ odds }: { odds: MatchOdds }) {
  const h = Math.round(odds.homeP * 100);
  const a = 100 - h;
  return (
    <div className="odds">
      <div
        className="oddsbar"
        style={{ background: `linear-gradient(90deg, var(--accent-2) ${h}%, var(--warn) ${h}%)` }}
      />
      <div className="oddsrow">
        <span>
          {h}% <small>{odds.homeML}</small>
        </span>
        <span>
          {a}% <small>{odds.awayML}</small>
        </span>
      </div>
    </div>
  );
}
