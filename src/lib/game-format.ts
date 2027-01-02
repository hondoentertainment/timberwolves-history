/** What a game is and how to write it out. Kept apart from the data so pages can use one without
 *  sending every game to the browser. */

export type Venue = "H" | "A" | "N";
/** Regular season, play-in or playoffs. */
export type GameKind = "R" | "I" | "P";

export type Game = {
  season: string;
  /** YYYY-MM-DD */
  date: string;
  /** Franchise code, the same one across moves and renames. */
  opponent: string;
  venue: Venue;
  us: number;
  them: number;
  kind: GameKind;
  /** Null when the source doesn't say, which is every game before 2002-03. */
  overtimes: number | null;
};

const NAMES: Record<string, string> = {
  ATL: "Atlanta Hawks", BKN: "Brooklyn Nets", BOS: "Boston Celtics", CHA: "Charlotte Hornets",
  CHI: "Chicago Bulls", CLE: "Cleveland Cavaliers", DAL: "Dallas Mavericks", DEN: "Denver Nuggets",
  DET: "Detroit Pistons", GSW: "Golden State Warriors", HOU: "Houston Rockets", IND: "Indiana Pacers",
  LAC: "LA Clippers", LAL: "Los Angeles Lakers", MEM: "Memphis Grizzlies", MIA: "Miami Heat",
  MIL: "Milwaukee Bucks", NOP: "New Orleans Pelicans", NYK: "New York Knicks",
  OKC: "Oklahoma City Thunder", ORL: "Orlando Magic", PHI: "Philadelphia 76ers", PHX: "Phoenix Suns",
  POR: "Portland Trail Blazers", SAC: "Sacramento Kings", SAS: "San Antonio Spurs",
  TOR: "Toronto Raptors", UTA: "Utah Jazz", WAS: "Washington Wizards",
};

/** Earlier names, with the last season (by the year it ended) each was used. */
const FORMER: Record<string, [lastSeason: number, name: string][]> = {
  BKN: [[2012, "New Jersey Nets"]],
  CHA: [[2002, "Charlotte Hornets"], [2014, "Charlotte Bobcats"]],
  MEM: [[2001, "Vancouver Grizzlies"]],
  NOP: [[2005, "New Orleans Hornets"], [2007, "New Orleans/Oklahoma City Hornets"], [2013, "New Orleans Hornets"]],
  OKC: [[2008, "Seattle SuperSonics"]],
  WAS: [[1997, "Washington Bullets"]],
};

export const OPPONENTS: readonly { code: string; name: string }[] = Object.entries(NAMES)
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name));

export const seasonEnd = (season: string): number => Number(season.slice(0, 4)) + 1;

/** What the opponent was called that season. */
export function opponentName(code: string, season?: string): string {
  if (season) {
    const old = FORMER[code]?.find(([last]) => seasonEnd(season) <= last);
    if (old) return old[1];
  }
  return NAMES[code] ?? code;
}

export const won = (g: Pick<Game, "us" | "them">): boolean => g.us > g.them;

export function formatGameDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}

/** One line for a game: "W 112-104 vs. Denver Nuggets (OT)". */
export function gameLine(g: Game): string {
  const where = g.venue === "A" ? "at" : "vs.";
  const extra = g.overtimes ? ` (${g.overtimes > 1 ? g.overtimes : ""}OT)` : "";
  return `${won(g) ? "W" : "L"} ${g.us}-${g.them} ${where} ${opponentName(g.opponent, g.season)}${extra}`;
}

export const KIND_LABEL: Record<GameKind, string> = {
  R: "Regular season",
  I: "Play-in",
  P: "Playoffs",
};
