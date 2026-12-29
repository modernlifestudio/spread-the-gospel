/** Spread the Gospel content: regions, eras, gifts (upgrades), origins, scenarios, feasts and missions. Events live in events.ts. British English. */
export type TreeId = 'outreach' | 'mercy' | 'steadfast' | 'paths';
export type RegionId = 'westernEurope' | 'britishIsles' | 'northernEurope' | 'easternEurope' | 'northAmerica' | 'centralAmerica' | 'southAmerica' | 'subSaharanAfrica' | 'mena' | 'southAsia' | 'eastAsia' | 'southeastAsia' | 'oceania' | 'northAsia';
export interface RegionDef { id: RegionId; newWorld?: boolean; name: string; short: string; pop: number; secular: number; wealth: number; hostility: number; sea: boolean; air: boolean; neighbours: RegionId[]; patron: string; }
export const REGIONS: RegionDef[] = [
  { id: 'westernEurope', name: 'Western Europe', short: 'W. Europe', pop: 300, secular: 0.68, wealth: 0.85, hostility: 0.05, sea: true, air: true, neighbours: ['britishIsles', 'northernEurope', 'easternEurope', 'mena'], patron: 'St Benedict of Nursia' },
  { id: 'britishIsles', name: 'British Isles', short: 'Brit. Isles', pop: 72, secular: 0.72, wealth: 0.85, hostility: 0.05, sea: true, air: true, neighbours: ['westernEurope', 'northernEurope'], patron: 'St Patrick' },
  { id: 'northernEurope', name: 'Northern Europe', short: 'N. Europe', pop: 35, secular: 0.85, wealth: 0.9, hostility: 0.03, sea: true, air: true, neighbours: ['westernEurope', 'britishIsles', 'easternEurope'], patron: 'St Bridget of Sweden' },
  { id: 'easternEurope', name: 'Eastern Europe', short: 'E. Europe', pop: 290, secular: 0.5, wealth: 0.55, hostility: 0.15, sea: true, air: true, neighbours: ['westernEurope', 'northernEurope', 'northAsia', 'mena'], patron: 'Sts Cyril and Methodius' },
  { id: 'northAmerica', newWorld: true, name: 'North America', short: 'N. America', pop: 375, secular: 0.55, wealth: 0.9, hostility: 0.05, sea: true, air: true, neighbours: ['centralAmerica'], patron: 'St Kateri Tekakwitha' },
  { id: 'centralAmerica', newWorld: true, name: 'Central America & Caribbean', short: 'C. America', pop: 215, secular: 0.3, wealth: 0.45, hostility: 0.2, sea: true, air: true, neighbours: ['northAmerica', 'southAmerica'], patron: 'St Juan Diego' },
  { id: 'southAmerica', newWorld: true, name: 'South America', short: 'S. America', pop: 440, secular: 0.3, wealth: 0.45, hostility: 0.15, sea: true, air: true, neighbours: ['centralAmerica'], patron: 'St Rose of Lima' },
  { id: 'subSaharanAfrica', name: 'Sub-Saharan Africa', short: 'Africa', pop: 1200, secular: 0.15, wealth: 0.15, hostility: 0.35, sea: true, air: true, neighbours: ['mena'], patron: 'St Josephine Bakhita' },
  { id: 'mena', name: 'Middle East & North Africa', short: 'Middle East', pop: 600, secular: 0.35, wealth: 0.45, hostility: 0.75, sea: true, air: true, neighbours: ['westernEurope', 'easternEurope', 'subSaharanAfrica', 'southAsia', 'northAsia'], patron: 'St Charbel Makhlouf' },
  { id: 'southAsia', name: 'South Asia', short: 'S. Asia', pop: 2000, secular: 0.3, wealth: 0.25, hostility: 0.6, sea: true, air: true, neighbours: ['mena', 'northAsia', 'eastAsia', 'southeastAsia'], patron: 'St Thomas the Apostle' },
  { id: 'eastAsia', name: 'East Asia', short: 'E. Asia', pop: 1650, secular: 0.75, wealth: 0.6, hostility: 0.7, sea: true, air: true, neighbours: ['northAsia', 'southAsia', 'southeastAsia'], patron: 'St Andrew Kim Taegon' },
  { id: 'southeastAsia', name: 'Southeast Asia', short: 'SE Asia', pop: 690, secular: 0.3, wealth: 0.35, hostility: 0.35, sea: true, air: true, neighbours: ['southAsia', 'eastAsia', 'oceania'], patron: 'St Lorenzo Ruiz' },
  { id: 'oceania', newWorld: true, name: 'Oceania', short: 'Oceania', pop: 45, secular: 0.55, wealth: 0.8, hostility: 0.05, sea: true, air: true, neighbours: ['southeastAsia'], patron: 'St Mary MacKillop' },
  { id: 'northAsia', name: 'Central & North Asia', short: 'N. Asia', pop: 220, secular: 0.55, wealth: 0.45, hostility: 0.45, sea: false, air: true, neighbours: ['easternEurope', 'mena', 'southAsia', 'eastAsia'], patron: 'St Andrew the Apostle' },
];
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<RegionId, RegionDef>;

