/** Automated players for balance tests. smart = planned gifts + regional missions; casual = planned gifts checked monthly; random = random gifts; idle = nothing. */
import { GIFTS, GIFT_BY_ID, REGIONS } from '../content/data';
import { buy, canAfford, canBuy, canMission, collectSpark, diff, dismissEra, eventDef, giftAvailable, giftCost, newGame, resolveEvent, runMission, tick, type GameState } from './game';
import type { EventEffect } from '../content/events';
import type { Difficulty, ScenarioId } from '../content/data';
export type Strategy = 'smart' | 'casual' | 'idle' | 'random';
export const PRIORITY = ['roads', 'almsgiving', 'catacombs', 'councils', 'housechurch', 'desert', 'letters', 'sacraments', 'martyrs', 'ocean', 'printing', 'hospitals', 'abbeys', 'apologetics', 'inculturation', 'vernacular', 'manuscripts', 'universities', 'radio', 'aviation', 'relief', 'synods', 'familyrosary', 'dialogue', 'television', 'wyd', 'schools', 'underground', 'web', 'transparency', 'formation', 'livestream', 'mobile', 'podcasts', 'archives', 'satellite', 'vigils', 'corridors', 'holo', 'microgrids', 'hidden', 'neural'];
export function autoplay(o: { strategy: Strategy; seed: number; origin?: string; difficulty?: Difficulty; scenario?: ScenarioId; maxDays?: number; onTick?: (s: GameState) => void }): GameState {
  const s = newGame({ origin: o.origin ?? 'jerusalem', difficulty: o.difficulty ?? 'missionary', scenario: o.scenario ?? 'campaign', seed: o.seed });
  let r = (o.seed * 7919 + 13) >>> 0; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  const collectP = { smart: 0.85, casual: 0.5, idle: 0, random: 0.4 }[o.strategy];
  while (s.status === 'playing' && s.day < (o.maxDays ?? 8000)) {
    if (s.eraNotice !== null) dismissEra(s);
    if (s.pending) { const pick = o.strategy === 'idle' ? 'b' : o.strategy === 'random' ? (rnd() < 0.5 ? 'a' : 'b') : o.strategy === 'smart' ? smartEvent(s) : chooseEvent(s); resolveEvent(s, canAfford(s, pick) ? pick : pick === 'a' ? 'b' : 'a'); }
    tick(s); o.onTick?.(s);
    for (const k of [...s.sparks]) if (k.expires - s.day < 26 && rnd() < collectP / 4) collectSpark(s, k.id);
    if (o.strategy === 'smart' || o.strategy === 'casual') {
      if (o.strategy === 'smart' || s.day % 30 === 0) { const next = o.strategy === 'smart' ? smartPick(s) : PRIORITY.find((id) => !s.owned.includes(id) && giftAvailable(s, id)); if (next && canBuy(s, next)) buy(s, next); else if (o.strategy === 'smart' && s.day % 5 === 0) missions(s, next ? giftCost(s, next) : 0); }
    }
    if (o.strategy === 'random' && s.day % 20 === 0) { const opts = GIFTS.filter((g) => canBuy(s, g.id)); if (opts.length) buy(s, opts[Math.floor(rnd() * opts.length)].id); }
  }
  return s;
}
/** Smart regional play: shield persecuted strongholds, plant unreached regions, boost regions close to the line. Only spends when the next gift is far off. */
function missions(s: GameState, nextCost: number) {
  if (nextCost && s.grace < nextCost * 0.7) return; const t = diff(s).target;
  const pers = REGIONS.filter((r) => s.regions[r.id].persecution > 30 && s.regions[r.id].f > 0.08).sort((a, b) => s.regions[b.id].f * b.pop - s.regions[a.id].f * a.pop)[0];
  if (pers && canMission(s, 'shield', pers.id)) { runMission(s, 'shield', pers.id); return; }
  const hot = REGIONS.filter((r) => { const st = s.regions[r.id]; return (st.war > 40 || st.schism > 60) && st.f > 0.08; }).sort((a, b) => s.regions[b.id].f * b.pop - s.regions[a.id].f * a.pop)[0];
  if (hot && canMission(s, 'peace', hot.id)) { runMission(s, 'peace', hot.id); return; }
  if (s.tension > 55) { const any = REGIONS.find((r) => canMission(s, 'peace', r.id)); if (any) { runMission(s, 'peace', any.id); return; } }
  const shut = REGIONS.filter((r) => { const st = s.regions[r.id]; return st.closed > 120 && (st.f > 0.1 || (!st.reached && r.pop > 200)); }).sort((a, b) => b.pop - a.pop)[0];
  if (shut && s.grace > 20 && canMission(s, 'open', shut.id)) { runMission(s, 'open', shut.id); return; }
  const unreached = REGIONS.filter((r) => canMission(s, 'plant', r.id) && (r.hostility < 0.5 || s.tension < 40)).sort((a, b) => b.pop / (1 + b.hostility * 3) - a.pop / (1 + a.hostility * 3))[0];
  if (unreached) { runMission(s, 'plant', unreached.id); return; }
  const close = REGIONS.filter((r) => { const st = s.regions[r.id]; return st.reached && !st.lit && st.f > 0.15 && st.f < t; }).sort((a, b) => s.regions[b.id].f - s.regions[a.id].f)[0];
  if (BOOST && close && canMission(s, 'boost', close.id) && (!nextCost || s.grace > nextCost * 0.9)) runMission(s, 'boost', close.id);
}
const BOOST = false; // boosts are for human hotspot play; the balance bot keeps to plants and shields
/** Thoughtful buying: early on spread and reach; once Drift climbs, favour gifts that slow or cut Drift. */
function smartPick(s: GameState): string | undefined {
  const avail = PRIORITY.filter((id) => !s.owned.includes(id) && giftAvailable(s, id)); if (!avail.length) return undefined;
  if (s.drift > 30) { const calm = avail.find((id) => { const g = GIFT_BY_ID[id]; return !!g.driftNow || (g.mods.driftSlow ?? 0) > 0 || (g.mods.keep ?? 0) >= 0.1; }); if (calm) return calm; }
  return avail[0];
}
function chooseEvent(s: GameState): 'a' | 'b' { return s.drift > 55 || s.grace > 14 ? 'a' : 'b'; }

