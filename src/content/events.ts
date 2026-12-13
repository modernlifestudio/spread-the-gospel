/** Spread the Gospel two-choice events, matched to the five eras. Effect lines are generated from the effects so they always tell the truth. British English. */
import type { EraId, RegionId } from './data';
export interface EventEffect { grace?: number; drift?: number; faithAll?: number; faithTarget?: number; endPersecution?: boolean; spreadBuff?: number; buffDays?: number; reachNew?: boolean; persecute?: number; }
export interface EventChoice { label: string; line: string; fx: EventEffect; }
export interface EventDef { id: string; title: string; body: string; eras: EraId[]; year?: number; target?: 'poorest' | 'persecuted' | 'secular' | 'random'; region?: RegionId; a: EventChoice; b: EventChoice; }
export function fxLine(fx: EventEffect): string {
  const p: string[] = []; const sg = (n: number) => (n > 0 ? '+' : '\u2212') + Math.abs(n);
  if (fx.grace) p.push(sg(fx.grace) + ' Grace');
  if (fx.faithTarget) p.push('faith ' + sg(Math.round(fx.faithTarget * 100)) + '% there');
  if (fx.faithAll) p.push('faith ' + sg(Math.round(fx.faithAll * 1000) / 10) + '% everywhere');
  if (fx.spreadBuff) p.push('spread +' + Math.round(fx.spreadBuff * 100) + '% for ' + (fx.buffDays ?? 90) + ' days');
  if (fx.reachNew) p.push('reaches a new region');
  if (fx.endPersecution) p.push('persecution ends there');
  if (fx.persecute) p.push('persecution there');
  if (fx.drift) p.push('Drift ' + sg(fx.drift));
  return p.join(' \u00b7 ') || 'No change';
}
const ALL: EraId[] = ['early', 'christendom', 'broadcast', 'digital', 'future'];
const LATE: EraId[] = ['broadcast', 'digital', 'future'];
const MOD: EraId[] = ['digital', 'future'];
type Opt = Omit<EventDef, 'id' | 'title' | 'body' | 'eras' | 'a' | 'b'>;
const ev = (id: string, title: string, body: string, eras: EraId[], o: Opt, a: [string, EventEffect], b: [string, EventEffect]): EventDef => ({ id, title, body, eras, ...o, a: { label: a[0], line: fxLine(a[1]), fx: a[1] }, b: { label: b[0], line: fxLine(b[1]), fx: b[1] } });
export const EVENTS: EventDef[] = [
  // Any era
  ev('famine', 'Famine Relief Opportunity', 'Drought has struck {region}. Parishes ask whether to send help.', ALL, { target: 'poorest' }, ['Send relief', { grace: -6, faithTarget: 0.06, drift: -4 }], ['Pray and wait', { grace: 2 }]),
  ev('persecution', 'Faithful Under Pressure', 'Believers in {region} face arrests and closed churches.', ALL, { target: 'persecuted' }, ['Speak up for them', { grace: -6, endPersecution: true }], ['Quiet diplomacy', { faithTarget: -0.03, grace: 3 }]),
  ev('vocations', 'Wave of Vocations', 'A surge of young people ask to join religious orders.', ALL, {}, ['Send them abroad', { spreadBuff: 0.35, buffDays: 100 }], ['Strengthen parishes', { grace: 8 }]),
  ev('flood', 'Floods and Rescue', 'Floods hit {region}. Christian charities could lead the response.', ALL, { target: 'random' }, ['Lead the rescue', { grace: -5, faithTarget: 0.05, drift: -3 }], ['Support from afar', { grace: 1 }]),
  ev('refugees', 'Refugees at the Border', 'Families fleeing conflict arrive in {region}.', ALL, { target: 'random' }, ['Welcome the stranger', { grace: -6, faithTarget: 0.05, drift: -3 }], ['Leave it to others', { drift: 2 }]),
  ev('winter', 'A Hard Winter', 'Snow and hunger grip {region}. The faithful could open their doors.', ALL, { target: 'poorest' }, ['Open the doors', { grace: -4, faithTarget: 0.04 }], ['Keep stores for later', { grace: 3 }]),
  ev('revival', 'A Great Revival', 'Crowds are gathering to pray in fields and squares.', ALL, {}, ['Fan the flame', { grace: -5, spreadBuff: 0.4, buffDays: 90, drift: -2 }], ['Gather the offerings', { grace: 8 }]),
  ev('missionaries', 'Missionaries Ask to Set Out', 'A band of missionaries are ready to travel to the ends of the earth.', ['early', 'christendom', 'broadcast'], {}, ['Bless their journey', { grace: -5, reachNew: true }], ['Keep them home', { grace: 3 }]),
  // Era 1: Early Church
  ev('edict', 'Edict of Milan', 'Christians are free to worship in the open at last.', ['early'], { year: 313 }, ['Build public basilicas', { grace: -6, faithAll: 0.02 }], ['Keep the simple house churches', { grace: 5 }]),
  ev('nicaea', 'Council of Nicaea', 'Bishops from across the world gather to state the faith clearly.', ['early'], { year: 325 }, ['Define the Creed', { drift: -6, faithAll: 0.01 }], ['Send the bishops out to preach', { spreadBuff: 0.3, buffDays: 90 }]),
  ev('jerome', 'Scripture in Latin', 'A scholar named Jerome offers a fresh translation of the Bible.', ['early'], { year: 382 }, ['Copy it widely', { grace: -4, spreadBuff: 0.25, buffDays: 100 }], ['Keep the scholars working', { grace: 5 }]),
  ev('augustine', 'A Restless Scholar Converts', 'Augustine of Hippo asks for baptism and wants to write.', ['early'], { year: 386 }, ['Spread his writings', { drift: -5 }], ['Make him a bishop', { grace: 6 }]),
  ev('patrick', 'St Patrick Returns to Ireland', 'A former captive wants to carry the faith back to the Irish.', ['early'], { year: 432, region: 'britishIsles' }, ['Back his mission', { grace: -5, faithTarget: 0.08 }], ['Pray for him', { grace: 3 }]),
  ev('desertcall', 'Call of the Desert', 'Men and women leave the cities to pray in the wilderness.', ['early'], {}, ['Bless the hermits', { drift: -4 }], ['Ask them to stay and serve', { grace: 6 }]),
  ev('bloodseed', 'The Blood of the Martyrs', 'The courage of martyrs in {region} moves many hearts.', ['early', 'christendom'], { target: 'random' }, ['Honour their witness', { grace: -3, faithTarget: 0.06 }], ['Keep their memory quietly', { grace: 4 }]),
  ev('crackdown-rome', 'Imperial Crackdown', 'Officials in {region} demand sacrifice to the emperor.', ['early'], { target: 'random' }, ['Retreat to the catacombs', { grace: -4, faithTarget: -0.02 }], ['Worship openly anyway', { grace: 5, persecute: 90 }]),
  // Era 2: Christendom & Print
  ev('benedict', 'A Rule for Monks', 'Benedict of Nursia writes a Rule of prayer and work.', ['christendom'], { year: 529 }, ['Found abbeys everywhere', { grace: -6, spreadBuff: 0.3, buffDays: 120 }], ['One model abbey', { grace: 5 }]),
  ev('gregory', 'Mission to the English', 'Pope Gregory asks for monks to sail to the English kingdoms.', ['christendom'], { year: 597, region: 'britishIsles' }, ['Send Augustine of Canterbury', { grace: -5, faithTarget: 0.06 }], ['Wait for calmer seas', { grace: 3 }]),
  ev('slavs', 'Apostles to the Slavs', 'Cyril and Methodius offer to write a new alphabet for the Slavs.', ['christendom'], { year: 863, region: 'easternEurope' }, ['Create the alphabet', { grace: -5, faithTarget: 0.07 }], ['Teach in Greek', { grace: 3 }]),
  ev('universities', 'Students Flock to Learn', 'Young scholars crowd the cathedral schools.', ['christendom'], { year: 1150 }, ['Found a university', { grace: -6, drift: -4 }], ['Keep teaching in cloisters', { grace: 4 }]),
  ev('francis', 'A Poor Man of Assisi', 'Francis gives away everything and begins to preach peace.', ['christendom'], { year: 1209 }, ['Embrace his poverty', { drift: -6 }], ['Send friars abroad', { spreadBuff: 0.3, buffDays: 90 }]),
  ev('compostela', 'Road to Compostela', 'Pilgrims crowd the roads to the shrine of St James.', ['christendom'], {}, ['Build pilgrim hostels', { grace: -5, spreadBuff: 0.25, buffDays: 100 }], ['Let them find their own way', { grace: 4 }]),
  ev('gutenberg', "Gutenberg's Press", 'A goldsmith in Mainz can print a whole Bible with movable type.', ['christendom'], { year: 1450 }, ['Print Bibles for all', { grace: -8, spreadBuff: 0.45, buffDays: 120 }], ['Keep the scriptoria', { grace: 6 }]),
  ev('kongo', 'The Kingdom of Kongo Asks for Baptism', 'The king of Kongo invites missionaries to his court.', ['christendom'], { year: 1491, region: 'subSaharanAfrica' }, ['Send missionaries', { grace: -5, faithTarget: 0.06 }], ['Send letters and gifts', { grace: 3 }]),
  ev('reform', 'Calls for Reform', 'Many say the Church has grown worldly and must be renewed.', ['christendom'], { year: 1517 }, ['Pursue renewal and dialogue', { grace: -5, drift: -5 }], ['Hold firm and wait', { grace: 4, drift: 5 }]),
  ev('guadalupe', 'Our Lady of Guadalupe', 'Juan Diego tells of a lady on Tepeyac hill.', ['christendom'], { year: 1531, region: 'centralAmerica' }, ['Build her shrine', { grace: -4, faithTarget: 0.09 }], ['Record the account', { grace: 4 }]),
  ev('xavier', 'Francis Xavier Sets Sail', 'A Jesuit asks to sail for India, Japan and beyond.', ['christendom'], { year: 1542, region: 'eastAsia' }, ['Fund the voyage', { grace: -6, faithTarget: 0.06 }], ['Keep him in Europe', { grace: 3 }]),
  ev('ricci', 'A Scholar at the Ming Court', 'Matteo Ricci has won friends among Chinese scholars.', ['christendom'], { year: 1601, region: 'eastAsia' }, ['Learn the culture deeply', { grace: -3, faithTarget: 0.05 }], ['Preach plainly', { grace: 3, drift: 2 }]),
  ev('newfrance', 'Missions in New France', 'Missionaries ask to live among the peoples of the northern forests.', ['christendom'], { year: 1640, region: 'northAmerica' }, ['Send them', { grace: -5, faithTarget: 0.06 }], ['Stay on the coast', { grace: 3 }]),
  ev('cathedral', 'Cathedral Restoration', 'An ancient cathedral in {region} needs urgent repair.', ['christendom', 'broadcast', 'digital', 'future'], { target: 'secular' }, ['Restore it', { grace: -6, faithTarget: 0.05, drift: -2 }], ['Turn it into a museum', { grace: 5, drift: 3 }]),
  ev('jubilee', 'Jubilee Year', 'A Holy Year is proclaimed. Pilgrims are asking for help to travel.', ['christendom', 'broadcast', 'digital', 'future'], {}, ['Fund pilgrim travel', { grace: -8, spreadBuff: 0.4, buffDays: 120 }], ['Keep it local', { grace: 4 }]),
  ev('scandal', 'Trust Shaken', 'A financial scandal in one diocese makes headlines.', ['christendom', 'broadcast', 'digital', 'future'], {}, ['Open the books', { grace: -5, drift: -3 }], ['Say nothing', { drift: 6 }]),
  ev('saint', 'A New Saint', 'A beloved local figure from {region} is canonised.', ['christendom', 'broadcast', 'digital', 'future'], { target: 'random' }, ['Celebrate worldwide', { faithAll: 0.01, grace: 3 }], ['Celebrate locally', { faithTarget: 0.06 }]),
  ev('council', 'A Council Gathers', 'Bishops gather to discuss how to speak to a changing world.', ['christendom', 'broadcast'], {}, ['Focus on renewal', { drift: -6 }], ['Focus on mission', { spreadBuff: 0.3, buffDays: 90 }]),
  ev('crackdown', 'Persecution Crackdown', 'Authorities in {region} threaten to close every church.', ['christendom', 'broadcast', 'digital', 'future'], { target: 'random' }, ['Negotiate protections', { grace: -6, drift: -1 }], ['Stand firm publicly', { grace: 5, persecute: 100 }]),
  // Era 3: Broadcast
  ev('vaticanradio', 'Vatican Radio Goes On Air', 'A young engineer named Marconi has built a transmitter for the Pope.', ['broadcast'], { year: 1931 }, ['Fund more transmitters', { grace: -7, faithAll: 0.015 }], ['Local stations only', { grace: 5 }]),
  ev('war', 'A World at War', 'War spreads across continents. Many are hunted and homeless.', ['broadcast'], { year: 1940 }, ['Shelter the persecuted', { grace: -6, drift: -5 }], ['Pray for peace', { grace: 3, drift: 3 }]),
  ev('tvmass', 'First Televised Mass', 'A television network offers to broadcast Christmas Mass live.', ['broadcast'], { year: 1948 }, ['Broadcast nationwide', { grace: -6, spreadBuff: 0.35, buffDays: 100, drift: -2 }], ['Keep it in the church', { grace: 4 }]),
  ev('calcutta', 'Missionaries of Charity', 'A sister in Calcutta asks to serve the poorest of the poor.', ['broadcast'], { year: 1950, region: 'southAsia' }, ['Support her order', { grace: -5, faithTarget: 0.07, drift: -2 }], ['Pray for her work', { grace: 3 }]),
  ev('primetime', 'A Bishop on Prime Time', 'A bishop’s weekly television talk tops the ratings.', ['broadcast'], { year: 1952, region: 'northAmerica' }, ['Back the show', { grace: -5, faithTarget: 0.07 }], ['Leave it to the network', { grace: 3 }]),
  ev('jetage', 'The Jet Age', 'Airlines now cross oceans in hours.', ['broadcast'], { year: 1958 }, ['Fly missionaries everywhere', { grace: -6, reachNew: true }], ['Use the savings at home', { grace: 4 }]),
  ev('papaltravel', 'A Pope Takes to the Skies', 'For the first time, a Pope plans journeys to every continent.', ['broadcast'], { year: 1964 }, ['Plan a world journey', { grace: -7, faithAll: 0.02 }], ['Stay in Rome', { grace: 5 }]),
  ev('sixties', 'The Swinging Sixties', 'Music and fashion are changing fast. Many young people drift away.', ['broadcast'], { year: 1966 }, ['Meet the culture with joy', { grace: -4, drift: -3 }], ['Wait it out', { grace: 3, drift: 5 }]),
  ev('wyd', 'First World Youth Day', 'Young people from every nation want to gather with the Pope.', ['broadcast'], { year: 1986 }, ['Invite every nation', { grace: -7, spreadBuff: 0.4, buffDays: 100 }], ['A small gathering', { grace: 4 }]),
  ev('airwaves', 'Airwaves for Sale', 'A national broadcaster in {region} offers cheap airtime.', ['broadcast', 'digital'], { target: 'random' }, ['Buy the airtime', { grace: -7, faithTarget: 0.07 }], ['Not now', { grace: 2 }]),
  ev('debate', 'Public Debate', 'A famous sceptic challenges the faithful to a televised debate.', LATE, { target: 'secular' }, ['Accept the challenge', { faithTarget: 0.05, drift: 2 }], ['Decline politely', { drift: 1 }]),
  ev('eucharistic', 'Eucharistic Congress', 'A great Eucharistic Congress could be hosted in {region}.', LATE, { target: 'random' }, ['Host it', { grace: -8, faithTarget: 0.09 }], ['Hold a smaller gathering', { grace: 2 }]),
  ev('laws', 'A Hostile New Law', 'Lawmakers propose limits on religious schools.', LATE, {}, ['Campaign against it', { grace: -5, drift: -2 }], ['Adapt quietly', { drift: 4 }]),
  // Era 4: Digital
  ev('www', 'The World Wide Web Opens', 'Anyone can now publish a page that the whole world can read.', ['digital'], { year: 1995 }, ['Launch parish websites', { grace: -6, spreadBuff: 0.35, buffDays: 100 }], ['Stick with print', { grace: 5 }]),
  ev('smartphone', 'Smartphone Boom', 'Billions now carry a phone everywhere they go.', ['digital'], { year: 2008 }, ['Build prayer apps', { grace: -7, faithAll: 0.015, drift: -2 }], ['Let others build them', { grace: 4, drift: 2 }]),
  ev('livestream', 'Masses Go Online', 'Churches are closed for a season. Families want to pray at home.', ['digital'], { year: 2020 }, ['Livestream every parish', { grace: -6, drift: -4 }], ['Wait to reopen', { grace: 4, drift: 2 }]),
  ev('viral', 'Viral Testimony', 'A young convert’s story is spreading online.', MOD, {}, ['Share it widely', { spreadBuff: 0.25, buffDays: 80, drift: 1 }], ['Let it be', { grace: 3 }]),
  ev('hostility', 'Online Hostility', 'A wave of mockery targets believers on social media.', MOD, {}, ['Answer with charity', { grace: -4, drift: -3 }], ['Log off for a while', { grace: 2, drift: 4 }]),
  ev('wells', 'Crowdfunded Wells', 'Parishioners want to fund clean water wells in {region}.', MOD, { target: 'poorest' }, ['Fund the wells', { grace: -5, faithTarget: 0.06, drift: -2 }], ['Keep the money local', { grace: 2 }]),
  ev('busy', 'Busy Lives, Empty Pews', 'Long commutes leave families too tired for Sunday Mass.', MOD, {}, ['Open evening Masses', { grace: -4, drift: -4 }], ['Keep the old timetable', { grace: 3, drift: 3 }]),
  // Era 5: Future Horizon
  ev('orbital', 'Orbital Comms Opening', 'A new satellite network can reach the most remote and restricted places.', ['future'], { year: 2035 }, ['Lease satellite bandwidth', { grace: -8, reachNew: true, faithAll: 0.01 }], ['Wait for prices to fall', { grace: 6 }]),
  ev('holopilgrim', 'Holographic Pilgrimage', 'Schools can now walk the streets of Jerusalem in holographic form.', ['future'], { year: 2038 }, ['Open it to every school', { grace: -6, spreadBuff: 0.4, buffDays: 100 }], ['Keep it a museum piece', { grace: 5 }]),
  ev('orbitmass', 'First Mass in Orbit', 'A chaplain on a space station asks to celebrate Mass for the world.', ['future'], { year: 2042 }, ['Broadcast it everywhere', { grace: -4, faithAll: 0.015 }], ['Keep it private', { grace: 4 }]),
  ev('headsets', 'Neural Headset Craze', 'Everyone is wearing headsets that promise instant calm.', ['future'], {}, ['Teach silent prayer', { grace: -5, drift: -5 }], ['Ignore the trend', { grace: 3, drift: 4 }]),
  ev('megacity', 'A New Megacity Rises', 'Millions are moving to a brand new city in {region}.', ['future'], { target: 'random' }, ['Plant parishes early', { grace: -6, faithTarget: 0.07 }], ['Wait until it settles', { grace: 3 }]),
  ev('seas', 'Rising Seas', 'Coastal towns in {region} must move inland.', ['future'], { target: 'random' }, ['Lead the relocation', { grace: -6, faithTarget: 0.05, drift: -3 }], ['Send prayers and supplies', { grace: 2 }]),
  ev('solar', 'Solar Parishes', 'Villages in {region} could get power from parish solar roofs.', ['future'], { target: 'poorest' }, ['Fund the roofs', { grace: -5, faithTarget: 0.06 }], ['Fund them next year', { grace: 3 }]),
];