export type EraId = 'early' | 'christendom' | 'broadcast' | 'digital' | 'future';
export interface EraDef { id: EraId; n: number; name: string; span: string; startYear: number; line: string; driftMult: number; secScale: number; persMult: number; growth: number; driftBase: number; }
export const ERAS: EraDef[] = [
  { id: 'early', n: 1, name: 'Early Church', span: 'AD 33–500', startYear: 33, line: 'Footpaths, Roman roads and letters carried by hand. Courage under persecution.', driftMult: 0.45, secScale: 0.35, persMult: 1.5, growth: 0.55, driftBase: 0.025 },
  { id: 'christendom', n: 2, name: 'Christendom & Print', span: '500–1900', startYear: 500, line: 'Abbeys, universities, the printing press and ships to new worlds.', driftMult: 0.55, secScale: 0.45, persMult: 0.85, growth: 0.5, driftBase: 0.03 },
  { id: 'broadcast', n: 3, name: 'Broadcast Era', span: '1900–1990', startYear: 1900, line: 'Radio, television and jet flights carry the Gospel to every home.', driftMult: 1.3, secScale: 0.75, persMult: 1.1, growth: 0.75, driftBase: 0.065 },
  { id: 'digital', n: 4, name: 'Digital Era', span: '1990–2030', startYear: 1990, line: 'The web, phones and livestreams reach a restless, busy world.', driftMult: 1.75, secScale: 1, persMult: 0.9, growth: 0.95, driftBase: 0.095 },
  { id: 'future', n: 5, name: 'Future Horizon', span: '2030 onwards', startYear: 2030, line: 'Satellite meshes, holographic sanctuaries and neural prayer links.', driftMult: 1.9, secScale: 1, persMult: 1, growth: 1.1, driftBase: 0.115 },
];
export const ERA_IDX: Record<EraId, number> = { early: 0, christendom: 1, broadcast: 2, digital: 3, future: 4 };

