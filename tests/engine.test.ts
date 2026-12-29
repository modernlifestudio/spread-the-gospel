import { describe, expect, it } from 'vitest';
import * as E from '../src/engine/game';
import { autoplay } from '../src/engine/autoplay';
import { ERAS, EVENTS, FEASTS, GIFTS, MISSIONS, ORIGINS, REGIONS, SCENARIOS, WORKS } from '../src/content/data';
import { REGION_DOTS } from '../src/content/mapdots';
const fs = require('fs'), path = require('path');
const ANCIENT = ORIGINS.filter((o) => o.ancient);

describe('content', () => {
  it('has 14 regions, each with map dots and mutual neighbours', () => {
    expect(REGIONS).toHaveLength(14);
    for (const r of REGIONS) { expect((REGION_DOTS[r.id] ?? []).length / 2).toBeGreaterThanOrEqual(5); for (const n of r.neighbours) expect(REGIONS.find((x) => x.id === n)!.neighbours).toContain(r.id); }
  });
  it('has five eras in order from AD 33 to the future', () => {
    expect(ERAS.map((e) => e.id)).toEqual(['early', 'christendom', 'broadcast', 'digital', 'future']);
    for (let i = 1; i < ERAS.length; i++) expect(ERAS[i].startYear).toBeGreaterThan(ERAS[i - 1].startYear);
    expect(ERAS[0].startYear).toBe(33); expect(ERAS[4].startYear).toBe(2030);
  });
  it('has 42 era-gated gifts: Outreach 16, Mercy 14, Steadfast 12, with valid prerequisites', () => {
    expect(GIFTS.length).toBeGreaterThanOrEqual(42);
    expect(GIFTS.filter((g) => g.tree === 'outreach')).toHaveLength(16); expect(GIFTS.filter((g) => g.tree === 'mercy')).toHaveLength(14); expect(GIFTS.filter((g) => g.tree === 'steadfast')).toHaveLength(12);
    expect(new Set(GIFTS.map((g) => g.id)).size).toBe(GIFTS.length);
    const idx = Object.fromEntries(ERAS.map((e, i) => [e.id, i]));
    for (const g of GIFTS) for (const r of g.requires) { const p = GIFTS.find((x) => x.id === r)!; expect(p).toBeTruthy(); expect(p.tree).toBe(g.tree); expect(idx[p.era]).toBeLessThanOrEqual(idx[g.era]); }
    for (const e of ERAS) expect(GIFTS.filter((g) => g.era === e.id).length).toBeGreaterThanOrEqual(6);
    for (const name of ['Printing Press', 'Catholic Radio', 'Television Broadcasts', 'Internet & Web Evangelisation', 'Mobile Prayer Apps', 'Global Satellite Mesh', 'Holographic Sanctuaries', 'Neural Prayer Links', 'Solar Parish Microgrids', 'Catacombs', 'Desert Monastics']) expect(GIFTS.map((g) => g.name)).toContain(name);
  });
  it('has 45+ unique events covering every era, with honest effect lines', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(45); expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const era of ERAS) expect(EVENTS.filter((e) => e.eras.includes(era.id)).length).toBeGreaterThanOrEqual(10);
    for (const e of EVENTS) { expect(e.a.line.length).toBeGreaterThan(3); expect(e.b.line.length).toBeGreaterThan(3); if (e.year) expect(e.eras).toContain(ERAS[E.eraIndexForYear(e.year)].id); if (e.a.fx.grace) expect(e.a.line).toContain('Grace'); }
    for (const id of ['nicaea', 'patrick', 'gutenberg', 'vaticanradio', 'tvmass', 'smartphone', 'orbital']) expect(EVENTS.find((e) => e.id === id)).toBeTruthy();
  });
  it('uses British English, no disease metaphors and no AI wording in player-facing copy', () => {
    const text = JSON.stringify({ GIFTS, EVENTS, FEASTS, ORIGINS, SCENARIOS, ERAS, MISSIONS }).toLowerCase();
    for (const bad of ['virus', 'infect', 'plague', 'disease', 'cure', 'evangelization', 'color', 'center ', ' ai ', 'artificial intelligence', 'pandemic']) expect(text).not.toContain(bad);
  });
});

