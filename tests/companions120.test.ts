import { describe, it, expect } from 'vitest';
import fs from 'fs';
import * as E from '../src/engine/game';
import * as CP from '../src/engine/companions';
import { COMPANIONS, COMPANION_BY_ID } from '../src/content/companions';
import { REGIONS, SCENARIOS } from '../src/content/data';
import { ALL_PRODUCT_IDS, FULL_UNLOCK_PRODUCT_ID, FREE_ENTITLEMENTS, applyRestoredPurchases, grantPack } from '../src/engine/entitlements';
import { parseDeepLink, defaultGrowth, parseGrowth, track } from '../src/ui/growth';

const game = (scenario: E.GameState['scenario'] = 'modern') => {
  const s = E.newGame({ origin: 'jerusalem', scenario, seed: 120 });
  s.grace = 200;
  return s;
};
const clone = (s: E.GameState): E.GameState => JSON.parse(JSON.stringify(s));
const advance = (s: E.GameState, day: number) => { s.day = day; s.era = E.eraIndexForYear(E.yearOf(s)); };

describe('Missionary companions 1.2.0', () => {
  it('offers historical and fictional companions with distinct roles', () => {
    expect(new Set(COMPANIONS.map((c) => c.id)).size).toBe(COMPANIONS.length);
    expect(COMPANIONS.some((c) => c.historical)).toBe(true);
    expect(COMPANIONS.some((c) => !c.historical)).toBe(true);
    for (const role of ['Translator', 'Physician', 'Catechist']) expect(COMPANIONS.some((c) => c.role.includes(role))).toBe(true);
    expect(COMPANIONS.filter((c) => c.free).map((c) => c.id)).toEqual(['hanna']);
    for (const sc of SCENARIOS) {
      const s = game(sc.id);
      expect(CP.companionBlock(s, 'hanna', false)).toBe('');
      expect(COMPANIONS.filter((c) => !c.free && CP.companionBlock(s, c.id, true) === '').length).toBeGreaterThanOrEqual(2);
    }
  });

  it('lets free players travel with one companion and gates the others', () => {
    const s = game();
    for (const c of COMPANIONS.filter((x) => !x.free)) {
      expect(CP.recruitCompanion(s, c.id, false)).toBe(false);
    }
    expect(s.grace).toBe(200);
    expect(s.companions).toBeUndefined();
    expect(CP.recruitCompanion(s, 'hanna', false)).toBe(true);
    expect(s.grace).toBe(200);
    expect(CP.recruitCompanion(s, 'hanna', false)).toBe(false);
    expect(CP.activeCompanions(s).map((c) => c.id)).toEqual(['hanna']);
  });

  it('uses only the existing Full Mission Unlock, including restored purchases', () => {
    expect(FULL_UNLOCK_PRODUCT_ID).toBe('com.modernlifestudio.spreadthegospel.fullunlock');
    expect(ALL_PRODUCT_IDS).toHaveLength(4);
    const pack = grantPack({ ...FREE_ENTITLEMENTS }, 'apostles');
    const s = game();
    expect(CP.recruitCompanion(s, 'samuel', pack.fullUnlock)).toBe(false);
    const restored = applyRestoredPurchases(pack, [FULL_UNLOCK_PRODUCT_ID]).entitlements;
    expect(CP.recruitCompanion(s, 'samuel', restored.fullUnlock)).toBe(true);
    expect(s.grace).toBe(200 - (3 + s.era));
  });

  it('limits the party to three and lets resting companions rejoin without paying again', () => {
    const s = game();
    expect(CP.recruitCompanion(s, 'hanna', true)).toBe(true);
    expect(CP.recruitCompanion(s, 'samuel', true)).toBe(true);
    expect(CP.recruitCompanion(s, 'miriam', true)).toBe(true);
    const grace = s.grace;
    expect(CP.recruitCompanion(s, 'tomas', true)).toBe(false);
    expect(CP.restCompanion(s, 'samuel')).toBe(true);
    expect(CP.recruitCompanion(s, 'tomas', true)).toBe(true);
    expect(CP.restCompanion(s, 'tomas')).toBe(true);
    const after = s.grace;
    expect(after).toBe(grace - (3 + s.era));
    expect(CP.recruitCompanion(s, 'samuel', true)).toBe(true);
    expect(s.grace).toBe(after);
    s.grace = 0;
    CP.restCompanion(s, 'samuel'); CP.restCompanion(s, 'miriam');
    expect(CP.recruitCompanion(s, 'tomas', true)).toBe(true);
    delete s.companions;
    expect(CP.recruitCompanion(s, 'samuel', true)).toBe(false);
  });

  it('disables paid companion effects if the entitlement is absent', () => {
    const s = game();
    CP.recruitCompanion(s, 'hanna', true);
    CP.recruitCompanion(s, 'miriam', true);
    CP.syncCompanionAccess(s, false);
    expect(CP.activeCompanions(s).map((c) => c.id)).toEqual(['hanna']);
    CP.syncCompanionAccess(s, true);
    expect(CP.activeCompanions(s).map((c) => c.id)).toEqual(['hanna', 'miriam']);
  });

  it('applies traits where the party is and carries everyone to a newly planted mission', () => {
    const s = game();
    const home = CP.partyLocation(s);
    s.regions.subSaharanAfrica.reached = true;
    s.regions.subSaharanAfrica.f = 0.1;
    const baseShield = E.missionCost(s, 'shield', home);
    CP.recruitCompanion(s, 'hanna', true);
    CP.recruitCompanion(s, 'samuel', true);
    CP.recruitCompanion(s, 'miriam', true);
    expect(CP.companionGrowth(s, home)).toBeCloseTo(1.25);
    expect(CP.companionGrowth(s, 'subSaharanAfrica')).toBe(1);
    expect(E.missionCost(s, 'shield', home)).toBe(baseShield - 2);
    expect(E.missionCost(s, 'shield', 'subSaharanAfrica')).toBe(baseShield);

    expect(E.runMission(s, 'boost', home)).toBe(true);
    expect(s.regions[home].boostUntil).toBe(s.day + 90 + 45);
    expect(E.runMission(s, 'shield', home)).toBe(true);
    expect(s.regions[home].shieldUntil).toBe(s.day + 150 + 60);

    const dest = REGIONS.find((r) => E.canPlant(s, r.id))!.id;
    const plain = clone(s); delete plain.companions;
    expect(E.missionCost(s, 'plant', dest)).toBe(E.missionCost(plain, 'plant', dest) - 2);
    const grace = s.grace, cost = E.missionCost(s, 'plant', dest);
    s.drift = 10;
    expect(E.runMission(s, 'plant', dest)).toBe(true);
    expect(s.grace).toBe(grace - cost);
    expect(CP.partyLocation(s)).toBe(dest);
    expect(s.regions[dest].f).toBeCloseTo(E.TUNE.plantF + 0.006);
    expect(s.drift).toBeLessThan(10);
    expect(CP.activeCompanions(s)).toHaveLength(3);
    expect(s.ticker[0].text).toContain('with Hanna, Samuel, Miriam');
  });

  it('travels between reached open regions with a short wait, and respects closures', () => {
    const s = game();
    CP.recruitCompanion(s, 'hanna', false);
    const home = CP.partyLocation(s);
    expect(E.travelWithCompanions(s, home, false)).toBe(false);
    expect(E.travelWithCompanions(s, 'easternEurope', false)).toBe(false);
    for (const r of REGIONS) { s.regions[r.id].reached = true; s.regions[r.id].f = 0.1; }
    s.regions.easternEurope.closed = 20;
    expect(E.travelWithCompanions(s, 'easternEurope', false)).toBe(false);
    s.regions.easternEurope.closed = 0;
    s.regions.easternEurope.war = 10;
    expect(E.travelWithCompanions(s, 'easternEurope', false)).toBe(false);
    s.regions.easternEurope.war = 0;
    expect(E.travelWithCompanions(s, 'easternEurope', false)).toBe(true);
    expect(CP.partyLocation(s)).toBe('easternEurope');
    expect(E.travelWithCompanions(s, home, false)).toBe(false);
    s.day += CP.TRAVEL_GAP;
    expect(E.travelWithCompanions(s, home, false)).toBe(true);
  });

  it('limits historical companions to their own time and remembers their service', () => {
    const s = game('campaign');
    expect(CP.recruitCompanion(s, 'luke', true)).toBe(false);
    advance(s, E.dayForYear('campaign', 50));
    expect(CP.recruitCompanion(s, 'luke', true)).toBe(true);
    advance(s, E.dayForYear('campaign', 85) - 1);
    CP.recruitCompanion(s, 'hanna', true);
    s.pending = null; s.eraNotice = null;
    E.tick(s);
    expect(Math.floor(E.yearOf(s))).toBe(85);
    expect(CP.activeCompanions(s).map((c) => c.id)).toEqual(['hanna']);
    expect(s.companions!.remembered).toEqual(['luke']);
    expect(CP.recruitCompanion(s, 'luke', true)).toBe(false);
    expect(CP.companionInTime(COMPANION_BY_ID.luke, E.yearOf(game('modern')))).toBe(false);
  });

  it('uses the same calendar as the simulation in every scenario', () => {
    for (const sc of SCENARIOS) for (const day of [0, 15, 80, 700, 1136, 1500, 2500, 5100]) {
      for (const c of COMPANIONS.filter((x) => x.historical)) {
        const s = game(sc.id); s.day = day;
        const block = CP.companionBlock(s, c.id, true);
        const expected = !CP.companionInTime(c, E.yearOf(s));
        expect(/Their time|Available from/.test(block)).toBe(expected);
      }
    }
  });

  it('keeps missions at least one Grace and does not reward repeated free vigils with extra effects', () => {
    const s = game('campaign'); advance(s, E.dayForYear('campaign', 50));
    CP.recruitCompanion(s, 'luke', true);
    CP.recruitCompanion(s, 'hanna', true);
    expect(CP.companionDiscountCost(s, 'shield', CP.partyLocation(s), 2)).toBe(1);
    expect(E.missionCost(s, 'vigil', CP.partyLocation(s))).toBe(0);
    const h = CP.missionCompanions(s, 'vigil', CP.partyLocation(s));
    const home = CP.partyLocation(s); const f = s.regions[home].f;
    CP.afterCompanionMission(s, 'vigil', home, h);
    expect(s.regions[home].f).toBe(f);
  });

  it('preserves old saves and persists companions in current saves', () => {
    const old = game();
    expect(old.companions).toBeUndefined();
    const a = clone(old), b = clone(old);
    for (let i = 0; i < 40; i++) { E.tick(a); E.tick(b); }
    expect(a).toEqual(b);
    CP.recruitCompanion(a, 'hanna', false);
    const loaded = clone(a);
    expect(loaded.companions).toEqual(a.companions);
    expect(CP.activeCompanions(loaded).map((c) => c.id)).toEqual(['hanna']);
    const boosted = clone(a); delete boosted.companions;
    E.tick(a); E.tick(boosted);
    expect(a.regions[CP.partyLocation(a)].f).toBeGreaterThan(boosted.regions[CP.partyLocation(a)].f);
  });

  it('stops companion actions when the journey ends', () => {
    const s = game(); CP.recruitCompanion(s, 'hanna', true); s.status = 'won';
    expect(CP.recruitCompanion(s, 'samuel', true)).toBe(false);
    expect(CP.restCompanion(s, 'hanna')).toBe(false);
    expect(E.travelWithCompanions(s, 'easternEurope', true)).toBe(false);
  });

  it('opens the companions deep link and records companion analytics', () => {
    expect(parseDeepLink('spreadthegospel://companions')).toEqual({ route: 'companions' });
    expect(parseDeepLink('spreadthegospel://companions/extra')).toEqual({ route: 'home' });
    const g = track(defaultGrowth(), 'companion_invite', 1, { route: 'hanna' });
    expect(parseGrowth(JSON.stringify(g))!.events.some((e) => e.name === 'companion_invite')).toBe(true);
  });

  it('builds an App Store-eligible export for this version', () => {
    const yaml = fs.readFileSync('codemagic.yaml', 'utf8');
    const signing = fs.readFileSync('ci/codemagic_signing.py', 'utf8');
    expect(yaml).toContain("xcode: '26.6'");
    expect(yaml).toContain('xcodebuild -exportArchive');
    expect(yaml).toContain('a.version !== "1.2.0" || a.ios.buildNumber !== "17"');
    expect(signing).toContain('opts["testFlightInternalTestingOnly"] = False');
    expect(signing).toContain('assert opts.get("method") == "app-store"');
    expect(signing).toContain('VERSION = "1.2.0"');
    expect(signing).toContain('BUILD = "17"');
  });
});
