/** Spread the Gospel simulation: pure TypeScript, deterministic per seed, no UI imports. One tick = one day in calendar modes; in The Great Commission each tick advances history at an era-paced rate. */
import { BASE_MODS, DIFFICULTIES, ERAS, ERA_IDX, EVENTS, FEASTS, GIFTS, GIFT_BY_ID, MISSIONS, ORIGIN_BY_ID, REGIONS, REGION_BY_ID, RANKS, SCENARIO_BY_ID, type Difficulty, type EraDef, type EventDef, type MissionId, type Mods, type RegionId, type ScenarioId } from '../content/data';
import { REGION_DOTS } from '../content/mapdots';

export interface RegionState { f: number; reached: boolean; persecution: number; lit: boolean; litDay?: number; firstLitDay?: number; mile: number; boostUntil: number; shieldUntil: number;
  /** Days left with borders closed (Iron Curtain style): no land, sea or air routes in or out, no planting, slower growth. */ closed: number; /** Believers organised an underground Church: closure hurts less. */ hidden?: boolean;
  /** Days left of holy war: faith erodes, growth stalls, roads are cut. */ war: number; /** Days left of schism: growth halves and the region stops passing faith on. */ schism: number; }
export interface Spark { id: number; region: RegionId; dot: number; value: number; expires: number; blessed: boolean; }
export interface Route { from: RegionId; to: RegionId; kind: 'land' | 'sea' | 'air' | 'digital' | 'mission'; day: number; }
export interface GameState {
  v: 3; seed: number; rng: number; day: number; scenario: ScenarioId; difficulty: Difficulty; origin: string;
  grace: number; graceFrac: number; drift: number; /** Opposition 0-100: rises as faith grows in hostile lands and with provocative choices; when it boils over, opposing forces push back. */ tension: number; regions: Record<RegionId, RegionState>; owned: string[];
  sparks: Spark[]; nextSpark: number; ticker: { day: number; text: string }[]; routes: Route[];
  pending: { id: string; region?: RegionId } | null; nextEvent: number; lastEvent: number; seenEvents: string[];
  era: number; eraNotice: number | null; feastIdx: number;
  buff: { amount: number; until: number }; status: 'playing' | 'won' | 'lost';
  stats: { sparks: number; graceEarned: number; events: number; peakDrift: number; feasts: number; missions: number; eraDays: number[]; decisions?: number[]; pushbacks: number; peakTension: number };
}
export const TICK_MS = { 1: 400, 2: 200 } as const;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function rand(s: GameState): number { let t = (s.rng = (s.rng + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const dotCount = (r: RegionId) => (REGION_DOTS[r]?.length ?? 0) / 2;
export const diff = (s: GameState) => DIFFICULTIES.find((d) => d.id === s.difficulty)!;
export const scen = (s: GameState) => SCENARIO_BY_ID[s.scenario];

/** Fractional calendar year at a given tick. */
export function yearAt(scenario: ScenarioId, day: number): number {
  const sc = SCENARIO_BY_ID[scenario]; const tl = sc.timeline;
  if (!tl) return sc.startYear + day / 365.2425;
  for (let i = 1; i < tl.length; i++) { const [t0, y0] = tl[i - 1], [t1, y1] = tl[i]; if (day <= t1) return y0 + ((day - t0) / (t1 - t0)) * (y1 - y0); }
  const [ta, ya] = tl[tl.length - 2], [tb, yb] = tl[tl.length - 1]; return yb + ((day - tb) / (tb - ta)) * (yb - ya);
}
export const yearOf = (s: GameState) => yearAt(s.scenario, s.day);
export function eraIndexForYear(y: number): number { let i = 0; for (let k = 0; k < ERAS.length; k++) if (y >= ERAS[k].startYear) i = k; return i; }
export const eraOf = (s: GameState): EraDef => ERAS[s.era];
/** Tick at which an era begins in this scenario (0 if already begun at start). */
export function eraStartDay(scenario: ScenarioId, idx: number): number { return dayForYear(scenario, ERAS[idx].startYear); }
/** First tick on or after a calendar year (0 if the scenario starts later). */
export function dayForYear(scenario: ScenarioId, y: number): number { if (yearAt(scenario, 0) >= y) return 0; let lo = 0, hi = 40000; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (yearAt(scenario, m) >= y) hi = m; else lo = m; } return hi; }
const ERA_START_CACHE: Record<string, number> = {};
function eraStartCached(scenario: ScenarioId, idx: number): number { const k = scenario + idx; return (ERA_START_CACHE[k] ??= eraStartDay(scenario, idx)); }
/** Length of an era in ticks (the open-ended final era counts as 700). */
export function eraLength(scenario: ScenarioId, idx: number): number { return idx + 1 < ERAS.length ? eraStartCached(scenario, idx + 1) - eraStartCached(scenario, idx) : 700; }

export function newGame(o: { origin: string; scenario?: ScenarioId; difficulty?: Difficulty; seed?: number }): GameState {
  const scenario = o.scenario ?? 'campaign'; const sc = SCENARIO_BY_ID[scenario];
  let origin = ORIGIN_BY_ID[o.origin] ?? ORIGIN_BY_ID.jerusalem; if (sc.ancientOnly && !origin.ancient) origin = ORIGIN_BY_ID.jerusalem;
  const seed = (o.seed ?? Math.floor(Math.random() * 1e9)) | 0;
  const regions = {} as Record<RegionId, RegionState>;
  for (const r of REGIONS) { const f0 = sc.startFaith?.[r.id] ?? 0; regions[r.id] = { f: f0, reached: f0 > 0, persecution: 0, lit: false, mile: Math.floor(f0 * 4), boostUntil: 0, shieldUntil: 0, closed: 0, war: 0, schism: 0 }; }
  regions[origin.region].f = Math.max(regions[origin.region].f, 0.02); regions[origin.region].reached = true;
  const era = eraIndexForYear(sc.startYear);
  const s: GameState = { v: 3, seed, rng: seed, day: 0, scenario, difficulty: o.difficulty ?? 'missionary', origin: origin.id, grace: 4 + (origin.grace ?? 0), graceFrac: 0, drift: sc.driftStart, tension: sc.calendar ? 20 : 5,
    regions, owned: [], sparks: [], nextSpark: 1, ticker: [], routes: [], pending: null, nextEvent: 70, lastEvent: 0, seenEvents: [], era, eraNotice: null, feastIdx: 0, buff: { amount: 0, until: 0 }, status: 'playing',
    stats: { sparks: 0, graceEarned: 0, events: 0, peakDrift: sc.driftStart, feasts: 0, missions: 0, eraDays: [0], decisions: [], pushbacks: 0, peakTension: 0 } };
  s.sparks.push({ id: s.nextSpark++, region: origin.region, dot: 0, value: 2, expires: 45, blessed: false }); s.nextEvent = 55;
  news(s, 'A small community of believers gathers in ' + origin.city + '. The mission begins.');
  return s;
}
export function news(s: GameState, text: string) { s.ticker.unshift({ day: s.day, text }); if (s.ticker.length > 40) s.ticker.length = 40; }

export function mods(s: GameState): Mods {
  const m: Mods = { ...BASE_MODS }; const add = (p: Partial<Mods>) => { for (const k of Object.keys(p) as (keyof Mods)[]) m[k] += p[k] ?? 0; };
  add(ORIGIN_BY_ID[s.origin]?.mods ?? {}); for (const id of s.owned) add(GIFT_BY_ID[id]?.mods ?? {});
  if (s.day < s.buff.until) m.spread += s.buff.amount;
  if (scen(s).oceanicFree) m.oceanic = 1;
  m.secRes = Math.min(m.secRes, 0.85); m.persRes = Math.min(m.persRes, 0.9); m.driftSlow = Math.min(m.driftSlow, 0.7); m.keep = Math.min(m.keep, 0.8); m.oceanic = Math.min(1, m.oceanic);
  return m;
}
export function giftCost(s: GameState, id: string): number { const g = GIFT_BY_ID[id]; return g ? g.cost + Math.round(s.owned.length * TUNE.ce) : 999; }
/** Gifts of each era open in three waves (at the start, a third and two thirds of the way through), so new choices keep arriving all era long. Calendar scenarios open the whole era at once. */
export const GIFT_WAVES = 3;
export function giftWave(id: string): number { const g = GIFT_BY_ID[id]; if (!g) return 0; const same = GIFTS.filter((x) => x.era === g.era && x.tree === g.tree); return Math.min(GIFT_WAVES - 1, Math.floor((same.indexOf(g) * GIFT_WAVES) / Math.max(same.length, 2))); }
/** Tick at which a gift opens in this scenario. */
export function giftOpenDay(scenario: ScenarioId, id: string): number { const g = GIFT_BY_ID[id]; if (!g) return 99999; const ei = ERA_IDX[g.era]; const st = eraStartCached(scenario, ei); if (SCENARIO_BY_ID[scenario].calendar) return st; return st + Math.round((giftWave(id) / GIFT_WAVES) * eraLength(scenario, ei)); }
export function giftEraOpen(s: GameState, id: string): boolean { const g = GIFT_BY_ID[id]; if (!g || ERA_IDX[g.era] > s.era) return false; return ERA_IDX[g.era] < s.era || s.day >= giftOpenDay(s.scenario, id); }
export function giftAvailable(s: GameState, id: string): boolean { const g = GIFT_BY_ID[id]; if (!g || !giftEraOpen(s, id)) return false; return g.requires.every((r) => s.owned.includes(r)); }
export function canBuy(s: GameState, id: string): boolean { return s.status === 'playing' && !s.owned.includes(id) && giftAvailable(s, id) && s.grace >= giftCost(s, id); }
export function buy(s: GameState, id: string): boolean {
  if (!canBuy(s, id)) return false; const g = GIFT_BY_ID[id]; s.grace -= giftCost(s, id); s.owned.push(id);
  if (g.driftNow) s.drift = clamp(s.drift + g.driftNow, 0, 100);
  news(s, g.name + ' takes root across the mission.'); return true;
}
export function regionAvgPct(s: GameState): number { let p = 0, t = 0; for (const r of REGIONS) { p += s.regions[r.id].f * r.pop; t += r.pop; } return p / t; }
export const litCount = (s: GameState) => REGIONS.filter((r) => s.regions[r.id].lit).length;
export function receptivity(s: GameState, id: RegionId, m = mods(s)): number { const r = REGION_BY_ID[id]; const sec = r.secular * eraOf(s).secScale; return clamp((1 - sec * (1 - m.secRes)) * (1 + m.poor * (1 - r.wealth) + m.rich * r.wealth), 0.05, 2.5); }
export function driftRate(s: GameState, m = mods(s)): number {
  const sc = scen(s); const g = regionAvgPct(s); const e = eraOf(s);
  return (sc.eraDrift?.[s.era] ?? e.driftBase) * TUNE.db * (1 + TUNE.driftFaith * g) * sc.driftMult * diff(s).driftMult * (1 - m.driftSlow);
}
/** Tuned by scripts/balance.ts (40 runs per difficulty). */
/** Global balance knobs, tuned with scripts/tune.ts and scripts/balance.ts. */
/** Build 4: Plant a Mission and Persecution Shield now each ease Secular Drift, and missions escalate in cost more gently, so thoughtful regional play beats buying a gift every month (Apostle quirk fix). */
/** Build 6: steeper gift costs (you can no longer afford everything), Opposition and opposing forces, closed borders, holy wars and schisms. */
export const TUNE = { driftFaith: 1, db: 1.0, ce: 2.2, plantDrift: 4, plantF: 0.012, missionScale: 0.25, shieldDrift: 4,
  /** Opposition: build-up per tick from faith in hostile lands, natural calming, threshold and chance of a pushback card. */
  tRise: 0.03, tDecay: 0.025, pushAt: 30, pushP: 0.0008, pushGap: 30, eventMin: 65, eventSpan: 35,
  /** Growth multipliers under closed borders, war and schism; faith lost per day in war; growth bonus per strong neighbour. */
  closedG: 0.4, warG: 0.25, schismG: 0.5, warLoss: 0.0018, neighbourBonus: 0.07,
  /** Extra growth per era so Christendom still lights its first regions under pressure. */ eraG: [1.1, 1.3, 1, 1, 1] as number[] };
/** Opposition build-up by era: Roman persecution, rival empires, totalitarian regimes, digital controls, surveillance. */
const ERA_TENSION = [1.1, 1, 1.25, 1.05, 1];
/** Decision log: ticks at which the player faced an event or era card (for pacing checks). */
export function decisionDays(s: GameState): number[] { return s.stats.decisions ?? []; }
/** Can a sea link join these two regions right now? */
function seaOk(a: RegionId, b: RegionId, m: Mods) { const A = REGION_BY_ID[a], B = REGION_BY_ID[b]; if (!A.sea || !B.sea) return false; return !(A.newWorld || B.newWorld) || m.oceanic > 0; }

// Regional Missions
/** Planting in a hostile land costs more; every mission makes the next a little dearer. */
export function missionCost(s: GameState, k: MissionId, id?: RegionId): number { const extra = k === 'plant' && id ? Math.round(REGION_BY_ID[id].hostility * 6) : 0; return MISSIONS[k].base + extra + Math.floor(s.stats.missions * TUNE.missionScale); }
export function canPlant(s: GameState, id: RegionId, m = mods(s)): boolean {
  if (s.regions[id].reached || s.regions[id].closed > 0 || s.regions[id].war > 0) return false; const r = REGION_BY_ID[id];
  return REGIONS.some((o) => { const so = s.regions[o.id]; if (!so.reached || so.f < 0.02 || so.closed > 0) return false; return o.neighbours.includes(id) || seaOk(o.id, id, m) || (m.air > 0 && o.air && r.air) || m.digital > 0; });
}
export function missionAvailable(s: GameState, k: MissionId, id: RegionId): boolean {
  if (s.status !== 'playing') return false; const st = s.regions[id];
  if (k === 'plant') return canPlant(s, id);
  if (k === 'boost') return st.reached && s.day >= st.boostUntil;
  if (k === 'peace') return st.reached && (s.tension >= 8 || st.war > 0 || st.schism > 0);
  if (k === 'open') return st.closed > 0;
  return st.reached && (st.persecution > 0 || s.day >= st.shieldUntil);
}
export function canMission(s: GameState, k: MissionId, id: RegionId): boolean { return missionAvailable(s, k, id) && s.grace >= missionCost(s, k, id); }
export function runMission(s: GameState, k: MissionId, id: RegionId): boolean {
  if (!canMission(s, k, id)) return false; s.grace -= missionCost(s, k, id); s.stats.missions++; const st = s.regions[id]; const r = REGION_BY_ID[id];
  if (k === 'plant') { st.reached = true; st.f = Math.max(st.f, TUNE.plantF); const from = REGIONS.find((o) => s.regions[o.id].reached && o.id !== id && o.neighbours.includes(id)) ?? REGIONS.find((o) => s.regions[o.id].reached && o.id !== id)!; s.routes.unshift({ from: from.id, to: id, kind: 'mission', day: s.day }); if (s.routes.length > 20) s.routes.length = 20; if (TUNE.plantDrift) s.drift = clamp(s.drift - TUNE.plantDrift, 0, 100); addTension(s, 3 + r.hostility * 10); news(s, 'Missionaries plant the first community in ' + r.name + '.'); }
  else if (k === 'boost') { st.boostUntil = s.day + MISSIONS.boost.days; addTension(s, 1 + r.hostility * 5); news(s, 'A Local Mission Boost fires up the faithful in ' + r.name + '.'); }
  else if (k === 'peace') { st.war = 0; st.schism = 0; addTension(s, -18); news(s, 'Peace envoys travel to ' + r.name + '. Tempers cool.'); }
  else if (k === 'open') { st.closed = 0; addTension(s, 4); news(s, 'Patient diplomacy reopens the borders of ' + r.name + '.'); }
  else { st.persecution = 0; st.shieldUntil = s.day + MISSIONS.shield.days; if (TUNE.shieldDrift) s.drift = clamp(s.drift - TUNE.shieldDrift, 0, 100); addTension(s, -3); news(s, 'A Persecution Shield protects believers in ' + r.name + '.'); }
  return true;
}

export function dateOf(s: GameState): { y: number; m: number; d: number } {
  const sc = scen(s); if (!sc.calendar) { const y = Math.floor(yearOf(s)); return { y, m: 1, d: 1 }; }
  const dt = new Date(Date.UTC(2000, 0, 1) + s.day * 86400000); return { y: sc.startYear + (dt.getUTCFullYear() - 2000), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const yearLabel = (y: number) => (y < 1000 ? 'AD ' + y : String(y));
export function dateLabel(s: GameState): string { const { y, m, d } = dateOf(s); return scen(s).calendar ? d + ' ' + MONTHS[m - 1] + ' ' + yearLabel(y) : yearLabel(y); }
/** e.g. "AD 142 · Early Church" */
export function eraBanner(s: GameState): string { return yearLabel(dateOf(s).y) + ' \u00b7 ' + eraOf(s).name; }
function easter(y: number): [number, number] { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * mm + 114) / 31), da = ((h + l - 7 * mm + 114) % 31) + 1; return [mo, da]; }
function feastsToday(s: GameState) {
  const sc = scen(s); const y = yearOf(s);
  if (!sc.calendar) { // era-paced: one feast every 15 ticks, in calendar order, skipping saints not yet born
    if (s.day % 15 !== 0) return [];
    for (let n = 0; n < FEASTS.length; n++) { const f = FEASTS[(s.feastIdx + n) % FEASTS.length]; if ((f.fromYear ?? 0) <= y) { s.feastIdx = (s.feastIdx + n + 1) % FEASTS.length; return [f]; } }
    return [];
  }
  const { m, d } = dateOf(s); const yy = dateOf(s).y;
  return FEASTS.filter((f) => { if (f.easterOffset !== undefined) { const [em, ed] = easter(yy); const t = new Date(Date.UTC(2001, em - 1, ed) + f.easterOffset * 86400000); return t.getUTCMonth() + 1 === m && t.getUTCDate() === d; } return f.month === m && f.day === d; });
}
export function addTension(s: GameState, n: number) { s.tension = clamp(s.tension + n * (n > 0 ? diff(s).tension : 1), 0, 100); s.stats.peakTension = Math.max(s.stats.peakTension, s.tension); }
function addGrace(s: GameState, n: number) { s.grace += n; if (n > 0) s.stats.graceEarned += n; }
function pickWeighted<T>(s: GameState, items: T[], w: (t: T) => number): T | undefined { const tot = items.reduce((a, t) => a + Math.max(0, w(t)), 0); if (tot <= 0) return undefined; let x = rand(s) * tot; for (const t of items) { x -= Math.max(0, w(t)); if (x <= 0) return t; } return items[items.length - 1]; }
export const ERA_BONUS = 5;

export function tick(s: GameState): void {
  if (s.status !== 'playing' || s.pending || s.eraNotice !== null) return;
  s.day++;
  // 0. Era progression
  const ei = eraIndexForYear(yearOf(s)); if (ei > s.era) { s.era = ei; s.eraNotice = ei; s.stats.eraDays[ei] = s.day; addGrace(s, ERA_BONUS); news(s, 'A new era dawns: ' + ERAS[ei].name + '. New gifts are ready.'); }
  const m = mods(s); const df = diff(s); const sc = scen(s); const era = eraOf(s);
  // 1. Growth within reached regions
  for (const r of REGIONS) {
    const st = s.regions[r.id]; if (!st.reached) continue;
    let g = 0.0023 * (TUNE.eraG[s.era] ?? 1) * (sc.eraGrowth?.[s.era] ?? era.growth) * (sc.growthMult ?? 1) * m.spread * df.growth * receptivity(s, r.id, m);
    if (s.day < st.boostUntil) g *= 1 + MISSIONS.boost.amount;
    let strong = 0; for (const n of r.neighbours) if (s.regions[n].f >= 0.25) strong++; g *= 1 + Math.min(4, strong) * TUNE.neighbourBonus;
    g *= 1 - 0.4 * r.hostility * (s.tension / 100) * (1 - m.persRes * 0.5);
    if (st.closed > 0) { g *= Math.min(0.9, TUNE.closedG + (st.hidden ? 0.25 : 0) + 0.3 * m.persRes); if (--st.closed === 0) { st.hidden = false; news(s, 'The borders of ' + r.name + ' open again.'); } }
    if (st.war > 0) { g *= TUNE.warG; st.f -= st.f * TUNE.warLoss * (1 - m.persRes * 0.5); if (--st.war === 0) news(s, 'The fighting ends in ' + r.name + '. Pilgrims return.'); }
    if (st.schism > 0) { g *= TUNE.schismG; if (--st.schism === 0) news(s, 'The divided faithful of ' + r.name + ' are reconciled.'); }
    if (st.persecution > 0) { g *= 0.2 + 0.8 * m.persRes; st.f -= st.f * 0.0012 * (1 - m.persRes); st.persecution--; if (st.persecution === 0) news(s, 'Persecution eases in ' + r.name + '. Churches reopen.'); }
    st.f += g * Math.max(st.f, 0.004) * (1 - st.f);
    st.f -= st.f * Math.pow(s.drift / 100, 2) * 0.0035 * r.secular * era.secScale * (1 - m.keep);
    st.f = clamp(st.f, 0.001, 0.995);
    const mile = Math.floor(st.f * 4); if (mile > st.mile) { st.mile = mile; if (mile >= 1 && mile <= 2) news(s, MILESTONE[mile](r.name)); }
    if (!st.lit && st.f >= df.target) { st.lit = true; st.litDay = s.day; if (st.firstLitDay === undefined) st.firstLitDay = s.day; news(s, r.name + ' is illuminated! ' + r.patron + ' is named its patron.'); addGrace(s, 4); }
    else if (st.lit && st.f < df.target - 0.05) { st.lit = false; news(s, 'Faith is cooling in ' + r.name + '.'); }
    if (st.persecution === 0 && s.day >= st.shieldUntil && st.f > 0.03 && rand(s) < 0.0008 * r.hostility * sc.persMult * era.persMult * (1 - m.persRes * 0.5) * (0.5 + s.tension / 50)) { s.stats.pushbacks++; st.persecution = Math.round((60 + rand(s) * 70) * (1 - m.persRes * 0.6)); news(s, 'Persecution wave in ' + r.name + ': believers meet in secret.'); }
  }
  // 2. Transmission to unreached regions
  for (const r of REGIONS) {
    const st = s.regions[r.id]; if (st.reached) continue; const shut = st.closed > 0 || st.war > 0;
    let best: { from: RegionId; kind: Route['kind']; p: number } | null = null; let p = 0;
    for (const o of REGIONS) {
      const so = s.regions[o.id]; if (!so.reached || so.f < 0.02 || so.schism > 0) continue; const blocked = shut || so.closed > 0;
      const parts: [Route['kind'], number][] = blocked ? [['digital', m.digital * 0.25]] : [['land', o.neighbours.includes(r.id) && so.war === 0 ? m.land : 0], ['sea', seaOk(o.id, r.id, m) ? m.sea : 0], ['air', o.air && r.air ? m.air : 0], ['digital', m.digital * 0.5]];
      for (const [kind, k] of parts) { const q = so.f * k; p += q; if (q > 0 && (!best || q > best.p)) best = { from: o.id, kind, p: q }; }
    }
    if (best && rand(s) < p) { st.reached = true; st.f = 0.004; addTension(s, 2 + REGION_BY_ID[r.id].hostility * 8); s.routes.unshift({ from: best.from, to: r.id, kind: best.kind, day: s.day }); if (s.routes.length > 20) s.routes.length = 20; news(s, ARRIVAL[best.kind](REGION_BY_ID[best.from].name, r.name)); }
  }
  // 2b. Opposition: builds where faith grows in hostile lands, calms over time
  let hostileFaith = 0; for (const r of REGIONS) { const st = s.regions[r.id]; if (st.reached) hostileFaith += st.f * r.hostility; }
  addTension(s, TUNE.tRise * hostileFaith * (ERA_TENSION[s.era] ?? 1) * (sc.persMult ?? 1)); addTension(s, -TUNE.tDecay * (1 + m.persRes));
  // 3. Drift
  s.drift = clamp(s.drift + driftRate(s, m), 0, 100); s.stats.peakDrift = Math.max(s.stats.peakDrift, s.drift);
  if (s.day % 160 === 0 && rand(s) < 0.5) { const hit = 2 + Math.round(rand(s) * 2); s.drift = clamp(s.drift + hit * (1 - m.driftSlow), 0, 100); news(s, (MISUNDERSTANDING[s.era] ?? MISUNDERSTANDING[3])[Math.floor(rand(s) * 2)]); }
  // 4. Grace: passive income and sparks
  const avg = regionAvgPct(s); s.graceFrac += 0.02 + 0.06 * avg + m.graceIncome; while (s.graceFrac >= 1) { s.graceFrac -= 1; addGrace(s, 1); }
  s.sparks = s.sparks.filter((k) => k.expires > s.day);
  const reached = REGIONS.filter((r) => s.regions[r.id].reached);
  if (s.sparks.length < 4 && rand(s) < 0.055 * (1 + m.sparkRate) * Math.min(1, 0.4 + reached.length / 5)) {
    const r = pickWeighted(s, reached, (x) => 0.3 + s.regions[x.id].f);
    if (r) { const blessed = rand(s) < 0.1; s.sparks.push({ id: s.nextSpark++, region: r.id, dot: litDotIndex(s, r.id), value: (blessed ? 5 : 2) + m.sparkValue, expires: s.day + 30, blessed }); }
  }
  // 5. Feasts
  for (const f of feastsToday(s)) {
    s.stats.feasts++; addGrace(s, f.grace); if (f.drift) s.drift = clamp(s.drift + f.drift, 0, 100);
    if (f.region) { const st = s.regions[f.region]; if (st.reached) st.f = clamp(st.f + f.boost * (0.3 + st.f)); }
    else for (const r of REGIONS) { const st = s.regions[r.id]; if (st.reached) st.f = clamp(st.f + f.boost * st.f); }
    news(s, f.headline);
  }
  // 6. Events: historic moments fire when their year arrives; other events at a steady rhythm
  const anchored = s.day - s.lastEvent >= 40 ? dueHistoric(s) : undefined;
  const push = !anchored && s.day - s.lastEvent >= TUNE.pushGap && s.tension >= TUNE.pushAt && rand(s) < TUNE.pushP * (s.tension - TUNE.pushAt + 10) ? pickPushback(s) : undefined;
  if (anchored || push || s.day >= s.nextEvent) {
    const e = anchored ?? push ?? pickEvent(s); s.nextEvent = s.day + TUNE.eventMin + Math.floor(rand(s) * TUNE.eventSpan);
    if (e) { s.lastEvent = s.day; s.pending = { id: e.id, region: eventTarget(s, e) }; (s.stats.decisions ??= []).push(s.day); if (e.force) s.stats.pushbacks++; if (push) addTension(s, -8); }
  }
  // 7. Win / loss
  if (REGIONS.every((r) => s.regions[r.id].lit)) { s.status = 'won'; news(s, 'The whole world is illuminated. Glory to God!'); }
  else if (s.drift >= 100) { s.status = 'lost'; news(s, 'Secular Drift has overwhelmed the mission. The light grows dim.'); }
}
export function dismissEra(s: GameState): void { s.eraNotice = null; }
const MILESTONE: Record<number, (n: string) => string> = { 1: (n) => 'A quarter of ' + n + ' now gathers for Sunday worship', 2: (n) => 'Half of ' + n + ' now counts itself among the faithful' };
const ARRIVAL: Record<Route['kind'], (a: string, b: string) => string> = {
  land: (a, b) => 'Pilgrims walk from ' + a + ' and plant the first community in ' + b, sea: (a, b) => 'Missionaries sail from ' + a + ' and land in ' + b,
  air: (a, b) => 'Missionaries fly from ' + a + ' to ' + b, digital: (_a, b) => 'Broadcasts reach listeners in ' + b + ' for the first time', mission: (a, b) => 'A mission from ' + a + ' reaches ' + b,
};
const MISUNDERSTANDING = [
  ['Rumours about the Christians spread in the markets', 'Philosophers mock the new faith'],
  ['Worldly courts lose interest in prayer', 'Pamphlets spread confusion about the Church'],
  ['Newspapers declare faith old-fashioned', 'Commentators call religion a relic'],
  ['A wave of cynicism sweeps social media', 'Misleading headlines cause confusion about the Church'],
  ['Endless entertainment crowds out silence', 'Feeds fill with scorn for believers'],
];
export function litDotIndex(s: GameState, id: RegionId): number { const n = dotCount(id); const lit = Math.max(1, Math.floor(n * s.regions[id].f)); return Math.floor(rand(s) * Math.min(n, lit)); }
const eraId = (s: GameState) => ERAS[s.era].id;
function dueHistoric(s: GameState): EventDef | undefined {
  const y = yearOf(s); const sy = scen(s).startYear;
  return EVENTS.find((e) => e.year !== undefined && e.year <= y && e.year >= sy && eraIndexForYear(e.year) === s.era && !s.seenEvents.includes(e.id));
}
function pickEvent(s: GameState): EventDef | undefined {
  const pool = EVENTS.filter((e) => e.year === undefined && !e.region && !e.push && e.eras.includes(eraId(s)) && (e.target !== 'persecuted' || REGIONS.some((r) => s.regions[r.id].persecution > 0)));
  const fresh = pool.filter((e) => !s.seenEvents.includes(e.id)); const from = fresh.length ? fresh : pool; if (!from.length) return undefined;
  return from[Math.floor(rand(s) * from.length)];
}
/** An opposing force card for this era, aimed at a hostile region where the faith has taken hold. */
function pickPushback(s: GameState): EventDef | undefined {
  if (!hostileTargets(s).length) return undefined;
  const pool = EVENTS.filter((e) => e.push && e.eras.includes(eraId(s))); if (!pool.length) return undefined;
  const fresh = pool.filter((e) => !s.seenEvents.includes(e.id)); const from = fresh.length ? fresh : pool; return from[Math.floor(rand(s) * from.length)];
}
function hostileTargets(s: GameState) { return REGIONS.filter((r) => { const st = s.regions[r.id]; return st.reached && st.f > 0.02 && r.hostility >= 0.15 && st.closed === 0 && st.war === 0; }); }
function eventTarget(s: GameState, e: EventDef): RegionId | undefined {
  if (e.target === 'hostile') return pickWeighted(s, hostileTargets(s), (r) => r.hostility * (0.2 + s.regions[r.id].f))?.id;
  if (e.region) return e.region;
  const reached = REGIONS.filter((r) => s.regions[r.id].reached); if (!e.target || !reached.length) return undefined;
  if (e.target === 'persecuted') return reached.find((r) => s.regions[r.id].persecution > 0)?.id;
  if (e.target === 'poorest') return [...reached].sort((a, b) => a.wealth - b.wealth)[0].id;
  if (e.target === 'secular') return [...reached].sort((a, b) => b.secular - a.secular)[0].id;
  return reached[Math.floor(rand(s) * reached.length)].id;
}
export function eventDef(s: GameState): EventDef | undefined { return s.pending ? EVENTS.find((e) => e.id === s.pending!.id) : undefined; }
export function eventText(s: GameState, t: string): string { return t.replace('{region}', s.pending?.region ? REGION_BY_ID[s.pending.region].name : 'a distant land'); }
export function resolveEvent(s: GameState, choice: 'a' | 'b'): boolean {
  const e = eventDef(s); if (!e) return false; const fx = e[choice].fx;
  if ((fx.grace ?? 0) < 0 && s.grace < -(fx.grace ?? 0)) return false;
  if (fx.grace) addGrace(s, fx.grace); if (fx.drift) s.drift = clamp(s.drift + fx.drift, 0, 100);
  const t = s.pending!.region;
  if (fx.faithTarget && t) { const st = s.regions[t]; if (!st.reached && fx.faithTarget > 0) { st.reached = true; st.f = 0.004; } if (st.reached) st.f = clamp(st.f + fx.faithTarget, 0.001, 0.995); }
  if (fx.faithAll) for (const r of REGIONS) if (s.regions[r.id].reached) s.regions[r.id].f = clamp(s.regions[r.id].f + fx.faithAll, 0.001, 0.995);
  if (fx.endPersecution && t) s.regions[t].persecution = 0;
  if (fx.persecute && t && s.day >= s.regions[t].shieldUntil) s.regions[t].persecution = Math.max(s.regions[t].persecution, Math.round(fx.persecute * (1 - mods(s).persRes * 0.6)));
  if (fx.tension) addTension(s, fx.tension);
  if (fx.close && t) { s.regions[t].closed = Math.max(s.regions[t].closed, fx.close); if (fx.underground) s.regions[t].hidden = true; }
  if (fx.closeRegions) { const until = fx.closeUntil ? dayForYear(s.scenario, fx.closeUntil) - s.day : 300; if (until > 0) for (const id of fx.closeRegions) { s.regions[id].closed = Math.max(s.regions[id].closed, until); if (fx.underground) s.regions[id].hidden = true; } }
  if (fx.openRegions) for (const id of fx.openRegions) { s.regions[id].closed = 0; s.regions[id].hidden = false; }
  if (fx.war && t) s.regions[t].war = Math.max(s.regions[t].war, Math.round(fx.war * (1 - mods(s).persRes * 0.4)));
  if (fx.schism && t) s.regions[t].schism = Math.max(s.regions[t].schism, fx.schism);
  if (fx.spreadBuff) s.buff = { amount: fx.spreadBuff, until: s.day + (fx.buffDays ?? 90) };
  if (fx.reachNew) { const m = mods(s); const opts = REGIONS.filter((r) => canPlant(s, r.id, m)); const pick = opts.length ? opts[Math.floor(rand(s) * opts.length)] : undefined; if (pick) { s.regions[pick.id].reached = true; s.regions[pick.id].f = 0.01; news(s, 'Missionaries reach ' + pick.name + '.'); } else addGrace(s, 3); }
  s.seenEvents.push(e.id); s.stats.events++; news(s, e.title + ': ' + e[choice].label.toLowerCase() + '.'); s.pending = null; return true;
}
export function canAfford(s: GameState, choice: 'a' | 'b'): boolean { const e = eventDef(s); if (!e) return false; const g = e[choice].fx.grace ?? 0; return g >= 0 || s.grace >= -g; }
export function collectSpark(s: GameState, id: number): number { const k = s.sparks.find((x) => x.id === id); if (!k || s.status !== 'playing') return 0; s.sparks = s.sparks.filter((x) => x.id !== id); addGrace(s, k.value); s.stats.sparks++; return k.value; }

export function score(s: GameState): number {
  const dm = { pilgrim: 0.8, missionary: 1, apostle: 1.15 }[s.difficulty];
  if (s.status !== 'won') return Math.round(clamp(regionAvgPct(s) * 50 + litCount(s) * 2, 0, 60) * dm);
  const par = scen(s).parDays; const speed = clamp(1 - (s.day - par) / (par * 2), 0, 1); return Math.round(clamp((55 + speed * 25 + (100 - s.stats.peakDrift) * 0.2) * dm, 0, 100));
}
export function rank(s: GameState): string { const sc = score(s); return [...RANKS].reverse().find((r) => sc >= r.min)!.name; }
export function shareText(s: GameState): string {
  const res = s.status === 'won' ? (scen(s).calendar ? 'I illuminated the whole world in ' + Math.round(s.day / 365 * 10) / 10 + ' years' : 'I carried the Gospel from AD 33 to ' + yearLabel(dateOf(s).y) + ' and illuminated the whole world') : 'I lit ' + litCount(s) + ' of 14 regions';
  return 'Spread the Gospel: ' + res + ' and earned the rank ' + rank(s) + '. Can you spread the light faster?';
}
export const GIFT_IDS = GIFTS.map((g) => g.id);
