/**
 * Rebuilds src/data/games.json, every Timberwolves game with its score, and brings
 * src/data/current-season.json up to date.
 *
 *   node scripts/update-games.mjs          this season only (what the daily workflow runs)
 *   node scripts/update-games.mjs --all    every season since 1989-90
 *
 * Sources: FiveThirtyEight's NBA Elo file (CC BY 4.0) through 2001-02, then SportsDataverse's
 * ESPN schedules (CC BY 4.0).
 */
import { readFile, writeFile } from "node:fs/promises";

const ELO = "https://raw.githubusercontent.com/fivethirtyeight/data/master/nba-elo/nbaallelo.csv";
const ESPN = (end) =>
  `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_schedules/nba_schedule_${end}.csv`;
const FIRST_ESPN_SEASON = 2003;
const WOLVES = "Minnesota Timberwolves";

const data = (name) => new URL(`../src/data/${name}`, import.meta.url);
const label = (end) => `${end - 1}-${String(end).slice(2)}`;

/** Team codes used in games.json. A franchise that moved keeps one code, and src/lib/games.ts
 *  gives the name it had at the time. */
const ELO_CODES = { CHH: "CHA", NJN: "BKN", PHO: "PHX", SEA: "OKC", VAN: "MEM", WSB: "WAS" };
const ESPN_CODES = {
  "Atlanta Hawks": "ATL", "Boston Celtics": "BOS", "Brooklyn Nets": "BKN", "New Jersey Nets": "BKN",
  "Charlotte Hornets": "CHA", "Charlotte Bobcats": "CHA", "Chicago Bulls": "CHI",
  "Cleveland Cavaliers": "CLE", "Dallas Mavericks": "DAL", "Denver Nuggets": "DEN",
  "Detroit Pistons": "DET", "Golden State Warriors": "GSW", "Houston Rockets": "HOU",
  "Indiana Pacers": "IND", "LA Clippers": "LAC", "Los Angeles Clippers": "LAC",
  "Los Angeles Lakers": "LAL", "Memphis Grizzlies": "MEM", "Miami Heat": "MIA",
  "Milwaukee Bucks": "MIL", "New Orleans Hornets": "NOP", "NO/Oklahoma City Hornets": "NOP",
  "New Orleans Pelicans": "NOP", "New York Knicks": "NYK", "Oklahoma City Thunder": "OKC",
  "Seattle SuperSonics": "OKC", "Orlando Magic": "ORL", "Philadelphia 76ers": "PHI",
  "Phoenix Suns": "PHX", "Portland Trail Blazers": "POR", "Sacramento Kings": "SAC",
  "San Antonio Spurs": "SAS", "Toronto Raptors": "TOR", "Utah Jazz": "UTA",
  "Washington Wizards": "WAS",
};
const WEST = new Set([
  "DAL", "DEN", "GSW", "HOU", "LAC", "LAL", "MEM", "MIN", "NOP", "OKC", "PHX", "POR", "SAC", "SAS", "UTA",
]);

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === "," || c === "\n") {
      row.push(cell);
      cell = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) rows.push([...row, cell]);
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw Object.assign(new Error(`${res.status} from ${url}`), { status: res.status });
  return parseCsv(await res.text());
}

/** [date, opponent, H/A/N, Wolves points, their points, R/I/P, overtimes] */
function eloGames(rows) {
  const seasons = {};
  for (const r of rows) {
    const end = Number(r.year_id);
    if (r.team_id !== "MIN" || end >= FIRST_ESPN_SEASON) continue;
    const [m, d, y] = r.date_game.split("/");
    (seasons[label(end)] ??= []).push([
      `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`,
      ELO_CODES[r.opp_id] ?? r.opp_id,
      r.game_location,
      Number(r.pts),
      Number(r.opp_pts),
      r.is_playoffs === "1" ? "P" : "R",
      null, // this source doesn't say
    ]);
  }
  return seasons;
}

const clean = (name) => name.replace(/\s+/g, " ").trim();

function code(name) {
  const found = name === WOLVES ? "MIN" : ESPN_CODES[name];
  if (!found) throw new Error(`Unknown team: ${name}`);
  return found;
}

