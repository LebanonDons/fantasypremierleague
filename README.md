# League Hub

A fantasy league site for a Premier League Fantrax league: standings, Game of the Week with odds, matchups with win odds, a page per team, and tabs for the League Cup, Champions League and FA Cup. Awards, box scores and form light up automatically once weekly scores are connected.

There are no playoffs: the team on top of the standings after the final gameweek wins.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

To preview the full design (awards, box scores, form, filled-in cups) with generated sample data:

```bash
USE_SAMPLE=1 npm run dev
```

## Deploy

Push to GitHub, then import the repo at vercel.com. No settings are needed. `FANTRAX_LEAGUE_ID` is optional and defaults to `ts7qs6lkmrr7xya6`.

## How the data works

- `lib/fantrax.ts` fetches `getLeagueInfo` and `getStandings` from Fantrax on the server (cached 15 minutes). If that fails for any reason, it falls back to the saved copy in `data/`, and a banner says so.
- `lib/league.ts` is the single function every page calls. `lib/stats.ts` holds standings, match odds, Game of the Week and weekly awards.
- `data/league-info.json` and `data/standings.json` are snapshots from Nov 25, 2026 (gameweek 11). Replace them to refresh the fallback copy.
- `data/cups.json` holds the three cups. Add rounds and ties there by hand (see the cup section below).

## Adding cup results

Each cup is a list of rounds, and each round a list of ties. Team names are matched against your league teams (name, short name or id), and a winner is worked out from the scores. Example:

```json
{
  "league-cup": {
    "rounds": [
      {
        "name": "Quarter-finals",
        "week": 14,
        "ties": [
          { "home": "Crystal Palace FC", "away": "SDFC", "homeScore": 141, "awayScore": 118 },
          { "home": "Inter Pali", "away": "Frank FC" }
        ]
      }
    ]
  }
}
```

Leave the scores off a tie that hasn't been played, and use `null` for a team that isn't decided yet.

## Known gaps

- Fantrax's standings give season totals only. Per-gameweek scores, box scores, awards and recent form need another data source (see `hasWeeklyScores` in `lib/types.ts`).
- Match odds assume each team's weekly score swings about 16% around its average until weekly scores are available.
