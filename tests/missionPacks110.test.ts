import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
import * as E from '../src/engine/game';
import { EVENTS } from '../src/content/events';
import { PACK_SCENARIOS, SCENARIO_BY_ID, type ScenarioId } from '../src/content/data';
import { ALL_PRODUCT_IDS, FREE_ENTITLEMENTS, FULL_UNLOCK_PRODUCT_ID, PACK_IDS, PACK_PRODUCT_IDS, applyRestoredPurchases, canStart, grantFullUnlock, grantPack, packForProduct, packForScenario, parseEntitlements, scenarioOpen } from '../src/engine/entitlements';
import { unlockedScenarios, DEFAULT_META } from '../src/ui/storage';
import * as RT from '../src/engine/retention';
import { parseDeepLink } from '../src/ui/growth';
import { GAME_CENTER_RETENTION_ACHIEVEMENTS, GAME_CENTER_STREAK_LEADERBOARD_ID } from '../src/ui/gameCenter';

const PACKS = ['apostles', 'americas', 'asia'] as const;

describe('Mission packs 1.1.0: content', () => {
  it('adds three pack scenarios, each with its own historic start', () => {
    expect(PACK_SCENARIOS).toEqual(PACKS);
    expect(SCENARIO_BY_ID.apostles.startYear).toBe(46); expect(SCENARIO_BY_ID.apostles.ancientOnly).toBe(true);
    expect(SCENARIO_BY_ID.americas.startYear).toBe(1524);
    expect(SCENARIO_BY_ID.asia.startYear).toBe(1542);
    for (const id of PACKS) { expect(SCENARIO_BY_ID[id].calendar).toBe(true); const s = E.newGame({ origin: 'jerusalem', scenario: id, seed: 5 }); expect(s.scenario).toBe(id); expect(s.status).toBe('playing'); }
  });
  it('gives every pack its own events, with ids that do not clash', () => {
    const ids = EVENTS.map((e) => e.id); expect(new Set(ids).size).toBe(ids.length);
    for (const id of PACKS) { const own = EVENTS.filter((e) => e.scenario === id); expect(own.length).toBeGreaterThanOrEqual(8); for (const e of own) expect(e.year ?? 0).toBeGreaterThanOrEqual(SCENARIO_BY_ID[id].startYear); }
  });
  it('never shows a pack event in another scenario, and pack runs do meet their own events', () => {
    const packIds = new Set(EVENTS.filter((e) => e.scenario).map((e) => e.id));
    const seenIn = (scenario: ScenarioId) => { const seen = new Set(); for (let seed = 1; seed <= 6; seed++) { const s = E.newGame({ origin: 'jerusalem', scenario, seed }); for (let d = 0; d < 4000 && s.status === 'playing'; d++) { E.tick(s); if (s.pending) { seen.add(s.pending.id); E.resolveEvent(s, E.canAfford(s, 'a') ? 'a' : 'b'); } } } return seen; };
    for (const other of ['campaign', 'modern', 'renewal'] as ScenarioId[]) for (const id of seenIn(other) as Set<string>) expect(packIds.has(id)).toBe(false);
    for (const pack of PACKS) { const seen = [...seenIn(pack)] as string[]; expect(seen.some((id) => EVENTS.find((e) => e.id === id)?.scenario === pack)).toBe(true); for (const id of seen) { const sc = EVENTS.find((e) => e.id === id)?.scenario; if (sc) expect(sc).toBe(pack); } }
  });
  it('keeps pack wording free of AI mentions', () => {
    const text = JSON.stringify(EVENTS.filter((e) => e.scenario)) + JSON.stringify(PACKS.map((p) => SCENARIO_BY_ID[p]));
    expect(/\bAI\b|artificial intelligence|chatbot/i.test(text)).toBe(false);
  });
});

