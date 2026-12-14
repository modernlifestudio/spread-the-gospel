// Grace held at AD 450 and 1200 (smart and casual), to check Grace does not pile up with nothing to spend it on.
import { autoplay } from '../src/engine/autoplay';
import * as E from '../src/engine/game';
import { ORIGINS } from '../src/content/data';
const o = JSON.parse(process.env.T || '{}'); Object.assign(E.TUNE, o.t || {});
const origins = ORIGINS.filter((x) => x.ancient); const out: string[] = [];
for (const st of ['smart', 'casual']) { let g450 = 0, g1200 = 0, e450 = 0, n = 12;
  for (let i = 0; i < n; i++) { let a = -1, b = -1; autoplay({ strategy: st as any, difficulty: 'missionary', seed: 1000 + i * 31, origin: origins[i % 4].id, onTick: (s: any) => { const y = E.yearOf(s); if (a < 0 && y >= 450) { a = s.grace; e450 += s.stats.graceEarned; } if (b < 0 && y >= 1200) b = s.grace; } }); g450 += a; g1200 += b; }
  out.push(st + ' grace@450 ' + (g450 / n).toFixed(0) + ' earned@450 ' + (e450 / n).toFixed(0) + ' grace@1200 ' + (g1200 / n).toFixed(0)); }
console.log(JSON.stringify(o.t || {}), out.join(' | '));