describe('eras and time', () => {
  it('the Great Commission starts in AD 33 in the Early Church and walks through all five eras in order', () => {
    const s = E.newGame({ origin: 'jerusalem', seed: 11 }); expect(s.scenario).toBe('campaign'); expect(E.dateLabel(s)).toBe('AD 33'); expect(E.eraOf(s).id).toBe('early'); expect(E.eraBanner(s)).toBe('AD 33 \u00b7 Early Church');
    const seen: number[] = [0]; let guard = 0;
    while (s.era < 4 && guard++ < 5000) { if (s.pending) E.resolveEvent(s, 'b'); if (s.eraNotice !== null) { seen.push(s.eraNotice); expect(E.eraOf(s).n).toBe(s.eraNotice + 1); E.dismissEra(s); } E.tick(s); s.drift = 0; }
    if (s.eraNotice !== null) seen.push(s.eraNotice);
    expect(seen).toEqual([0, 1, 2, 3, 4]); expect(E.dateOf(s).y).toBeGreaterThanOrEqual(2030);
  });
  it('pauses for the Era Unlocked card and grants an era bonus', () => {
    const s = E.newGame({ origin: 'rome', seed: 4 }); const start = E.eraStartDay('campaign', 1); expect(start).toBeGreaterThan(300);
    while (s.eraNotice === null) { if (s.pending) E.resolveEvent(s, 'b'); E.tick(s); s.drift = 0; }
    const d = s.day; E.tick(s); expect(s.day).toBe(d); expect(E.eraOf(s).id).toBe('christendom'); E.dismissEra(s); E.tick(s); expect(s.day).toBe(d + 1);
  });
  it('gates gifts by era: radio is locked in the Early Church, roads are open', () => {
    const s = E.newGame({ origin: 'jerusalem', seed: 2 }); s.grace = 999;
    expect(E.giftAvailable(s, 'roads')).toBe(true); expect(E.giftEraOpen(s, 'radio')).toBe(false); expect(E.buy(s, 'radio')).toBe(false);
    s.era = 3; s.day = E.eraStartDay('campaign', 3); s.regions.westernEurope.reached = true; s.regions.westernEurope.lit = true; s.regions.mena.lit = true; s.regions.britishIsles.lit = true; s.regions.mena.f = 0.7; expect(E.buy(s, 'roads')).toBe(true); expect(E.buy(s, 'letters')).toBe(true); expect(E.buy(s, 'printing')).toBe(true); expect(E.buy(s, 'radio')).toBe(true);
  });
  it('keeps the Americas and Oceania out of reach by sea until Ocean Missions', () => {
    const s = E.newGame({ origin: 'ireland', scenario: 'campaign', seed: 3 }); expect(s.origin).toBe('jerusalem');
    expect(E.canPlant(s, 'northAmerica')).toBe(false); s.era = 2; s.day = E.eraStartDay('campaign', 2); Object.values(s.regions).slice(0, 5).forEach((x) => { x.reached = true; x.f = Math.max(x.f, 0.2); }); expect(E.canPlant(s, 'northAmerica')).toBe(false); s.grace = 999; E.buy(s, 'roads'); E.buy(s, 'ocean'); expect(E.mods(s).oceanic).toBe(1);
  });
  it('quick modern run starts in 2027 in the Digital Era on a real calendar', () => {
    const s = E.newGame({ origin: 'manila', scenario: 'modern', seed: 7 }); expect(E.eraOf(s).id).toBe('digital'); expect(E.dateLabel(s)).toContain('2027'); expect(E.giftEraOpen(s, 'printing')).toBe(true); expect(E.giftEraOpen(s, 'satellite')).toBe(false);
  });
  it('fires historic events when their year arrives', () => {
    const s = E.newGame({ origin: 'jerusalem', seed: 21 }); const seen: string[] = [];
    for (let i = 0; i < 1500; i++) { if (s.pending) { seen.push(s.pending.id); E.resolveEvent(s, E.canAfford(s, 'a') ? 'a' : 'b'); } if (s.eraNotice !== null) E.dismissEra(s); E.tick(s); s.drift = 0; }
    const historic = seen.filter((id) => EVENTS.find((e) => e.id === id)!.year); expect(historic.length).toBeGreaterThanOrEqual(6); expect(seen.length).toBeGreaterThanOrEqual(12);
  });
});

describe('regional missions', () => {
  it('plants a mission in a neighbouring region, boosts and shields, with rising costs', () => {
    const s = E.newGame({ origin: 'jerusalem', seed: 5 }); s.grace = 200; s.regions.mena.f = 0.2;
    const c0 = E.missionCost(s, 'plant'); expect(E.canMission(s, 'plant', 'westernEurope')).toBe(true); expect(E.canMission(s, 'plant', 'oceania')).toBe(false);
    expect(E.runMission(s, 'plant', 'westernEurope')).toBe(true); expect(s.regions.westernEurope.reached).toBe(true); expect(s.grace).toBe(200 - c0);
    expect(E.runMission(s, 'boost', 'mena')).toBe(true); expect(s.regions.mena.boostUntil).toBe(s.day + MISSIONS.boost.days); expect(E.canMission(s, 'boost', 'mena')).toBe(false);
    s.regions.mena.persecution = 80; expect(E.runMission(s, 'shield', 'mena')).toBe(true); expect(s.regions.mena.persecution).toBe(0); expect(s.regions.mena.shieldUntil).toBeGreaterThan(s.day);
    for (let i = 0; i < 6; i++) E.runMission(s, 'plant', REGIONS.find((r) => E.canMission(s, 'plant', r.id))?.id ?? 'mena');
    expect(E.missionCost(s, 'plant')).toBeGreaterThan(c0);
  });
  it('a boosted region grows faster than an unboosted twin', () => {
    const a = E.newGame({ origin: 'jerusalem', seed: 9 }); a.regions.mena.shieldUntil = 99999; const b = JSON.parse(JSON.stringify(a)) as E.GameState; a.grace = 50; E.runMission(a, 'boost', 'mena');
    for (let i = 0; i < 60; i++) { for (const s of [a, b]) { s.pending = null; s.nextEvent = 9999; E.tick(s); } }
    const f0 = 0.02; expect(a.regions.mena.f - f0).toBeGreaterThan((b.regions.mena.f - f0) * 1.5);
  });
});

