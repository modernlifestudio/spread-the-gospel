/** Pacing and pushback report: npx tsx scripts/pacing.ts [N]. Measures, per difficulty and strategy, when each era's gifts are all owned, the idle share
 * (ticks with nothing left to buy in the open eras and no decision on screen), the longest gap between meaningful choices, and how often opposing forces push back. */
import { autoplay, type Strategy } from '../src/engine/autoplay';
import { ERAS, GIFTS, ORIGINS, REGIONS, type Difficulty } from '../src/content/data';
import * as E from '../src/engine/game';
const N = Number(process.argv[2] || 30); const origins = ORIGINS.filter((o) => o.ancient);
const anyE = E as any;
for (const difficulty of ['pilgrim', 'missionary', 'apostle'] as Difficulty[]) for (const strategy of ['smart', 'casual', 'random'] as Strategy[]) {
  let wins = 0, idle = 0, ticks = 0, push = 0, maxGap = 0, gapSum = 0, winDays = 0, ownedAllEra1 = 0, era1Frac = 0, era1Runs = 0, unspent = 0, giftsOwned = 0;
  for (let i = 0; i < N; i++) {
    let lastChoice = 0, gap = 0; const persPrev: Record<string, number> = {}; let allEra1At: number | null = null; let pushes = 0; const e1End = E.eraStartDay('campaign', 1);
    const s = autoplay({ strategy, difficulty, seed: 1000 + i * 31, scenario: 'campaign', origin: origins[i % origins.length].id, onTick: (st) => {
      ticks++;
      const open = GIFTS.filter((g) => !st.owned.includes(g.id) && (anyE.giftVisible ? anyE.giftVisible(st, g.id) : E.giftEraOpen(st, g.id)));
      const decision = !!st.pending || st.eraNotice !== null;
      if (!open.length && !decision) idle++;
      if (decision || st.owned.length !== (persPrev.__owned ?? -1)) { gap = Math.max(gap, st.day - lastChoice); lastChoice = st.day; }
      persPrev.__owned = st.owned.length;
      for (const r of REGIONS) { const p = st.regions[r.id].persecution; if (p > 0 && !(persPrev[r.id] > 0)) pushes++; persPrev[r.id] = p; }
      if (allEra1At === null && st.day < e1End && GIFTS.filter((g) => g.era === 'early').every((g) => st.owned.includes(g.id))) allEra1At = st.day;
    } });
    pushes += (s.stats as any).pushbacks ?? 0;
    if (s.status === 'won') { wins++; winDays += s.day; }
    push += pushes; maxGap = Math.max(maxGap, gap); gapSum += gap; unspent += s.grace; giftsOwned += s.owned.length;
    if (allEra1At !== null) { ownedAllEra1++; era1Frac += allEra1At / e1End; }
  }
  console.log([difficulty.padEnd(10), strategy.padEnd(6), 'win ' + String(Math.round(wins / N * 100)).padStart(3) + '%', 'min@1x ' + (wins ? (winDays / wins * 0.4 / 60).toFixed(1) : '-'),
    'idle ' + Math.round(idle / ticks * 100) + '%', 'allEra1Gifts ' + Math.round(ownedAllEra1 / N * 100) + '% of runs at ' + (ownedAllEra1 ? Math.round(era1Frac / ownedAllEra1 * 100) + '% through era 1' : '-'),
    'maxGap ' + maxGap + 't (' + (maxGap * 0.4).toFixed(0) + 's)', 'avgMaxGap ' + Math.round(gapSum / N) + 't', 'pushbacks/run ' + (push / N).toFixed(1), 'gifts ' + (giftsOwned / N).toFixed(1) + '/' + GIFTS.length].join('  '));
}