/** notice = how fast Opposition builds (+0.2 = 20% faster); calm = how fast it settles; schismRisk = chance of schism; pierce = share of a closed border that broadcasts and hidden networks get through. */
export interface Mods { spread: number; land: number; sea: number; air: number; digital: number; oceanic: number; poor: number; rich: number; secRes: number; persRes: number; driftSlow: number; keep: number; sparkRate: number; sparkValue: number; graceIncome: number; notice: number; calm: number; schismRisk: number; pierce: number; }
export const BASE_MODS: Mods = { spread: 1, land: 0.004, sea: 0.0012, air: 0, digital: 0, oceanic: 0, poor: 0, rich: 0, secRes: 0, persRes: 0, driftSlow: 0, keep: 0, sparkRate: 0, sparkValue: 0, graceIncome: 0, notice: 0, calm: 0, schismRisk: 0, pierce: 0 };
/** Unlock conditions read from the state of the world, not the calendar. */
export interface Gate { /** Historical year the gift becomes possible (never earlier than its era). */ year?: number; anyFaith?: number; avgFaith?: number; lit?: number; reached?: number; oppAbove?: number; oppBelow?: number; }
/** era = where it sits in the tree; tech gifts also need their invention (the era to have begun). excl = choose one per group. */
export interface GiftDef { id: string; tree: TreeId; era: EraId; name: string; cost: number; requires: string[]; gate: Gate; line: string; con: string; mods: Partial<Mods>; driftNow?: number; excl?: string; tech?: boolean; }
const G = (id: string, tree: TreeId, era: EraId, name: string, cost: number, requires: string[], gate: Gate, line: string, con: string, mods: Partial<Mods>, x: { driftNow?: number; excl?: string; tech?: boolean } = {}): GiftDef => ({ id, tree, era, name, cost, requires, gate, line, con, mods, ...x });
export const GIFTS: GiftDef[] = [
  // Outreach (16): how faith spreads
  G('roads', 'outreach', 'early', 'Footpaths & Roman Roads', 9, [], {}, 'Overland routes open: land spread up, faith spreads 10% faster.', 'Roads carry soldiers too: Opposition builds 10% faster.', { land: 0.004, spread: 0.1, notice: 0.1 }),
  G('letters', 'outreach', 'early', 'Apostolic Letters', 10, ['roads'], { anyFaith: 0.1 }, 'Letters passed hand to hand: spread +20%, doubt resisted.', 'Couriers cost Grace: income falls a little.', { spread: 0.2, secRes: 0.03, graceIncome: -0.01 }),
  G('housechurch', 'outreach', 'early', 'House Churches', 11, ['roads'], { reached: 2 }, 'Small communities: spread +15%, extra Grace, faith holds firmer.', 'Easy for informers to find: persecution 10% stronger.', { spread: 0.15, graceIncome: 0.03, keep: 0.05, persRes: -0.1 }),
  G('printing', 'outreach', 'christendom', 'Printing Press', 10, ['letters'], { lit: 1 }, 'Books for everyone: spread +25% and doubt resisted.', 'Pamphlet wars: schisms 25% more likely.', { spread: 0.25, secRes: 0.05, schismRisk: 0.25 }, { tech: true }),
  G('ocean', 'outreach', 'christendom', 'Ocean Missions', 10, ['roads'], { reached: 5 }, 'Ships cross the oceans: opens the Americas and Oceania by sea.', 'Fleets are costly: Grace income falls.', { sea: 0.006, oceanic: 1, graceIncome: -0.02 }, { tech: true }),
  G('vernacular', 'outreach', 'christendom', 'Vernacular Bibles', 11, ['printing'], { anyFaith: 0.35 }, 'Scripture in every tongue: spread +15%, poorer regions +10%.', 'Everyone reads it their own way: schisms 25% more likely.', { spread: 0.15, poor: 0.1, land: 0.003, schismRisk: 0.25 }),
  G('radio', 'outreach', 'broadcast', 'Catholic Radio', 12, ['printing'], { lit: 3 }, 'Broadcasts reach every region, even behind closed borders, and wealthy homes listen.', 'On the air for all to hear: Opposition builds 15% faster.', { digital: 0.003, rich: 0.12, pierce: 0.3, notice: 0.15 }, { tech: true }),
  G('television', 'outreach', 'broadcast', 'Television Broadcasts', 14, ['radio'], { avgFaith: 0.25 }, 'Mass on screen: spread +20% and wealthy regions +15%.', 'Viewers, not disciples: faith slips 5% faster; Opposition builds 10% faster.', { spread: 0.2, rich: 0.15, keep: -0.05, notice: 0.1 }, { tech: true }),
  G('aviation', 'outreach', 'broadcast', 'Global Aviation & Papal Journeys', 13, ['ocean'], { reached: 8 }, 'Flights link every airport region to the mission.', 'Air fares drain Grace income.', { air: 0.006, graceIncome: -0.02 }, { tech: true }),
  G('wyd', 'outreach', 'broadcast', 'World Youth Days', 15, ['housechurch'], { lit: 5 }, 'Young pilgrims gather: spread +25% and fly faith home.', 'Huge crowds draw attention: Opposition builds 20% faster.', { spread: 0.25, air: 0.002, notice: 0.2 }),
  G('web', 'outreach', 'digital', 'Internet & Web Evangelisation', 16, ['radio'], { lit: 6 }, 'Online missions reach everywhere, through closed borders; wealthy regions +20%.', 'Everything is searchable: Opposition builds 15% faster.', { digital: 0.005, rich: 0.2, secRes: 0.04, pierce: 0.3, notice: 0.15 }, { tech: true }),
  G('mobile', 'outreach', 'digital', 'Mobile Prayer Apps', 17, ['web'], { reached: 12 }, 'Prayer in every pocket: spread +20%, Sparks 25% more often.', 'Distraction is one tap away: faith slips 5% faster.', { spread: 0.2, sparkRate: 0.25, keep: -0.05 }, { tech: true }),
  G('livestream', 'outreach', 'digital', 'Global Livestreams', 17, ['television'], { avgFaith: 0.35 }, 'Every Mass online: spread +15% and faith holds firmer.', 'Servers and crews cost Grace income.', { spread: 0.15, keep: 0.1, graceIncome: -0.02 }, { tech: true }),
  G('satellite', 'outreach', 'future', 'Global Satellite Mesh', 20, ['web'], { lit: 8 }, 'Reaches remote and restricted regions directly; persecution weaker.', 'Regimes jam and hunt receivers: Opposition builds 20% faster.', { digital: 0.006, persRes: 0.15, pierce: 0.4, notice: 0.2 }, { tech: true }),
  G('holo', 'outreach', 'future', 'Holographic Sanctuaries', 20, ['livestream'], { lit: 9 }, 'Pilgrimage from home: spread +25%, wealthy regions +15%.', 'Spectacle over substance: faith slips 8% faster.', { spread: 0.25, rich: 0.15, keep: -0.08 }, { tech: true }),
  G('neural', 'outreach', 'future', 'Neural Prayer Links', 22, ['mobile'], { avgFaith: 0.45 }, 'Guided silent prayer: doubt resisted, Drift slows 6%, spread +10%.', 'Alarms privacy campaigners: Opposition builds 15% faster.', { secRes: 0.08, driftSlow: 0.06, spread: 0.1, notice: 0.15 }, { tech: true }),
  // Works of Mercy (14): deepening faith and winning hearts
  G('desert', 'mercy', 'early', 'Desert Monastics', 9, [], {}, 'Hermits pray for the world: extra Grace, Sparks 20% more often.', 'They leave the cities: spread 5% slower.', { graceIncome: 0.03, sparkRate: 0.2, spread: -0.05 }),
  G('almsgiving', 'mercy', 'early', 'Almsgiving & Deacons', 9, [], {}, 'Poorer regions open up (+30%). Drift falls by 3.', 'Alms are paid daily: Grace income falls a little.', { poor: 0.3, graceIncome: -0.01 }, { driftNow: -3 }),
  G('sacraments', 'mercy', 'early', 'Daily Prayer & Sacraments', 11, ['desert'], { anyFaith: 0.15 }, 'Extra Grace every day and every Spark is worth 1 more.', 'Inward-looking: spread 5% slower.', { graceIncome: 0.04, sparkValue: 1, spread: -0.05 }),
  G('abbeys', 'mercy', 'christendom', 'Abbeys & Scriptoria', 9, ['desert'], { lit: 1 }, 'Spread +15% and Grace Sparks 25% more often.', 'Rich abbeys stir envy among the wealthy (\u22125%).', { spread: 0.15, sparkRate: 0.25, rich: -0.05 }),
  G('manuscripts', 'mercy', 'christendom', 'Illuminated Manuscripts', 10, ['abbeys'], { anyFaith: 0.4 }, 'Beauty wins the wealthy (+15%) and resists doubt.', 'Gold leaf is dear: Grace income falls.', { rich: 0.15, secRes: 0.05, graceIncome: -0.015 }),
  G('universities', 'mercy', 'christendom', 'Great Universities', 12, ['manuscripts'], { lit: 3 }, 'Faith and reason: doubt resisted (+10%), Drift slows 5%.', 'Lecture-hall quarrels: schisms 20% more likely.', { secRes: 0.1, driftSlow: 0.05, schismRisk: 0.2 }),
  G('hospitals', 'mercy', 'christendom', 'Hospitals & Hospices', 10, ['almsgiving'], { reached: 4 }, 'Care for all: poorer regions +25%, Drift slows 6%.', 'Wards to staff and feed: Grace income falls.', { poor: 0.25, driftSlow: 0.06, graceIncome: -0.02 }),
  G('relief', 'mercy', 'broadcast', 'Modern Relief Agencies', 13, ['hospitals'], { lit: 4 }, 'Relief in every crisis: poorer regions +20%, Drift falls by 4.', 'Running costs: Grace income falls.', { poor: 0.2, driftSlow: 0.05, graceIncome: -0.02 }, { driftNow: -4, tech: true }),
  G('schools', 'mercy', 'broadcast', 'Parish Schools Network', 13, ['universities'], { avgFaith: 0.25 }, 'Spread +15%, wealthy regions +10%, faith holds firmer.', 'States resent church schools: Opposition builds 10% faster.', { spread: 0.15, rich: 0.1, keep: 0.1, notice: 0.1 }),
  G('familyrosary', 'mercy', 'broadcast', 'Family Rosary Crusade', 12, ['sacraments'], { lit: 3 }, 'Faith handed down: Drift slows 8% and erodes 25% less.', 'Home-centred: spread 5% slower.', { driftSlow: 0.08, keep: 0.25, spread: -0.05 }),
  G('archives', 'mercy', 'digital', 'Digital Scripture Archives', 15, ['manuscripts'], { lit: 5 }, 'Every text online: doubt resisted, Sparks worth 1 more.', 'Hosting costs: Grace income falls.', { secRes: 0.08, sparkValue: 1, graceIncome: -0.02 }, { tech: true }),
  G('formation', 'mercy', 'digital', 'Online Retreats & Formation', 16, ['familyrosary'], { avgFaith: 0.3 }, 'Deep roots: faith erodes 20% less, Drift slows 8%.', 'Depth over reach: spread 8% slower.', { keep: 0.2, driftSlow: 0.08, spread: -0.08 }),
  G('microgrids', 'mercy', 'future', 'Solar Parish Microgrids', 18, ['relief'], { lit: 8 }, 'Light and power for poorer regions (+25%) and extra Grace.', 'Wealthy donors look elsewhere: wealthy regions \u221210%.', { poor: 0.25, graceIncome: 0.04, rich: -0.1 }, { tech: true }),
  G('corridors', 'mercy', 'future', 'Orbital Relief Corridors', 19, ['relief'], { oppBelow: 60 }, 'Aid anywhere within hours: Drift falls by 5 and slows 6%.', 'Seen as meddling: Opposition builds 10% faster.', { poor: 0.15, driftSlow: 0.06, notice: 0.1 }, { driftNow: -5, tech: true }),
  // Steadfastness (12): overcoming resistance
  G('catacombs', 'steadfast', 'early', 'Catacombs', 9, [], {}, 'Faith survives underground: persecution 30% weaker.', 'Hidden faith spreads 5% slower.', { persRes: 0.3, spread: -0.05 }),
  G('martyrs', 'steadfast', 'early', "Early Martyrs' Witness", 12, ['catacombs'], { oppAbove: 20 }, 'Courage inspires: persecution 20% weaker, spread +10%.', 'Defiance provokes: Opposition builds 15% faster.', { persRes: 0.2, spread: 0.1, notice: 0.15 }),
  G('councils', 'steadfast', 'early', 'Councils & Creeds', 10, [], { anyFaith: 0.15 }, 'Clear teaching: doubt resisted (+10%), schisms 30% rarer, Drift falls by 3.', 'Bishops at council, not on the road: spread 5% slower.', { secRes: 0.1, schismRisk: -0.3, spread: -0.05 }, { driftNow: -3 }),
  G('apologetics', 'steadfast', 'christendom', 'Apologetics & Scholarship', 9, ['councils'], { lit: 1 }, 'Reasoned answers: doubt resisted everywhere (+12%).', 'Public debate is noticed: Opposition builds 5% faster.', { secRes: 0.12, notice: 0.05 }),
  G('inculturation', 'steadfast', 'christendom', 'Cultural Inculturation', 11, ['councils'], { reached: 5 }, 'At home in every culture: spread +15%, poorer regions +15%.', 'Local customs divide opinion: schisms 30% more likely.', { spread: 0.15, poor: 0.15, secRes: 0.04, schismRisk: 0.3 }),
  G('dialogue', 'steadfast', 'broadcast', 'Interfaith Dialogue', 10, ['apologetics'], { oppAbove: 30 }, 'Persecution 20% weaker and Opposition calms 30% faster.', 'Less zeal: spread 5% slower.', { persRes: 0.2, calm: 0.3, spread: -0.05 }),
  G('underground', 'steadfast', 'broadcast', 'Underground Church', 12, ['martyrs'], { oppAbove: 40 }, 'Faith survives in secret: persecution 25% weaker, closed borders hurt less.', 'Secret cells grow slowly: spread 8% slower.', { persRes: 0.25, pierce: 0.2, spread: -0.08 }),
  G('synods', 'steadfast', 'broadcast', 'Renewal Synods', 13, ['apologetics'], { lit: 4 }, 'Deep renewal: doubt resisted (+12%), schisms 30% rarer, Drift falls by 5.', 'Long meetings: Grace income falls.', { secRes: 0.12, schismRisk: -0.3, graceIncome: -0.02 }, { driftNow: -5 }),
  G('podcasts', 'steadfast', 'digital', 'Podcasts & Social Witness', 15, ['dialogue'], { lit: 6 }, 'Honest voices online: wealthy regions +15%, doubt resisted.', 'Loud voices attract trolls: Opposition builds 10% faster.', { secRes: 0.08, rich: 0.15, spread: 0.05, notice: 0.1 }, { tech: true }),
  G('transparency', 'steadfast', 'digital', 'Charitable Transparency', 14, ['synods'], { avgFaith: 0.3 }, 'Trust restored: Drift falls by 4 and slows 12%.', 'Audits cost: Grace income falls.', { driftSlow: 0.12, graceIncome: -0.03 }, { driftNow: -4 }),
  G('vigils', 'steadfast', 'future', 'Global Prayer Vigils', 18, ['transparency'], { lit: 9 }, 'The world prays as one: Drift slows 10%, faith holds firmer.', 'Vast crowds: Opposition builds 10% faster.', { driftSlow: 0.1, keep: 0.15, notice: 0.1 }),
  G('hidden', 'steadfast', 'future', 'Hidden Faith Networks', 18, ['underground'], { oppAbove: 50 }, 'Persecution 20% weaker, faith holds firmer, Opposition calms 20% faster.', 'Hidden faith spreads 8% slower.', { persRes: 0.2, keep: 0.1, calm: 0.2, spread: -0.08 }),
  // Paths (15): choose one of each pair or trio. Each closes the others for good.
  G('pathwitness', 'paths', 'early', 'Path of Open Witness', 6, [], { anyFaith: 0.08 }, 'Spread +20% and persecution 15% weaker.', 'You will be noticed: Opposition builds 40% faster.', { spread: 0.2, persRes: 0.15, notice: 0.4 }, { excl: 'doctrine' }),
  G('pathhidden', 'paths', 'early', 'The Hidden Way', 6, [], { anyFaith: 0.08 }, 'Opposition builds 35% slower and calms 30% faster.', 'Quiet growth: spread 10% slower.', { notice: -0.35, calm: 0.3, spread: -0.1 }, { excl: 'doctrine' }),
  G('pathlearning', 'paths', 'early', 'The Way of Learning', 6, [], { anyFaith: 0.08 }, 'Doubt resisted (+12%) and Drift slows 6%.', 'Slow to reach the poor: spread 5% slower, poorer regions \u221210%.', { secRes: 0.12, driftSlow: 0.06, spread: -0.05, poor: -0.1 }, { excl: 'doctrine' }),
  G('imperial', 'paths', 'early', 'Imperial Favour', 12, [], { anyFaith: 0.4 }, 'An emperor converts: Grace income up, spread +15%, faster roads.', 'Worldly power: faith slips 10% faster, schisms 20% more likely.', { graceIncome: 0.06, spread: 0.15, land: 0.002, keep: -0.1, schismRisk: 0.2 }, { excl: 'state' }),
  G('freechurch', 'paths', 'early', 'A Church Apart', 10, [], { anyFaith: 0.4 }, 'No crown to serve: Opposition calms 25% faster, faith holds firmer.', 'No royal purse: Grace income falls.', { calm: 0.25, keep: 0.1, graceIncome: -0.02 }, { excl: 'state' }),
  G('militaryorders', 'paths', 'christendom', 'Military Orders', 12, [], { oppAbove: 35, lit: 2 }, 'Knights guard pilgrims: persecution 25% weaker, safer roads.', 'Armed faith provokes: Opposition builds 35% faster.', { persRes: 0.25, land: 0.002, notice: 0.35 }, { excl: 'orders' }),
  G('friars', 'paths', 'christendom', 'Mendicant Friars', 11, [], { reached: 6 }, 'Friars walk among the poor: poorer regions +25%, spread +10%.', 'They live on alms: Grace income falls.', { poor: 0.25, spread: 0.1, graceIncome: -0.03 }, { excl: 'orders' }),
  G('centre', 'paths', 'christendom', 'A Strong Centre', 12, [], { lit: 4 }, 'One voice: schisms 50% rarer, doubt resisted (+6%).', 'Rigid: spread 8% slower, poorer regions \u22125%.', { schismRisk: -0.5, secRes: 0.06, spread: -0.08, poor: -0.05 }, { excl: 'govern' }),
  G('localchurches', 'paths', 'christendom', 'Local Churches', 12, [], { lit: 4 }, 'Rooted in each land: spread +15%, poorer regions +15%.', 'Many voices: schisms 40% more likely.', { spread: 0.15, poor: 0.15, schismRisk: 0.4 }, { excl: 'govern' }),
  G('rallies', 'paths', 'broadcast', 'Mass Rallies', 14, [], { avgFaith: 0.25 }, 'Stadium crusades: spread +25%, Sparks 20% more often.', 'Impossible to miss: Opposition builds 35% faster; faith slips 5% faster.', { spread: 0.25, sparkRate: 0.2, notice: 0.35, keep: -0.05 }, { excl: 'media', tech: true }),
  G('smallgroups', 'paths', 'broadcast', 'Small Groups', 13, [], { lit: 5 }, 'Faith holds 20% firmer and Opposition builds 20% slower.', 'Slow and personal: spread 5% slower.', { keep: 0.2, notice: -0.2, spread: -0.05 }, { excl: 'media' }),
  G('viralcampaigns', 'paths', 'digital', 'Viral Campaigns', 15, [], { lit: 7 }, 'Sparks 40% more often and online reach grows.', 'Shallow and loud: doubt resisted 6% less, Opposition builds 20% faster.', { sparkRate: 0.4, digital: 0.003, secRes: -0.06, notice: 0.2 }, { excl: 'online', tech: true }),
  G('deepformation', 'paths', 'digital', 'Deep Formation Online', 15, [], { lit: 7 }, 'Faith holds 20% firmer and Drift slows 6%.', 'Fewer Sparks (\u221220%).', { keep: 0.2, driftSlow: 0.06, sparkRate: -0.2 }, { excl: 'online', tech: true }),
  G('openmesh', 'paths', 'future', 'Open Mesh', 20, [], { lit: 9 }, 'Broadcast reach soars and pierces closed borders.', 'Every regime notices: Opposition builds 30% faster.', { digital: 0.006, pierce: 0.5, notice: 0.3 }, { excl: 'mesh', tech: true }),
  G('quietmesh', 'paths', 'future', 'Encrypted Networks', 18, [], { lit: 9 }, 'Closed borders hurt less and Opposition calms 30% faster.', 'Small, private reach: spread 5% slower.', { pierce: 0.3, calm: 0.3, spread: -0.05 }, { excl: 'mesh', tech: true }),
];
export const GIFT_BY_ID = Object.fromEntries(GIFTS.map((g) => [g.id, g])) as Record<string, GiftDef>;
export const TREES: { id: TreeId; name: string; blurb: string }[] = [
  { id: 'outreach', name: 'Outreach', blurb: 'How faith spreads' },
  { id: 'mercy', name: 'Mercy', blurb: 'Works of Mercy: deepening faith, winning hearts' },
  { id: 'steadfast', name: 'Steadfast', blurb: 'Steadfastness: overcoming resistance' },
  { id: 'paths', name: 'Paths', blurb: 'Choose one of each set. Taking one closes the others for good.' },
];

