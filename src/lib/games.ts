import raw from "@/data/games.json";
import { won, type Game, type GameKind, type Venue } from "@/lib/game-format";

type Row = [string, string, Venue, number, number, GameKind, number | null];

const ROWS = raw as unknown as Record<string, Row[]>;

export const GAMES: readonly Game[] = Object.entries(ROWS).flatMap(([season, rows]) =>
  rows.map(([date, opponent, venue, us, them, kind, overtimes]) => ({
    season, date, opponent, venue, us, them, kind, overtimes,
  })),
);

/** Newest first. */
export const GAME_SEASONS: readonly string[] = Object.keys(ROWS).sort().reverse();

export function gamesForSeason(season: string): Game[] {
  return GAMES.filter((g) => g.season === season);
}

export type Tally = { wins: number; losses: number; pointsFor: number; pointsAgainst: number };

export function tally(games: readonly Game[]): Tally {
  const t = { wins: 0, losses: 0, pointsFor: 0, pointsAgainst: 0 };
  for (const g of games) {
    if (won(g)) t.wins++;
    else t.losses++;
    t.pointsFor += g.us;
    t.pointsAgainst += g.them;
  }
  return t;
}

/** Wins minus losses after each regular-season game, starting from 0. */
export function seasonPath(season: string): number[] {
  const path = [0];
  for (const g of gamesForSeason(season)) {
    if (g.kind === "R") path.push(path[path.length - 1] + (won(g) ? 1 : -1));
  }
  return path;
}

export type Streak = { length: number; from: Game; to: Game };

/** The longest runs of regular-season wins or losses within one season. */
export function longestStreaks(win: boolean, limit: number): Streak[] {
  const runs: Streak[] = [];
  let run: Game[] = [];
  const close = () => {
    if (run.length) runs.push({ length: run.length, from: run[0], to: run[run.length - 1] });
    run = [];
  };
  for (const g of GAMES) {
    if (g.kind !== "R") continue;
    if (run.length && run[0].season !== g.season) close();
    if (won(g) === win) run.push(g);
    else close();
  }
  close();
  return runs.sort((a, b) => b.length - a.length || b.from.date.localeCompare(a.from.date)).slice(0, limit);
}

/** Games played on a month and day, newest first. */
export function gamesOnDay(month: number, day: number): Game[] {
  const suffix = `-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return GAMES.filter((g) => g.date.endsWith(suffix)).reverse();
}
