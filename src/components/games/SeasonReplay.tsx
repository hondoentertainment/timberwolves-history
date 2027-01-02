"use client";

import { useEffect, useRef, useState } from "react";

import { KIND_LABEL, formatGameDate, gameLine, won, type Game } from "@/lib/game-format";

const W = 720;
const H = 260;
const PAD = { left: 48, right: 20, top: 16, bottom: 32 };
const STEP_MS = 180;

const record = (games: readonly Game[]) => {
  const wins = games.filter(won).length;
  return `${wins}-${games.length - wins}`;
};

const above = (n: number) =>
  n === 0 ? "Even" : `${Math.abs(n)} ${Math.abs(n) === 1 ? "game" : "games"} ${n > 0 ? "above" : "below"} even`;

/** Walks through a season one game at a time. `paths` holds wins minus losses after each
 *  regular-season game, for every season, to draw another season alongside. */
export function SeasonReplay({
  season,
  games,
  paths,
}: {
  season: string;
  games: Game[];
  paths: Record<string, number[]>;
}) {
  const regular = games.filter((g) => g.kind === "R");
  const after = games.filter((g) => g.kind !== "R");
  const [at, setAt] = useState(regular.length);
  const [playing, setPlaying] = useState(false);
  const [other, setOther] = useState("");
  const chart = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setAt((n) => Math.min(n + 1, regular.length)), STEP_MS);
    return () => clearInterval(timer);
  }, [playing, regular.length]);
  const running = playing && at < regular.length;

  const mine = paths[season];
  const theirs = other ? paths[other] : null;
  const length = Math.max(82, mine.length - 1, theirs ? theirs.length - 1 : 0);
  const reach = Math.max(10, ...[...mine, ...(theirs ?? [])].map(Math.abs));
  const x = (n: number) => PAD.left + (n / length) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((reach - v) / (2 * reach)) * (H - PAD.top - PAD.bottom);
  const line = (path: readonly number[]) => path.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");

  const game = at ? regular[at - 1] : null;
  const lastTen = regular.slice(Math.max(0, at - 10), at);
  const tick = reach > 24 ? 20 : reach > 12 ? 10 : 5;
  const ticks = [-2, -1, 0, 1, 2].map((n) => n * tick).filter((v) => Math.abs(v) <= reach);

  const jump = (clientX: number) => {
    const box = chart.current?.getBoundingClientRect();
    if (!box) return;
    const n = ((((clientX - box.left) / box.width) * W - PAD.left) / (W - PAD.left - PAD.right)) * length;
    setPlaying(false);
    setAt(Math.min(regular.length, Math.max(0, Math.round(n))));
  };

  const button = "min-h-11 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 hover:border-zinc-500 disabled:opacity-40";

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <button
          type="button"
          className="min-h-11 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
          onClick={() => {
            if (!running && at >= regular.length) setAt(0);
            setPlaying(!running);
          }}
        >
          {running ? "Pause" : "Replay the season"}
        </button>
        <button type="button" className={button} disabled={!at} onClick={() => { setPlaying(false); setAt(at - 1); }}>
          Back a game
        </button>
        <button type="button" className={button} disabled={at >= regular.length} onClick={() => { setPlaying(false); setAt(at + 1); }}>
          Next game
        </button>
        <label className="text-sm text-zinc-400">
          Compare with
          <select
            value={other}
            onChange={(e) => setOther(e.target.value)}
            className="ml-2 min-h-11 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-base text-zinc-100"
          >
            <option value="">no season</option>
            {Object.keys(paths).filter((s) => s !== season).map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p className="text-3xl font-semibold tabular-nums text-white">{record(regular.slice(0, at))}</p>
        <p className="text-sm text-zinc-300">
          {game ? `${formatGameDate(game.date)}: ${gameLine(game)}` : "Before the first game"}
        </p>
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        {above(mine[at])}{lastTen.length === 10 ? `, ${record(lastTen)} in the last 10` : ""}.
        {theirs && at < theirs.length
          ? ` The ${other} team was ${(at + theirs[at]) / 2}-${(at - theirs[at]) / 2} after as many games.`
          : ""}
      </p>

      {theirs ? (
        <p className="mt-3 flex gap-4 text-sm text-zinc-300">
          <span><span aria-hidden className="mr-2 inline-block h-0.5 w-5 bg-[#10b981] align-middle" />{season}</span>
          <span><span aria-hidden className="mr-2 inline-block h-0.5 w-5 bg-[#3987e5] align-middle" />{other}</span>
        </p>
      ) : null}

      <svg
        ref={chart}
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 w-full touch-pan-y select-none"
        role="img"
        aria-label={`Wins minus losses through the ${season} season`}
        onPointerDown={(e) => jump(e.clientX)}
        onPointerMove={(e) => { if (e.pointerType === "mouse" && !running) jump(e.clientX); }}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke={v ? "#27272a" : "#52525b"} />
            <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="text-[22px] sm:text-[12px]" fill="#a1a1aa">{v > 0 ? `+${v}` : v}</text>
          </g>
        ))}
        {[0, 20, 40, 60, 80].map((n) => (
          <text key={n} x={x(n)} y={H - 8} textAnchor="middle" className="text-[22px] sm:text-[12px]" fill="#a1a1aa">{n || "Start"}</text>
        ))}
        {theirs ? <path d={line(theirs)} fill="none" stroke="#3987e5" strokeWidth="2" /> : null}
        <path d={line(mine)} fill="none" stroke="#10b981" strokeWidth="2" opacity="0.25" />
        <path d={line(mine.slice(0, at + 1))} fill="none" stroke="#10b981" strokeWidth="2" />
        <circle cx={x(at)} cy={y(mine[at])} r="5" fill="#10b981" stroke="#09090b" strokeWidth="2" />
      </svg>
      <label className="block text-sm text-zinc-400">
        Game {at} of {regular.length}
        <input
          type="range"
          min={0}
          max={regular.length}
          value={at}
          onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)); }}
          className="mt-1 block h-8 w-full accent-emerald-500"
        />
      </label>
      <p className="text-xs text-zinc-500">Wins minus losses after each regular-season game.</p>

      {after.length ? (
        <>
          <h3 className="mt-5 text-base font-semibold text-white">After the regular season: {record(after)}</h3>
          <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {after.map((g) => (
              <li key={g.date} className={won(g) ? "text-emerald-300" : "text-zinc-300"}>
                {formatGameDate(g.date)}: {gameLine(g)}{g.kind === "I" ? `, ${KIND_LABEL.I.toLowerCase()}` : ""}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <details className="mt-5 text-sm">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-emerald-400">
          List all {regular.length} regular-season games
        </summary>
        <ol className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {regular.map((g, i) => (
            <li key={g.date} className={`tabular-nums ${won(g) ? "text-emerald-300" : "text-zinc-300"}`}>
              {i + 1}. {formatGameDate(g.date)}: {gameLine(g)}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
