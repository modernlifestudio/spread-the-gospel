/** Spread the Gospel simulation: pure TypeScript, deterministic per seed, no UI imports. One tick = one day in calendar modes; in The Great Commission each tick advances history at an era-paced rate. */
import { BASE_MODS, WORKS, DIFFICULTIES, ERAS, ERA_IDX, EVENTS, FEASTS, GIFTS, GIFT_BY_ID, MISSIONS, ORIGIN_BY_ID, REGIONS, REGION_BY_ID, RANKS, SCENARIO_BY_ID, type Difficulty, type EraDef, type EventDef, type MissionId, type Mods, type RegionId, type ScenarioId } from '../content/data';
import { REGION_DOTS } from '../content/mapdots';
import { fxParts } from '../content/events';
import type { CouncilState } from './councils';
import { afterCompanionMission, companionDiscountCost, companionGrowth, missionCompanions, tickCompanions, travelBlock, travelParty, type CompanionState } from './companions';

export interface RegionState { f: number; reached: boolean; persecution: number; lit: boolean; litDay?: number; firstLitDay?: number; mile: number; boostUntil: number; shieldUntil: number;
  /** Days left with borders closed (Iron Curtain style): no land, sea or air routes in or out, no planting, slower growth. */ closed: number; /** Believers organised an underground Church: closure hurts less. */ hidden?: boolean;
  /** Days left of holy war: faith erodes, growth stalls, roads are cut. */ war: number; /** Days left of schism: growth halves and the region stops passing faith on. */ schism: number;
  /** Days left of a rival movement: it draws people away and feeds Drift until answered. */ rival: number; /** Day the next Prayer Vigil is allowed here. */ vigilDay?: number; }
