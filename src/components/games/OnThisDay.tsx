import Link from "next/link";

import { gameLine, won } from "@/lib/game-format";
import { gamesOnDay, tally } from "@/lib/games";

/** Wolves games on today's date in Minnesota. Empty in the summer, so then it shows nothing. */
export function OnThisDay({ now = new Date() }: { now?: Date }) {
  const [month, day] = now
    .toLocaleDateString("en-US", { month: "numeric", day: "numeric", timeZone: "America/Chicago" })
    .split("/")
    .map(Number);
  const games = gamesOnDay(month, day);
  if (!games.length) return null;
  const t = tally(games);
  const title = now.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/Chicago" });
  return (
    <section aria-labelledby="on-this-day" className="rounded-2xl border border-zinc-800/70 bg-zinc-950/40 p-6 sm:p-7">
      <h2 id="on-this-day" className="text-lg font-semibold tracking-tight text-white sm:text-xl">
        Wolves games on {title}
      </h2>
      <p className="mt-2 text-sm text-zinc-400">
        {t.wins}-{t.losses} all time on this date.
      </p>
      <ul className="mt-4 space-y-2 text-sm">
        {games.slice(0, 5).map((g) => (
          <li key={g.date}>
            <Link href={`/seasons/${g.season}#games`} className="text-zinc-300 hover:text-white">
              <span className="tabular-nums text-zinc-500">{g.date.slice(0, 4)}</span>{" "}
              <span className={won(g) ? "text-emerald-300" : ""}>{gameLine(g)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/games" className="mt-4 inline-block text-sm font-semibold text-emerald-400 hover:text-emerald-300">
        Look up any game since 1989
      </Link>
    </section>
  );
}