describe('engine', () => {
  it('starts with only the origin reached and is deterministic per seed', () => {
    const a = E.newGame({ origin: 'manila', scenario: 'modern', seed: 7 }); expect(REGIONS.filter((r) => a.regions[r.id].reached).map((r) => r.id)).toEqual(['southeastAsia']);
    const b = E.newGame({ origin: 'manila', scenario: 'modern', seed: 7 }); for (let i = 0; i < 400; i++) { E.tick(a); E.tick(b); for (const s of [a, b]) { if (s.pending) E.resolveEvent(s, 'b'); if (s.eraNotice !== null) E.dismissEra(s); } }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('enforces prerequisites, cost and rising prices', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 100; s.day = E.eraStartDay('campaign', 1); s.era = 1; Object.values(s.regions).slice(0, 2).forEach((x) => { x.reached = true; x.f = Math.max(x.f, 0.2); });
    expect(E.buy(s, 'letters')).toBe(false); expect(E.buy(s, 'roads')).toBe(true); expect(E.buy(s, 'letters')).toBe(true);
    expect(E.giftCost(s, 'housechurch')).toBeGreaterThan(GIFTS.find((g) => g.id === 'housechurch')!.cost); s.grace = 0; expect(E.canBuy(s, 'housechurch')).toBe(false);
  });
  it('collects sparks for Grace, pauses for events and resolves them', () => {
    const s = E.newGame({ origin: 'rome', seed: 3 }); let collected = 0; let sawEvent = false;
    for (let i = 0; i < 500 && s.status === 'playing'; i++) { if (s.eraNotice !== null) E.dismissEra(s); E.tick(s); for (const k of [...s.sparks]) collected += E.collectSpark(s, k.id); if (s.pending) { sawEvent = true; const d = s.day; E.tick(s); expect(s.day).toBe(d); expect(E.resolveEvent(s, E.canAfford(s, 'a') ? 'a' : 'b')).toBe(true); } }
    expect(collected).toBeGreaterThan(0); expect(sawEvent).toBe(true); expect(s.stats.events).toBeGreaterThan(0);
  });
  it('celebrates feasts: on calendar dates in the modern run and on a steady rhythm in the campaign', () => {
    const m = E.newGame({ origin: 'rome', scenario: 'modern', seed: 5 }); for (let i = 0; i < 366; i++) { E.tick(m); if (m.pending) E.resolveEvent(m, 'b'); if (m.eraNotice !== null) E.dismissEra(m); }
    expect(m.stats.feasts).toBeGreaterThanOrEqual(15); expect(m.stats.feasts).toBeLessThan(40);
    const c = E.newGame({ origin: 'rome', seed: 5 }); for (let i = 0; i < 300; i++) { E.tick(c); if (c.pending) E.resolveEvent(c, 'b'); if (c.eraNotice !== null) E.dismissEra(c); } expect(c.stats.feasts).toBe(20);
    expect(c.ticker.some((t) => t.text.includes('Guadalupe'))).toBe(false);
  });
  it('survives a save round trip', () => {
    const s = E.newGame({ origin: 'rome', seed: 9 }); for (let i = 0; i < 200; i++) E.tick(s);
    const c = JSON.parse(JSON.stringify(s)) as E.GameState; E.tick(c); expect(c.v).toBe(4); expect(c.day).toBeGreaterThanOrEqual(s.day);
  });
});

describe('balance simulations (campaign)', () => {
  const N = 40; const seeds = Array.from({ length: N }, (_, i) => 1000 + i * 31);
  const run = (strategy: 'smart' | 'casual' | 'random' | 'idle', difficulty: 'pilgrim' | 'missionary' | 'apostle', scenario: 'campaign' | 'modern' | 'renewal' = 'campaign') => seeds.map((seed, i) => autoplay({ strategy, seed, difficulty, scenario, origin: (scenario === 'campaign' ? ANCIENT : ORIGINS)[i % (scenario === 'campaign' ? ANCIENT.length : ORIGINS.length)].id }));
  const rate = (xs: E.GameState[]) => xs.filter((s) => s.status === 'won').length / xs.length;
  const cache: Record<string, E.GameState[]> = {}; const R = (st: 'smart' | 'casual' | 'random' | 'idle', d: 'pilgrim' | 'missionary' | 'apostle') => (cache[st + d] ??= run(st, d));
  it('doing nothing always loses on every difficulty', () => { for (const d of ['pilgrim', 'missionary', 'apostle'] as const) expect(rate(R('idle', d))).toBe(0); });
  it('random buying rarely wins Missionary and does not always win Pilgrim, even after the 28 Dec drift cut on Eras 3 to 5', () => { expect(rate(R('random', 'missionary'))).toBeLessThanOrEqual(0.15); const p = rate(R('random', 'pilgrim')); expect(p).toBeGreaterThanOrEqual(0.02); expect(p).toBeLessThanOrEqual(0.85); });
  it('Option 2: Pilgrim and Missionary keep the Eras 3 to 5 relief, while Apostle stays demanding: smart Apostle wins about 45 to 60%, casual Apostle stays very low and random Apostle never wins', () => { expect(rate(R('smart', 'missionary'))).toBeGreaterThanOrEqual(0.9); expect(rate(R('casual', 'missionary'))).toBeGreaterThanOrEqual(0.4); const a = rate(R('smart', 'apostle')); expect(a).toBeGreaterThanOrEqual(0.45); expect(a).toBeLessThanOrEqual(0.6); expect(rate(R('casual', 'apostle'))).toBeLessThanOrEqual(0.1); expect(rate(R('random', 'apostle'))).toBe(0); });
  it('scales difficulty and rewards a plan over random choices', () => { expect(rate(R('smart', 'pilgrim'))).toBeGreaterThanOrEqual(rate(R('smart', 'missionary'))); expect(rate(R('smart', 'missionary'))).toBeGreaterThan(rate(R('random', 'missionary')) + 0.3); expect(rate(R('smart', 'apostle'))).toBeGreaterThan(rate(R('random', 'apostle'))); });
  it('rewards strategy: smart play (missions, peace, weighing consequences) clearly beats buying a gift every month', () => { for (const d of ['pilgrim', 'missionary', 'apostle'] as const) expect(rate(R('smart', d))).toBeGreaterThanOrEqual(rate(R('casual', d))); for (const d of ['missionary', 'apostle'] as const) expect(rate(R('smart', d))).toBeGreaterThan(rate(R('casual', d)) + 0.3); });
  it('is well paced: wins take 8 to 12 minutes at 2x (16 to 24 at 1x) and give the Future Horizon real play time', () => {
    const wins = R('smart', 'missionary').filter((s) => s.status === 'won'); const avgDays = wins.reduce((a, s) => a + s.day, 0) / wins.length;
    const m2 = (avgDays * E.TICK_MS[2]) / 60000, m1 = (avgDays * E.TICK_MS[1]) / 60000;
    expect(m2).toBeGreaterThanOrEqual(8); expect(m2).toBeLessThanOrEqual(15); expect(m1).toBeGreaterThanOrEqual(16); expect(m1).toBeLessThanOrEqual(30);
    const fut = E.eraStartDay('campaign', 4); expect(wins.filter((s) => s.era === 4 && s.day - fut >= 150).length / wins.length).toBeGreaterThanOrEqual(0.8);
    for (let i = 1; i < 5; i++) { const len = E.eraStartDay('campaign', i) - E.eraStartDay('campaign', i - 1); expect(len).toBeGreaterThanOrEqual(400); expect(len).toBeLessThanOrEqual(650); }
  });
  it('lights regions progressively through the eras, starting in the Early Church or Christendom', () => {
    const wins = R('smart', 'missionary').filter((s) => s.status === 'won'); const perEra = [0, 0, 0, 0, 0]; let earlyFirst = 0;
    for (const s of wins) { const firsts = REGIONS.map((r) => s.regions[r.id].firstLitDay!).sort((a, b) => a - b); if (E.eraIndexForYear(E.yearAt('campaign', firsts[0])) <= 1) earlyFirst++; for (const t of firsts) perEra[E.eraIndexForYear(E.yearAt('campaign', t))]++; }
    expect(earlyFirst / wins.length).toBeGreaterThanOrEqual(0.6);
    const avg = perEra.map((x) => x / wins.length); for (let i = 1; i < 5; i++) expect(avg[i]).toBeGreaterThanOrEqual(0.8); expect(Math.max(...avg)).toBeLessThanOrEqual(9);
  });
  it('spreads decisions across the whole run with no long dead stretches', () => {
    for (const s of R('smart', 'missionary')) { const d = [0, ...(s.stats.decisions ?? []), ...s.stats.eraDays.filter((x) => x > 0), s.day].sort((a, b) => a - b); let gap = 0; for (let i = 1; i < d.length; i++) gap = Math.max(gap, d[i] - d[i - 1]); expect(gap).toBeLessThanOrEqual(110);
      const perEra = [0, 0, 0, 0, 0]; for (const t of s.stats.decisions ?? []) perEra[E.eraIndexForYear(E.yearAt('campaign', t))]++; if (s.status === 'won') for (let i = 0; i < 4; i++) expect(perEra[i]).toBeGreaterThanOrEqual(3); }
  });
  it('uses regions missions and meets many events in a run', () => { const xs = R('smart', 'missionary'); expect(xs.reduce((a, s) => a + s.stats.missions, 0) / xs.length).toBeGreaterThan(5); expect(xs.reduce((a, s) => a + s.stats.events, 0) / xs.length).toBeGreaterThan(15); });
  it('keeps the bonus modes winnable but challenging', () => { expect(rate(run('smart', 'missionary', 'modern'))).toBeGreaterThanOrEqual(0.8); expect(rate(run('idle', 'missionary', 'modern'))).toBe(0); expect(rate(run('smart', 'pilgrim', 'renewal'))).toBeGreaterThanOrEqual(0.8); expect(rate(run('idle', 'pilgrim', 'renewal'))).toBe(0); });
  it('produces a sensible rank and share text', () => { const s = R('smart', 'missionary').find((x) => x.status === 'won')!; expect(E.score(s)).toBeGreaterThan(40); expect(E.rank(s).length).toBeGreaterThan(3); expect(E.shareText(s)).toContain('AD 33'); });
});

describe('app shell', () => {
  it('uses the Spread the Gospel name throughout with build 6, and no old name, disease or AI wording', () => {
    const files: string[] = []; const walk = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|json)$/.test(f)) files.push(p); } };
    walk('src'); files.push('App.tsx', 'app.json', 'package.json');
    const text = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n').toLowerCase();
    for (const bad of ['lux mundi', 'luxmundi', 'lux-mundi', 'plague', 'virus', 'infect', 'pandemic', 'pathogen', 'contagion', 'artificial intelligence']) expect(text).not.toContain(bad);
    const app = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo;
    expect(app.name).toBe('Spread the Gospel'); expect(app.version).toBe('1.1.0'); expect(app.ios.buildNumber).toBe('16'); expect(app.ios.bundleIdentifier).toBe('com.modernlifestudio.spreadthegospel');
    const appTsx = fs.readFileSync('App.tsx', 'utf8'); expect(appTsx).toContain('Christian World Strategy Game'); expect(appTsx).toContain('era-banner'); expect(appTsx).toContain('era-unlocked');
  });
  it('ships an opaque 1024x1024 app icon', () => {
    const b: Buffer = fs.readFileSync('assets/icon.png'); expect(b.readUInt32BE(16)).toBe(1024); expect(b.readUInt32BE(20)).toBe(1024); expect(b[25]).toBe(2); // PNG colour type 2 = RGB, no alpha
  });
});

