import * as E from '../src/engine/game';
import { writeFileSync, mkdirSync } from 'fs';
mkdirSync('qa-v7', { recursive: true });
const mk = () => { const s = E.newGame({ origin: 'rome', scenario: 'campaign', difficulty: 'missionary', seed: 7 }); for (let i = 0; i < 700; i++) { if (s.pending) E.resolveEvent(s, 'a'); if (s.eraNotice !== null) E.dismissEra(s); E.tick(s); } s.pending = null; s.eraNotice = null; s.grace = 60; s.tension = 42; s.owned.push('pathwitness'); s.stance = 'bold'; s.stanceDay = 0; return s; };
const mid = mk();
const ev = mk(); ev.pending = { id: 'crusade' } as any;
writeFileSync('qa-v7/states.json', JSON.stringify({ mid, ev }));
console.log('ok', E.yearOf(mid), E.litCount(mid));