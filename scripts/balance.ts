import { autoplay, type Strategy } from '../src/engine/autoplay';
import { ORIGINS, type Difficulty, type ScenarioId } from '../src/content/data';
import { litCount } from '../src/engine/game';
const N = Number(process.argv[2] || 20);
const rows: string[] = [];
for (const scenario of ['modern', 'apostolic', 'renewal'] as ScenarioId[]) for (const difficulty of ['pilgrim', 'missionary', 'apostle'] as Difficulty[]) for (const strategy of ['smart', 'casual', 'random', 'idle'] as Strategy[]) {
  let wins = 0, days = 0, lostDays = 0, lit = 0, owned = 0, pk = 0;
  for (let i = 0; i < N; i++) { const s = autoplay({ strategy, seed: 1000 + i * 31, difficulty, scenario, origin: ORIGINS[i % ORIGINS.length].id }); if (s.status === 'won') { wins++; days += s.day; } else lostDays += s.day; lit += litCount(s); owned += s.owned.length; pk += s.stats.peakDrift; }
  rows.push([scenario, difficulty, strategy, 'win ' + Math.round((wins / N) * 100) + '%', 'winDay ' + (wins ? Math.round(days / wins) : '-'), 'lossDay ' + (N - wins ? Math.round(lostDays / (N - wins)) : '-'), 'lit ' + (lit / N).toFixed(1), 'gifts ' + (owned / N).toFixed(1), 'peakDrift ' + Math.round(pk / N)].join('  '));
}
console.log(rows.join('\n'));