export interface OriginDef { id: string; city: string; region: RegionId; trait: string; traitLine: string; mods: Partial<Mods>; grace?: number; ancient?: boolean; }
export const ORIGINS: OriginDef[] = [
  { id: 'jerusalem', city: 'Jerusalem', region: 'mena', trait: 'Way of the Apostles', traitLine: 'Overland routes start stronger.', mods: { land: 0.004 }, ancient: true },
  { id: 'rome', city: 'Rome', region: 'westernEurope', trait: 'Chair of Peter', traitLine: 'Extra Grace from day one.', mods: { graceIncome: 0.04 }, grace: 4, ancient: true },
  { id: 'antioch', city: 'Antioch', region: 'mena', trait: 'First Called Christians', traitLine: 'Faith spreads 12% faster.', mods: { spread: 0.12 }, ancient: true },
  { id: 'alexandria', city: 'Alexandria', region: 'mena', trait: 'School of Alexandria', traitLine: 'Sea routes stronger, doubt resisted.', mods: { sea: 0.003, secRes: 0.05 }, ancient: true },
  { id: 'ireland', city: 'Armagh', region: 'britishIsles', trait: 'Wandering Monks', traitLine: 'Sea routes start stronger.', mods: { sea: 0.005 } },
  { id: 'manila', city: 'Manila', region: 'southeastAsia', trait: 'Fiesta Faith', traitLine: 'Faith spreads 15% faster.', mods: { spread: 0.15 } },
  { id: 'mexico', city: 'Mexico City', region: 'centralAmerica', trait: "Guadalupe's Mantle", traitLine: 'Poorer regions open up 20% faster.', mods: { poor: 0.2 } },
  { id: 'kampala', city: 'Kampala', region: 'subSaharanAfrica', trait: 'Courage of Namugongo', traitLine: 'Persecution 20% weaker.', mods: { persRes: 0.2 } },
  { id: 'lima', city: 'Lima', region: 'southAmerica', trait: 'Charity of St Martin de Porres', traitLine: 'Faith holds 15% firmer.', mods: { keep: 0.15 } },
];
export const ORIGIN_BY_ID = Object.fromEntries(ORIGINS.map((o) => [o.id, o])) as Record<string, OriginDef>;

