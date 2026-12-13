/** Spread the Gospel content: regions, gifts (upgrades), origins, scenarios, feasts and events. British English. */
export type TreeId = 'outreach' | 'mercy' | 'steadfast';
export type RegionId = 'westernEurope' | 'britishIsles' | 'northernEurope' | 'easternEurope' | 'northAmerica' | 'centralAmerica' | 'southAmerica' | 'subSaharanAfrica' | 'mena' | 'southAsia' | 'eastAsia' | 'southeastAsia' | 'oceania' | 'northAsia';
export interface RegionDef { id: RegionId; name: string; short: string; pop: number; secular: number; wealth: number; hostility: number; sea: boolean; air: boolean; neighbours: RegionId[]; patron: string; }
export const REGIONS: RegionDef[] = [
  { id: 'westernEurope', name: 'Western Europe', short: 'W. Europe', pop: 300, secular: 0.68, wealth: 0.85, hostility: 0.05, sea: true, air: true, neighbours: ['britishIsles', 'northernEurope', 'easternEurope', 'mena'], patron: 'St Benedict of Nursia' },
  { id: 'britishIsles', name: 'British Isles', short: 'Brit. Isles', pop: 72, secular: 0.72, wealth: 0.85, hostility: 0.05, sea: true, air: true, neighbours: ['westernEurope', 'northernEurope'], patron: 'St Patrick' },
  { id: 'northernEurope', name: 'Northern Europe', short: 'N. Europe', pop: 35, secular: 0.85, wealth: 0.9, hostility: 0.03, sea: true, air: true, neighbours: ['westernEurope', 'britishIsles', 'easternEurope'], patron: 'St Bridget of Sweden' },
  { id: 'easternEurope', name: 'Eastern Europe', short: 'E. Europe', pop: 290, secular: 0.5, wealth: 0.55, hostility: 0.15, sea: true, air: true, neighbours: ['westernEurope', 'northernEurope', 'northAsia', 'mena'], patron: 'Sts Cyril and Methodius' },
  { id: 'northAmerica', name: 'North America', short: 'N. America', pop: 375, secular: 0.55, wealth: 0.9, hostility: 0.05, sea: true, air: true, neighbours: ['centralAmerica'], patron: 'St Kateri Tekakwitha' },
  { id: 'centralAmerica', name: 'Central America & Caribbean', short: 'C. America', pop: 215, secular: 0.3, wealth: 0.45, hostility: 0.2, sea: true, air: true, neighbours: ['northAmerica', 'southAmerica'], patron: 'St Juan Diego' },
  { id: 'southAmerica', name: 'South America', short: 'S. America', pop: 440, secular: 0.3, wealth: 0.45, hostility: 0.15, sea: true, air: true, neighbours: ['centralAmerica'], patron: 'St Rose of Lima' },
  { id: 'subSaharanAfrica', name: 'Sub-Saharan Africa', short: 'Africa', pop: 1200, secular: 0.15, wealth: 0.15, hostility: 0.35, sea: true, air: true, neighbours: ['mena'], patron: 'St Josephine Bakhita' },
  { id: 'mena', name: 'Middle East & North Africa', short: 'Middle East', pop: 600, secular: 0.35, wealth: 0.45, hostility: 0.75, sea: true, air: true, neighbours: ['westernEurope', 'easternEurope', 'subSaharanAfrica', 'southAsia', 'northAsia'], patron: 'St Charbel Makhlouf' },
  { id: 'southAsia', name: 'South Asia', short: 'S. Asia', pop: 2000, secular: 0.3, wealth: 0.25, hostility: 0.6, sea: true, air: true, neighbours: ['mena', 'northAsia', 'eastAsia', 'southeastAsia'], patron: 'St Thomas the Apostle' },
  { id: 'eastAsia', name: 'East Asia', short: 'E. Asia', pop: 1650, secular: 0.75, wealth: 0.6, hostility: 0.7, sea: true, air: true, neighbours: ['northAsia', 'southAsia', 'southeastAsia'], patron: 'St Andrew Kim Taegon' },
  { id: 'southeastAsia', name: 'Southeast Asia', short: 'SE Asia', pop: 690, secular: 0.3, wealth: 0.35, hostility: 0.35, sea: true, air: true, neighbours: ['southAsia', 'eastAsia', 'oceania'], patron: 'St Lorenzo Ruiz' },
  { id: 'oceania', name: 'Oceania', short: 'Oceania', pop: 45, secular: 0.55, wealth: 0.8, hostility: 0.05, sea: true, air: true, neighbours: ['southeastAsia'], patron: 'St Mary MacKillop' },
  { id: 'northAsia', name: 'Central & North Asia', short: 'N. Asia', pop: 220, secular: 0.55, wealth: 0.45, hostility: 0.45, sea: false, air: true, neighbours: ['easternEurope', 'mena', 'southAsia', 'eastAsia'], patron: 'St Andrew the Apostle' },
];
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<RegionId, RegionDef>;

