import { describe, expect, it } from "vitest";

import franchise from "@/data/franchise-seasons.json";
import { OPPONENTS, gameLine, opponentName } from "@/lib/game-format";
import { GAMES, gamesForSeason, gamesOnDay, longestStreaks, seasonPath, tally } from "@/lib/games";
import { espnGames, parseCsv, westRank } from "../../scripts/update-games.mjs";

describe("game archive", () => {
  it.each(franchise)("adds up to the official record in $seasonLabel", (season) => {
    const games = gamesForSeason(season.seasonLabel);
    const regular = tally(games.filter((g) => g.kind === "R"));
    const playoffs = tally(games.filter((g) => g.kind === "P"));
    expect([regular.wins, regular.losses]).toEqual([season.wins, season.losses]);
    expect([playoffs.wins, playoffs.losses]).toEqual([season.playoffWins, season.playoffLosses]);
  });

  it("has no ties, repeated dates or unknown teams", () => {
    expect(GAMES.every((g) => g.us !== g.them)).toBe(true);
    expect(new Set(GAMES.map((g) => g.date)).size).toBe(GAMES.length);
    const codes = new Set(OPPONENTS.map((o) => o.code));
    expect(GAMES.filter((g) => !codes.has(g.opponent))).toEqual([]);
  });

  it("starts with the loss in Seattle", () => {
    expect(GAMES[0].date).toBe("1989-11-03");
    expect(gameLine(GAMES[0])).toBe("L 94-106 at Seattle SuperSonics");
  });

  it("uses the name a team had at the time", () => {
    expect(opponentName("OKC", "2007-08")).toBe("Seattle SuperSonics");
    expect(opponentName("OKC", "2008-09")).toBe("Oklahoma City Thunder");
    expect(opponentName("CHA", "2001-02")).toBe("Charlotte Hornets");
    expect(opponentName("CHA", "2010-11")).toBe("Charlotte Bobcats");
    expect(opponentName("WAS", "1996-97")).toBe("Washington Bullets");
    expect(opponentName("BKN")).toBe("Brooklyn Nets");
  });

  it("follows a season game by game", () => {
    const path = seasonPath("2003-04");
    expect(path).toHaveLength(83);
    expect(path.at(-1)).toBe(58 - 24);
  });

  it("finds streaks within one season", () => {
    const [longest] = longestStreaks(false, 1);
    const run = GAMES.filter((g) => g.kind === "R" && g.date >= longest.from.date && g.date <= longest.to.date);
    expect(run).toHaveLength(longest.length);
    expect(run.every((g) => g.us < g.them && g.season === longest.from.season)).toBe(true);
  });

  it("looks up a calendar day", () => {
    expect(gamesOnDay(11, 3).at(-1)?.season).toBe("1989-90");
    expect(gamesOnDay(8, 1)).toEqual([]);
  });
});

describe("reading the schedule feed", () => {
  const head =
    "season_type,notes_headline,status_type_completed,status_period,home_display_name,away_display_name,home_score,away_score,neutral_site,game_date\n";
  const rows = parseCsv(
    head +
      '2,"",true,5.0,Minnesota Timberwolves,"NO/Oklahoma City\n Hornets",101,99,false,2027-01-02\n' +
      "2,,true,4,Denver Nuggets,Minnesota Timberwolves,110,90,false,2027-01-01\n" +
      "2,NBA Cup Championship,true,4,Minnesota Timberwolves,Denver Nuggets,110,90,true,2026-12-11\n" +
      "2,,false,0,Minnesota Timberwolves,Utah Jazz,0,0,false,2027-01-09\n",
  );

  it("keeps finished games that count, oldest first", () => {
    expect(espnGames(rows)).toEqual([
      ["2027-01-01", "DEN", "A", 90, 110, "R", 0],
      ["2027-01-02", "NOP", "H", 101, 99, "R", 1],
    ]);
  });

  it("places the Wolves in the West", () => {
    expect(westRank(rows)).toBe(2);
  });
});