export type ScenarioId = 'campaign' | 'modern' | 'renewal' | 'apostles' | 'americas' | 'asia';
/** Mission pack scenarios added in 1.1.0. Each is opened by its own £0.99 / $0.99 mission pack. */
export const PACK_SCENARIOS: ScenarioId[] = ['apostles', 'americas', 'asia'];
export interface ScenarioDef { id: ScenarioId; name: string; line: string; startYear: number; unlock: string; ancientOnly?: boolean; calendar: boolean; timeline?: [number, number][]; oceanicFree?: boolean; parDays: number; growthMult?: number; eraGrowth?: number[]; eraDrift?: number[]; driftStart: number; driftMult: number; persMult: number; startFaith?: Partial<Record<RegionId, number>>; }
export const SCENARIOS: ScenarioDef[] = [
  { id: 'campaign', name: 'The Great Commission', line: 'AD 33 to the future: five eras, from Roman roads to satellite meshes.', startYear: 33, unlock: 'Open from the start', ancientOnly: true, calendar: false, timeline: [[0, 33], [550, 500], [1150, 1900], [1650, 1990], [2100, 2030], [5000, 2130]], parDays: 2550, eraGrowth: [0.93, 0.47, 0.158, 0.158, 0.223], eraDrift: [0.0195, 0.0234, 0.0300, 0.0410, 0.0501], driftStart: 0, driftMult: 1, persMult: 1 },
  { id: 'modern', name: 'Quick Modern Run', line: 'Start in 2027 with the web, flights and phones. A faster mission.', startYear: 2027, unlock: 'Open from the start', calendar: true, oceanicFree: true, parDays: 1200, growthMult: 1.6, driftStart: 0, driftMult: 0.45, persMult: 1 },
  // Mission packs (1.1.0). Calendar runs in the historic era, paced like the bonus modes so a mission lasts a few in-game decades.
  { id: 'apostles', name: "The Apostles' Journeys", line: 'From AD 46, follow the roads and sea lanes of the first missionaries, from Antioch to Rome and beyond.', startYear: 46, unlock: "Mission pack: The Apostles' Journeys", ancientOnly: true, calendar: true, oceanicFree: true, parDays: 1500, growthMult: 2.0, driftStart: 0, driftMult: 0.8, persMult: 1 },
  { id: 'americas', name: 'Missions to the Americas', line: 'From 1524, friars, catechists and lay helpers carry the Gospel across the Americas, learning local languages and defending the dignity of every people.', startYear: 1524, unlock: 'Mission pack: Missions to the Americas', calendar: true, oceanicFree: true, parDays: 1500, growthMult: 1.4, driftStart: 0, driftMult: 1.3, persMult: 0.9 },
  { id: 'asia', name: 'Missions to Asia', line: 'From 1542, follow Francis Xavier, Matteo Ricci and the first Asian Christians, sharing the faith with patience and respect for each culture.', startYear: 1542, unlock: 'Mission pack: Missions to Asia', calendar: true, oceanicFree: true, parDays: 1500, growthMult: 1.4, driftStart: 0, driftMult: 1.3, persMult: 1 },
  { id: 'renewal', name: 'Age of Renewal', line: 'Faith is everywhere but fading fast in 2040. Rekindle the world.', startYear: 2040, unlock: 'Full Mission Unlock', calendar: true, oceanicFree: true, parDays: 900, growthMult: 1.6, driftStart: 12, driftMult: 0.45, persMult: 0.8, startFaith: { westernEurope: 0.18, britishIsles: 0.1, northernEurope: 0.06, easternEurope: 0.2, northAmerica: 0.2, centralAmerica: 0.3, southAmerica: 0.32, subSaharanAfrica: 0.25, oceania: 0.12, southeastAsia: 0.15 } },
];
export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s])) as Record<ScenarioId, ScenarioDef>;

