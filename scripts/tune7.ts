import { autoplay, AUTOPLAY_OPTS } from '../src/engine/autoplay';
import { DIFFICULTIES, EVENTS, GIFTS, ORIGINS } from '../src/content/data';
import * as E from '../src/engine/game';
const o = JSON.parse(process.env.T || '{}'); Object.assign(E.TUNE, o.t || {}); if (o.nogates) for (const g of GIFTS) g.gate = {}; if (o.nocons) for (const g of GIFTS) for (const k of Object.keys(g.mods)) if ((g.mods as any)[k] < 0 && k !== 'schismRisk' && k !== 'notice') delete (g.mods as any)[k]; if (o.nonotice) for (const g of GIFTS) { if ((g.mods.notice ?? 0) > 0) delete g.mods.notice; if ((g.mods.schismRisk ?? 0) > 0) delete g.mods.schismRisk; }
if (o.noevcons) for (const e of EVENTS) for (const c of [e.a, e.b]) { if ((c.fx.drift ?? 0) > 0) delete c.fx.drift; if ((c.fx.spreadBuff ?? 0) < 0) delete c.fx.spreadBuff; if ((c.fx.tension ?? 0) > 0) delete c.fx.tension; }
for (const d of DIFFICULTIES) Object.assign(d, (o.d || {})[d.id] || {});
if (o.pick) AUTOPLAY_OPTS.pick = o.pick; if (o.nocheap) (AUTOPLAY_OPTS as any).nocheap = 1;
const N = Number(process.env.N || 16); const origins = ORIGINS.filter((x) => x.ancient); const out: string[] = [];
for (const diff of (o.diffs || ['missionary'])) for (const st of (o.strats || ['smart', 'greedy', 'casual', 'passive'])) { let w = 0, lit = 0, yr = 0, g = 0, days = 0; for (let i = 0; i < N; i++) { const s = autoplay({ strategy: st, difficulty: diff, seed: 1000 + i * 31, origin: origins[i % 4].id }); if (s.status === 'won') { w++; days += s.day; } lit += E.litCount(s); yr += E.yearOf(s); g += s.owned.length; } out.push(diff.slice(0, 4) + '/' + st + ' ' + Math.round(w / N * 100) + '% lit' + (lit / N).toFixed(1) + ' y' + Math.round(yr / N) + ' g' + Math.round(g / N) + (w ? ' m' + (days / w * 0.4 / 60).toFixed(1) : '')); }
console.log(JSON.stringify(o.t || {}) + JSON.stringify(o.d || {}) + (o.nogates ? ' nogates' : '') + (o.nocons ? ' nocons' : '') + (o.nonotice ? ' nonotice' : ''), '=>', out.join('  '));
