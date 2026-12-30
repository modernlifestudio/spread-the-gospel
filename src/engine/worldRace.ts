/** Weekly World Race with family challenge (1.3.1). Pure logic, stored on the device only; family results travel by share code. */
import { dayNumber, hashString, utcDayKey } from './saintQuiz';

export const WORLD_RACE_KEY = 'spreadthegospel.worldrace.v1';
export const RACE_RUN_KEY = 'spreadthegospel.worldrace.run.v1';
/** The race is a Quick Modern Run on Missionary from Jerusalem, with the same random seed for everyone all week. */
export const RACE_SCENARIO = 'modern' as const;
export const RACE_DIFFICULTY = 'missionary' as const;
export const RACE_ORIGIN = 'jerusalem';
export const MAX_FAMILY = 20;

/** Week key: the UTC date of the Monday that starts the week (weeks run Monday to Sunday, UTC). */
export function weekKey(d: Date = new Date()): string {
  const today = utcDayKey(d); const n = dayNumber(today);
  const dow = (new Date(n * 86400000).getUTCDay() + 6) % 7; // Monday = 0
  return new Date((n - dow) * 86400000).toISOString().slice(0, 10);
}
export function weekSeed(week: string): number { return hashString('world-race-' + week) & 0x7fffffff; }
export function weekLabel(week: string): string {
  const start = new Date(dayNumber(week) * 86400000); const end = new Date((dayNumber(week) + 6) * 86400000);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const f = (x: Date) => x.getUTCDate() + ' ' + months[x.getUTCMonth()];
  return f(start) + ' to ' + f(end);
}
export function daysLeftInWeek(d: Date = new Date()): number { const dow = (d.getUTCDay() + 6) % 7; return 7 - dow; }

export interface RaceResult {
  /** Finished (all 14 regions illuminated) or ended by Secular Drift. */ won: boolean;
  /** In-game days taken. */ days: number;
  /** Regions illuminated when the run ended. */ lit: number;
  /** Share of the world's people reached by the faith, 0 to 100. */ faithful: number;
}
export interface FamilyEntry extends RaceResult { name: string; week: string; at: number }

export interface WorldRaceState {
  v: 1;
  name: string;
  /** Best result per week (week key -> result). */ best: Record<string, RaceResult>;
  attempts: Record<string, number>;
  /** Family results received by share code. */ family: FamilyEntry[];
  /** Week of the saved race run in progress, if any. */ runWeek: string | null;
}

export function defaultWorldRace(): WorldRaceState { return { v: 1, name: '', best: {}, attempts: {}, family: [], runWeek: null }; }

const validResult = (r: unknown): r is RaceResult => {
  const x = r as RaceResult;
  return !!x && typeof x.won === 'boolean' && Number.isFinite(x.days) && x.days >= 0 && Number.isFinite(x.lit) && x.lit >= 0 && x.lit <= 14 && Number.isFinite(x.faithful);
};

export function parseWorldRace(json: string | null | undefined): WorldRaceState {
  if (!json) return defaultWorldRace();
  try {
    const o = JSON.parse(json) as Partial<WorldRaceState>;
    if (!o || o.v !== 1) return defaultWorldRace();
    const best: Record<string, RaceResult> = {};
    for (const [k, v] of Object.entries(o.best ?? {})) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && validResult(v)) best[k] = v;
    const family = Array.isArray(o.family) ? o.family.filter((f) => f && typeof f.name === 'string' && typeof f.week === 'string' && validResult(f)).slice(0, MAX_FAMILY * 4) : [];
    return { v: 1, name: cleanName(o.name ?? ''), best, attempts: { ...(o.attempts ?? {}) }, family, runWeek: typeof o.runWeek === 'string' ? o.runWeek : null };
  } catch { return defaultWorldRace(); }
}

export function cleanName(name: string): string { return name.replace(/[|*~\n\r]/g, '').trim().slice(0, 16); }

/** Negative if a is better. Finished runs beat unfinished; faster wins among finished; more regions, then more faithful, among unfinished. */
export function compareResults(a: RaceResult, b: RaceResult): number {
  if (a.won !== b.won) return a.won ? -1 : 1;
  if (a.won) return a.days - b.days || b.faithful - a.faithful;
  return b.lit - a.lit || b.faithful - a.faithful || a.days - b.days;
}
export function isBetter(a: RaceResult, b: RaceResult | undefined): boolean { return !b || compareResults(a, b) < 0; }

