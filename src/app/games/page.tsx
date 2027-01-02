import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/PageHeader";
import { SectionHeader } from "@/components/PremiumUX";
import { StatTable } from "@/components/StatTable";
import { GameExplorer } from "@/components/games/GameExplorer";
import { OPPONENTS, formatGameDate } from "@/lib/game-format";
import { GAMES, longestStreaks, tally, type Streak } from "@/lib/games";

export const metadata: Metadata = {
  title: "Every game",
  description:
    "Every Minnesota Timberwolves game since November 1989: filter by opponent, season, place and result, with streaks and head-to-head records.",
};

const pct = (wins: number, losses: number) => (wins + losses ? (wins / (wins + losses)).toFixed(3) : "-");

function streakRows(streaks: Streak[]) {
  return streaks.map((s) => [
    s.length,
    `${formatGameDate(s.from.date)} to ${formatGameDate(s.to.date)}`,
    <Link key={s.from.date} href={`/seasons/${s.from.season}#games`} className="text-emerald-400 hover:text-emerald-300">
      {s.from.season}
    </Link>,
  ]);
}

export default function GamesPage() {
  const opponents = OPPONENTS.map(({ code, name }) => {
    const games = GAMES.filter((g) => g.opponent === code);
    const all = tally(games.filter((g) => g.kind === "R"));
    const home = tally(games.filter((g) => g.kind === "R" && g.venue === "H"));
    const playoffs = tally(games.filter((g) => g.kind === "P"));
    return { name, all, home, playoffs };
  }).sort((a, b) => b.all.wins / (b.all.wins + b.all.losses) - a.all.wins / (a.all.wins + a.all.losses));

  return (
    <>
      <PageHeader
        eyebrow="Game archive"
        title="Every game since 1989"
        description={`All ${GAMES.length.toLocaleString("en-US")} Timberwolves games, from the first one in Seattle on November 3, 1989. Pick any filters to see the record and the scores.`}
      />
      <div className="grid gap-12 [&>*]:min-w-0">
        <GameExplorer />
        <section aria-labelledby="streaks">
          <SectionHeader id="streaks" title="Longest streaks" description="Regular-season games within one season." />
          <div className="grid gap-6 lg:grid-cols-2">
            <StatTable caption="Winning streaks" columns={["Games", "Dates", "Season"]} rows={streakRows(longestStreaks(true, 8))} />
            <StatTable caption="Losing streaks" columns={["Games", "Dates", "Season"]} rows={streakRows(longestStreaks(false, 8))} />
          </div>
        </section>
        <section aria-labelledby="opponents">
          <SectionHeader
            id="opponents"
            title="Against every team"
            description="Regular season, best record first. A franchise keeps its record through moves and name changes, so Oklahoma City includes Seattle."
          />
          <StatTable
            caption="Record by opponent"
            columns={["Opponent", "W", "L", "Pct", "At home", "Playoffs"]}
            rows={opponents.map((o) => [
              o.name,
              o.all.wins,
              o.all.losses,
              pct(o.all.wins, o.all.losses),
              `${o.home.wins}-${o.home.losses}`,
              o.playoffs.wins + o.playoffs.losses ? `${o.playoffs.wins}-${o.playoffs.losses}` : "-",
            ])}
          />
        </section>
        <p className="text-sm text-zinc-500">
          Scores: FiveThirtyEight NBA Elo data through 2001-02 and SportsDataverse since, both CC BY 4.0. NBA Cup finals
          are left out because they don’t count in the standings.
        </p>
      </div>
    </>
  );
}
