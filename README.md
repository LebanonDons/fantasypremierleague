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

(In Windows PowerShell: `$env:USE_SAMPLE=1; npm run dev`.)

## Deploy

Push to GitHub, then import the repo at vercel.com. No settings are needed.

## Updating standings each week (about two minutes)

Standings live in `data/standings.csv`. After each gameweek:

1. Open the Fantrax standings page for the league.
2. On GitHub, open `data/standings.csv` and click the pencil icon.
3. Change W, D, L and PF for each team to match Fantrax. Type numbers without commas.
4. Change the date on the `# updated:` line, then click **Commit changes**.

Vercel redeploys in about a minute. Team names don't have to match exactly (capitals and accents are ignored). If a name is misspelled or a number can't be read, a red banner at the top of the site says which row to fix.

Once live Fantrax data is connected (below), you don't need to do this at all. The file stays as a backup that is used if Fantrax doesn't answer.

## Live Fantrax data (automatic refresh)

Fantrax requires an API key, sent as the `apiKey` parameter on every request. In Vercel, go to the project's **Settings > Environment Variables**, add `FANTRAX_API_KEY` with your key, then **Redeploy**. Never put the key in GitHub or in any file in this project. The site then refreshes from Fantrax at most every 15 minutes. If Fantrax doesn't answer, the reason is written to the project's Logs tab in Vercel and the site uses `data/standings.csv` instead.

## How the data works

Standings come from the first of these that is available:

1. Live Fantrax (`getStandings`, `getLeagueInfo`), if `FANTRAX_API_KEY` is set and the API answers.
2. `data/standings.csv`, if it has team rows. No network needed.
3. The saved copy in `data/standings.json`.

The team list and the 38-gameweek schedule come from `data/league-info.json` (a saved copy of Fantrax's `getLeagueInfo`). That rarely changes.

- `lib/league.ts` is the single function every page calls. `lib/stats.ts` holds standings, match odds, Game of the Week and weekly awards. `lib/manual.ts` reads the CSV.
- `data/cups.json` holds the three cups. Add rounds and ties there by hand (see below).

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

- Standings only give season totals. Per-gameweek scores, box scores, awards and recent form need another data source (see `hasWeeklyScores` in `lib/types.ts`).
- Match odds assume each team's weekly score swings about 16% around its average until weekly scores are available.