export interface Mods { spread: number; land: number; sea: number; air: number; digital: number; poor: number; rich: number; secRes: number; persRes: number; driftSlow: number; keep: number; sparkRate: number; sparkValue: number; graceIncome: number; }
export const BASE_MODS: Mods = { spread: 1, land: 0.004, sea: 0.0012, air: 0, digital: 0, poor: 0, rich: 0, secRes: 0, persRes: 0, driftSlow: 0, keep: 0, sparkRate: 0, sparkValue: 0, graceIncome: 0 };
export interface GiftDef { id: string; tree: TreeId; name: string; cost: number; requires: string[]; line: string; mods: Partial<Mods>; driftNow?: number; modernOnly?: boolean; }
export const GIFTS: GiftDef[] = [
  // Outreach: how faith spreads
  { id: 'street', tree: 'outreach', name: 'Street Preaching', cost: 5, requires: [], line: 'Faith spreads 25% faster in every lit region.', mods: { spread: 0.25, land: 0.003 } },
  { id: 'parish', tree: 'outreach', name: 'Parish Churches', cost: 8, requires: ['street'], line: 'Spread +25% and a steady trickle of extra Grace.', mods: { spread: 0.25, graceIncome: 0.03 } },
  { id: 'translations', tree: 'outreach', name: 'Scripture Translations', cost: 9, requires: ['street'], line: 'The Word in every tongue: spread +15%, Secularism resisted.', mods: { spread: 0.15, secRes: 0.06, land: 0.002 } },
  { id: 'pilgrimage', tree: 'outreach', name: 'Pilgrimage Routes', cost: 9, requires: ['street'], line: 'Overland routes carry faith to neighbouring regions far faster.', mods: { land: 0.008 } },
  { id: 'monasteries', tree: 'outreach', name: 'Monasteries & Abbeys', cost: 11, requires: ['parish'], line: 'Spread +20% and Grace Sparks appear 30% more often.', mods: { spread: 0.2, sparkRate: 0.3 } },
  { id: 'ships', tree: 'outreach', name: 'Missionary Ships & Flights', cost: 13, requires: ['pilgrimage'], line: 'Opens strong sea and air routes between distant regions.', mods: { sea: 0.008, air: 0.006 } },
  { id: 'radio', tree: 'outreach', name: 'Catholic Radio', cost: 13, requires: ['translations'], line: 'Broadcasts reach every region and wealthy homes listen.', mods: { digital: 0.004, rich: 0.12 }, modernOnly: true },
  { id: 'youth', tree: 'outreach', name: 'Youth Festivals', cost: 15, requires: ['parish'], line: 'Spread +30% and young pilgrims fly faith abroad.', mods: { spread: 0.3, air: 0.003 } },
  { id: 'digital', tree: 'outreach', name: 'Digital Evangelisation', cost: 20, requires: ['radio'], line: 'Online missions: strong worldwide reach, big boost in rich regions.', mods: { digital: 0.008, rich: 0.25, secRes: 0.05 }, modernOnly: true },
  // Works of Mercy: deepening faith and winning hearts
  { id: 'feeding', tree: 'mercy', name: 'Feeding the Poor', cost: 5, requires: [], line: 'Hearts open in poorer regions (+35%). Secular Drift falls by 4.', mods: { poor: 0.35 }, driftNow: -4 },
  { id: 'rosary', tree: 'mercy', name: 'Daily Rosary & Sacraments', cost: 7, requires: [], line: 'Extra Grace every day and every Spark is worth 1 more.', mods: { graceIncome: 0.05, sparkValue: 1 } },
  { id: 'schools', tree: 'mercy', name: 'Parish Schools', cost: 9, requires: ['feeding'], line: 'Spread +15%, wealthy regions warm up, Drift slows 5%.', mods: { spread: 0.15, rich: 0.1, driftSlow: 0.05 } },
  { id: 'hospitals', tree: 'mercy', name: 'Hospitals & Clinics', cost: 10, requires: ['feeding'], line: 'Poorer regions +25% and Secular Drift slows 8%.', mods: { poor: 0.25, driftSlow: 0.08 } },
  { id: 'family', tree: 'mercy', name: 'Family Prayer', cost: 11, requires: ['rosary'], line: 'Faith is handed down: Drift slows 10% and erodes 30% less.', mods: { driftSlow: 0.1, keep: 0.3 } },
  { id: 'art', tree: 'mercy', name: 'Sacred Art & Music', cost: 12, requires: ['schools'], line: 'Beauty wins the wealthy (+25%) and resists Secularism.', mods: { rich: 0.25, secRes: 0.08 } },
  { id: 'saints', tree: 'mercy', name: "Patron Saints' Witness", cost: 14, requires: ['rosary'], line: 'Grace Sparks appear 50% more often and spread +10%.', mods: { sparkRate: 0.5, spread: 0.1 } },
  { id: 'retreats', tree: 'mercy', name: 'Retreat Houses', cost: 16, requires: ['family'], line: 'Drift slows a further 12% and erodes 30% less.', mods: { driftSlow: 0.12, keep: 0.3 } },
  // Steadfastness: overcoming resistance
  { id: 'apologetics', tree: 'steadfast', name: 'Apologetics', cost: 6, requires: [], line: 'Reasoned answers: Secularism resisted everywhere (+15%).', mods: { secRes: 0.15 } },
  { id: 'dialogue', tree: 'steadfast', name: 'Interfaith Dialogue', cost: 8, requires: ['apologetics'], line: 'Persecution waves are rarer and 25% weaker.', mods: { persRes: 0.25 } },
  { id: 'transparency', tree: 'steadfast', name: 'Charitable Transparency', cost: 9, requires: ['apologetics'], line: 'Trust restored: Drift falls by 5 and slows 12%.', mods: { driftSlow: 0.12 }, driftNow: -5 },
  { id: 'inculturation', tree: 'steadfast', name: 'Cultural Inculturation', cost: 11, requires: ['apologetics'], line: 'The Gospel at home in every culture: spread +15%, poorer regions +15%.', mods: { spread: 0.15, poor: 0.15, secRes: 0.05 } },
  { id: 'underground', tree: 'steadfast', name: 'Underground Church', cost: 12, requires: ['dialogue'], line: 'Faith survives in secret: persecution 40% weaker.', mods: { persRes: 0.4 } },
  { id: 'synods', tree: 'steadfast', name: 'Renewal Synods', cost: 15, requires: ['transparency'], line: 'Deep renewal: Secularism resisted (+20%) and Drift falls by 6.', mods: { secRes: 0.2 }, driftNow: -6 },
  { id: 'martyrs', tree: 'steadfast', name: "Martyrs' Witness", cost: 16, requires: ['underground'], line: 'Courage inspires: persecution 25% weaker and spread +10%.', mods: { persRes: 0.25, spread: 0.1 } },
];
export const GIFT_BY_ID = Object.fromEntries(GIFTS.map((g) => [g.id, g])) as Record<string, GiftDef>;
export const TREES: { id: TreeId; name: string; blurb: string }[] = [
  { id: 'outreach', name: 'Outreach', blurb: 'How faith spreads' },
  { id: 'mercy', name: 'Works of Mercy', blurb: 'Deepening faith, winning hearts' },
  { id: 'steadfast', name: 'Steadfastness', blurb: 'Overcoming resistance' },
];

