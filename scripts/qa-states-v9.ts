import * as E from '../src/engine/game';
import { writeFileSync, mkdirSync } from 'fs';
// Build 9 QA states: mid-game (AD 850, era 2), an event, an era card, a just-reached AD 500 run (free paywall), and an end screen.
mkdirSync('qa-v9', { recursive: true });
const mk = (n = 700) => { const s = E.newGame({ origin: 'rome', scenario: 'campaign', difficulty: 'missionary', seed: 7 }); for (let i = 0; i < n; i++) { if (s.pending) E.resolveEvent(s, 'a'); if (s.eraNotice !== null) E.dismissEra(s); E.tick(s); if (n < 700 && s.era >= 1) break; } s.pending = null; s.eraNotice = null; s.grace = 60; s.tension = 42; if (!s.owned.includes('pathwitness')) s.owned.push('pathwitness'); s.stance = 'bold'; s.stanceDay = 0; return s; };
const mid = mk();
const ev = mk(); ev.pending = { id: 'crusade' } as any;
const era = mk(); era.eraNotice = era.era;
const ad500 = mk(650);
const end = E.newGame({ origin: 'manila', scenario: 'modern', difficulty: 'missionary', seed: 7 }); for (let i = 0; i < 50; i++) { if (end.pending) E.resolveEvent(end, 'a'); E.tick(end); } end.pending = null; for (const k of Object.keys(end.regions)) { const r = (end.regions as any)[k]; r.reached = true; r.f = 0.97; } // wins on the next tick
writeFileSync('qa-v9/states.json', JSON.stringify({ mid, ev, era, ad500, end }));
console.log('ok', E.yearOf(mid), E.yearOf(ad500), ad500.era);
