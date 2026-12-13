/** Automated players for balance tests. */
import { GIFTS } from '../content/data';
import { buy, canAfford, canBuy, collectSpark, giftAvailable, newGame, resolveEvent, tick, type GameState } from './game';
import type { Difficulty, ScenarioId } from '../content/data';
export type Strategy = 'smart' | 'casual' | 'idle' | 'random';
const PRIORITY = ['street', 'feeding', 'apologetics', 'parish', 'pilgrimage', 'translations', 'transparency', 'rosary', 'ships', 'schools', 'hospitals', 'family', 'radio', 'art', 'synods', 'youth', 'dialogue', 'monasteries', 'digital', 'inculturation', 'retreats', 'underground', 'saints', 'martyrs'];
export function autoplay(o: { strategy: Strategy; seed: number; origin?: string; difficulty?: Difficulty; scenario?: ScenarioId; maxDays?: number }): GameState {
  const s = newGame({ origin: o.origin ?? 'rome', difficulty: o.difficulty ?? 'missionary', scenario: o.scenario ?? 'modern', seed: o.seed });
  let r = (o.seed * 7919 + 13) >>> 0; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  const collectP = { smart: 0.85, casual: 0.5, idle: 0, random: 0.4 }[o.strategy];
  while (s.status === 'playing' && s.day < (o.maxDays ?? 6000)) {
    if (s.pending) { const pick = o.strategy === 'idle' ? 'b' : o.strategy === 'random' ? (rnd() < 0.5 ? 'a' : 'b') : chooseEvent(s); resolveEvent(s, canAfford(s, pick) ? pick : pick === 'a' ? 'b' : 'a'); }
    tick(s);
    for (const k of [...s.sparks]) if (k.expires - s.day < 26 && rnd() < collectP / 4) collectSpark(s, k.id);
    if (o.strategy === 'smart' || o.strategy === 'casual') { if (o.strategy === 'smart' || s.day % 30 === 0) for (const id of PRIORITY) { if (!s.owned.includes(id) && giftAvailable(s, id)) { if (canBuy(s, id)) buy(s, id); break; } } }
    if (o.strategy === 'random' && s.day % 20 === 0) { const opts = GIFTS.filter((g) => canBuy(s, g.id)); if (opts.length) buy(s, opts[Math.floor(rnd() * opts.length)].id); }
  }
  return s;
}
function chooseEvent(s: GameState): 'a' | 'b' { return s.drift > 55 || s.grace > 14 ? 'a' : 'b'; }
