/** Playable Church councils (1.3.0). Pure game logic. Part of the Full Mission Unlock. Old saves without this optional state play exactly as before. */
import { REGIONS, SCENARIO_BY_ID } from '../content/data';
import { COUNCILS, COUNCIL_BY_ID, type CouncilDef, type CouncilId } from '../content/councils';
import { yearOf, type GameState } from './game';

export interface CouncilRecord {
  /** Chosen position index for each question, in order. */
  answers: number[];
  /** Questions answered with the Church's teaching. */
  faithful: number;
  day: number;
}
export interface CouncilState {
  /** Council convened but not yet concluded, with the answers given so far. */
  active?: { id: CouncilId; answers: number[] };
  done: Partial<Record<CouncilId, CouncilRecord>>;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function note(s: GameState, text: string) {
  s.ticker.unshift({ day: s.day, text });
  if (s.ticker.length > 40) s.ticker.length = 40;
}

/** Councils held during this mission's span of history: after it begins and, for later missions, before it ends. */
export function councilsForScenario(s: GameState): CouncilDef[] {
  const start = SCENARIO_BY_ID[s.scenario].startYear;
  return COUNCILS.filter((c) => c.scenarios.includes(s.scenario) && c.year >= start);
}

export type CouncilStatus = 'upcoming' | 'ready' | 'inProgress' | 'concluded';

export function councilStatus(s: GameState, id: CouncilId): CouncilStatus {
  const c = s.councils;
  if (c?.done?.[id]) return 'concluded';
  if (c?.active?.id === id) return 'inProgress';
  const def = COUNCIL_BY_ID[id];
  return def && Math.floor(yearOf(s)) >= def.year ? 'ready' : 'upcoming';
}

/** Councils that can be convened now (their year has come and they are not concluded). */
export function councilsReady(s: GameState): CouncilDef[] {
  return councilsForScenario(s).filter((c) => { const st = councilStatus(s, c.id); return st === 'ready' || st === 'inProgress'; });
}

export function activeCouncil(s: GameState): CouncilDef | undefined {
  const id = s.councils?.active?.id;
  return id ? COUNCIL_BY_ID[id] : undefined;
}

/** Why a council cannot be convened now, or an empty string if it can. */
export function conveneBlock(s: GameState, id: CouncilId, full: boolean): string {
  const def = COUNCIL_BY_ID[id];
  if (!def || !councilsForScenario(s).some((c) => c.id === id)) return 'This council is not part of this mission';
  if (s.status !== 'playing') return 'This journey has ended';
  if (!full) return 'Included in Full Mission Unlock';
  const st = councilStatus(s, id);
  if (st === 'concluded') return 'Already concluded';
  if (st === 'upcoming') return 'Gathers in ' + def.years;
  const active = s.councils?.active;
  if (active && active.id !== id) return 'Conclude ' + COUNCIL_BY_ID[active.id].name + ' first';
  return '';
}

export function conveneCouncil(s: GameState, id: CouncilId, full: boolean): boolean {
  if (conveneBlock(s, id, full)) return false;
  const c = (s.councils ??= { done: {} });
  c.done ??= {};
  if (c.active?.id === id) return true;
  c.active = { id, answers: [] };
  note(s, 'The bishops gather: ' + COUNCIL_BY_ID[id].name + '.');
  return true;
}

/** The question now before the council, or -1 when every question has been answered. */
export function currentQuestion(s: GameState): number {
  const a = s.councils?.active;
  if (!a) return -1;
  const def = COUNCIL_BY_ID[a.id];
  return a.answers.length < def.questions.length ? a.answers.length : -1;
}

export function answerCouncil(s: GameState, position: number, full: boolean): boolean {
  const a = s.councils?.active;
  if (!a || !full || s.status !== 'playing') return false;
  const q = currentQuestion(s);
  if (q < 0) return false;
  const def = COUNCIL_BY_ID[a.id];
  if (!Number.isInteger(position) || position < 0 || position >= def.questions[q].positions.length) return false;
  a.answers.push(position);
  return true;
}

export function orthodoxIndex(def: CouncilDef, q: number): number {
  return def.questions[q].positions.findIndex((p) => p.orthodox);
}

export interface CouncilOutcome { faithful: number; total: number; grace: number; drift: number; tension: number; faithAll: number; reconciled: boolean; schism: boolean; lines: string[]; }

/** Outcome of the answers given: following the Church's teaching strengthens the mission; departing from it divides the faithful. */
export function councilOutcome(def: CouncilDef, answers: number[]): CouncilOutcome {
  const total = def.questions.length;
  const faithful = answers.filter((p, q) => def.questions[q]?.positions[p]?.orthodox).length;
  const missed = total - faithful;
  const scale = 1 + Math.floor(def.year >= 1900 ? 3 : def.year >= 500 ? 1 : 0);
  if (missed === 0) return { faithful, total, grace: 3 * scale, drift: -5, tension: -5, faithAll: 0.008, reconciled: true, schism: false, lines: ['+' + 3 * scale + ' Grace', 'Drift −5', 'Opposition −5', 'faith +0.8% everywhere', 'heals any schisms'] };
  if (faithful * 2 >= total) return { faithful, total, grace: scale, drift: -1, tension: 2, faithAll: 0, reconciled: false, schism: false, lines: ['+' + scale + ' Grace', 'Drift −1', 'Opposition +2'] };
  return { faithful, total, grace: 0, drift: 4, tension: 5, faithAll: -0.004, reconciled: false, schism: true, lines: ['Drift +4', 'Opposition +5', 'faith −0.4% everywhere', 'schism among the faithful'] };
}

/** Applies the outcome once every question is answered. */
export function concludeCouncil(s: GameState, full: boolean): CouncilOutcome | null {
  const a = s.councils?.active;
  if (!a || !full || s.status !== 'playing') return null;
  const def = COUNCIL_BY_ID[a.id];
  if (!def || a.answers.length < def.questions.length) return null;
  const o = councilOutcome(def, a.answers);
  s.grace += o.grace;
  if (o.grace > 0) s.stats.graceEarned += o.grace;
  s.drift = clamp(s.drift + o.drift, 0, 100);
  s.tension = clamp(s.tension + o.tension, 0, 100);
  s.stats.peakDrift = Math.max(s.stats.peakDrift, s.drift);
  s.stats.peakTension = Math.max(s.stats.peakTension, s.tension);
  if (o.faithAll) for (const r of REGIONS) { const st = s.regions[r.id]; if (st.reached) st.f = clamp(st.f + o.faithAll, 0.001, 0.995); }
  if (o.reconciled) for (const r of REGIONS) { const st = s.regions[r.id]; if (st.schism > 0) { st.schism = 0; note(s, 'The divided faithful of ' + r.name + ' are reconciled.'); } }
  if (o.schism) {
    const target = REGIONS.filter((r) => s.regions[r.id].reached).sort((x, y) => s.regions[y.id].f - s.regions[x.id].f)[0];
    if (target) { s.regions[target.id].schism = Math.max(s.regions[target.id].schism, 120); s.stats.schisms++; note(s, 'Confusion after the council divides the faithful of ' + target.name + '.'); }
  }
  s.councils!.done[def.id] = { answers: [...a.answers], faithful: o.faithful, day: s.day };
  s.councils!.active = undefined;
  note(s, def.name + ': ' + (o.faithful === o.total ? 'the council proclaims the Church\'s teaching. ' + def.outcome : 'the council\'s decisions depart from the Church\'s teaching on ' + (o.total - o.faithful) + ' of ' + o.total + ' questions.'));
  return o;
}

/** Drops malformed council state from a loaded save so a damaged save cannot break play. */
export function repairCouncils(s: GameState): void {
  const c = s.councils;
  if (!c) return;
  if (typeof c !== 'object') { delete s.councils; return; }
  if (!c.done || typeof c.done !== 'object') c.done = {};
  for (const id of Object.keys(c.done) as CouncilId[]) { const d = c.done[id]; if (!COUNCIL_BY_ID[id] || !d || !Array.isArray(d.answers)) delete c.done[id]; }
  if (c.active) {
    const def = COUNCIL_BY_ID[c.active.id];
    if (!def || !Array.isArray(c.active.answers) || c.done[c.active.id]) c.active = undefined;
    else c.active.answers = c.active.answers.filter((p, q) => q < def.questions.length && Number.isInteger(p) && p >= 0 && p < def.questions[q].positions.length);
  }
}
