/** Spread the Gospel simulation: pure TypeScript, deterministic per seed, no UI imports. One tick = one day. */
import { BASE_MODS, DIFFICULTIES, EVENTS, FEASTS, GIFTS, GIFT_BY_ID, ORIGIN_BY_ID, REGIONS, REGION_BY_ID, RANKS, SCENARIO_BY_ID, type Difficulty, type EventDef, type Mods, type RegionId, type ScenarioId } from '../content/data';
import { REGION_DOTS } from '../content/mapdots';

export interface RegionState { f: number; reached: boolean; persecution: number; lit: boolean; litDay?: number; mile: number; }
export interface Spark { id: number; region: RegionId; dot: number; value: number; expires: number; blessed: boolean; }
export interface Route { from: RegionId; to: RegionId; kind: 'land' | 'sea' | 'air' | 'digital'; day: number; }
export interface GameState {
  v: 1; seed: number; rng: number; day: number; scenario: ScenarioId; difficulty: Difficulty; origin: string;
  grace: number; graceFrac: number; drift: number; regions: Record<RegionId, RegionState>; owned: string[];
  sparks: Spark[]; nextSpark: number; ticker: { day: number; text: string }[]; routes: Route[];
  pending: { id: string; region?: RegionId } | null; nextEvent: number; seenEvents: string[];
  buff: { amount: number; until: number }; status: 'playing' | 'won' | 'lost';
  stats: { sparks: number; graceEarned: number; events: number; peakDrift: number; feasts: number };
}
export const TICK_MS = { 1: 400, 2: 200 } as const;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function rand(s: GameState): number { let t = (s.rng = (s.rng + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const dotCount = (r: RegionId) => (REGION_DOTS[r]?.length ?? 0) / 2;
export const diff = (s: GameState) => DIFFICULTIES.find((d) => d.id === s.difficulty)!;

export function newGame(o: { origin: string; scenario?: ScenarioId; difficulty?: Difficulty; seed?: number }): GameState {
  const scenario = o.scenario ?? 'modern'; const sc = SCENARIO_BY_ID[scenario];
  const originId = sc.forcedOrigin ?? o.origin; const origin = ORIGIN_BY_ID[originId] ?? ORIGIN_BY_ID.rome;
  const seed = (o.seed ?? Math.floor(Math.random() * 1e9)) | 0;
  const regions = {} as Record<RegionId, RegionState>;
  for (const r of REGIONS) { const f0 = sc.startFaith?.[r.id] ?? 0; regions[r.id] = { f: f0, reached: f0 > 0, persecution: 0, lit: false, mile: Math.floor(f0 * 4) }; }
  regions[origin.region].f = Math.max(regions[origin.region].f, 0.02); regions[origin.region].reached = true;
  const s: GameState = { v: 1, seed, rng: seed, day: 0, scenario, difficulty: o.difficulty ?? 'missionary', origin: origin.id, grace: 4 + (origin.grace ?? 0), graceFrac: 0, drift: sc.driftStart,
    regions, owned: [], sparks: [], nextSpark: 1, ticker: [], routes: [], pending: null, nextEvent: 90, seenEvents: [], buff: { amount: 0, until: 0 }, status: 'playing',
    stats: { sparks: 0, graceEarned: 0, events: 0, peakDrift: sc.driftStart, feasts: 0 } };
  s.sparks.push({ id: s.nextSpark++, region: origin.region, dot: 0, value: 2, expires: 45, blessed: false });
  news(s, 'A small community of believers gathers in ' + origin.city + '. The mission begins.');
  return s;
}
export function news(s: GameState, text: string) { s.ticker.unshift({ day: s.day, text }); if (s.ticker.length > 40) s.ticker.length = 40; }

export function mods(s: GameState): Mods {
  const m: Mods = { ...BASE_MODS }; const add = (p: Partial<Mods>) => { for (const k of Object.keys(p) as (keyof Mods)[]) m[k] += p[k] ?? 0; };
  add(ORIGIN_BY_ID[s.origin]?.mods ?? {}); for (const id of s.owned) add(GIFT_BY_ID[id]?.mods ?? {});
  if (s.day < s.buff.until) m.spread += s.buff.amount;
  if (s.scenario === 'apostolic') { m.air = 0; m.digital = 0; }
  m.secRes = Math.min(m.secRes, 0.85); m.persRes = Math.min(m.persRes, 0.9); m.driftSlow = Math.min(m.driftSlow, 0.7); m.keep = Math.min(m.keep, 0.8);
  return m;
}
export function giftCost(s: GameState, id: string): number { const g = GIFT_BY_ID[id]; return g ? g.cost + Math.round(s.owned.length * 1.5) : 999; }
export function giftAvailable(s: GameState, id: string): boolean { const g = GIFT_BY_ID[id]; if (!g) return false; if (g.modernOnly && s.scenario === 'apostolic') return false; return g.requires.every((r) => s.owned.includes(r)); }
export function canBuy(s: GameState, id: string): boolean { return s.status === 'playing' && !s.owned.includes(id) && giftAvailable(s, id) && s.grace >= giftCost(s, id); }
export function buy(s: GameState, id: string): boolean {
  if (!canBuy(s, id)) return false; const g = GIFT_BY_ID[id]; s.grace -= giftCost(s, id); s.owned.push(id);
  if (g.driftNow) s.drift = clamp(s.drift + g.driftNow, 0, 100);
  news(s, HEADLINES[id] ?? g.name + ' takes root.'); return true;
}
const HEADLINES: Record<string, string> = {
  street: 'Street preachers draw crowds in market squares', parish: 'New parish churches open their doors', translations: 'Bible translated into 40 new languages',
  pilgrimage: 'Ancient pilgrimage routes are walked again', monasteries: 'Monks found new abbeys in quiet valleys', ships: 'Missionaries board ships and flights to distant lands',
  radio: 'Catholic radio reaches millions of homes', youth: 'A youth festival gathers a million young pilgrims', digital: 'Online missions reach a new generation',
  feeding: 'Parish kitchens feed the hungry in every city', rosary: 'Families take up the daily Rosary', schools: 'First parish school opens in a new region',
  hospitals: 'Catholic hospitals open to all who need care', family: 'Family prayer spreads from home to home', art: 'Sacred music fills concert halls',
  saints: 'Stories of the saints inspire new believers', retreats: 'Retreat houses are booked out for months', apologetics: 'Thoughtful books answer hard questions',
  dialogue: 'Faith leaders meet in friendship and dialogue', transparency: 'Charities publish open accounts and win back trust', inculturation: 'Local music and art carry the Gospel home',
  underground: 'House churches keep the faith alive in secret', synods: 'A synod of renewal ends with a call to mission', martyrs: 'The witness of martyrs inspires courage',
};
export function regionAvgPct(s: GameState): number { let p = 0, t = 0; for (const r of REGIONS) { p += s.regions[r.id].f * r.pop; t += r.pop; } return p / t; }
export const litCount = (s: GameState) => REGIONS.filter((r) => s.regions[r.id].lit).length;
export function receptivity(s: GameState, id: RegionId, m = mods(s)): number { const r = REGION_BY_ID[id]; return clamp((1 - r.secular * (1 - m.secRes)) * (1 + m.poor * (1 - r.wealth) + m.rich * r.wealth), 0.05, 2.5); }
export function driftRate(s: GameState, m = mods(s)): number {
  const sc = SCENARIO_BY_ID[s.scenario]; const g = regionAvgPct(s);
  const richLit = REGIONS.reduce((a, r) => a + (r.wealth > 0.7 ? s.regions[r.id].f : 0), 0);
  return (0.04 + s.day * 0.00004 + 0.17 * Math.pow(g, 1.2) + 0.014 * richLit) * sc.driftMult * diff(s).driftMult * (1 - m.driftSlow);
}
function easter(y: number): [number, number] { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * mm + 114) / 31), da = ((h + l - 7 * mm + 114) % 31) + 1; return [mo, da]; }
export function dateOf(s: GameState): { y: number; m: number; d: number } { const sy = SCENARIO_BY_ID[s.scenario].startYear; const dt = new Date(Date.UTC(2000, 0, 1) + s.day * 86400000); const y = sy + (dt.getUTCFullYear() - 2000); return { y, m: dt.getUTCMonth() + 1, d: dt.getUTCDate() }; }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function dateLabel(s: GameState): string { const { y, m, d } = dateOf(s); return d + ' ' + MONTHS[m - 1] + ' ' + (y < 1000 ? 'AD ' + y : y); }
function feastToday(s: GameState) {
  const { y, m, d } = dateOf(s); const ancient = s.scenario === 'apostolic';
  return FEASTS.filter((f) => { if (ancient && !f.ancient) return false; if (f.easterOffset !== undefined) { const [em, ed] = easter(y); const t = new Date(Date.UTC(2001, em - 1, ed) + f.easterOffset * 86400000); return t.getUTCMonth() + 1 === m && t.getUTCDate() === d; } return f.month === m && f.day === d; });
}
function addGrace(s: GameState, n: number) { s.grace += n; if (n > 0) s.stats.graceEarned += n; }
function pickWeighted<T>(s: GameState, items: T[], w: (t: T) => number): T | undefined { const tot = items.reduce((a, t) => a + Math.max(0, w(t)), 0); if (tot <= 0) return undefined; let x = rand(s) * tot; for (const t of items) { x -= Math.max(0, w(t)); if (x <= 0) return t; } return items[items.length - 1]; }

export function tick(s: GameState): void {
  if (s.status !== 'playing' || s.pending) return;
  s.day++; const m = mods(s); const df = diff(s); const sc = SCENARIO_BY_ID[s.scenario];
  // 1. Growth within reached regions
  for (const r of REGIONS) {
    const st = s.regions[r.id]; if (!st.reached) continue;
    let g = 0.0041 * m.spread * df.growth * receptivity(s, r.id, m);
    if (st.persecution > 0) { g *= 0.2 + 0.8 * m.persRes; st.f -= st.f * 0.0012 * (1 - m.persRes); st.persecution--; if (st.persecution === 0) news(s, 'Persecution eases in ' + r.name + '. Churches reopen.'); }
    st.f += g * Math.max(st.f, 0.004) * (1 - st.f);
    st.f -= st.f * Math.pow(s.drift / 100, 2) * 0.0035 * r.secular * (1 - m.keep);
    st.f = clamp(st.f, 0.001, 0.995);
    const mile = Math.floor(st.f * 4); if (mile > st.mile) { st.mile = mile; if (mile >= 1 && mile <= 2) news(s, MILESTONE[mile](r.name)); }
    if (!st.lit && st.f >= df.target) { st.lit = true; st.litDay = s.day; news(s, r.name + ' is illuminated! ' + r.patron + ' is named its patron.'); addGrace(s, 4); }
    else if (st.lit && st.f < df.target - 0.05) { st.lit = false; news(s, 'Faith is cooling in ' + r.name + '.'); }
    // persecution waves
    if (st.persecution === 0 && st.f > 0.03 && rand(s) < 0.0011 * r.hostility * sc.persMult * (1 - m.persRes * 0.5)) { st.persecution = Math.round((60 + rand(s) * 70) * (1 - m.persRes * 0.6)); news(s, 'Persecution wave in ' + r.name + ': believers meet in secret.'); }
  }
  // 2. Transmission to unreached regions
  for (const r of REGIONS) {
    const st = s.regions[r.id]; if (st.reached) continue;
    let best: { from: RegionId; kind: Route['kind']; p: number } | null = null; let p = 0;
    for (const o of REGIONS) {
      const so = s.regions[o.id]; if (!so.reached || so.f < 0.02) continue;
      const parts: [Route['kind'], number][] = [['land', o.neighbours.includes(r.id) ? m.land : 0], ['sea', o.sea && r.sea ? m.sea : 0], ['air', o.air && r.air ? m.air : 0], ['digital', m.digital * 0.5]];
      for (const [kind, k] of parts) { const q = so.f * k; p += q; if (q > 0 && (!best || q > best.p)) best = { from: o.id, kind, p: q }; }
    }
    if (best && rand(s) < p) { st.reached = true; st.f = 0.004; s.routes.unshift({ from: best.from, to: r.id, kind: best.kind, day: s.day }); if (s.routes.length > 20) s.routes.length = 20; news(s, ARRIVAL[best.kind](REGION_BY_ID[best.from].name, r.name)); }
  }
  // 3. Drift
  s.drift = clamp(s.drift + driftRate(s, m), 0, 100); s.stats.peakDrift = Math.max(s.stats.peakDrift, s.drift);
  if (s.day % 160 === 0 && rand(s) < 0.5) { const hit = 2 + Math.round(rand(s) * 2); s.drift = clamp(s.drift + hit * (1 - m.driftSlow), 0, 100); news(s, MISUNDERSTANDING[Math.floor(rand(s) * MISUNDERSTANDING.length)]); }
  // 4. Grace: passive income and sparks
  const avg = regionAvgPct(s); s.graceFrac += 0.02 + 0.06 * avg + m.graceIncome; while (s.graceFrac >= 1) { s.graceFrac -= 1; addGrace(s, 1); }
  s.sparks = s.sparks.filter((k) => k.expires > s.day);
  const reached = REGIONS.filter((r) => s.regions[r.id].reached);
  if (s.sparks.length < 4 && rand(s) < 0.055 * (1 + m.sparkRate) * Math.min(1, 0.4 + reached.length / 5)) {
    const r = pickWeighted(s, reached, (x) => 0.3 + s.regions[x.id].f);
    if (r) { const blessed = rand(s) < 0.1; s.sparks.push({ id: s.nextSpark++, region: r.id, dot: litDotIndex(s, r.id), value: (blessed ? 5 : 2) + m.sparkValue, expires: s.day + 30, blessed }); }
  }
  // 5. Feasts
  for (const f of feastToday(s)) {
    s.stats.feasts++; addGrace(s, f.grace); if (f.drift) s.drift = clamp(s.drift + f.drift, 0, 100);
    if (f.region) { const st = s.regions[f.region]; if (st.reached) st.f = clamp(st.f + f.boost * (0.3 + st.f)); }
    else for (const r of REGIONS) { const st = s.regions[r.id]; if (st.reached) st.f = clamp(st.f + f.boost * st.f); }
    news(s, f.headline);
  }
  // 6. Events
  if (s.day >= s.nextEvent) { const e = pickEvent(s); s.nextEvent = s.day + 120 + Math.floor(rand(s) * 60); if (e) { s.pending = { id: e.id, region: eventTarget(s, e) }; } }
  // 7. Win / loss
  if (REGIONS.every((r) => s.regions[r.id].lit)) { s.status = 'won'; news(s, 'The whole world is illuminated. Glory to God!'); }
  else if (s.drift >= 100) { s.status = 'lost'; news(s, 'Secular Drift has overwhelmed the mission. The light grows dim.'); }
}
const MILESTONE: Record<number, (n: string) => string> = { 1: (n) => 'A quarter of ' + n + ' now gathers for Sunday Mass', 2: (n) => 'Half of ' + n + ' now counts itself among the faithful' };
const ARRIVAL: Record<Route['kind'], (a: string, b: string) => string> = {
  land: (a, b) => 'Pilgrims walk from ' + a + ' and plant the first parish in ' + b, sea: (a, b) => 'Missionaries sail from ' + a + ' and land in ' + b,
  air: (a, b) => 'Missionaries fly from ' + a + ' to ' + b, digital: (_a, b) => 'Broadcasts reach listeners in ' + b + ' for the first time',
};
const MISUNDERSTANDING = ['A wave of cynicism sweeps social media', 'Commentators declare faith old-fashioned', 'Misleading headlines cause confusion about the Church'];
export function litDotIndex(s: GameState, id: RegionId): number { const n = dotCount(id); const lit = Math.max(1, Math.floor(n * s.regions[id].f)); return Math.floor(rand(s) * Math.min(n, lit)); }
function pickEvent(s: GameState): EventDef | undefined {
  const ancient = s.scenario === 'apostolic';
  const pool = EVENTS.filter((e) => (!ancient || e.ancientOk) && (e.target !== 'persecuted' || REGIONS.some((r) => s.regions[r.id].persecution > 0)));
  const fresh = pool.filter((e) => !s.seenEvents.includes(e.id)); const from = fresh.length ? fresh : pool; if (!from.length) return undefined;
  return from[Math.floor(rand(s) * from.length)];
}
function eventTarget(s: GameState, e: EventDef): RegionId | undefined {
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
  if (fx.faithTarget && t) s.regions[t].f = clamp(s.regions[t].f + fx.faithTarget, 0.001, 0.995);
  if (fx.faithAll) for (const r of REGIONS) if (s.regions[r.id].reached) s.regions[r.id].f = clamp(s.regions[r.id].f + fx.faithAll, 0.001, 0.995);
  if (fx.endPersecution && t) s.regions[t].persecution = 0;
  if (fx.spreadBuff) s.buff = { amount: fx.spreadBuff, until: s.day + (fx.buffDays ?? 90) };
  s.seenEvents.push(e.id); s.stats.events++; news(s, e.title + ': ' + e[choice].label.toLowerCase() + '.'); s.pending = null; return true;
}
export function canAfford(s: GameState, choice: 'a' | 'b'): boolean { const e = eventDef(s); if (!e) return false; const g = e[choice].fx.grace ?? 0; return g >= 0 || s.grace >= -g; }
export function collectSpark(s: GameState, id: number): number { const k = s.sparks.find((x) => x.id === id); if (!k || s.status !== 'playing') return 0; s.sparks = s.sparks.filter((x) => x.id !== id); addGrace(s, k.value); s.stats.sparks++; return k.value; }

export function score(s: GameState): number {
  const dm = { pilgrim: 0.8, missionary: 1, apostle: 1.15 }[s.difficulty];
  if (s.status !== 'won') return Math.round(clamp(regionAvgPct(s) * 50 + litCount(s) * 2, 0, 60) * dm);
  const speed = clamp(1 - (s.day - 1200) / 2400, 0, 1); return Math.round(clamp((55 + speed * 25 + (100 - s.stats.peakDrift) * 0.2) * dm, 0, 100));
}
export function rank(s: GameState): string { const sc = score(s); return [...RANKS].reverse().find((r) => sc >= r.min)!.name; }
export function shareText(s: GameState): string {
  const res = s.status === 'won' ? 'I illuminated the whole world in ' + Math.round(s.day / 365 * 10) / 10 + ' years' : 'I lit ' + litCount(s) + ' of 14 regions';
  return 'Spread the Gospel: ' + res + ' and earned the rank ' + rank(s) + '. Can you spread the light faster?';
}
export const GIFT_IDS = GIFTS.map((g) => g.id);
