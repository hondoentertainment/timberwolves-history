"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { KIND_LABEL, OPPONENTS, formatGameDate, gameLine, won, type Game } from "@/lib/game-format";
import { GAMES, GAME_SEASONS, tally } from "@/lib/games";

const PAGE = 25;

const ORDERS = {
  newest: { label: "Newest first", compare: (a: Game, b: Game) => b.date.localeCompare(a.date) },
  oldest: { label: "Oldest first", compare: (a: Game, b: Game) => a.date.localeCompare(b.date) },
  best: { label: "Biggest wins", compare: (a: Game, b: Game) => b.us - b.them - (a.us - a.them) },
  worst: { label: "Biggest losses", compare: (a: Game, b: Game) => a.us - a.them - (b.us - b.them) },
  points: { label: "Most Wolves points", compare: (a: Game, b: Game) => b.us - a.us },
  close: {
    label: "Closest",
    compare: (a: Game, b: Game) => Math.abs(a.us - a.them) - Math.abs(b.us - b.them),
  },
} as const;

type Order = keyof typeof ORDERS;

const MATCHES = {
  result: { W: (g: Game) => won(g), L: (g: Game) => !won(g) },
  venue: {
    H: (g: Game) => g.venue === "H",
    A: (g: Game) => g.venue === "A",
    N: (g: Game) => g.venue === "N",
  },
  kind: {
    R: (g: Game) => g.kind === "R",
    P: (g: Game) => g.kind === "P",
    I: (g: Game) => g.kind === "I",
  },
} as const;

const selectClass =
  "min-h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base text-zinc-100 focus-visible:outline-2 focus-visible:outline-emerald-400";

function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly (readonly [value: string, label: string])[];
}) {
  return (
    <label className="block text-sm text-zinc-400">
      {label}
      <select className={`mt-1 ${selectClass}`} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

const NO_FILTERS = { opponent: "", season: "", result: "", venue: "", kind: "", order: "newest" };

export function GameExplorer() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [shown, setShown] = useState(PAGE);
  const set = (key: keyof typeof NO_FILTERS) => (value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setShown(PAGE);
  };

  const games = useMemo(() => {
    const { opponent, season, result, venue, kind, order } = filters;
    const tests = [
      opponent && ((g: Game) => g.opponent === opponent),
      season && ((g: Game) => g.season === season),
      result && MATCHES.result[result as keyof typeof MATCHES.result],
      venue && MATCHES.venue[venue as keyof typeof MATCHES.venue],
      kind && MATCHES.kind[kind as keyof typeof MATCHES.kind],
    ].filter((t): t is (g: Game) => boolean => Boolean(t));
    return GAMES.filter((g) => tests.every((t) => t(g))).sort(ORDERS[order as Order].compare);
  }, [filters]);

  const t = tally(games);
  const perGame = games.length ? (t.pointsFor - t.pointsAgainst) / games.length : 0;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Choice label="Opponent" value={filters.opponent} onChange={set("opponent")}
          options={[["", "Every team"], ...OPPONENTS.map((o) => [o.code, o.name] as const)]} />
        <Choice label="Season" value={filters.season} onChange={set("season")}
          options={[["", "Every season"], ...GAME_SEASONS.map((s) => [s, s] as const)]} />
        <Choice label="Games" value={filters.kind} onChange={set("kind")}
          options={[["", "All games"], ["R", "Regular season"], ["P", "Playoffs"], ["I", "Play-in"]]} />
        <Choice label="Result" value={filters.result} onChange={set("result")}
          options={[["", "Wins and losses"], ["W", "Wins"], ["L", "Losses"]]} />
        <Choice label="Where" value={filters.venue} onChange={set("venue")}
          options={[["", "Anywhere"], ["H", "Home"], ["A", "Away"], ["N", "Neutral court"]]} />
        <Choice label="Order" value={filters.order} onChange={set("order")}
          options={Object.entries(ORDERS).map(([k, o]) => [k, o.label] as const)} />
      </div>

      <p className="mt-5 text-lg font-semibold text-white" role="status">
        {games.length
          ? `${t.wins.toLocaleString("en-US")}-${t.losses.toLocaleString("en-US")} in ${games.length.toLocaleString("en-US")} ${games.length === 1 ? "game" : "games"}, ` +
            `${Math.abs(perGame).toFixed(1)} points ${perGame >= 0 ? "better" : "worse"} per game`
          : "The Wolves have never played a game like that."}
      </p>

      <ul className="mt-3 divide-y divide-zinc-800/80 rounded-2xl border border-zinc-800/90 bg-zinc-950/50">
        {games.slice(0, shown).map((g) => (
          <li key={`${g.date}-${g.opponent}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5">
            <span className={`font-medium tabular-nums ${won(g) ? "text-emerald-300" : "text-zinc-200"}`}>{gameLine(g)}</span>
            <span className="text-sm text-zinc-400">
              {formatGameDate(g.date)} ·{" "}
              <Link href={`/seasons/${g.season}#games`} className="text-emerald-400 hover:text-emerald-300">
                {g.season}
              </Link>
              {g.kind === "R" ? "" : ` · ${KIND_LABEL[g.kind]}`}
            </span>
          </li>
        ))}
      </ul>

      {games.length > shown ? (
        <button
          type="button"
          onClick={() => setShown((n) => n + 100)}
          className="mt-4 min-h-11 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 hover:border-zinc-500"
        >
          Show more ({(games.length - shown).toLocaleString("en-US")} left)
        </button>
      ) : null}
    </div>
  );
}