export function recordRaceResult(s: WorldRaceState, week: string, r: RaceResult): WorldRaceState {
  const best = isBetter(r, s.best[week]) ? { ...s.best, [week]: r } : s.best;
  return { ...s, best, runWeek: null };
}
export function recordRaceAttempt(s: WorldRaceState, week: string): WorldRaceState {
  return { ...s, attempts: { ...s.attempts, [week]: (s.attempts[week] ?? 0) + 1 }, runWeek: week };
}

export function resultLine(r: RaceResult): string {
  return r.won ? 'Lit the whole world in ' + Math.round(r.days) + ' days' : r.lit + ' of 14 regions lit \u00b7 ' + Math.round(r.faithful) + '% faithful';
}

// ---------------------------------------------------------------- share codes
// Format: STGR1*<week>*<name>*<W|L>*<days>*<lit>*<faithful>*<check>. Short enough to type, and safe in a link.

function checksum(body: string): string { return (hashString('stg-race-' + body) % 1296).toString(36).padStart(2, '0').toUpperCase(); }

export function encodeRaceCode(week: string, name: string, r: RaceResult): string {
  const body = ['STGR1', week, encodeURIComponent(cleanName(name) || 'Friend'), r.won ? 'W' : 'L', String(Math.round(r.days)), String(Math.round(r.lit)), String(Math.round(r.faithful))].join('*');
  return body + '*' + checksum(body);
}

export function decodeRaceCode(input: string | null | undefined): FamilyEntry | null {
  if (!input) return null;
  let code = input.trim();
  const m = /(?:spreadthegospel:\/\/race\/|\bcode:?\s*)([A-Za-z0-9%*._-]+)/i.exec(code);
  if (m) code = m[1];
  const parts = code.split('*');
  if (parts.length !== 8 || parts[0].toUpperCase() !== 'STGR1') return null;
  const body = parts.slice(0, 7).join('*');
  if (checksum(body) !== parts[7].toUpperCase()) return null;
  const week = parts[1]; if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) return null;
  let name = ''; try { name = cleanName(decodeURIComponent(parts[2])); } catch { return null; }
  const won = parts[3].toUpperCase() === 'W';
  const days = Number(parts[4]), lit = Number(parts[5]), faithful = Number(parts[6]);
  const r: RaceResult = { won, days, lit, faithful };
  if (!validResult(r) || faithful > 100) return null;
  return { ...r, name: name || 'Friend', week, at: Date.now() };
}

export function raceShareLink(code: string): string { return 'spreadthegospel://race/' + code; }

/** Adds or updates a family member's result for that week (their best is kept). */
export function addFamilyResult(s: WorldRaceState, e: FamilyEntry): { state: WorldRaceState; outcome: 'added' | 'updated' | 'kept' | 'full' } {
  const i = s.family.findIndex((f) => f.week === e.week && f.name.toLowerCase() === e.name.toLowerCase());
  if (i >= 0) {
    if (!isBetter(e, s.family[i])) return { state: s, outcome: 'kept' };
    const family = [...s.family]; family[i] = e; return { state: { ...s, family }, outcome: 'updated' };
  }
  if (s.family.filter((f) => f.week === e.week).length >= MAX_FAMILY) return { state: s, outcome: 'full' };
  return { state: { ...s, family: [...s.family, e] }, outcome: 'added' };
}

export interface BoardRow extends RaceResult { name: string; me: boolean }
export function weeklyBoard(s: WorldRaceState, week: string): BoardRow[] {
  const rows: BoardRow[] = [];
  const mine = s.best[week];
  if (mine) rows.push({ ...mine, name: s.name || 'You', me: true });
  for (const f of s.family) if (f.week === week) rows.push({ won: f.won, days: f.days, lit: f.lit, faithful: f.faithful, name: f.name, me: false });
  return rows.sort((a, b) => compareResults(a, b) || a.name.localeCompare(b.name));
}

export function raceShareText(s: WorldRaceState, week: string): string | null {
  const mine = s.best[week]; if (!mine) return null;
  const code = encodeRaceCode(week, s.name || 'You', mine);
  return 'Weekly World Race in Spread the Gospel (' + weekLabel(week) + '): ' + resultLine(mine) + '.\nJoin my family challenge! Open ' + raceShareLink(code) + ' or enter this code in Weekly World Race:\n' + code;
}
