/** Build 6 QA states: the Iron Curtain, an opposing force card, the 1095 holy war choice and the Early Church gift waves. Writes qa-v6/states.json. */
import fs from 'fs';
import { autoplay } from '../src/engine/autoplay';
import * as E from '../src/engine/game';
const at = (y: number) => autoplay({ strategy: 'smart', difficulty: 'missionary', seed: 1062, origin: 'rome', maxDays: E.dayForYear('campaign', y) });
const curtain = at(1962); curtain.pending = null; curtain.eraNotice = null; curtain.grace = 34; curtain.tension = 58;
if (!curtain.regions.easternEurope.closed) { curtain.regions.easternEurope.closed = E.dayForYear('campaign', 1989) - curtain.day; curtain.regions.northAsia.closed = curtain.regions.easternEurope.closed; curtain.regions.easternEurope.hidden = true; }
curtain.regions.mena.war = 120;
const force = { ...structuredClone(curtain), pending: { id: 'sealed', region: 'southAsia' } };
const crusade = at(1094); crusade.eraNotice = null; crusade.grace = 30; crusade.pending = { id: 'crusade', region: 'mena' };
const early = E.newGame({ origin: 'jerusalem', seed: 4 }); for (let i = 0; i < 120; i++) { E.tick(early); early.pending = null; early.eraNotice = null; } early.grace = 12;
fs.mkdirSync('qa-v6', { recursive: true }); fs.writeFileSync('qa-v6/states.json', JSON.stringify({ curtain, force, crusade, early }));
console.log('curtain', E.dateLabel(curtain), curtain.status, 'closed', curtain.regions.easternEurope.closed, '| crusade', E.dateLabel(crusade), crusade.status, '| early', E.dateLabel(early));