export interface OriginDef { id: string; city: string; region: RegionId; trait: string; traitLine: string; mods: Partial<Mods>; grace?: number; }
export const ORIGINS: OriginDef[] = [
  { id: 'jerusalem', city: 'Jerusalem', region: 'mena', trait: 'Way of the Apostles', traitLine: 'Overland routes start stronger.', mods: { land: 0.004 } },
  { id: 'rome', city: 'Rome', region: 'westernEurope', trait: 'Chair of Peter', traitLine: 'Extra Grace from day one.', mods: { graceIncome: 0.04 }, grace: 4 },
  { id: 'ireland', city: 'Armagh', region: 'britishIsles', trait: 'Wandering Monks', traitLine: 'Sea routes start stronger.', mods: { sea: 0.005 } },
  { id: 'manila', city: 'Manila', region: 'southeastAsia', trait: 'Fiesta Faith', traitLine: 'Faith spreads 15% faster.', mods: { spread: 0.15 } },
  { id: 'mexico', city: 'Mexico City', region: 'centralAmerica', trait: "Guadalupe's Mantle", traitLine: 'Poorer regions open up 20% faster.', mods: { poor: 0.2 } },
  { id: 'kampala', city: 'Kampala', region: 'subSaharanAfrica', trait: 'Courage of Namugongo', traitLine: 'Persecution 20% weaker.', mods: { persRes: 0.2 } },
];
export const ORIGIN_BY_ID = Object.fromEntries(ORIGINS.map((o) => [o.id, o])) as Record<string, OriginDef>;