export type Difficulty = 'pilgrim' | 'missionary' | 'apostle';
/** tension = how hard opposing forces push back (Opposition build-up). Build 6 made every level harder. */
export const DIFFICULTIES: { id: Difficulty; name: string; line: string; target: number; driftMult: number; growth: number; tension: number }[] = [
  { id: 'pilgrim', name: 'Pilgrim', line: 'Gentle. Light every region to 55%.', target: 0.55, driftMult: 1.15, growth: 1.05, tension: 1.2 },
  { id: 'missionary', name: 'Missionary', line: 'Balanced. Light every region to 60%.', target: 0.6, driftMult: 1.22, growth: 0.97, tension: 1.35 },
  { id: 'apostle', name: 'Apostle', line: 'Demanding. Light every region to 66%. Part of the Full Mission Unlock.', target: 0.66, driftMult: 1.2, growth: 0.92, tension: 1.45 },
];

/** Regional Missions: targeted actions on a single region. */
/** Historical dates: a gift can never be taken before it existed. Gifts not listed open with their era. */
export const GIFT_YEAR: Record<string, number> = {
  letters: 50, housechurch: 40, sacraments: 60, catacombs: 150, martyrs: 64, desert: 270, councils: 325, imperial: 313, freechurch: 313,
  abbeys: 529, manuscripts: 600, hospitals: 500, apologetics: 500, centre: 1073, universities: 1100, militaryorders: 1119, friars: 1209, printing: 1450, ocean: 1492, vernacular: 1520, inculturation: 1580,
  underground: 1917, radio: 1931, relief: 1943, familyrosary: 1947, television: 1950, smallgroups: 1960, aviation: 1964, dialogue: 1965, synods: 1965, wyd: 1985,
  archives: 1991, web: 1995, formation: 1995, deepformation: 1998, viralcampaigns: 2004, livestream: 2005, podcasts: 2005, mobile: 2008,
};
for (const g of GIFTS) if (GIFT_YEAR[g.id]) g.gate.year = GIFT_YEAR[g.id];
/** Repeatable works: a Grace sink in each main tree, each level with a benefit and a cost. More levels open with each era. */
export interface WorkDef { id: string; tree: TreeId; name: string; line: string; con: string; base: number; mods: Partial<Mods>; }
export const WORKS: WorkDef[] = [
  { id: 'sendmore', tree: 'outreach', name: 'Send More Missionaries', base: 8, line: 'Each level: faith spreads 6% faster.', con: 'Each level: Opposition builds 6% faster.', mods: { spread: 0.06, notice: 0.06 } },
  { id: 'charity', tree: 'mercy', name: 'Fund Works of Mercy', base: 8, line: 'Each level: Secular Drift rises 4% slower and faith holds 3% firmer.', con: 'Each level: running costs cut Grace income a little.', mods: { driftSlow: 0.04, keep: 0.03, graceIncome: -0.004 } },
  { id: 'catechists', tree: 'steadfast', name: 'Train Catechists', base: 8, line: 'Each level: doubt resisted 3% more and persecution 4% weaker.', con: 'Each level: training takes people from the field, so spread is 2% slower.', mods: { secRes: 0.03, persRes: 0.04, spread: -0.02 } },
];
export const MISSIONS = {
  plant: { name: 'Plant a Mission', base: 7, line: 'Send missionaries to reach this region now. A new community eases Secular Drift.' },
  boost: { name: 'Local Mission Boost', base: 6, days: 90, amount: 0.9, line: 'Faith grows 90% faster here for 90 days.' },
  shield: { name: 'Persecution Shield', base: 6, days: 150, line: 'Ends persecution here, protects it for 150 days and eases Secular Drift.' },
  peace: { name: 'Peace Envoys', base: 6, line: 'Calms Opposition worldwide and ends any holy war or schism here.' },
  debate: { name: 'Answer the Critics', base: 7, line: 'Ends a rival movement here with honest answers and wins back the curious.' },
  vigil: { name: 'Prayer Vigil', base: 0, days: 40, line: 'Free: faith here rises 1.5% at once, but crowds are noticed and Opposition rises. Once every 40 days per region, and only while Opposition is below 50.' },
  lielow: { name: 'Go to Ground', base: 1, days: 30, line: 'Believers lie low: Opposition falls by 7, but faith here slips 1% and Secular Drift rises by 1.5. Once every 30 days.' },
  open: { name: 'Open Doors', base: 12, line: 'Patient diplomacy reopens this closed border. Rulers notice: Opposition rises a little.' },
} as const;
export type MissionId = keyof typeof MISSIONS;

