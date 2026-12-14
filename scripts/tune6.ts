import { autoplay, type Strategy } from '../src/engine/autoplay';
import { DIFFICULTIES, ORIGINS, REGIONS, type Difficulty } from '../src/content/data';
import * as E from '../src/engine/game';
import { TUNE } from '../src/engine/game';
const o = JSON.parse(process.env.T || '{}'); Object.assign(TUNE, o.t || {}); for (const d of DIFFICULTIES) Object.assign(d, (o.d || {})[d.id] || {});
const N = Number(process.env.N || 24); const origins = ORIGINS.filter((x) => x.ancient); const out: string[] = [];
for (const diff of (o.diffs || ['missionary']) as Difficulty[]) for (const st of (o.strats || ['smart', 'casual']) as Strategy[]) { let w = 0, gifts = 0, ef = 0; const pe = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) { const s = autoplay({ strategy: st, difficulty: diff, seed: 1000 + i * 31, origin: origins[i % 4].id }); if (s.status === 'won') { w++; if (st === 'smart' && diff === 'missionary') { const f = REGIONS.map((r) => s.regions[r.id].firstLitDay!).sort((a, b) => a - b); if (E.eraIndexForYear(E.yearAt('campaign', f[0])) <= 1) ef++; for (const t of f) pe[E.eraIndexForYear(E.yearAt('campaign', t))]++; } } gifts += s.owned.length; } if (st === 'smart' && diff === 'missionary') out.push('ef ' + (ef / w).toFixed(2) + ' perEra ' + pe.map((x) => (x / w).toFixed(1)).join('/')); out.push(diff.slice(0, 4) + '/' + st + ' ' + Math.round(w / N * 100) + '% g' + (gifts / N).toFixed(0)); }
console.log(JSON.stringify(o), '=>', out.join('  '));