export type ScenarioId = 'modern' | 'apostolic' | 'renewal';
export interface ScenarioDef { id: ScenarioId; name: string; line: string; startYear: number; unlock: string; forcedOrigin?: string; driftStart: number; driftMult: number; persMult: number; startFaith?: Partial<Record<RegionId, number>>; }
export const SCENARIOS: ScenarioDef[] = [
  { id: 'modern', name: 'Modern Digital Era', line: 'Radio, flights and the internet. The classic mission.', startYear: 2027, unlock: 'Open from the start', driftStart: 0, driftMult: 1, persMult: 1 },
  { id: 'apostolic', name: 'Apostolic Age', line: 'From Jerusalem with sandals and ships. No radio, no internet.', startYear: 33, unlock: 'Win any mission', forcedOrigin: 'jerusalem', driftStart: 0, driftMult: 0.76, persMult: 1.5 },
  { id: 'renewal', name: 'Age of Renewal', line: 'Faith is everywhere but fading fast. Rekindle the world.', startYear: 2040, unlock: 'Win on Missionary', driftStart: 12, driftMult: 0.86, persMult: 0.8, startFaith: { westernEurope: 0.18, britishIsles: 0.1, northernEurope: 0.06, easternEurope: 0.2, northAmerica: 0.2, centralAmerica: 0.3, southAmerica: 0.32, subSaharanAfrica: 0.25, oceania: 0.12, southeastAsia: 0.15 } },
];
export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s])) as Record<ScenarioId, ScenarioDef>;

export type Difficulty = 'pilgrim' | 'missionary' | 'apostle';
export const DIFFICULTIES: { id: Difficulty; name: string; line: string; target: number; driftMult: number; growth: number }[] = [
  { id: 'pilgrim', name: 'Pilgrim', line: 'Gentle. Light every region to 55%.', target: 0.55, driftMult: 0.8, growth: 1.12 },
  { id: 'missionary', name: 'Missionary', line: 'Balanced. Light every region to 60%.', target: 0.6, driftMult: 1, growth: 1 },
  { id: 'apostle', name: 'Apostle', line: 'Demanding. Light every region to 66%. Unlocks after a Missionary win.', target: 0.66, driftMult: 1.15, growth: 0.95 },
];