describe('Mission packs 1.1.0: gating', () => {
  it('uses distinct non-consumable product ids', () => {
    expect(PACK_PRODUCT_IDS).toEqual({ apostles: 'com.modernlifestudio.spreadthegospel.pack.apostles', americas: 'com.modernlifestudio.spreadthegospel.pack.americas', asia: 'com.modernlifestudio.spreadthegospel.pack.asia' });
    expect(new Set(ALL_PRODUCT_IDS).size).toBe(4); expect(ALL_PRODUCT_IDS).toContain(FULL_UNLOCK_PRODUCT_ID);
    expect(packForProduct(PACK_PRODUCT_IDS.asia)).toBe('asia'); expect(packForProduct(FULL_UNLOCK_PRODUCT_ID)).toBeNull(); expect(packForProduct(undefined)).toBeNull();
    expect(packForScenario('americas')).toBe('americas'); expect(packForScenario('renewal')).toBeNull();
  });
  it('locks each pack until that pack is owned; the Full Mission Unlock does not open packs', () => {
    for (const p of PACK_IDS) {
      expect(scenarioOpen(p, false)).toBe(false); expect(scenarioOpen(p, true)).toBe(false);
      expect(scenarioOpen(p, false, [p])).toBe(true);
      for (const q of PACK_IDS) if (q !== p) expect(scenarioOpen(p, true, [q])).toBe(false);
      expect(canStart(p, 'missionary', true, [])).toBe(false); expect(canStart(p, 'missionary', false, [p])).toBe(true);
    }
    expect(scenarioOpen('renewal', false, [...PACK_IDS])).toBe(false);
    expect(unlockedScenarios(DEFAULT_META, false, [])).toEqual(['campaign', 'modern']);
    expect(unlockedScenarios(DEFAULT_META, true, ['asia'])).toEqual(['campaign', 'modern', 'renewal', 'asia']);
  });
  it('reads old saves without packs and ignores unknown pack ids', () => {
    expect(parseEntitlements(JSON.stringify({ v: 1, fullUnlock: true })).packs).toEqual([]);
    expect(parseEntitlements(JSON.stringify({ v: 1, fullUnlock: false, packs: ['asia', 'bogus', 3] })).packs).toEqual(['asia']);
    expect(parseEntitlements('not json').packs ?? []).toEqual([]);
  });
  it('keeps packs when the Full Mission Unlock is granted, and keeps the unlock when a pack is granted', () => {
    const withPack = grantPack({ ...FREE_ENTITLEMENTS }, 'apostles');
    const both = grantFullUnlock('purchase', 't1', 1, withPack); expect(both.fullUnlock).toBe(true); expect(both.packs).toEqual(['apostles']);
    const again = grantPack(both, 'asia'); expect(again.fullUnlock).toBe(true); expect(again.packs).toEqual(['apostles', 'asia']);
    expect(grantPack(again, 'asia').packs).toEqual(['apostles', 'asia']);
  });
});

describe('Mission packs 1.1.0: restore', () => {
  it('restores every owned pack and the Full Mission Unlock from StoreKit purchases', () => {
    const r = applyRestoredPurchases({ ...FREE_ENTITLEMENTS }, [PACK_PRODUCT_IDS.americas, FULL_UNLOCK_PRODUCT_ID, 'com.other.product', undefined]);
    expect(r.entitlements.fullUnlock).toBe(true); expect(r.entitlements.packs).toEqual(['americas']); expect(r.restoredPacks).toEqual(['americas']); expect(r.restoredFull).toBe(true);
  });
  it('never removes purchases already on the device and does not duplicate packs', () => {
    const prev = grantPack(grantFullUnlock('purchase', 'x', 1), 'asia');
    const r = applyRestoredPurchases(prev, [PACK_PRODUCT_IDS.asia]);
    expect(r.entitlements.fullUnlock).toBe(true); expect(r.entitlements.packs).toEqual(['asia']); expect(r.restoredPacks).toEqual([]);
    const none = applyRestoredPurchases(prev, []); expect(none.entitlements.fullUnlock).toBe(true); expect(none.entitlements.packs).toEqual(['asia']);
  });
  it('wires packs into the purchase listener, purchase and restore calls as non-consumables', () => {
    const iap = readFileSync('src/ui/iap.ts', 'utf8');
    expect(iap).toContain('export async function purchasePack');
    expect(iap).toContain('export async function fetchPackProducts');
    expect(iap).toContain('applyRestoredPurchases(current, ids)');
    expect(iap).toContain('const pack = packForProduct(purchase.productId);');
    expect(iap).not.toContain('isConsumable: true');
    const app = readFileSync('App.tsx', 'utf8');
    for (const id of ['pack-store', 'pack-restore', 'daily-goal', 'daily-reminder-yes', 'journey']) expect(app).toContain('testID="' + id + '"');
    expect(app).toContain('Free preview');
  });
  it('routes pack deep links to setup', () => {
    expect(parseDeepLink('spreadthegospel://setup/asia')).toEqual({ route: 'setup', scenario: 'asia' });
    expect(parseDeepLink('spreadthegospel://packs')).toEqual({ route: 'packs' });
  });
});

