import { autoplay, type Strategy } from '../src/engine/autoplay';
import { ORIGINS, type Difficulty, type ScenarioId } from '../src/content/data';
import { litCount, TICK_MS, yearOf } from '../src/engine/game';
const N = Number(process.argv[2] || 40); const only = process.argv[3];
const rows: string[] = [];
for (const scenario of (only ? [only] : ['campaign', 'modern', 'renewal']) as ScenarioId[]) for (const difficulty of ['pilgrim', 'missionary', 'apostle'] as Difficulty[]) for (const strategy of ['smart', 'casual', 'random', 'idle'] as Strategy[]) {
  let wins = 0, days = 0, lostDays = 0, lit = 0, owned = 0, pk = 0, yrs = 0, ms = 0, ev = 0;
  const origins = ORIGINS.filter((o) => scenario !== 'campaign' || o.ancient);
  for (let i = 0; i < N; i++) { const s = autoplay({ strategy, seed: 1000 + i * 31, difficulty, scenario, origin: origins[i % origins.length].id }); if (s.status === 'won') { wins++; days += s.day; yrs += yearOf(s); } else lostDays += s.day; lit += litCount(s); owned += s.owned.length; pk += s.stats.peakDrift; ms += s.stats.missions; ev += s.stats.events; }
  rows.push([scenario.padEnd(8), difficulty.padEnd(10), strategy.padEnd(6), 'win ' + String(Math.round((wins / N) * 100)).padStart(3) + '%', 'winMin@2x ' + (wins ? ((days / wins) * TICK_MS[2] / 60000).toFixed(1) : '-'), 'winYear ' + (wins ? Math.round(yrs / wins) : '-'), 'lossDay ' + (N - wins ? Math.round(lostDays / (N - wins)) : '-'), 'lit ' + (lit / N).toFixed(1), 'gifts ' + (owned / N).toFixed(1), 'missions ' + (ms / N).toFixed(1), 'events ' + (ev / N).toFixed(1), 'peakDrift ' + Math.round(pk / N)].join('  '));
}
console.log(rows.join('\n'));