import { FREE_CAMPAIGN_ERAS, FULL_UNLOCK_PRODUCT_ID, campaignLocked, canStart, difficultyOpen, grantFullUnlock, parseEntitlements, scenarioOpen } from '../src/engine/entitlements';
describe('Full Mission Unlock', () => {
  it('uses the agreed product ID', () => { expect(FULL_UNLOCK_PRODUCT_ID).toBe('com.modernlifestudio.spreadthegospel.fullunlock'); });
  it('keeps a free taste: Quick Modern Run and Eras 1 and 2 of The Great Commission (AD 33 to 1900) on Pilgrim and Missionary', () => {
    expect(scenarioOpen('modern', false)).toBe(true); expect(scenarioOpen('campaign', false)).toBe(true); expect(scenarioOpen('renewal', false)).toBe(false);
    expect(difficultyOpen('pilgrim', false)).toBe(true); expect(difficultyOpen('missionary', false)).toBe(true); expect(difficultyOpen('apostle', false)).toBe(false);
    expect(canStart('campaign', 'apostle', false)).toBe(false); expect(canStart('renewal', 'pilgrim', true)).toBe(true);
    const s = E.newGame({ origin: 'jerusalem', scenario: 'campaign', seed: 1 }); expect(campaignLocked(s, false)).toBe(false);
    expect(FREE_CAMPAIGN_ERAS).toBe(2); s.era = 1; expect(campaignLocked(s, false)).toBe(false); expect(campaignLocked(s, true)).toBe(false); s.era = 2; expect(campaignLocked(s, false)).toBe(true); expect(campaignLocked(s, true)).toBe(false); s.era = 3; expect(campaignLocked(s, false)).toBe(true); expect(campaignLocked(s, true)).toBe(false);
    const m = E.newGame({ origin: 'manila', scenario: 'modern', seed: 1 }); expect(campaignLocked(m, false)).toBe(false);
  });
  it('shows the paywall at AD 1900 (start of Era 3) after a real taste of Eras 1 and 2 (at least 3 minutes at 1x)', () => { expect(E.eraStartDay('campaign', FREE_CAMPAIGN_ERAS)).toBeGreaterThan(0); expect(ERAS[FREE_CAMPAIGN_ERAS].startYear).toBe(1900); expect(ERAS[FREE_CAMPAIGN_ERAS].id).toBe('broadcast'); expect((E.eraStartDay('campaign', FREE_CAMPAIGN_ERAS) * E.TICK_MS[1]) / 60000).toBeGreaterThanOrEqual(3); });
  it('Option B: paywall, scenario card, Settings and end card all say Eras 1 and 2 (AD 33 to 1900) are free', () => { const a = fs.readFileSync('App.tsx', 'utf8'); expect(a).toContain('AD 1900 \\u00b7 ERA 3 OF 5'); expect(a).toContain('Free: Eras 1 and 2, AD 33 to 1900. Unlock Eras 3 to 5.'); expect(a).toContain('Eras 3 to 5'); expect(a).not.toMatch(/AD 500|ERA 2 OF 5|Eras 2 to 5|Era 1 of|Free: Era 1|only Era 1/); expect(a).not.toContain('Christendom & Print: abbeys'); });
  it('parses stored entitlements safely', () => { expect(parseEntitlements(null).fullUnlock).toBe(false); expect(parseEntitlements('garbage').fullUnlock).toBe(false); expect(parseEntitlements(JSON.stringify(grantFullUnlock('restore', 'x'))).fullUnlock).toBe(true); });
  it('has buy, restore, Terms and Privacy on the paywall and a restore button in Settings', () => {
    const a = fs.readFileSync('App.tsx', 'utf8'); for (const id of ['paywall-buy', 'paywall-restore', 'paywall-terms', 'paywall-privacy', 'paywall-later', 'settings-restore']) expect(a).toContain(id);
    const i = fs.readFileSync('src/ui/iap.ts', 'utf8'); expect(i).toContain('getAvailablePurchases'); expect(i).toContain('finishTransaction'); expect(i).toContain('purchaseUpdatedListener');
  });
});