/** Weigh each choice's consequences: Grace now against Drift, Opposition and the forces it unleashes. */
export function fxValue(s: GameState, fx: EventEffect): number {
  const t = s.pending?.region ? s.regions[s.pending.region] : undefined; const tf = t ? 0.3 + t.f : 0.3;
  return (fx.grace ?? 0) - (fx.drift ?? 0) * (s.drift > 50 ? 2 : 1.2) - (fx.tension ?? 0) * (s.tension > 40 ? 0.5 : 0.3) + (fx.faithTarget ?? 0) * 120 + (fx.faithAll ?? 0) * 1400 + (fx.spreadBuff ?? 0) * 18 + (fx.reachNew ? 6 : 0) + (fx.endPersecution ? 5 : 0)
    - (fx.persecute ?? 0) * 0.04 * tf - (fx.close ?? 0) * 0.03 * tf - (fx.war ?? 0) * 0.06 * tf - (fx.schism ?? 0) * 0.035 * tf + (fx.underground ? 4 : 0) + (fx.openRegions ? 6 : 0) - (fx.closeRegions && fx.closeUntil ? 4 : 0);
}
function smartEvent(s: GameState): 'a' | 'b' { const e = eventDef(s); if (!e) return 'a'; const va = canAfford(s, 'a') ? fxValue(s, e.a.fx) : -999, vb = canAfford(s, 'b') ? fxValue(s, e.b.fx) : -999; return va >= vb ? 'a' : 'b'; }