export interface FeastDef { id: string; name: string; month?: number; day?: number; easterOffset?: number; region?: RegionId; ancient?: boolean; grace: number; boost: number; drift?: number; headline: string; }
export const FEASTS: FeastDef[] = [
  { id: 'mother', name: 'Mary, Mother of God', month: 1, day: 1, grace: 3, boost: 0, ancient: true, headline: 'New Year opens with the Feast of Mary, Mother of God' },
  { id: 'bakhita', name: 'St Josephine Bakhita', month: 2, day: 8, region: 'subSaharanAfrica', grace: 2, boost: 0.02, headline: 'Feast of St Josephine Bakhita fills churches across Africa' },
  { id: 'cyril', name: 'Sts Cyril and Methodius', month: 2, day: 14, region: 'easternEurope', grace: 2, boost: 0.02, headline: 'Sts Cyril and Methodius honoured: new translations spread east' },
  { id: 'patrick', name: 'St Patrick', month: 3, day: 17, region: 'britishIsles', grace: 2, boost: 0.03, headline: 'St Patrick’s Day processions light up the British Isles' },
  { id: 'easter', name: 'Easter Sunday', easterOffset: 0, grace: 6, boost: 0.01, drift: -1.5, ancient: true, headline: 'He is risen! Easter joy rings out across the world' },
  { id: 'pentecost', name: 'Pentecost', easterOffset: 49, grace: 4, boost: 0.01, ancient: true, headline: 'Pentecost: the Gospel is heard in many tongues' },
  { id: 'lwanga', name: 'St Charles Lwanga and Companions', month: 6, day: 3, region: 'subSaharanAfrica', grace: 2, boost: 0.02, headline: 'Pilgrims walk to Namugongo for the Uganda Martyrs' },
  { id: 'peterpaul', name: 'Sts Peter and Paul', month: 6, day: 29, region: 'westernEurope', grace: 3, boost: 0.02, ancient: true, headline: 'Rome celebrates Sts Peter and Paul with crowds of pilgrims' },
  { id: 'thomas', name: 'St Thomas the Apostle', month: 7, day: 3, region: 'southAsia', grace: 2, boost: 0.02, ancient: true, headline: 'Feast of St Thomas: the faith of India’s ancient Christians inspires many' },
  { id: 'benedict', name: 'St Benedict', month: 7, day: 11, region: 'westernEurope', grace: 2, boost: 0.015, headline: 'St Benedict’s feast: abbeys open their doors to visitors' },
  { id: 'kateri', name: 'St Kateri Tekakwitha', month: 7, day: 14, region: 'northAmerica', grace: 2, boost: 0.02, headline: 'St Kateri Tekakwitha honoured across North America' },
  { id: 'bridget', name: 'St Bridget of Sweden', month: 7, day: 23, region: 'northernEurope', grace: 2, boost: 0.02, headline: 'Feast of St Bridget of Sweden warms the North' },
  { id: 'charbel', name: 'St Charbel', month: 7, day: 24, region: 'mena', grace: 2, boost: 0.02, headline: 'Thousands visit the hermitage of St Charbel in Lebanon' },
  { id: 'mackillop', name: 'St Mary MacKillop', month: 8, day: 8, region: 'oceania', grace: 2, boost: 0.02, headline: 'St Mary MacKillop’s schools celebrate her feast across Oceania' },
  { id: 'assumption', name: 'The Assumption', month: 8, day: 15, grace: 3, boost: 0.005, ancient: true, headline: 'The Assumption of Our Lady celebrated with processions worldwide' },
  { id: 'rose', name: 'St Rose of Lima', month: 8, day: 23, region: 'southAmerica', grace: 2, boost: 0.02, headline: 'Lima rejoices on the feast of St Rose' },
  { id: 'claver', name: 'St Peter Claver', month: 9, day: 9, region: 'centralAmerica', grace: 2, boost: 0.02, headline: 'St Peter Claver remembered: a wave of care for the forgotten' },
  { id: 'kim', name: 'Sts Andrew Kim and Companions', month: 9, day: 20, region: 'eastAsia', grace: 2, boost: 0.02, headline: 'Korean martyrs honoured: courage spreads across East Asia' },
  { id: 'ruiz', name: 'St Lorenzo Ruiz', month: 9, day: 28, region: 'southeastAsia', grace: 2, boost: 0.02, headline: 'Feast of St Lorenzo Ruiz celebrated across the Philippines' },
  { id: 'therese', name: 'St Thérèse of Lisieux', month: 10, day: 1, grace: 4, boost: 0.005, headline: 'St Thérèse, patroness of missions, inspires new missionaries' },
  { id: 'francis', name: 'St Francis of Assisi', month: 10, day: 4, region: 'westernEurope', grace: 2, boost: 0.01, drift: -1, headline: 'Feast of St Francis sparks a charity wave across Europe' },
  { id: 'andrew', name: 'St Andrew the Apostle', month: 11, day: 30, region: 'northAsia', grace: 2, boost: 0.02, ancient: true, headline: 'St Andrew’s Day: missions push across the steppe' },
  { id: 'xavier', name: 'St Francis Xavier', month: 12, day: 3, region: 'eastAsia', grace: 3, boost: 0.015, headline: 'St Francis Xavier’s feast stirs missionary zeal in Asia' },
  { id: 'guadalupe', name: 'Our Lady of Guadalupe', month: 12, day: 12, region: 'centralAmerica', grace: 3, boost: 0.03, headline: 'Millions of pilgrims honour Our Lady of Guadalupe' },
  { id: 'christmas', name: 'Christmas Day', month: 12, day: 25, grace: 6, boost: 0.01, drift: -1.5, ancient: true, headline: 'Christmas: midnight Masses glow in every time zone' },
];