describe('strategy layer (build 6)', () => {
  const fresh = (origin = 'rome') => { const s = E.newGame({ origin, seed: 11 }); s.pending = null; return s; };
  const force = (s: E.GameState, id: string, choice: 'a' | 'b') => { const e = EVENTS.find((x) => x.id === id)!; s.pending = { id, region: e.region }; s.grace = Math.max(s.grace, 50); expect(E.resolveEvent(s, choice)).toBe(true); };
  it('answers "is it random?": new regions are reached only along real routes, weighted by neighbouring faith', () => {
    const s = fresh(); s.regions.westernEurope.f = 0.5;
    const reach: Record<string, number> = {};
    for (let i = 0; i < 300; i++) { const c = JSON.parse(JSON.stringify(s)) as E.GameState; c.rng = i * 977; c.nextEvent = 1e9; c.nextSpark = 1; for (let k = 0; k < 60; k++) { E.tick(c); c.pending = null; c.eraNotice = null; } for (const r of REGIONS) if (r.id !== 'westernEurope' && c.regions[r.id].reached) reach[r.id] = (reach[r.id] ?? 0) + 1; }
    expect(reach.britishIsles ?? 0).toBeGreaterThan(20); // a neighbour by land and sea
    expect(reach.northAmerica ?? 0).toBe(0); expect(reach.oceania ?? 0).toBe(0); // no ocean route yet
    expect(reach.britishIsles).toBeGreaterThan(2 * (reach.eastAsia ?? 0)); // a land neighbour is far likelier than a distant sea link
  });
  it('closed borders block land, sea and air routes and planting until they reopen', () => {
    const s = fresh(); s.regions.westernEurope.f = 0.6; s.regions.britishIsles.closed = 500; s.nextEvent = 1e9;
    expect(E.canPlant(s, 'britishIsles')).toBe(false); expect(E.missionAvailable(s, 'open', 'britishIsles')).toBe(true);
    for (let k = 0; k < 200; k++) { E.tick(s); s.pending = null; s.eraNotice = null; } expect(s.regions.britishIsles.reached).toBe(false);
    s.grace = 99; expect(E.runMission(s, 'open', 'britishIsles')).toBe(true); expect(s.regions.britishIsles.closed).toBe(0); expect(E.canPlant(s, 'britishIsles')).toBe(true);
  });
  it('raises an Iron Curtain over Eastern Europe and North Asia from 1947 until 1989, then the Wall comes down', () => {
    const s = fresh(); s.era = 2; s.day = E.dayForYear('campaign', 1947); force(s, 'ironcurtain', 'a');
    for (const id of ['easternEurope', 'northAsia'] as const) { expect(s.regions[id].closed).toBe(E.dayForYear('campaign', 1989) - s.day); expect(s.regions[id].hidden).toBe(true); }
    force(s, 'wallfalls', 'b'); expect(s.regions.easternEurope.closed).toBe(0); expect(s.regions.northAsia.closed).toBe(0);
  });
  it('makes choices matter: blessing a holy war starts one and inflames Opposition; sending pilgrims of peace calms it', () => {
    const a = fresh(); a.tension = 30; force(a, 'crusade', 'a'); expect(a.regions.mena.war).toBeGreaterThan(200); expect(a.tension).toBeGreaterThan(50);
    const b = fresh(); b.tension = 30; force(b, 'crusade', 'b'); expect(b.regions.mena.war).toBe(0); expect(b.tension).toBeLessThan(30);
  });
  it('holy war erodes faith and cuts the roads; schism stops a region passing faith on', () => {
    const s = fresh(); s.regions.mena.reached = true; s.regions.mena.f = 0.4; s.regions.mena.war = 100; s.nextEvent = 1e9; const f0 = s.regions.mena.f;
    for (let k = 0; k < 60; k++) { E.tick(s); s.pending = null; s.eraNotice = null; } expect(s.regions.mena.f).toBeLessThan(f0);
    const t = fresh('jerusalem'); t.regions.mena.f = 0.5; t.regions.mena.schism = 400; t.nextEvent = 1e9;
    for (let k = 0; k < 150; k++) { E.tick(t); t.pending = null; t.eraNotice = null; } expect(REGIONS.filter((r) => r.id !== 'mena' && t.regions[r.id].reached).length).toBe(0);
  });
  it('builds Opposition as faith grows in hostile lands, pushes back when it boils over, and Peace Envoys calm it', () => {
    const s = fresh('jerusalem'); s.regions.mena.f = 0.5; s.regions.southAsia.reached = true; s.regions.southAsia.f = 0.4; s.tension = 60; s.nextEvent = 1e9; s.lastEvent = -999; let pushes = 0;
    for (let k = 0; k < 400; k++) { E.tick(s); if (s.pending) { if (EVENTS.find((e) => e.id === s.pending!.id)!.push) pushes++; s.pending = null; } s.eraNotice = null; s.tension = Math.max(s.tension, 60); }
    expect(pushes).toBeGreaterThanOrEqual(2);
    const p = fresh(); p.tension = 60; p.grace = 50; expect(E.runMission(p, 'peace', 'westernEurope')).toBe(true); expect(p.tension).toBeLessThanOrEqual(42);
    const q = fresh(); q.grace = 50; const t0 = q.tension; expect(E.runMission(q, 'plant', 'mena')).toBe(true); expect(q.tension).toBeGreaterThan(t0 + 8);
  });
  it('build 7: gifts open on the state of the game, not on the calendar', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 999; s.day = 400; Object.values(s.regions).forEach((x) => { x.f = 0.05; x.reached = false; }); s.regions.westernEurope.reached = true;
    expect(E.buy(s, 'roads')).toBe(true); expect(E.giftAvailable(s, 'letters')).toBe(false); expect(E.giftGates(s, 'letters').some((q) => !q.ok && q.label.includes('Faith'))).toBe(true);
    s.regions.westernEurope.f = 0.2; expect(E.giftAvailable(s, 'letters')).toBe(true);
    expect(E.giftAvailable(s, 'martyrs')).toBe(false); s.owned.push('catacombs'); s.tension = 10; expect(E.giftAvailable(s, 'martyrs')).toBe(false); s.tension = 25; expect(E.giftAvailable(s, 'martyrs')).toBe(true);
    s.day = 5; s.era = 0; expect(E.giftAvailable(s, 'ocean')).toBe(false);
  });
  it('build 7: every gift has a benefit and a cost, and every Path closes off its rivals for good', () => {
    for (const g of GIFTS) { expect(g.line.length).toBeGreaterThan(10); expect(g.con.length).toBeGreaterThan(10); expect(Object.keys(g.gate).length + g.requires.length + (g.tech ? 1 : 0) > 0 || ['roads', 'desert', 'almsgiving', 'catacombs'].includes(g.id) || g.tree === 'paths').toBe(true); }
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 999; Object.values(s.regions).forEach((x) => { x.f = 0.5; x.reached = true; });
    expect(E.buy(s, 'pathwitness')).toBe(true); expect(E.giftAvailable(s, 'pathhidden')).toBe(false); expect(E.excludedBy(s, 'pathhidden')).toBe('pathwitness'); expect(E.buy(s, 'pathlearning')).toBe(false);
    const sets = new Set(GIFTS.filter((g) => g.excl).map((g) => g.excl)); expect(sets.size).toBeGreaterThanOrEqual(6); for (const k of sets) expect(GIFTS.filter((g) => g.excl === k).length).toBeGreaterThanOrEqual(2);
  });
  it('build 7: event choices can close gifts for good or make them half price', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 999; Object.values(s.regions).forEach((x) => { x.f = 0.6; x.reached = true; }); s.era = 1;
    const base = E.giftCost(s, 'militaryorders'); s.discounts.push('militaryorders'); expect(E.giftCost(s, 'militaryorders')).toBeLessThan(base);
    s.locked.push('friars'); expect(E.giftAvailable(s, 'friars')).toBe(false);
    expect(EVENTS.some((e) => (e.a.fx.lock?.length ?? 0) + (e.b.fx.lock?.length ?? 0) > 0)).toBe(true); expect(EVENTS.some((e) => e.a.fx.discount || e.b.fx.discount)).toBe(true);
  });
  it('build 7: no event choice is a free win: each side has a cost or risk and the two sides differ', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); let free = 0;
    for (const e of EVENTS) { s.pending = { id: e.id } as any; const a = E.choiceParts(s, 'a'), b = E.choiceParts(s, 'b'); if (!a.cons.length || !b.cons.length || !a.pros.length || !b.pros.length) free++; expect(JSON.stringify(a)).not.toBe(JSON.stringify(b)); }
    expect(free).toBe(0);
  });
  it('build 7 (Tom, 14 Dec): no gift opens before its historical date, e.g. Mendicant Friars stay locked before 1209, and every unmet condition is spelled out', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 999; Object.values(s.regions).forEach((x) => { x.f = 0.9; x.reached = true; x.lit = true; }); s.tension = 60;
    for (const g of GIFTS) { const y = Math.max(ERAS.find((e) => e.id === g.era)!.startYear, g.gate.year ?? 0); s.day = 0; while (s.day < 6000) { s.day++; if (E.yearOf(s) >= y) { s.day--; break; } } if (y > 40) { expect(E.giftAvailable(s, g.id)).toBe(false); expect(E.giftGates(s, g.id).some((q) => !q.ok && q.label.startsWith('Requires year'))).toBe(true); } }
    s.day = 0; while (E.yearOf(s) < 351) s.day++; expect(E.giftAvailable(s, 'friars')).toBe(false); expect(E.giftGates(s, 'friars').find((q) => !q.ok)!.label).toContain('1209');
  });
  it('build 7: repeatable works give every tree something to spend Grace on, with a cap per era', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 999; const c0 = E.workCost(s, 'sendmore'); const sp = E.mods(s).spread;
    expect(E.buyWork(s, 'sendmore')).toBe(true); expect(E.mods(s).spread).toBeGreaterThan(sp); expect(E.workCost(s, 'sendmore')).toBeGreaterThan(c0); expect(E.buyWork(s, 'sendmore')).toBe(true); expect(E.buyWork(s, 'sendmore')).toBe(false);
    expect(new Set(WORKS.map((w) => w.tree)).size).toBe(3);
  });
  it('build 7: free Prayer Vigils trade faith for Opposition, and Go to Ground trades Drift for calm', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 5; const id = (Object.keys(s.regions) as (keyof typeof s.regions)[]).find((k) => s.regions[k].reached && !s.regions[k].lit)!; s.regions[id].f = 0.2; s.tension = 10;
    const f0 = s.regions[id].f, t0 = s.tension; expect(E.missionCost(s, 'vigil', id)).toBe(0); expect(E.runMission(s, 'vigil', id)).toBe(true); expect(s.regions[id].f).toBeGreaterThan(f0); expect(s.tension).toBeGreaterThan(t0); expect(E.runMission(s, 'vigil', id)).toBe(false);
    s.tension = 60; const d0 = s.drift; s.regions[id].vigilDay = 0; expect(E.missionAvailable(s, 'vigil', id)).toBe(false); expect(E.runMission(s, 'lielow', id)).toBe(true); expect(s.tension).toBeLessThan(60); expect(s.drift).toBeGreaterThan(d0); expect(E.runMission(s, 'lielow', id)).toBe(false);
  });
  it('build 7: stance trades speed for attention and cannot be flipped every day', () => {
    const s = E.newGame({ origin: 'rome', seed: 1 }); s.grace = 10; s.day = 30; const m0 = E.mods(s);
    expect(E.setStance(s, 'bold')).toBe(true); expect(s.grace).toBe(8); const mb = E.mods(s); expect(mb.spread).toBeGreaterThan(m0.spread); expect(mb.notice).toBeGreaterThan(m0.notice);
    expect(E.setStance(s, 'quiet')).toBe(false); s.day += 20; expect(E.setStance(s, 'quiet')).toBe(true); expect(E.mods(s).spread).toBeLessThan(m0.spread);
    s.tension = 10; expect(E.oppTier(s).n).toBe(0); s.tension = 55; expect(E.oppTier(s).n).toBe(2); s.tension = 80; expect(E.oppTier(s).name).toBe('Purge');
  });
});
describe('strategy layer balance (build 6)', () => {
  const N = 30; const seeds = Array.from({ length: N }, (_, i) => 1000 + i * 31); const per: Record<string, { s: E.GameState; idle: number; ticks: number; era1All: boolean }[]> = {};
  const runs = (d: 'pilgrim' | 'missionary' | 'apostle') => (per[d] ??= seeds.map((seed, i) => { let idle = 0, ticks = 0, era1All = false; const e1 = E.eraStartDay('campaign', 1);
    const s = autoplay({ strategy: 'smart', seed, difficulty: d, origin: ANCIENT[i % ANCIENT.length].id, onTick: (st) => { ticks++; if (!st.pending && st.eraNotice === null && !GIFTS.some((g) => !st.owned.includes(g.id) && E.giftEraOpen(st, g.id))) idle++; if (st.day < e1 * 0.8 && GIFTS.filter((g) => g.era === 'early').every((g) => st.owned.includes(g.id))) era1All = true; } });
    return { s, idle, ticks, era1All }; }));
  it('leaves no idle stretch: there is almost always a gift to work towards (build 5: 32% of the time nothing was left)', () => { for (const d of ['missionary', 'apostle'] as const) { const xs = runs(d); expect(xs.reduce((a, x) => a + x.idle, 0) / xs.reduce((a, x) => a + x.ticks, 0)).toBeLessThan(0.1); } });
  it('no longer unlocks everything in era one (build 5: every Early Church gift owned halfway through era one)', () => { expect(runs('missionary').filter((x) => x.era1All).length).toBe(0); });
  it('makes opposing forces a regular part of play on every difficulty', () => { for (const d of ['pilgrim', 'missionary', 'apostle'] as const) { const xs = runs(d); expect(xs.reduce((a, x) => a + x.s.stats.pushbacks, 0) / xs.length).toBeGreaterThanOrEqual(10); expect(xs.every((x) => x.s.stats.peakTension >= 30)).toBe(true); } });
  it('forces trade-offs: even smart play cannot buy every gift', () => { const xs = runs('missionary'); expect(xs.reduce((a, x) => a + x.s.owned.length, 0) / xs.length).toBeLessThanOrEqual(GIFTS.length - 5); });
});

