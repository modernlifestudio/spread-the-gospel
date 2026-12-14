/** Full balance run: npx tsx scripts/balance7.ts [N] [strategies,comma] [difficulties,comma]
 * Per difficulty and strategy: win rate, run length at 1x, dead time (nothing affordable to do, no decision and no Spark on screen),
 * decisions per minute at 1x (events, gifts, missions, stance), longest gap between decisions, opposing forces per run. */
import { autoplay } from '../src/engine/autoplay';
import { GIFTS, MISSIONS, ORIGINS, REGIONS } from '../src/content/data';
import * as E from '../src/engine/game';
const N = Number(process.argv[2] || 30); const strats = (process.argv[3] || 'smart,greedy,casual,passive,random').split(','); const diffs = (process.argv[4] || 'pilgrim,missionary,apostle').split(',');
const origins = ORIGINS.filter((o) => o.ancient); const A: any = E; const T = (E as any).TICK_MS[1] / 60000;
for (const difficulty of diffs) for (const strategy of strats) {
  let wins = 0, winDays = 0, allDays = 0, dead = 0, ticks = 0, dec = 0, maxGap = 0, push = 0, clo = 0, sch = 0, riv = 0, gifts = 0;
  for (let i = 0; i < N; i++) {
    let last = 0, prevOwned = 0, prevMis = 0, prevEv = 0, prevSt = 'steady', gap = 0, d = 0;
    const s = autoplay({ strategy: strategy as any, difficulty: difficulty as any, seed: 1000 + i * 31, scenario: 'campaign', origin: origins[i % origins.length].id, onTick: (st: any) => {
      ticks++;
      const decided = !!st.pending || st.eraNotice !== null || st.owned.length !== prevOwned || st.stats.missions !== prevMis || st.stats.events !== prevEv || (st.stance ?? 'steady') !== prevSt;
      prevOwned = st.owned.length; prevMis = st.stats.missions; prevEv = st.stats.events; prevSt = st.stance ?? 'steady';
      if (decided) { d++; gap = Math.max(gap, st.day - last); last = st.day; }
      const affordable = GIFTS.some((g) => E.canBuy(st, g.id)) || REGIONS.some((r) => (Object.keys(MISSIONS) as any[]).some((k) => E.canMission(st, k, r.id) && (k !== 'peace' || st.tension >= 25)));
      if (!st.pending && st.eraNotice === null && !affordable && st.sparks.length === 0) dead++;
    } });
    if (s.status === 'won') { wins++; winDays += s.day; } allDays += s.day; dec += d; maxGap = Math.max(maxGap, gap);
    push += s.stats.pushbacks ?? 0; clo += (s.stats as any).closures ?? 0; sch += (s.stats as any).schisms ?? 0; riv += (s.stats as any).rivals ?? 0; gifts += s.owned.length;
  }
  console.log([difficulty.padEnd(10), strategy.padEnd(7), 'win ' + String(Math.round(wins / N * 100)).padStart(3) + '%', 'winMin ' + (wins ? (winDays / wins * T).toFixed(1) : '  - '), 'runMin ' + (allDays / N * T).toFixed(1),
    'dead ' + (dead / ticks * 100).toFixed(1) + '%', 'dec/min ' + (dec / (allDays * T)).toFixed(1), 'maxGap ' + (maxGap * T * 60).toFixed(0) + 's', 'forces/run ' + (push / N).toFixed(1) + ' (closures ' + (clo / N).toFixed(1) + ', schisms ' + (sch / N).toFixed(1) + ', rivals ' + (riv / N).toFixed(1) + ')', 'gifts ' + (gifts / N).toFixed(0) + '/' + GIFTS.length].join('  '));
}
