# Wolves History

A reading-first archive of the Minnesota Timberwolves: every season since 1989-90, everyone who has played for the team, head coaches, eras, trades, longform stories and trivia. It is an independent fan project and is not affiliated with the NBA or the team.

Live site: https://timberwolves-history.vercel.app

## What is in it

| Section | Route |
|---|---|
| Season pages: record, playoffs, draft, trades, roster | `/seasons` |
| Every game since 1989, with filters, streaks and a replay of each season | `/games`, `/seasons/2003-04#games` |
| Player and coach profiles, longest tenures | `/players`, `/players/leaders`, `/coaches` |
| Record book and side-by-side comparisons | `/record-book`, `/compare/seasons`, `/compare/players` |
| Eras, timeline, stories, guided explainers | `/eras`, `/timeline`, `/stories`, `/explore` |
| Search, trivia, memes | `/search`, `/trivia`, `/memes` |
| Where the data comes from | `/about-data` |

## Run it

Needs Node 22 or newer.

```bash
npm ci
npm run dev      # http://localhost:3000
npm run verify   # lint, types, tests, season audit and build
```

The app needs no keys. These variables are optional:

| Variable | Purpose |
|---|---|
| `NBA_LIVE_STATS=1` | Read team, roster and career stats from NBA.com, with the JSON snapshots as the fallback |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for the sitemap, feed and share cards |
| `NEXT_PUBLIC_CORRECTIONS_EMAIL` | Address behind "Suggest a correction" |
| `CRON_SECRET` | Protects the daily cache refresh at `/api/cron/rebuild` |

## Updating the archive

Everything editorial is JSON in `src/data/`. Completed seasons live in `franchise-seasons.json`. The season being played lives in `current-season.json` with an as-of date, and stays out of the record book until it ends.

Every game is in `games.json`. The **Update games** GitHub Action runs `scripts/update-games.mjs` each morning from October through June, which adds the latest scores and brings `current-season.json` up to date. A test checks that the games add up to the official record of every finished season. When a season ends, add its row to `franchise-seasons.json`.

`npm run audit:seasons` lists missing content. A completed season with a gap fails the build; a season in progress only gets a note. The yearly steps are in `.cursor/skills/season-content-audit/SKILL.md`.

The roadmap and editorial rules are in [cursor.md](cursor.md).