export interface Spark { id: number; region: RegionId; dot: number; value: number; expires: number; blessed: boolean; }
export interface Route { from: RegionId; to: RegionId; kind: 'land' | 'sea' | 'air' | 'digital' | 'mission'; day: number; }
export interface GameState {
  v: 4; seed: number; rng: number; day: number; scenario: ScenarioId; difficulty: Difficulty; origin: string;
  grace: number; graceFrac: number; drift: number; /** Opposition 0-100: rises as faith grows in hostile lands and with provocative choices; when it boils over, opposing forces push back. */ tension: number; regions: Record<RegionId, RegionState>; owned: string[];
  sparks: Spark[]; nextSpark: number; ticker: { day: number; text: string }[]; routes: Route[];
  pending: { id: string; region?: RegionId } | null; nextEvent: number; lastEvent: number; seenEvents: string[];
  era: number; eraNotice: number | null; feastIdx: number;
  buff: { amount: number; until: number }; status: 'playing' | 'won' | 'lost';
  /** Gifts closed off for good by choices; gifts made half price by choices. */ locked: string[]; discounts: string[];
  /** Mission stance: Quiet keeps a low profile, Bold spreads fast and draws attention. */ stance: Stance; stanceDay: number; /** Levels bought in each repeatable work. */ works?: Record<string, number>; /** Day Go to Ground is next allowed. */ lowDay?: number;
  /** Travelling missionary and companions (1.2.0). Absent in saved journeys from earlier versions until the player uses them. */ companions?: CompanionState;
  /** Church councils convened and concluded (1.3.0). Absent in saved journeys from earlier versions until the player convenes one. */ councils?: CouncilState;
  stats: { sparks: number; graceEarned: number; events: number; peakDrift: number; feasts: number; missions: number; eraDays: number[]; decisions?: number[]; pushbacks: number; peakTension: number; closures: number; schisms: number; rivals: number };
}
export type Stance = 'quiet' | 'steady' | 'bold';
export const STANCES: { id: Stance; name: string; line: string }[] = [
  { id: 'quiet', name: 'Quiet', line: 'Spread 25% slower; Opposition builds half as fast and settles faster.' },
  { id: 'steady', name: 'Steady', line: 'No bonus, no penalty.' },
  { id: 'bold', name: 'Bold', line: 'Spread 25% faster and more Sparks; Opposition builds 70% faster.' },
];
export const TICK_MS = { 1: 400, 2: 200 } as const;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function rand(s: GameState): number { let t = (s.rng = (s.rng + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const dotCount = (r: RegionId) => (REGION_DOTS[r]?.length ?? 0) / 2;
export const diff = (s: GameState) => DIFFICULTIES.find((d) => d.id === s.difficulty)!;
/** 19 Dec fixes (Tom): Pilgrim is the gentle level, so prices rise more slowly, Grace comes in faster, Drift rises more slowly and Drift-lowering actions work harder there. Other levels are unchanged (1). */
const PILGRIM = { tax: 0.6, income: 1.2, drift: 0.85, driftTools: 1.5 };
const pilgrim = (s: GameState) => s.difficulty === 'pilgrim';
const eraTax = (s: GameState) => (pilgrim(s) ? PILGRIM.tax : s.difficulty === 'missionary' ? (s.era >= 4 ? 0.78 : s.era >= 3 ? 0.84 : 1) : (s.era >= 4 ? 0.78 : s.era >= 3 ? 0.80 : 1));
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
  for (const r of REGIONS) { const f0 = sc.startFaith?.[r.id] ?? 0; regions[r.id] = { f: f0, reached: f0 > 0, persecution: 0, lit: false, mile: Math.floor(f0 * 4), boostUntil: 0, shieldUntil: 0, closed: 0, war: 0, schism: 0, rival: 0 }; }
  regions[origin.region].f = Math.max(regions[origin.region].f, 0.02); regions[origin.region].reached = true;
  const era = eraIndexForYear(sc.startYear);
  const s: GameState = { v: 4, seed, rng: seed, day: 0, scenario, difficulty: o.difficulty ?? 'missionary', origin: origin.id, grace: 4 + (origin.grace ?? 0), graceFrac: 0, drift: sc.driftStart, tension: sc.calendar ? 20 : 5,
    regions, owned: [], sparks: [], nextSpark: 1, ticker: [], routes: [], pending: null, nextEvent: 70, lastEvent: 0, seenEvents: [], era, eraNotice: null, feastIdx: 0, buff: { amount: 0, until: 0 }, status: 'playing', locked: [], discounts: [], stance: 'steady', stanceDay: -99,
    stats: { sparks: 0, graceEarned: 0, events: 0, peakDrift: sc.driftStart, feasts: 0, missions: 0, eraDays: [0], decisions: [], pushbacks: 0, peakTension: 0, closures: 0, schisms: 0, rivals: 0 } };
  s.sparks.push({ id: s.nextSpark++, region: origin.region, dot: clearDot(s, origin.region, 0), value: 2, expires: 45, blessed: false }); s.nextEvent = 55;
  news(s, 'A small community of believers gathers in ' + origin.city + '. The mission begins.');
  return s;
}
export function news(s: GameState, text: string) { s.ticker.unshift({ day: s.day, text }); if (s.ticker.length > 40) s.ticker.length = 40; }

export function mods(s: GameState): Mods {
  const m: Mods = { ...BASE_MODS }; const add = (p: Partial<Mods>) => { for (const k of Object.keys(p) as (keyof Mods)[]) m[k] += p[k] ?? 0; };
  add(ORIGIN_BY_ID[s.origin]?.mods ?? {}); for (const id of s.owned) add(GIFT_BY_ID[id]?.mods ?? {}); for (const w of WORKS) { const n = s.works?.[w.id] ?? 0; if (n) for (const k of Object.keys(w.mods) as (keyof Mods)[]) m[k] += (w.mods[k] ?? 0) * n; }
  if (s.day < s.buff.until) m.spread += s.buff.amount;
  if (scen(s).oceanicFree) m.oceanic = 1;
  if (s.stance === 'bold') { m.spread += TUNE.boldSpread; m.notice += TUNE.boldNotice; m.sparkRate += 0.15; } else if (s.stance === 'quiet') { m.spread -= TUNE.quietSpread; m.notice -= 0.5; m.calm += 0.6; }
  m.notice = Math.max(m.notice, -0.75); m.calm = Math.max(m.calm, 0); m.pierce = Math.min(m.pierce, 0.9); m.spread = Math.max(m.spread, 0.4); m.secRes = Math.max(m.secRes, 0); m.keep = Math.max(m.keep, -0.3); m.sparkRate = Math.max(m.sparkRate, -0.5);
  m.secRes = Math.min(m.secRes, 0.85); m.persRes = Math.min(m.persRes, 0.9); m.driftSlow = Math.min(m.driftSlow, 0.7); m.keep = Math.min(m.keep, 0.8); m.oceanic = Math.min(1, m.oceanic);
  return m;
}
/** Price rises with every gift owned and every region lit (success makes everything dearer), halved by a discount won in an event. 19 Dec: on Pilgrim the rise is gentler so later gifts stay affordable. */
export function giftCost(s: GameState, id: string): number { const g = GIFT_BY_ID[id]; if (!g) return 999; const tax = eraTax(s); const c = g.cost + Math.round((s.owned.length * TUNE.ce + litCount(s) * TUNE.litTax) * tax); return s.discounts.includes(id) ? Math.ceil(c / 2) : c; }
/** Technology gifts need their invention: the era they belong to must have begun. Everything else is unlocked by the state of the world. */
export function giftEraOpen(s: GameState, id: string): boolean { const g = GIFT_BY_ID[id]; return !!g && (!g.tech || ERA_IDX[g.era] <= s.era); }
export function bestFaith(s: GameState): number { return Math.max(...REGIONS.map((r) => s.regions[r.id].f)); }
export const reachedCount = (s: GameState) => REGIONS.filter((r) => s.regions[r.id].reached).length;
/** Each unlock condition with its target, where the world stands now, and whether it is met. */
export function giftGates(s: GameState, id: string): { label: string; ok: boolean }[] {
  const g = GIFT_BY_ID[id]; if (!g) return []; const q = g.gate; const out: { label: string; ok: boolean }[] = []; const p = (v: number) => Math.round(v * 100) + '%';
  { const y = Math.max(ERAS[ERA_IDX[g.era]].startYear, q.year ?? 0); if (y > 33) out.push({ label: 'Requires year ' + (y < 1000 ? 'AD ' + y : String(y)) + ' (now ' + yearLabel(Math.floor(yearOf(s))) + ')', ok: yearOf(s) >= y }); }
  if (q.anyFaith !== undefined) out.push({ label: 'Faith ' + p(q.anyFaith) + ' in one region (best ' + p(bestFaith(s)) + ')', ok: bestFaith(s) >= q.anyFaith });
  if (q.avgFaith !== undefined) out.push({ label: 'World faith ' + p(q.avgFaith) + ' (now ' + p(regionAvgPct(s)) + ')', ok: regionAvgPct(s) >= q.avgFaith });
  if (q.lit !== undefined) out.push({ label: q.lit + ' regions illuminated (now ' + litCount(s) + ')', ok: litCount(s) >= q.lit });
  if (q.reached !== undefined) out.push({ label: q.reached + ' regions reached (now ' + reachedCount(s) + ')', ok: reachedCount(s) >= q.reached });
  if (q.oppAbove !== undefined) out.push({ label: 'Opposition ' + q.oppAbove + ' or more (now ' + Math.round(s.tension) + ')', ok: s.tension >= q.oppAbove });
  if (q.oppBelow !== undefined) out.push({ label: 'Opposition below ' + q.oppBelow + ' (now ' + Math.round(s.tension) + ')', ok: s.tension < q.oppBelow });
  for (const r of g.requires) out.push({ label: 'Needs ' + GIFT_BY_ID[r].name, ok: s.owned.includes(r) });
  return out;
}
/** The gift that already took this one's place in an either-or set, if any. */
export function excludedBy(s: GameState, id: string): string | undefined { const g = GIFT_BY_ID[id]; if (!g?.excl) return undefined; return s.owned.find((o) => o !== id && GIFT_BY_ID[o]?.excl === g.excl); }
export function giftAvailable(s: GameState, id: string): boolean { const g = GIFT_BY_ID[id]; if (!g || s.locked.includes(id) || excludedBy(s, id)) return false; return giftGates(s, id).every((x) => x.ok); }
export function canBuy(s: GameState, id: string): boolean { return s.status === 'playing' && !s.owned.includes(id) && giftAvailable(s, id) && s.grace >= giftCost(s, id); }
export function buy(s: GameState, id: string): boolean {
  if (!canBuy(s, id)) return false; const g = GIFT_BY_ID[id]; s.grace -= giftCost(s, id); s.owned.push(id);
  if (g.driftNow) s.drift = clamp(s.drift + g.driftNow * (g.driftNow < 0 && pilgrim(s) ? PILGRIM.driftTools : 1), 0, 100);
  if (g.excl) for (const o of GIFTS) if (o.excl === g.excl && o.id !== id) news(s, o.name + ' is closed off by this choice.');
  news(s, g.name + ' takes root across the mission.'); return true;
}
export function workLevel(s: GameState, id: string): number { return s.works?.[id] ?? 0; }
export function workMax(s: GameState): number { return Math.min(10, 2 + 2 * s.era); }
export function workCost(s: GameState, id: string): number { const w = WORKS.find((x) => x.id === id)!; return w.base + Math.round((workLevel(s, id) * TUNE.workStep + litCount(s) * TUNE.litTax) * eraTax(s)); }
export function canWork(s: GameState, id: string): boolean { return s.status === 'playing' && workLevel(s, id) < workMax(s) && s.grace >= workCost(s, id); }
export function buyWork(s: GameState, id: string): boolean { if (!canWork(s, id)) return false; s.grace -= workCost(s, id); (s.works ??= {})[id] = workLevel(s, id) + 1; news(s, WORKS.find((x) => x.id === id)!.name + ' reaches level ' + s.works[id] + '.'); return true; }
export function regionAvgPct(s: GameState): number { let p = 0, t = 0; for (const r of REGIONS) { p += s.regions[r.id].f * r.pop; t += r.pop; } return p / t; }
export const litCount = (s: GameState) => REGIONS.filter((r) => s.regions[r.id].lit).length;
export function receptivity(s: GameState, id: RegionId, m = mods(s)): number { const r = REGION_BY_ID[id]; const sec = r.secular * eraOf(s).secScale; return clamp((1 - sec * (1 - m.secRes)) * (1 + m.poor * (1 - r.wealth) + m.rich * r.wealth), 0.05, 2.5); }
/** Apostle keeps its late-game challenge: in The Great Commission, Apostle does not take the 28 Dec ~30% Secular Drift relief on Eras 3 to 5 (Tom, Option 2, 28 Dec 2026). 1.4 x the relieved drift is about the pre-relief Apostle drift. Pilgrim and Missionary keep the full relief. */
export const APOSTLE_LATE_DRIFT = 1.4;
const apostleLate = (s: GameState) => (s.difficulty === 'apostle' && s.scenario === 'campaign' && s.era >= 2 ? APOSTLE_LATE_DRIFT : 1);
export function driftRate(s: GameState, m = mods(s)): number {
  const sc = scen(s); const g = regionAvgPct(s); const e = eraOf(s);
  return (sc.eraDrift?.[s.era] ?? e.driftBase) * TUNE.db * (1 + TUNE.driftFaith * g) * sc.driftMult * diff(s).driftMult * apostleLate(s) * (pilgrim(s) ? PILGRIM.drift : 1) * (1 - m.driftSlow) * (1 + TUNE.oppDrift * s.tension / 100);
}
/** Opposition tiers, like a cure that only gets funded once the world notices you. */
export function oppTier(s: GameState): { n: 0 | 1 | 2 | 3; name: string; line: string } {
  const t = s.tension; if (t >= 75) return { n: 3, name: 'Purge', line: 'Coordinated crackdowns: borders slam shut, rivals rise and Drift accelerates.' };
  if (t >= 50) return { n: 2, name: 'Crackdown', line: 'Hostile regions close borders where faith is growing; persecution is frequent.' };
  if (t >= 25) return { n: 1, name: 'Watchful', line: 'Rulers are watching. Fast growth in hostile lands may close their borders.' };
  return { n: 0, name: 'Unnoticed', line: 'You are flying under the radar.' };
}
/** Switch stance (2 Grace, at most once every 20 days). */
export function canSetStance(s: GameState, st: Stance): boolean { return s.status === 'playing' && st !== s.stance && s.day - s.stanceDay >= 20 && s.grace >= 2; }
export function setStance(s: GameState, st: Stance): boolean { if (!canSetStance(s, st)) return false; s.grace -= 2; s.stance = st; s.stanceDay = s.day; news(s, 'The mission turns ' + st + '.'); return true; }
/** Tuned by scripts/balance.ts (40 runs per difficulty). */
/** Global balance knobs, tuned with scripts/tune.ts and scripts/balance.ts. */
/** Build 4: Plant a Mission and Persecution Shield now each ease Secular Drift, and missions escalate in cost more gently, so thoughtful regional play beats buying a gift every month (Apostle quirk fix). */
/** Build 6: steeper gift costs (you can no longer afford everything), Opposition and opposing forces, closed borders, holy wars and schisms. */
export const TUNE = { driftFaith: 1, db: 0.72, ce: 0.85, plantDrift: 4, plantF: 0.012, missionScale: 0.25, shieldDrift: 4,
  /** Opposition: build-up per tick from faith in hostile lands, natural calming, threshold and chance of a pushback card. */
  tRise: 0.03, tDecay: 0.025, pushAt: 30, pushP: 0.0008, pushGap: 30, eventMin: 65, eventSpan: 35,
  /** Growth multipliers under closed borders, war and schism; faith lost per day in war; growth bonus per strong neighbour. */
  closedG: 0.4, warG: 0.25, schismG: 0.5, warLoss: 0.0018, neighbourBonus: 0.07,
  /** Extra growth per era so Christendom still lights its first regions under pressure. */ eraG: [1.1, 1.3, 1, 1, 1] as number[],
  /** Build 7: success tax on prices, Drift acceleration from Opposition (like cure funding rising with severity), stance, and the chances of dynamic border closures, schisms and rival movements. */
  litTax: 1, oppDrift: 0.3, litNotice: 5, boldSpread: 0.25, boldNotice: 0.7, quietSpread: 0.25, closeP: 0.003, schismP: 0.0003, rivalP: 0.0004, graceScale: 0.3, sparkP: 0.055, incomeMul: 0.75, lateIncome: 0.08, workStep: 5, vigilF: 0.012, vigilRel: 0.05, vigilNotice: 1.5 };
/** Opposition build-up by era: Roman persecution, rival empires, totalitarian regimes, digital controls, surveillance. */
const ERA_TENSION = [1.1, 1, 1.25, 1.05, 1];
/** Decision log: ticks at which the player faced an event or era card (for pacing checks). */
export function decisionDays(s: GameState): number[] { return s.stats.decisions ?? []; }
/** Can a sea link join these two regions right now? */
function seaOk(a: RegionId, b: RegionId, m: Mods) { const A = REGION_BY_ID[a], B = REGION_BY_ID[b]; if (!A.sea || !B.sea) return false; return !(A.newWorld || B.newWorld) || m.oceanic > 0; }

// Regional Missions
/** Planting in a hostile land costs more; every mission makes the next a little dearer. */
function baseMissionCost(s: GameState, k: MissionId, id?: RegionId): number { if (k === 'vigil') return 0; if (k === 'lielow') return 1 + Math.floor(s.era / 2); const extra = k === 'plant' && id ? Math.round(REGION_BY_ID[id].hostility * 6) : 0; return MISSIONS[k].base + extra + Math.floor(s.stats.missions * TUNE.missionScale * eraTax(s)); }
export function missionCost(s: GameState, k: MissionId, id?: RegionId): number { return companionDiscountCost(s, k, id, baseMissionCost(s, k, id)); }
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
  if (k === 'debate') return st.reached && st.rival > 0;
  if (k === 'vigil') return st.reached && !st.lit && st.closed === 0 && s.tension < 50 && s.day >= (st.vigilDay ?? 0);
  if (k === 'lielow') return st.reached && s.tension >= 10 && s.day >= (s.lowDay ?? 0);
  return st.reached && (st.persecution > 0 || s.day >= st.shieldUntil);
}
export function canMission(s: GameState, k: MissionId, id: RegionId): boolean { return missionAvailable(s, k, id) && s.grace >= missionCost(s, k, id); }
export function runMission(s: GameState, k: MissionId, id: RegionId): boolean {
  if (!canMission(s, k, id)) return false; const helpers = missionCompanions(s, k, id); s.grace -= missionCost(s, k, id); if (k !== 'vigil' && k !== 'lielow') s.stats.missions++; const st = s.regions[id]; const r = REGION_BY_ID[id];
  if (k === 'plant') { st.reached = true; st.f = Math.max(st.f, TUNE.plantF); const from = REGIONS.find((o) => s.regions[o.id].reached && o.id !== id && o.neighbours.includes(id)) ?? REGIONS.find((o) => s.regions[o.id].reached && o.id !== id)!; s.routes.unshift({ from: from.id, to: id, kind: 'mission', day: s.day }); if (s.routes.length > 20) s.routes.length = 20; if (TUNE.plantDrift) s.drift = clamp(s.drift - TUNE.plantDrift * (pilgrim(s) ? PILGRIM.driftTools : 1), 0, 100); addNotice(s, 3 + r.hostility * 10); news(s, 'Missionaries plant the first community in ' + r.name + '.'); }
  else if (k === 'boost') { st.boostUntil = s.day + MISSIONS.boost.days; addNotice(s, 1 + r.hostility * 5); news(s, 'A Local Mission Boost fires up the faithful in ' + r.name + '.'); }
  else if (k === 'peace') { st.war = 0; st.schism = 0; addTension(s, -18); news(s, 'Peace envoys travel to ' + r.name + '. Tempers cool.'); }
  else if (k === 'debate') { st.rival = 0; st.f = clamp(st.f + 0.02, 0.001, 0.995); s.drift = clamp(s.drift - (pilgrim(s) ? 0 : s.difficulty === 'apostle' ? 0.3 : 1.0), 0, 100); addTension(s, 2); news(s, 'Honest answers win back the curious in ' + r.name + '.'); }
  else if (k === 'vigil') { st.vigilDay = s.day + MISSIONS.vigil.days; st.f = clamp(st.f + Math.min(TUNE.vigilF, st.f * TUNE.vigilRel) * (1 - r.hostility * 0.5), 0.001, 0.995); addNotice(s, TUNE.vigilNotice + r.hostility * 6); news(s, 'A candlelit vigil draws crowds in ' + r.name + '.'); }
  else if (k === 'lielow') { s.lowDay = s.day + MISSIONS.lielow.days; addTension(s, -7); st.f = clamp(st.f - 0.01, 0.001, 0.995); s.drift = clamp(s.drift + 1.5, 0, 100); news(s, 'Believers lie low. The authorities lose interest for now.'); }
  else if (k === 'open') { st.closed = 0; addTension(s, 4); news(s, 'Patient diplomacy reopens the borders of ' + r.name + '.'); }
  else { st.persecution = 0; st.shieldUntil = s.day + MISSIONS.shield.days; if (TUNE.shieldDrift) s.drift = clamp(s.drift - TUNE.shieldDrift * (pilgrim(s) ? PILGRIM.driftTools : 1), 0, 100); addTension(s, -3); news(s, 'A Persecution Shield protects believers in ' + r.name + '.'); }
  afterCompanionMission(s, k, id, helpers);
  return true;
}

export function partyTravelBlock(s: GameState, to: RegionId): string { return travelBlock(s, to, mods(s)); }
export function travelWithCompanions(s: GameState, to: RegionId, full: boolean): boolean { return travelParty(s, to, mods(s), full); }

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
/** Attention the player draws: scaled by notice (bold gifts, stance) and difficulty. */
export function addNotice(s: GameState, n: number, m = mods(s)) { addTension(s, n * Math.max(0.2, 1 + m.notice)); }
function addGrace(s: GameState, n: number) { s.grace += n; if (n > 0) s.stats.graceEarned += n; }
function pickWeighted<T>(s: GameState, items: T[], w: (t: T) => number): T | undefined { const tot = items.reduce((a, t) => a + Math.max(0, w(t)), 0); if (tot <= 0) return undefined; let x = rand(s) * tot; for (const t of items) { x -= Math.max(0, w(t)); if (x <= 0) return t; } return items[items.length - 1]; }
export const ERA_BONUS = 5;

export function tick(s: GameState): void {
  if (s.status !== 'playing' || s.pending || s.eraNotice !== null) return;
  const previousYear = s.companions ? yearOf(s) : 0;
  s.day++;
  if (s.companions) tickCompanions(s, previousYear);
  // 0. Era progression
  const ei = eraIndexForYear(yearOf(s)); if (ei > s.era) { s.era = ei; s.eraNotice = ei; s.stats.eraDays[ei] = s.day; addGrace(s, ERA_BONUS); news(s, 'A new era dawns: ' + ERAS[ei].name + '. New gifts are ready.'); }
  const m = mods(s); const df = diff(s); const sc = scen(s); const era = eraOf(s);
  // 1. Growth within reached regions
  for (const r of REGIONS) {
    const st = s.regions[r.id]; if (!st.reached) continue;
    let g = 0.0023 * (TUNE.eraG[s.era] ?? 1) * (sc.eraGrowth?.[s.era] ?? era.growth) * (sc.growthMult ?? 1) * m.spread * df.growth * receptivity(s, r.id, m);
    if (s.day < st.boostUntil) g *= 1 + MISSIONS.boost.amount;
    if (s.companions) g *= companionGrowth(s, r.id);
    let strong = 0; for (const n of r.neighbours) if (s.regions[n].f >= 0.25) strong++; g *= 1 + Math.min(4, strong) * TUNE.neighbourBonus;
    g *= 1 - 0.4 * r.hostility * (s.tension / 100) * (1 - m.persRes * 0.5);
    if (st.rival > 0) { g *= 0.6; st.f -= st.f * 0.0012 * (1 - m.secRes * 0.5); s.drift = clamp(s.drift + 0.004, 0, 100); if (--st.rival === 0) news(s, 'The rival movement in ' + r.name + ' fades.'); }
    if (st.closed > 0) { g *= Math.min(0.9, TUNE.closedG + (st.hidden ? 0.25 : 0) + 0.3 * m.persRes + 0.5 * m.pierce); if (--st.closed === 0) { st.hidden = false; news(s, 'The borders of ' + r.name + ' open again.'); } }
    if (st.war > 0) { g *= TUNE.warG; st.f -= st.f * TUNE.warLoss * (1 - m.persRes * 0.5); if (--st.war === 0) news(s, 'The fighting ends in ' + r.name + '. Pilgrims return.'); }
    if (st.schism > 0) { g *= TUNE.schismG; if (--st.schism === 0) news(s, 'The divided faithful of ' + r.name + ' are reconciled.'); }
    if (st.persecution > 0) { g *= 0.2 + 0.8 * m.persRes; st.f -= st.f * 0.0012 * (1 - m.persRes); st.persecution--; if (st.persecution === 0) news(s, 'Persecution eases in ' + r.name + '. Churches reopen.'); }
    st.f += g * Math.max(st.f, 0.004) * (1 - st.f);
    st.f -= st.f * Math.pow(s.drift / 100, 2) * 0.0035 * r.secular * era.secScale * (1 - m.keep);
    st.f = clamp(st.f, 0.001, 0.995);
    const mile = Math.floor(st.f * 4); if (mile > st.mile) { st.mile = mile; if (mile >= 1 && mile <= 2) news(s, MILESTONE[mile](r.name)); }
    if (!st.lit && st.f >= df.target) { st.lit = true; st.litDay = s.day; if (st.firstLitDay === undefined) st.firstLitDay = s.day; news(s, r.name + ' is illuminated! ' + r.patron + ' is named its patron.'); addGrace(s, 4); addNotice(s, TUNE.litNotice * (0.5 + r.hostility * 2), m); }
    else if (st.lit && st.f < df.target - 0.05) { st.lit = false; news(s, 'Faith is cooling in ' + r.name + '.'); }
    if (st.persecution === 0 && s.day >= st.shieldUntil && st.f > 0.03 && rand(s) < 0.0008 * r.hostility * sc.persMult * era.persMult * (1 - m.persRes * 0.5) * (0.5 + s.tension / 50)) { s.stats.pushbacks++; st.persecution = Math.round((60 + rand(s) * 70) * (1 - m.persRes * 0.6)); news(s, 'Persecution wave in ' + r.name + ': believers meet in secret.'); }
  }
  // 2. Transmission to unreached regions
  for (const r of REGIONS) {
    const st = s.regions[r.id]; if (st.reached) continue; const shut = st.closed > 0 || st.war > 0;
    let best: { from: RegionId; kind: Route['kind']; p: number } | null = null; let p = 0;
    for (const o of REGIONS) {
      const so = s.regions[o.id]; if (!so.reached || so.f < 0.02 || so.schism > 0) continue; const blocked = shut || so.closed > 0;
      const parts: [Route['kind'], number][] = blocked ? [['digital', m.digital * (0.25 + 0.5 * m.pierce)]] : [['land', o.neighbours.includes(r.id) && so.war === 0 ? m.land : 0], ['sea', seaOk(o.id, r.id, m) ? m.sea : 0], ['air', o.air && r.air ? m.air : 0], ['digital', m.digital * 0.5]];
      for (const [kind, k] of parts) { const q = so.f * k; p += q; if (q > 0 && (!best || q > best.p)) best = { from: o.id, kind, p: q }; }
    }
    if (best && rand(s) < p) { st.reached = true; st.f = 0.004; addNotice(s, 2 + REGION_BY_ID[r.id].hostility * 8, m); s.routes.unshift({ from: best.from, to: r.id, kind: best.kind, day: s.day }); if (s.routes.length > 20) s.routes.length = 20; news(s, ARRIVAL[best.kind](REGION_BY_ID[best.from].name, r.name)); }
  }
  // 2b. Opposition: builds where faith grows in hostile lands, calms over time
  let hostileFaith = 0; for (const r of REGIONS) { const st = s.regions[r.id]; if (st.reached) hostileFaith += st.f * r.hostility; }
  addNotice(s, TUNE.tRise * hostileFaith * (ERA_TENSION[s.era] ?? 1) * (sc.persMult ?? 1), m); addTension(s, -TUNE.tDecay * (1 + m.persRes + m.calm));
  // 2c. Opposing forces respond to your success: closures where faith grows in hostile lands, schisms in big churches, rival movements in secular ones
  const tier = oppTier(s).n;
  for (const r of REGIONS) {
    const st = s.regions[r.id]; if (!st.reached) continue;
    if (tier >= 1 && st.closed === 0 && r.hostility >= 0.3 && st.f > 0.05 && rand(s) < TUNE.closeP * r.hostility * ((s.tension - 20) / 50) * (tier >= 3 ? 1.6 : 1)) { st.closed = Math.round(140 + rand(s) * 120); st.hidden = false; s.stats.closures++; s.stats.pushbacks++; news(s, 'Alarmed by the growing faith, ' + r.name + ' closes its borders.'); }
    if (st.schism === 0 && st.f > 0.3 && rand(s) < TUNE.schismP * Math.max(0, 1 + m.schismRisk) * (0.3 + s.tension / 100)) { st.schism = Math.round(150 + rand(s) * 100); s.stats.schisms++; s.stats.pushbacks++; news(s, 'Bitter disputes split the faithful of ' + r.name + '.'); }
    if (s.era >= 1 && st.rival === 0 && st.f > 0.2 && rand(s) < TUNE.rivalP * r.secular * era.secScale * (0.5 + s.drift / 100) * (tier >= 2 ? 1.5 : 1)) { st.rival = Math.round(200 + rand(s) * 100); s.stats.rivals++; s.stats.pushbacks++; news(s, RIVAL[Math.min(s.era, 4)] + ' ' + r.name + '.'); }
  }
  // 3. Drift
  s.drift = clamp(s.drift + driftRate(s, m), 0, 100); s.stats.peakDrift = Math.max(s.stats.peakDrift, s.drift);
  if (s.day % 160 === 0 && rand(s) < 0.5) { const hit = 2 + Math.round(rand(s) * 2); s.drift = clamp(s.drift + hit * (1 - m.driftSlow), 0, 100); news(s, (MISUNDERSTANDING[s.era] ?? MISUNDERSTANDING[3])[Math.floor(rand(s) * 2)]); }
  // 4. Grace: passive income and sparks
  const avg = regionAvgPct(s); s.graceFrac += (0.02 + 0.06 * avg + m.graceIncome) * TUNE.incomeMul * (pilgrim(s) ? PILGRIM.income * (1 + TUNE.lateIncome * s.era) : 1 + (s.difficulty === 'missionary' ? 0.05 * s.era + (s.era === 3 ? 0.15 : s.era >= 4 ? 0.14 : 0) : 0.01 * s.era + (s.era === 3 ? 0.10 : 0))); while (s.graceFrac >= 1) { s.graceFrac -= 1; addGrace(s, 1); }
  s.sparks = s.sparks.filter((k) => k.expires > s.day);
  const reached = REGIONS.filter((r) => s.regions[r.id].reached);
  if (s.sparks.length < 4 && rand(s) < TUNE.sparkP * (1 + m.sparkRate) * Math.min(1, 0.4 + reached.length / 5)) {
    const r = pickWeighted(s, reached, (x) => 0.3 + s.regions[x.id].f);
    if (r) { const blessed = rand(s) < 0.1; s.sparks.push({ id: s.nextSpark++, region: r.id, dot: sparkDot(s, r.id), value: (blessed ? 5 : 2) + m.sparkValue, expires: s.day + 30, blessed }); }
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
const RIVAL = ['A rival sect draws believers away in', 'A rival movement wins followers in', 'A rival ideology sweeps through', 'An online movement mocks the faith across', 'A slick new creed spreads through'];
const MISUNDERSTANDING = [
  ['Rumours about the Christians spread in the markets', 'Philosophers mock the new faith'],
  ['Worldly courts lose interest in prayer', 'Pamphlets spread confusion about the Church'],
  ['Newspapers declare faith old-fashioned', 'Commentators call religion a relic'],
  ['A wave of cynicism sweeps social media', 'Misleading headlines cause confusion about the Church'],
  ['Endless entertainment crowds out silence', 'Feeds fill with scorn for believers'],
];
export function litDotIndex(s: GameState, id: RegionId): number { const n = dotCount(id); const lit = Math.max(1, Math.floor(n * s.regions[id].f)); return Math.floor(rand(s) * Math.min(n, lit)); }
/** Region percentage labels are drawn over the map: a reached region's label sits just above its centre dot (52x22 pt), an unreached one's is a 22 pt dot on it.
 * Map units per screen point depend on screen size, so clear space is checked at the smallest scale the game uses (about 0.5 on a small phone). */
const LABEL_UNIT = 1 / 0.5;
const SORTED_DOTS: Partial<Record<RegionId, [number, number][]>> = {};
/** Dots of a region sorted from its centre outwards, the same order the map draws and indexes them in (src/ui/atlas.ts). */
function geoDots(id: RegionId): [number, number][] { return (SORTED_DOTS[id] ??= (() => { const f = REGION_DOTS[id] ?? []; const pts: [number, number][] = []; for (let i = 0; i < f.length; i += 2) pts.push([f[i], f[i + 1]]); const cx = pts.reduce((a, p) => a + p[0], 0) / (pts.length || 1), cy = pts.reduce((a, p) => a + p[1], 0) / (pts.length || 1); return pts.sort((a, b) => (a[0] - cx) ** 2 + (a[1] - cy) ** 2 - ((b[0] - cx) ** 2 + (b[1] - cy) ** 2)); })()); }
export function sparkClearOfLabels(s: GameState, region: RegionId, dot: number): boolean {
  const pts = geoDots(region); const d = pts[Math.min(dot, pts.length - 1)]; if (!d) return true; const rad = 17;
  for (const r of REGIONS) { const c = geoDots(r.id)[0]; if (!c) continue; const reached = s.regions[r.id].reached;
    const w = (reached ? 52 : 22) * LABEL_UNIT, h = 22 * LABEL_UNIT; const left = c[0] - w / 2, top = reached ? c[1] - 36 * LABEL_UNIT : c[1] - h / 2;
    const ix = Math.min(d[0] + rad, left + w) - Math.max(d[0] - rad, left), iy = Math.min(d[1] + rad, top + h) - Math.max(d[1] - rad, top);
    if (ix > 0 && iy > 0) return false; }
  return true;
}
/** Picks a lit dot for a new Spark, preferring one that is not hidden behind any region percentage label.
 * Uses the same single random draw as before, so the rest of the simulation is unchanged; if that dot is covered, the nearest clear lit dot is used instead. */
export function sparkDot(s: GameState, id: RegionId): number { return clearDot(s, id, litDotIndex(s, id)); }
/** Moves a Spark from the given dot to the nearest dot clear of the region labels, without drawing any random number. */
function clearDot(s: GameState, id: RegionId, first: number): number { if (sparkClearOfLabels(s, id, first)) return first;
  const n = dotCount(id); const lit = Math.min(n, Math.max(1, Math.floor(n * s.regions[id].f)));
  for (let d = 1; d < n; d++) for (const i of [first + d, first - d]) if (i >= 0 && i < lit && sparkClearOfLabels(s, id, i)) return i;
  // Nothing lit is clear yet: use the dot of the region nearest the first pick that is clear of labels, otherwise keep the first pick.
  for (let d = 1; d < n; d++) for (const i of [first + d, first - d]) if (i >= 0 && i < n && sparkClearOfLabels(s, id, i)) return i;
  return first;
}
const eraId = (s: GameState) => ERAS[s.era].id;
/** Mission pack events (1.1.0) only appear in their own pack scenario; every other event appears everywhere, as before. */
const inScenario = (s: GameState, e: EventDef) => !e.scenario || e.scenario === s.scenario;
function dueHistoric(s: GameState): EventDef | undefined {
  const y = yearOf(s); const sy = scen(s).startYear;
  return EVENTS.find((e) => e.year !== undefined && e.year <= y && e.year >= sy && eraIndexForYear(e.year) === s.era && inScenario(s, e) && !s.seenEvents.includes(e.id));
}
function pickEvent(s: GameState): EventDef | undefined {
  const pool = EVENTS.filter((e) => e.year === undefined && !e.region && !e.push && inScenario(s, e) && e.eras.includes(eraId(s)) && (e.target !== 'persecuted' || REGIONS.some((r) => s.regions[r.id].persecution > 0)));
  const fresh = pool.filter((e) => !s.seenEvents.includes(e.id)); if (!fresh.length) return undefined;
  return fresh[Math.floor(rand(s) * fresh.length)];
}
/** An opposing force card for this era, aimed at a hostile region where the faith has taken hold. Never repeats an event within a run. */
function pickPushback(s: GameState): EventDef | undefined {
  if (!hostileTargets(s).length) return undefined;
  const pool = EVENTS.filter((e) => e.push && e.eras.includes(eraId(s)));
  const fresh = pool.filter((e) => !s.seenEvents.includes(e.id)); if (!fresh.length) return undefined;
  return fresh[Math.floor(rand(s) * fresh.length)];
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
  const e = eventDef(s); if (!e) return false; const fx = e[choice].fx; const gr = eventGrace(s, fx.grace ?? 0);
  if (gr < 0 && s.grace < -gr) return false;
  if (gr) addGrace(s, gr);
  if (fx.lock) for (const id of fx.lock) if (!s.owned.includes(id) && !s.locked.includes(id)) s.locked.push(id);
  if (fx.discount && !s.discounts.includes(fx.discount)) s.discounts.push(fx.discount); if (fx.drift) s.drift = clamp(s.drift + fx.drift, 0, 100);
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
/** Event Grace grows with the era so choices stay weighty as prices rise. */
export function eventGrace(s: GameState, g: number): number { return g ? Math.round(g * (1 + TUNE.graceScale * s.era)) : 0; }
export function canAfford(s: GameState, choice: 'a' | 'b'): boolean { const e = eventDef(s); if (!e) return false; const g = eventGrace(s, e[choice].fx.grace ?? 0); return g >= 0 || s.grace >= -g; }
/** The gains and costs of a choice as shown on the card. */
export function choiceParts(s: GameState, choice: 'a' | 'b'): { pros: string[]; cons: string[] } { const e = eventDef(s); if (!e) return { pros: [], cons: [] }; return fxParts(e[choice].fx, { scale: 1 + TUNE.graceScale * s.era, name: (id) => GIFT_BY_ID[id]?.name ?? id }); }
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