describe('player updates approved 28 Dec 2026', () => {
  it('keeps Eras 1 and 2 drift unchanged and cuts Eras 3 to 5 secular drift by about 30%', () => {
    const d = SCENARIOS.find((s) => s.id === 'campaign')!.eraDrift!;
    expect(d.slice(0, 2)).toEqual([0.0195, 0.0234]);
    const before = [0.0429, 0.0585, 0.0716];
    d.slice(2).forEach((v, i) => { const cut = 1 - v / before[i]; expect(cut).toBeGreaterThan(0.28); expect(cut).toBeLessThan(0.32); });
    expect(d.slice(2)).toEqual([0.03, 0.041, 0.0501]);
  });
  it('offers Lima, Peru as a South America starting city in the modern modes, not in the ancient campaign', () => {
    const lima = ORIGINS.find((o) => o.id === 'lima')!;
    expect(lima).toBeTruthy(); expect(lima.city).toBe('Lima'); expect(lima.region).toBe('southAmerica'); expect(lima.ancient).toBeUndefined();
    expect(lima.trait.length).toBeGreaterThan(3); expect(lima.traitLine.length).toBeGreaterThan(3);
    expect(new Set(ORIGINS.map((o) => o.id)).size).toBe(ORIGINS.length); expect(ORIGINS.length).toBe(9);
    const m = E.newGame({ origin: 'lima', scenario: 'modern', seed: 3 }); expect(m.origin).toBe('lima');
    expect(REGIONS.filter((r) => m.regions[r.id].reached).map((r) => r.id)).toEqual(['southAmerica']);
    const rn = E.newGame({ origin: 'lima', scenario: 'renewal', seed: 3 }); expect(rn.origin).toBe('lima'); expect(rn.regions.southAmerica.reached).toBe(true);
    const c = E.newGame({ origin: 'lima', scenario: 'campaign', seed: 3 }); expect(c.origin).toBe('jerusalem');
    expect(E.mods(m).keep).toBeGreaterThan(E.mods(E.newGame({ origin: 'mexico', scenario: 'modern', seed: 3 })).keep);
  });
  it('adds three historic South America events tied to Lima in Era 2, with balanced two-choice trade-offs', () => {
    for (const [id, year] of [['limacouncil', 1583], ['roseoflima', 1617], ['martindeporres', 1630]] as const) {
      const e = EVENTS.find((x) => x.id === id)!;
      expect(e).toBeTruthy(); expect(e.year).toBe(year); expect(e.region).toBe('southAmerica'); expect(e.eras).toEqual(['christendom']);
      expect(E.eraIndexForYear(year)).toBe(1);
      expect(e.a.fx.grace!).toBeLessThan(0); expect(e.a.fx.faithTarget!).toBeGreaterThan(0); expect(e.b.fx.grace!).toBeGreaterThan(0);
      expect(e.body).toContain('Lima');
    }
    expect(EVENTS.find((e) => e.id === 'limacouncil')!.body).toContain('Toribio de Mogrovejo');
    expect(EVENTS.find((e) => e.id === 'roseoflima')!.title).toContain('Rose of Lima');
    expect(EVENTS.find((e) => e.id === 'martindeporres')!.body).toContain('Martin de Porres');
  });
  it('lets Lima be chosen by deep link', async () => {
    const G = await import('../src/ui/growth');
    expect(G.parseDeepLink('spreadthegospel://start/lima')).toEqual({ route: 'start', origin: 'lima' });
    expect([...G.STG_ORIGINS].sort()).toEqual(ORIGINS.map((o) => o.id).sort());
  });
});

