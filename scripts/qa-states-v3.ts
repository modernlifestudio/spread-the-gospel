// Builds realistic save states for visual QA (written to qa-v3/states.json).
import { writeFileSync, mkdirSync } from 'node:fs';
import * as E from '../src/engine/game';
import { autoplay } from '../src/engine/autoplay';
mkdirSync('qa-v3', { recursive: true });
const won = autoplay({ strategy: 'smart', seed: 4242, origin: 'jerusalem' }); const winDay = won.day;
const clean = (s: E.GameState) => { s.pending = null; s.eraNotice = null; s.nextEvent = s.day + 500; s.lastEvent = s.day; return s; };
const at = (d: number) => clean(autoplay({ strategy: 'smart', seed: 4242, origin: 'jerusalem', maxDays: d }));
const early = at(400); const christendom = at(1000); const broadcast = at(1450); const digital = at(Math.min(1950, winDay - 60)); const near = at(winDay - 4);
// era-unlock moment: run until Broadcast Era dawns
const dawn = E.newGame({ origin: 'jerusalem', seed: 4242 }); { const s = autoplay({ strategy: 'smart', seed: 4242, origin: 'jerusalem', maxDays: E.eraStartDay('campaign', 2) - 1 }); Object.assign(dawn, clean(s)); while (dawn.eraNotice === null) { E.tick(dawn); dawn.pending = null; } }
writeFileSync('qa-v3/states.json', JSON.stringify({ early, christendom, broadcast, digital, near, dawn, winDay }));
console.log('winDay', winDay, [early, christendom, broadcast, digital, near, dawn].map((s) => E.eraBanner(s) + ' lit ' + E.litCount(s) + ' sparks ' + s.sparks.length).join(' | '));