export interface FeastDef { id: string; name: string; month?: number; day?: number; easterOffset?: number; region?: RegionId; ancient?: boolean; fromYear?: number; grace: number; boost: number; drift?: number; headline: string; }
export const FEASTS: FeastDef[] = [
  { id: 'mother', name: 'Mary, Mother of God', month: 1, day: 1, grace: 3, boost: 0, ancient: true, headline: 'New Year opens with the Feast of Mary, Mother of God' },
  { id: 'bakhita', fromYear: 1950, name: 'St Josephine Bakhita', month: 2, day: 8, region: 'subSaharanAfrica', grace: 2, boost: 0.02, headline: 'Feast of St Josephine Bakhita fills churches across Africa' },
  { id: 'cyril', fromYear: 870, name: 'Sts Cyril and Methodius', month: 2, day: 14, region: 'easternEurope', grace: 2, boost: 0.02, headline: 'Sts Cyril and Methodius honoured: new translations spread east' },
  { id: 'patrick', fromYear: 470, name: 'St Patrick', month: 3, day: 17, region: 'britishIsles', grace: 2, boost: 0.03, headline: 'St Patrick’s Day processions light up the British Isles' },
  { id: 'easter', name: 'Easter Sunday', easterOffset: 0, grace: 6, boost: 0.01, drift: -1.5, ancient: true, headline: 'He is risen! Easter joy rings out across the world' },
  { id: 'pentecost', name: 'Pentecost', easterOffset: 49, grace: 4, boost: 0.01, ancient: true, headline: 'Pentecost: the Gospel is heard in many tongues' },
  { id: 'lwanga', fromYear: 1890, name: 'St Charles Lwanga and Companions', month: 6, day: 3, region: 'subSaharanAfrica', grace: 2, boost: 0.02, headline: 'Pilgrims walk to Namugongo for the Uganda Martyrs' },
  { id: 'peterpaul', name: 'Sts Peter and Paul', month: 6, day: 29, region: 'westernEurope', grace: 3, boost: 0.02, ancient: true, headline: 'Rome celebrates Sts Peter and Paul with crowds of pilgrims' },
  { id: 'thomas', name: 'St Thomas the Apostle', month: 7, day: 3, region: 'southAsia', grace: 2, boost: 0.02, ancient: true, headline: 'Feast of St Thomas: the faith of India’s ancient Christians inspires many' },
  { id: 'benedict', fromYear: 550, name: 'St Benedict', month: 7, day: 11, region: 'westernEurope', grace: 2, boost: 0.015, headline: 'St Benedict’s feast: abbeys open their doors to visitors' },
  { id: 'kateri', fromYear: 1700, name: 'St Kateri Tekakwitha', month: 7, day: 14, region: 'northAmerica', grace: 2, boost: 0.02, headline: 'St Kateri Tekakwitha honoured across North America' },
  { id: 'bridget', fromYear: 1380, name: 'St Bridget of Sweden', month: 7, day: 23, region: 'northernEurope', grace: 2, boost: 0.02, headline: 'Feast of St Bridget of Sweden warms the North' },
  { id: 'charbel', fromYear: 1900, name: 'St Charbel', month: 7, day: 24, region: 'mena', grace: 2, boost: 0.02, headline: 'Thousands visit the hermitage of St Charbel in Lebanon' },
  { id: 'mackillop', fromYear: 1910, name: 'St Mary MacKillop', month: 8, day: 8, region: 'oceania', grace: 2, boost: 0.02, headline: 'St Mary MacKillop’s schools celebrate her feast across Oceania' },
  { id: 'assumption', name: 'The Assumption', month: 8, day: 15, grace: 3, boost: 0.005, ancient: true, headline: 'The Assumption of Our Lady celebrated with processions worldwide' },
  { id: 'rose', fromYear: 1620, name: 'St Rose of Lima', month: 8, day: 23, region: 'southAmerica', grace: 2, boost: 0.02, headline: 'Lima rejoices on the feast of St Rose' },
  { id: 'claver', fromYear: 1660, name: 'St Peter Claver', month: 9, day: 9, region: 'centralAmerica', grace: 2, boost: 0.02, headline: 'St Peter Claver remembered: a wave of care for the forgotten' },
  { id: 'kim', fromYear: 1850, name: 'Sts Andrew Kim and Companions', month: 9, day: 20, region: 'eastAsia', grace: 2, boost: 0.02, headline: 'Korean martyrs honoured: courage spreads across East Asia' },
  { id: 'ruiz', fromYear: 1640, name: 'St Lorenzo Ruiz', month: 9, day: 28, region: 'southeastAsia', grace: 2, boost: 0.02, headline: 'Feast of St Lorenzo Ruiz celebrated across the Philippines' },
  { id: 'therese', fromYear: 1900, name: 'St Thérèse of Lisieux', month: 10, day: 1, grace: 4, boost: 0.005, headline: 'St Thérèse, patroness of missions, inspires new missionaries' },
  { id: 'francis', fromYear: 1230, name: 'St Francis of Assisi', month: 10, day: 4, region: 'westernEurope', grace: 2, boost: 0.01, drift: -1, headline: 'Feast of St Francis sparks a charity wave across Europe' },
  { id: 'andrew', name: 'St Andrew the Apostle', month: 11, day: 30, region: 'northAsia', grace: 2, boost: 0.02, ancient: true, headline: 'St Andrew’s Day: missions push across the steppe' },
  { id: 'xavier', fromYear: 1560, name: 'St Francis Xavier', month: 12, day: 3, region: 'eastAsia', grace: 3, boost: 0.015, headline: 'St Francis Xavier’s feast stirs missionary zeal in Asia' },
  { id: 'guadalupe', fromYear: 1540, name: 'Our Lady of Guadalupe', month: 12, day: 12, region: 'centralAmerica', grace: 3, boost: 0.03, headline: 'Millions of pilgrims honour Our Lady of Guadalupe' },
  { id: 'christmas', name: 'Christmas Day', month: 12, day: 25, grace: 6, boost: 0.01, drift: -1.5, ancient: true, headline: 'Christmas: midnight Masses glow in every time zone' },
];

export { EVENTS, type EventDef, type EventEffect } from './events';

export const RANKS = [
  { min: 0, name: 'Faithful Pilgrim' },
  { min: 40, name: 'Herald of the Gospel' },
  { min: 60, name: 'Missionary of the Nations' },
  { min: 75, name: 'Apostle of the World' },
  { min: 90, name: 'Light of the Nations' },
];