/** The NBA Cup final doesn't count in the standings. Every other Cup game does. */
const counts = (r) => !/(Cup|In-Season Tournament)\s*-?\s*(Championship|Final)\b/i.test(r.notes_headline);

const isFinal = (r) => r.status_type_completed.toLowerCase() === "true";

export function espnGames(rows) {
  const games = [];
  for (const r of rows) {
    const home = clean(r.home_display_name);
    const away = clean(r.away_display_name);
    const kind = { 2: "R", 3: "P", 5: "I" }[parseInt(r.season_type, 10)];
    if (!kind || !isFinal(r) || !counts(r) || (home !== WOLVES && away !== WOLVES)) continue;
    const atHome = home === WOLVES;
    const points = [Number(r.home_score), Number(r.away_score)];
    if (!(points[0] > 0 && points[1] > 0) || points[0] === points[1]) continue;
    games.push([
      r.game_date,
      code(atHome ? away : home),
      r.neutral_site.toLowerCase() === "true" ? "N" : atHome ? "H" : "A",
      atHome ? points[0] : points[1],
      atHome ? points[1] : points[0],
      kind,
      Math.max(0, Math.round(Number(r.status_period)) - 4),
    ]);
  }
  return games.sort((a, b) => a[0].localeCompare(b[0]));
}

/** Place in the West by winning percentage. Level teams share the better place. */
export function westRank(rows) {
  const record = {};
  for (const r of rows) {
    if (parseInt(r.season_type, 10) !== 2 || !isFinal(r) || !counts(r)) continue;
    const names = [clean(r.home_display_name), clean(r.away_display_name)];
    const homeWon = Number(r.home_score) > Number(r.away_score);
    names.forEach((name, i) => {
      if (name !== WOLVES && !ESPN_CODES[name]) return; // the All-Star Game
      const team = (record[code(name)] ??= [0, 0]);
      team[homeWon === (i === 0) ? 0 : 1]++;
    });
  }
  const pct = ([w, l]) => w / (w + l);
  if (!record.MIN) return null;
  const better = Object.entries(record).filter(([t, r]) => WEST.has(t) && pct(r) > pct(record.MIN));
  return better.length + 1;
}

async function main() {
  const all = process.argv.includes("--all");
  const now = new Date();
  // The next season's schedule comes out in late summer.
  const end = now.getUTCFullYear() + (now.getUTCMonth() >= 8 ? 1 : 0);

  const seasons = all ? {} : JSON.parse(await readFile(data("games.json"), "utf8"));
  if (all) {
    Object.assign(seasons, eloGames(await download(ELO)));
    for (let y = FIRST_ESPN_SEASON; y < end; y++) seasons[label(y)] = espnGames(await download(ESPN(y)));
  }

  let rows = [];
  try {
    rows = await download(ESPN(end));
  } catch (err) {
    if (err.status !== 404) throw err;
  }
  const games = espnGames(rows);
  if (games.length < (seasons[label(end)]?.length ?? 0)) {
    throw new Error(`The feed has ${games.length} games, fewer than the ones already saved.`);
  }
  if (games.length) seasons[label(end)] = games;

  const body = Object.entries(seasons)
    .map(([s, list]) => `"${s}": [\n${list.map((g) => JSON.stringify(g)).join(",\n")}\n]`)
    .join(",\n");
  await writeFile(data("games.json"), `{\n${body}\n}\n`);

  const regular = games.filter((g) => g[5] === "R");
  if (regular.length) {
    const current = JSON.parse(await readFile(data("current-season.json"), "utf8"));
    const wins = regular.filter((g) => g[3] > g[4]).length;
    Object.assign(current, {
      seasonLabel: label(end),
      asOf: regular.at(-1)[0],
      wins,
      losses: regular.length - wins,
      confRank: westRank(rows),
      sources: [
        {
          label: "SportsDataverse: NBA schedules and results",
          url: "https://github.com/sportsdataverse/sportsdataverse-data",
        },
      ],
    });
    await writeFile(data("current-season.json"), `${JSON.stringify(current, null, 2)}\n`);
  }
  console.log(`${label(end)}: ${games.length} games saved`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").at(-1))) await main();