export interface EventEffect { grace?: number; drift?: number; faithAll?: number; faithTarget?: number; endPersecution?: boolean; spreadBuff?: number; buffDays?: number; }
export interface EventDef { id: string; title: string; body: string; target?: 'poorest' | 'persecuted' | 'secular' | 'random'; ancientOk?: boolean; a: { label: string; line: string; fx: EventEffect }; b: { label: string; line: string; fx: EventEffect }; }
export const EVENTS: EventDef[] = [
  { id: 'famine', title: 'Famine Relief Opportunity', body: 'Drought has struck {region}. Parishes ask whether to send help.', target: 'poorest', ancientOk: true, a: { label: 'Send relief', line: '−6 Grace, faith grows there, Drift −4', fx: { grace: -6, faithTarget: 0.06, drift: -4 } }, b: { label: 'Pray and wait', line: '+2 Grace', fx: { grace: 2 } } },
  { id: 'debate', title: 'Public Debate', body: 'A famous sceptic challenges the faithful to a televised debate.', target: 'secular', a: { label: 'Accept the challenge', line: 'Faith rises there, Drift +2', fx: { faithTarget: 0.05, drift: 2 } }, b: { label: 'Decline politely', line: 'Drift +1', fx: { drift: 1 } } },
  { id: 'jubilee', title: 'Jubilee Year', body: 'A Holy Year is proclaimed. Pilgrims are asking for help to travel.', ancientOk: false, a: { label: 'Fund pilgrim travel', line: '−8 Grace, spread +40% for 120 days', fx: { grace: -8, spreadBuff: 0.4, buffDays: 120 } }, b: { label: 'Keep it local', line: '+4 Grace', fx: { grace: 4 } } },
  { id: 'council', title: 'A Council Gathers', body: 'Bishops gather to discuss how to speak to a changing world.', ancientOk: true, a: { label: 'Focus on renewal', line: 'Drift −6', fx: { drift: -6 } }, b: { label: 'Focus on mission', line: 'Spread +30% for 90 days', fx: { spreadBuff: 0.3, buffDays: 90 } } },
  { id: 'scandal', title: 'Trust Shaken', body: 'A financial scandal in one diocese makes headlines.', a: { label: 'Open the books', line: '−5 Grace, Drift −3', fx: { grace: -5, drift: -3 } }, b: { label: 'Say nothing', line: 'Drift +6', fx: { drift: 6 } } },
  { id: 'persecution', title: 'Faithful Under Pressure', body: 'Believers in {region} face arrests and closed churches.', target: 'persecuted', ancientOk: true, a: { label: 'Speak up for them', line: '−6 Grace, persecution ends there', fx: { grace: -6, endPersecution: true } }, b: { label: 'Quiet diplomacy', line: 'Faith dips there, +3 Grace', fx: { faithTarget: -0.03, grace: 3 } } },
  { id: 'radio-offer', title: 'Airwaves for Sale', body: 'A national broadcaster in {region} offers cheap airtime.', target: 'random', a: { label: 'Buy the airtime', line: '−7 Grace, faith grows there', fx: { grace: -7, faithTarget: 0.07 } }, b: { label: 'Not now', line: '+2 Grace', fx: { grace: 2 } } },
  { id: 'vocations', title: 'Wave of Vocations', body: 'A surge of young people ask to join religious orders.', ancientOk: true, a: { label: 'Send them abroad', line: 'Spread +35% for 100 days', fx: { spreadBuff: 0.35, buffDays: 100 } }, b: { label: 'Strengthen parishes', line: '+8 Grace', fx: { grace: 8 } } },
  { id: 'flood', title: 'Floods and Rescue', body: 'Floods hit {region}. Catholic charities could lead the response.', target: 'random', ancientOk: true, a: { label: 'Lead the rescue', line: '−5 Grace, faith grows there, Drift −3', fx: { grace: -5, faithTarget: 0.05, drift: -3 } }, b: { label: 'Support from afar', line: '+1 Grace', fx: { grace: 1 } } },
  { id: 'cathedral', title: 'Cathedral Restoration', body: 'An ancient cathedral in {region} needs urgent repair.', target: 'secular', ancientOk: false, a: { label: 'Restore it', line: '−6 Grace, faith grows there, Drift −2', fx: { grace: -6, faithTarget: 0.05, drift: -2 } }, b: { label: 'Turn it into a museum', line: '+5 Grace, Drift +3', fx: { grace: 5, drift: 3 } } },
  { id: 'missionaries', title: 'Missionaries Ask to Sail', body: 'A band of missionaries are ready to set out.', ancientOk: true, a: { label: 'Bless their journey', line: '−4 Grace, faith rises everywhere', fx: { grace: -4, faithAll: 0.015 } }, b: { label: 'Keep them home', line: '+3 Grace', fx: { grace: 3 } } },
  { id: 'influencer', title: 'Viral Testimony', body: 'A young convert’s story is spreading online.', a: { label: 'Share it widely', line: 'Spread +25% for 80 days, Drift +1', fx: { spreadBuff: 0.25, buffDays: 80, drift: 1 } }, b: { label: 'Let it be', line: '+3 Grace', fx: { grace: 3 } } },
  { id: 'refugees', title: 'Refugees at the Border', body: 'Families fleeing conflict arrive in {region}.', target: 'random', ancientOk: true, a: { label: 'Welcome the stranger', line: '−6 Grace, faith grows there, Drift −3', fx: { grace: -6, faithTarget: 0.05, drift: -3 } }, b: { label: 'Leave it to others', line: 'Drift +2', fx: { drift: 2 } } },
  { id: 'eucharistic', title: 'Eucharistic Congress', body: 'A great Eucharistic Congress could be hosted in {region}.', target: 'random', a: { label: 'Host it', line: '−8 Grace, faith grows strongly there', fx: { grace: -8, faithTarget: 0.09 } }, b: { label: 'Hold a smaller gathering', line: '+2 Grace', fx: { grace: 2 } } },
  { id: 'laws', title: 'A Hostile New Law', body: 'Lawmakers propose limits on religious schools.', a: { label: 'Campaign against it', line: '−5 Grace, Drift −2', fx: { grace: -5, drift: -2 } }, b: { label: 'Adapt quietly', line: 'Drift +4', fx: { drift: 4 } } },
  { id: 'saint', title: 'A New Saint', body: 'A beloved local figure from {region} is canonised.', target: 'random', ancientOk: true, a: { label: 'Celebrate worldwide', line: 'Faith rises everywhere, +3 Grace', fx: { faithAll: 0.01, grace: 3 } }, b: { label: 'Celebrate locally', line: 'Faith grows strongly there', fx: { faithTarget: 0.06 } } },
];

export const RANKS = [
  { min: 0, name: 'Faithful Pilgrim' },
  { min: 40, name: 'Herald of the Gospel' },
  { min: 60, name: 'Missionary of the Nations' },
  { min: 75, name: 'Apostle of the World' },
  { min: 90, name: 'Light of the Nations' },
];