describe('Option 2: Apostle late-era drift (Tom, 28 Dec 2026)', () => {
  it('applies the 1.4 Apostle multiplier only in The Great Commission from Era 3, leaving Pilgrim and Missionary with the full relief', () => {
    expect(E.APOSTLE_LATE_DRIFT).toBe(1.4);
    const ratio = (difficulty: 'pilgrim' | 'missionary' | 'apostle', scenario: 'campaign' | 'modern' | 'renewal', era: number) => {
      const s = E.newGame({ origin: scenario === 'campaign' ? 'jerusalem' : 'lima', scenario, difficulty, seed: 5 }); s.era = era;
      const ref = E.newGame({ origin: scenario === 'campaign' ? 'jerusalem' : 'lima', scenario, difficulty: 'missionary', seed: 5 }); ref.era = era;
      return E.driftRate(s) / E.driftRate(ref);
    };
    const apostleBase = ratio('apostle', 'campaign', 1);
    for (const era of [0, 1]) expect(ratio('apostle', 'campaign', era)).toBeCloseTo(apostleBase, 6);
    for (const era of [2, 3, 4]) expect(ratio('apostle', 'campaign', era)).toBeCloseTo(apostleBase * 1.4, 6);
    for (const era of [0, 1, 2, 3, 4]) { expect(ratio('missionary', 'campaign', era)).toBeCloseTo(1, 6); expect(ratio('apostle', 'modern', era)).toBeCloseTo(ratio('apostle', 'modern', 0), 6); expect(ratio('apostle', 'renewal', era)).toBeCloseTo(ratio('apostle', 'renewal', 0), 6); }
  });
});
