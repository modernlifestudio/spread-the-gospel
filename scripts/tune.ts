import { autoplay, type Strategy } from '../src/engine/autoplay';
import { DIFFICULTIES, ORIGINS, REGIONS, SCENARIO_BY_ID, type Difficulty } from '../src/content/data';
import { TICK_MS, TUNE, yearAt, eraIndexForYear } from '../src/engine/game';
const cfg = JSON.parse(process.argv[2] || '{}'); const N = Number(process.argv[3] || 16);
Object.assign(TUNE, cfg.TUNE ?? {}); delete cfg.TUNE; if (cfg.MISS) { DIFFICULTIES[1].driftMult = cfg.MISS; delete cfg.MISS; } Object.assign(SCENARIO_BY_ID.campaign, cfg);
const O = ORIGINS.filter((o) => o.ancient);
const run = (st: Strategy, d: Difficulty) => Array.from({ length: N }, (_, i) => autoplay({ strategy: st, seed: 1000 + i * 31, difficulty: d, origin: O[i % O.length].id }));
const out: string[] = [];
for (const d of ['pilgrim', 'missionary', 'apostle'] as Difficulty[]) {
  const sm = run('smart', d), rd = run('random', d), id = run('idle', d);
  const w = (x: typeof sm) => Math.round(100 * x.filter((s) => s.status === 'won').length / x.length);
  const wins = sm.filter((s) => s.status === 'won'); const avgT = wins.reduce((a, s) => a + s.day, 0) / Math.max(1, wins.length);
  const yr = wins.reduce((a, s) => a + yearAt('campaign', s.day), 0) / Math.max(1, wins.length);
  let line = d.padEnd(10) + ' smart ' + w(sm) + '% random ' + w(rd) + '% idle ' + w(id) + '% | win ticks ' + Math.round(avgT) + ' = ' + (avgT * TICK_MS[2] / 60000).toFixed(1) + 'min@2x ' + (avgT * TICK_MS[1] / 60000).toFixed(1) + 'min@1x winYear ' + Math.round(yr);
  if (d === 'missionary') {
    const firsts = wins.map((s) => REGIONS.map((r) => s.regions[r.id].firstLitDay ?? 1e9).sort((a, b) => a - b));
    const med = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    const k = [0, 3, 6, 9, 13].map((i) => Math.round(yearAt('campaign', med(firsts.map((f) => f[i])))));
    const perEra = [0, 0, 0, 0, 0]; for (const f of firsts) for (const t of f) if (t < 1e9) perEra[eraIndexForYear(yearAt('campaign', t))]++;
    const gaps = sm.map((s) => { const d2 = [0, ...(s.stats.decisions ?? []), ...s.stats.eraDays.filter((x) => x > 0), s.day].sort((a, b) => a - b); let g = 0; for (let i = 1; i < d2.length; i++) g = Math.max(g, d2[i] - d2[i - 1]); return g; });
    line += '\n   firstLit years (1st,4th,7th,10th,14th): ' + k.join(', ') + ' | firstLit per era: ' + perEra.map((x) => (x / wins.length).toFixed(1)).join('/') + ' | max decision gap ticks ' + Math.max(...gaps) + ' | events ' + (sm.reduce((a, s) => a + s.stats.events, 0) / N).toFixed(1);
  }
  out.push(line);
}
console.log(out.join('\n'));
