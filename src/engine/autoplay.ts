/** Automated players for balance runs.
 * smart   = weighs every gift's pros and cons, manages Opposition with stance and missions, answers rivals, weighs event consequences.
 * greedy  = Bold all the time, buys whatever spreads fastest the moment it can, plants everywhere, takes the biggest immediate gain.
 * casual  = buys a gift a month in a fixed order (the old "monthly buyer"), simple event rule, no missions.
 * passive = Quiet stance, picks the safest option, a gift every quarter, no missions.
 * random  = random choices and random gifts. idle = does nothing. */
import { GIFTS, GIFT_BY_ID, REGIONS, WORKS, type Mods } from '../content/data';
import { buyWork, canWork, workCost, buy, canAfford, canBuy, canMission, collectSpark, diff, dismissEra, eventDef, eventGrace, giftAvailable, giftCost, newGame, resolveEvent, runMission, setStance, tick, type GameState } from './game';
import type { EventEffect } from '../content/events';
import type { Difficulty, ScenarioId } from '../content/data';
export type Strategy = 'smart' | 'greedy' | 'casual' | 'passive' | 'random' | 'idle';
export const STRATEGIES: Strategy[] = ['smart', 'greedy', 'casual', 'passive', 'random', 'idle'];
export const PRIORITY = ['roads', 'pathwitness', 'almsgiving', 'catacombs', 'councils', 'housechurch', 'desert', 'letters', 'imperial', 'sacraments', 'martyrs', 'ocean', 'printing', 'friars', 'hospitals', 'abbeys', 'localchurches', 'apologetics', 'inculturation', 'vernacular', 'manuscripts', 'universities', 'radio', 'aviation', 'rallies', 'relief', 'synods', 'familyrosary', 'dialogue', 'television', 'wyd', 'schools', 'underground', 'web', 'viralcampaigns', 'transparency', 'formation', 'livestream', 'mobile', 'podcasts', 'archives', 'satellite', 'openmesh', 'vigils', 'corridors', 'holo', 'microgrids', 'hidden', 'neural'];
export function autoplay(o: { strategy: Strategy; seed: number; origin?: string; difficulty?: Difficulty; scenario?: ScenarioId; maxDays?: number; onTick?: (s: GameState) => void }): GameState {
  const s = newGame({ origin: o.origin ?? 'jerusalem', difficulty: o.difficulty ?? 'missionary', scenario: o.scenario ?? 'campaign', seed: o.seed });
  let r = (o.seed * 7919 + 13) >>> 0; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  const st = o.strategy; const collectP = { smart: 0.85, greedy: 0.85, casual: 0.5, passive: 0.45, random: 0.4, idle: 0 }[st];
  while (s.status === 'playing' && s.day < (o.maxDays ?? 8000)) {
    if (s.eraNotice !== null) dismissEra(s);
    if (s.pending) { const pick = st === 'idle' ? 'b' : st === 'random' ? (rnd() < 0.5 ? 'a' : 'b') : st === 'smart' ? smartEvent(s) : st === 'greedy' ? greedyEvent(s) : st === 'passive' ? safeEvent(s) : chooseEvent(s); resolveEvent(s, canAfford(s, pick) ? pick : pick === 'a' ? 'b' : 'a'); }
    tick(s); o.onTick?.(s);
    for (const k of [...s.sparks]) if (k.expires - s.day < 26 && rnd() < collectP / 4) collectSpark(s, k.id);
    if (st === 'smart') { stance(s); const next = smartPick(s); if (next && canBuy(s, next)) buy(s, next); else { if (s.day % 5 === 0) missions(s, next ? giftCost(s, next) : 0); const spare = s.grace - (next ? giftCost(s, next) : 0); const w = WORKS.filter((x) => canWork(s, x.id) && workCost(s, x.id) <= spare).sort((a, b) => giftValue(s, b.mods) / workCost(s, b.id) - giftValue(s, a.mods) / workCost(s, a.id))[0]; if (w) buyWork(s, w.id); } }
    else if (st === 'greedy') { if (s.stance !== 'bold') setStance(s, 'bold'); const opts = GIFTS.filter((g) => canBuy(s, g.id)).sort((a, b) => greedValue(b.mods) - greedValue(a.mods)); { const v = REGIONS.find((x) => canMission(s, 'vigil', x.id)); if (v) runMission(s, 'vigil', v.id); } if (opts.length) buy(s, opts[0].id); else if (WORKS.some((x) => canWork(s, x.id))) buyWork(s, WORKS.find((x) => canWork(s, x.id))!.id); else if (s.day % 5 === 0) { const t = REGIONS.find((x) => canMission(s, 'plant', x.id)); if (t) runMission(s, 'plant', t.id); } }
    else if (st === 'casual' && s.day % 30 === 0) { const next = PRIORITY.find((id) => !s.owned.includes(id) && giftAvailable(s, id)); if (next && canBuy(s, next)) buy(s, next); }
    else if (st === 'passive') { if (s.stance !== 'quiet') setStance(s, 'quiet'); if (s.day % 90 === 0) { const next = PRIORITY.find((id) => canBuy(s, id)); if (next) buy(s, next); } }
    else if (st === 'random' && s.day % 20 === 0) { const opts = GIFTS.filter((g) => canBuy(s, g.id)); if (opts.length) buy(s, opts[Math.floor(rnd() * opts.length)].id); }
  }
  return s;
}
/** What a gift is worth to a thoughtful player right now: pros minus cons, with Opposition and Drift weighed by how pressing they are. */
export function giftValue(s: GameState, m: Partial<Mods>, driftNow = 0): number {
  const hot = s.tension > 45 ? 2.2 : 1; const late = s.drift > 45 ? 1.6 : 1; const v = (k: keyof Mods) => m[k] ?? 0;
  return v('spread') * 30 + v('land') * 1500 + v('sea') * 800 + v('air') * 1200 + v('digital') * 1500 + v('oceanic') * 10 + v('poor') * 10 + v('rich') * 8 + v('secRes') * 40 + v('persRes') * 12 * hot
    + v('driftSlow') * 90 * late + v('keep') * 25 * late + v('sparkRate') * 6 + v('sparkValue') * 5 + v('graceIncome') * 120 + v('pierce') * 6 * hot + v('calm') * 8 * hot - v('notice') * 12 * hot - v('schismRisk') * 4 - driftNow * 1.5 * late;
}
const greedValue = (m: Partial<Mods>) => (m.spread ?? 0) * 30 + (m.land ?? 0) * 1500 + (m.sea ?? 0) * 800 + (m.air ?? 0) * 1200 + (m.digital ?? 0) * 1500 + (m.oceanic ?? 0) * 10 + (m.sparkRate ?? 0) * 6;
export const AUTOPLAY_OPTS = { pick: 'value' as 'value' | 'priority' };
function smartPick(s: GameState): string | undefined {
  if (AUTOPLAY_OPTS.pick === 'priority') { const avail = PRIORITY.filter((id) => !s.owned.includes(id) && giftAvailable(s, id)); if (!avail.length) return undefined; if (s.drift > 30) { const calm = avail.find((id) => { const g = GIFT_BY_ID[id]; return !!g.driftNow || (g.mods.driftSlow ?? 0) > 0 || (g.mods.keep ?? 0) >= 0.1; }); if (calm) return calm; } return avail[0]; }
  let best: string | undefined, bv = 0;
  for (const g of GIFTS) { if (s.owned.includes(g.id) || !giftAvailable(s, g.id)) continue; const v = giftValue(s, g.mods, g.driftNow) / giftCost(s, g.id); if (v > bv) { bv = v; best = g.id; } }
  return best;
}
function stance(s: GameState) { const want = s.tension >= 48 ? 'quiet' : s.tension < 22 && s.drift < 70 ? 'bold' : 'steady'; if (want !== s.stance) setStance(s, want); }
/** Smart regional play: answer holy wars, schisms and rivals, calm Opposition, reopen big closed regions, shield strongholds, plant cheap regions. */
function cheap(s: GameState) {
  if ((AUTOPLAY_OPTS as any).nocheap) return;
  if (s.tension >= 65 && s.drift < 50 && !REGIONS.some((r) => canMission(s, 'peace', r.id))) { const r = REGIONS.filter((x) => canMission(s, 'lielow', x.id)).sort((a, b) => s.regions[a.id].f - s.regions[b.id].f)[0]; if (r) runMission(s, 'lielow', r.id); return; }
  if (s.tension < 18) { const v = REGIONS.filter((x) => canMission(s, 'vigil', x.id) && x.hostility < 0.4 && s.regions[x.id].f > 0.05).sort((a, b) => s.regions[b.id].f - s.regions[a.id].f)[0]; if (v) runMission(s, 'vigil', v.id); }
}
function missions(s: GameState, nextCost: number) {
  cheap(s);
  if (nextCost && s.grace < nextCost * 0.7) return;
  const big = (a: (typeof REGIONS)[number], b: (typeof REGIONS)[number]) => s.regions[b.id].f * b.pop - s.regions[a.id].f * a.pop;
  const hot = REGIONS.filter((r) => { const x = s.regions[r.id]; return (x.war > 40 || x.schism > 60) && x.f > 0.08; }).sort(big)[0];
  if (hot && canMission(s, 'peace', hot.id)) { runMission(s, 'peace', hot.id); return; }
  const rival = REGIONS.filter((r) => s.regions[r.id].rival > 30 && s.regions[r.id].f > 0.1).sort(big)[0];
  if (rival && canMission(s, 'debate', rival.id)) { runMission(s, 'debate', rival.id); return; }
  if (s.tension > 60) { const any = REGIONS.find((r) => canMission(s, 'peace', r.id)); if (any) { runMission(s, 'peace', any.id); return; } }
  const pers = REGIONS.filter((r) => s.regions[r.id].persecution > 30 && s.regions[r.id].f > 0.08).sort(big)[0];
  if (pers && canMission(s, 'shield', pers.id)) { runMission(s, 'shield', pers.id); return; }
  const shut = REGIONS.filter((r) => { const x = s.regions[r.id]; return x.closed > 120 && (x.f > 0.1 || (!x.reached && r.pop > 200)); }).sort((a, b) => b.pop - a.pop)[0];
  if (shut && s.grace > 20 && s.tension < 50 && canMission(s, 'open', shut.id)) { runMission(s, 'open', shut.id); return; }
  const unreached = REGIONS.filter((r) => canMission(s, 'plant', r.id) && (r.hostility < 0.5 || s.tension < 35)).sort((a, b) => b.pop / (1 + b.hostility * 3) - a.pop / (1 + a.hostility * 3))[0];
  if (unreached) runMission(s, 'plant', unreached.id);
}
/** Weigh each choice's consequences: Grace now against Drift, Opposition, lost options and the forces it unleashes. */
export function fxValue(s: GameState, fx: EventEffect): number {
  const t = s.pending?.region ? s.regions[s.pending.region] : undefined; const tf = t ? 0.3 + t.f : 0.3; const hot = s.tension > 45 ? 0.7 : 0.35;
  return eventGrace(s, fx.grace ?? 0) * (1 / (1 + 0.3 * s.era)) - (fx.drift ?? 0) * (s.drift > 50 ? 2 : 1.2) - (fx.tension ?? 0) * hot + (fx.faithTarget ?? 0) * 120 + (fx.faithAll ?? 0) * 1400 + (fx.spreadBuff ?? 0) * 18 + (fx.reachNew ? 6 : 0) + (fx.endPersecution ? 5 : 0)
    - (fx.persecute ?? 0) * 0.04 * tf - (fx.close ?? 0) * 0.03 * tf - (fx.war ?? 0) * 0.06 * tf - (fx.schism ?? 0) * 0.035 * tf + (fx.underground ? 4 : 0) + (fx.openRegions ? 6 : 0) - (fx.closeRegions && fx.closeUntil ? 4 : 0)
    - (fx.lock?.length ?? 0) * 4 + (fx.discount ? 3 : 0);
}
function pickBy(s: GameState, f: (fx: EventEffect) => number): 'a' | 'b' { const e = eventDef(s); if (!e) return 'a'; const va = canAfford(s, 'a') ? f(e.a.fx) : -999, vb = canAfford(s, 'b') ? f(e.b.fx) : -999; return va >= vb ? 'a' : 'b'; }
function smartEvent(s: GameState) { return pickBy(s, (fx) => fxValue(s, fx)); }
/** Greedy: the biggest immediate gain, ignoring Opposition and what comes later. */
function greedyEvent(s: GameState) { return pickBy(s, (fx) => (fx.grace ?? 0) + (fx.faithTarget ?? 0) * 120 + (fx.faithAll ?? 0) * 1400 + (fx.spreadBuff ?? 0) * 20 + (fx.reachNew ? 6 : 0) - (fx.drift ?? 0)); }
/** Passive: the option with the fewest risks. */
function safeEvent(s: GameState) { return pickBy(s, (fx) => -((fx.tension ?? 0) > 0 ? 1 : 0) - (fx.persecute || fx.close || fx.war || fx.schism ? 2 : 0) - ((fx.grace ?? 0) < 0 ? 1 : 0)); }
function chooseEvent(s: GameState): 'a' | 'b' { return s.drift > 55 || s.grace > 14 ? 'a' : 'b'; }
export const _diff = diff; export const _gift = GIFT_BY_ID;