describe('Daily goal, streaks, titles and achievements 1.1.0', () => {
  it('gives the same goal all day and rotates goals across days', () => {
    const kinds = new Set(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'].map((d) => RT.goalForDay(d).kind));
    expect(kinds.size).toBe(4); expect(RT.goalForDay('2026-12-29')).toEqual(RT.goalForDay('2026-12-29'));
  });
  it('counts only progress of the right kind and completes at the target', () => {
    const day = '2026-12-29'; const goal = RT.goalForDay(day);
    let r = RT.refreshDay(RT.defaultRetention(), day);
    const other = (['sparks', 'regions', 'decisions', 'gifts']).find((k) => k !== goal.kind)! as RT.GoalKind;
    r = RT.addGoalProgress(r, other, 10, day).state; expect(r.progress).toBe(0);
    let completed = false;
    for (let i = 0; i < goal.target; i++) { const res = RT.addGoalProgress(r, goal.kind, 1, day); r = res.state; completed = res.completed; if (i < goal.target - 1) expect(completed).toBe(false); }
    expect(completed).toBe(true); expect(r.goalDone).toBe(true); expect(r.streak).toBe(1); expect(r.goalsDone).toBe(1);
    expect(RT.addGoalProgress(r, goal.kind, 1, day).completed).toBe(false); expect(r.goalsDone).toBe(1);
    expect(r.achievements).toContain('first_goal');
  });
  const complete = (r: any, day: string) => { const g = RT.goalForDay(day); let n = r; for (let i = 0; i < g.target; i++) n = RT.addGoalProgress(n, g.kind, 1, day).state; return n; };
  it('builds a streak on consecutive days and resets it after a missed day', () => {
    let r = RT.defaultRetention();
    r = complete(r, '2026-12-29'); r = complete(r, '2026-12-30'); r = complete(r, '2026-12-31'); r = complete(r, '2027-01-01');
    expect(r.streak).toBe(4); expect(r.bestStreak).toBe(4); expect(r.achievements).toContain('streak_3');
    const card = RT.dailyCard(r, '2027-01-02'); expect(card.streak).toBe(4); expect(card.done).toBe(false);
    expect(RT.dailyCard(r, '2027-01-03').streak).toBe(0);
    r = complete(r, '2027-01-04'); expect(r.streak).toBe(1); expect(r.bestStreak).toBe(4);
  });
  it('unlocks titles and pack achievements from wins', () => {
    let r = RT.defaultRetention(); expect(RT.currentTitle(r).id).toBe('seeker');
    r = RT.recordFinish(r, 'campaign', true, '2026-12-29'); expect(RT.currentTitle(r).id).toBe('herald'); expect(r.achievements).toContain('first_win');
    for (const p of PACKS) r = RT.recordFinish(r, p, true, '2026-12-29');
    expect(r.achievements).toEqual(expect.arrayContaining(['pack_apostles', 'pack_americas', 'pack_asia', 'all_packs']));
    r = RT.recordFinish(r, 'asia', false, '2026-12-29'); expect(r.wins).toBe(4);
    expect(RT.parseRetention(JSON.stringify(r))).toEqual(r); expect(RT.parseRetention('x')).toEqual(RT.defaultRetention());
  });
  it('asks about the daily reminder once, in context, unless notifications were refused', () => {
    const r = RT.defaultRetention();
    expect(RT.shouldAskDailyReminder(r, true, false)).toBe(true);
    expect(RT.shouldAskDailyReminder(r, false, false)).toBe(false);
    expect(RT.shouldAskDailyReminder(r, true, true)).toBe(false);
    expect(RT.shouldAskDailyReminder({ ...r, dailyAsked: true }, true, false)).toBe(false);
  });
  it('maps pack and streak progress to Game Center', () => {
    expect(GAME_CENTER_STREAK_LEADERBOARD_ID).toBe('stg_daily_streak');
    expect(GAME_CENTER_RETENTION_ACHIEVEMENTS.map((a) => a.id)).toEqual(['stg_apostles_journey', 'stg_americas_mission', 'stg_asia_mission', 'stg_daily_goal', 'stg_week_of_light']);
    let pts = 0; for (const a of GAME_CENTER_RETENTION_ACHIEVEMENTS) pts += a.points; expect(pts).toBe(250);
  });
});
