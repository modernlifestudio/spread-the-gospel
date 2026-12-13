// Builds realistic mid-game save states for visual QA (written to qa-v1/states.json).
import { writeFileSync } from 'node:fs';
import * as E from '../src/engine/game';
import { autoplay } from '../src/engine/autoplay';
const won = autoplay({ strategy: 'smart', seed: 4242, origin: 'rome' }); const winDay = won.day;
function at(day: number, needSparks: number) { let d = day; for (;;) { const s = autoplay({ strategy: 'smart', seed: 4242, origin: 'rome', maxDays: d }); if (s.sparks.length >= needSparks && !s.pending) return s; d++; if (d > day + 400) return s; } }
const mid = at(Math.round(winDay * 0.62), 3);
const near = autoplay({ strategy: 'smart', seed: 4242, origin: 'rome', maxDays: winDay - 4 }); near.pending = null; near.nextEvent = near.day + 500;
const early = at(Math.round(winDay * 0.3), 2);
writeFileSync('qa-v1/states.json', JSON.stringify({ mid, near, early, winDay }));
console.log('winDay', winDay, 'mid', mid.day, E.litCount(mid), mid.sparks.length, 'early', early.day, 'near', near.day, near.status);
