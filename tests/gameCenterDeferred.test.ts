import { beforeEach, afterAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'fs';

const mock = vi.hoisted(() => ({
  signedIn: false,
  accept: true,
  reportOk: true,
  native: {
    authenticate: vi.fn(),
    isAuthenticated: vi.fn(),
    setAccessPointVisible: vi.fn(),
    reportAchievement: vi.fn(),
    submitScore: vi.fn(),
    showDashboard: vi.fn(),
  },
}));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));


import * as E from '../src/engine/game';
import { REGIONS } from '../src/content/data';

type GC = typeof import('../src/ui/gameCenter');
let gc: GC;
let store: { data: Map<string, string>; getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<void> };

// Supply the native bridge to the lazily required Game Center module.
import { createRequire } from 'module';
const nodeModule = createRequire(import.meta.url)('module') as {
  _load: (request: string, ...args: unknown[]) => unknown;
};
const originalLoad = nodeModule._load;
nodeModule._load = function (request: string, ...args: unknown[]) {
  if (request === '../../modules/game-center') return { GameCenterNativeModule: mock.native };
  return originalLoad.call(this, request, ...args);
};
afterAll(() => { nodeModule._load = originalLoad; });

const game = () => E.newGame({ origin: 'jerusalem', difficulty: 'pilgrim', seed: 11 });
const settle = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
async function restart() {
  vi.resetModules();
  gc = await import('../src/ui/gameCenter');
  mock.signedIn = false;
  await gc.configureGameCenterStore(store);
}

beforeEach(async () => {
  const data = new Map<string, string>();
  store = { data, getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => { data.set(k, v); } };
  mock.accept = true;
  mock.reportOk = true;
  mock.native.authenticate.mockReset().mockImplementation(async () => { mock.signedIn = mock.accept; return mock.accept; });
  mock.native.isAuthenticated.mockReset().mockImplementation(() => mock.signedIn);
  mock.native.reportAchievement.mockReset().mockImplementation(async () => mock.reportOk);
  mock.native.submitScore.mockReset().mockImplementation(async () => mock.reportOk);
  mock.native.showDashboard.mockReset().mockImplementation(async () => true);
  await restart();
});

describe('deferred Game Center sign-in and queue', () => {
  it('does not sign in at launch', () => {
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).not.toMatch(/\bauthenticateGameCenter\s*\(/);
    expect(gc.shouldAuthenticateGameCenter('launch', false)).toBe(false);
  });

  it('queues partial progress and reports the best progress after the first achievement', async () => {
    const s = game();
    await gc.syncGameCenter(s);
    expect(await gc.authenticateGameCenterForAchievement()).toBe(false);
    expect(mock.native.authenticate).not.toHaveBeenCalled();

    // Earlier run with partial progress, then a different run that earns the first achievement.
    s.regions[REGIONS[1].id].lit = true;
    await gc.syncGameCenter(s);
    const next = game();
    next.owned.push('roads');
    await gc.syncGameCenter(next);
    expect(mock.native.authenticate).not.toHaveBeenCalled();
    expect(mock.native.reportAchievement).not.toHaveBeenCalled();

    expect(await gc.authenticateGameCenterForAchievement()).toBe(true);
    expect(mock.native.authenticate).toHaveBeenCalledTimes(1);
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_first_mission', 100);
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_gathered_community', 20);
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_faithful_works', 10);

    await gc.syncGameCenter(next);
    expect(mock.native.reportAchievement.mock.calls.filter((c) => c[0] === 'stg_first_mission')).toHaveLength(1);
  });

  it('keeps queued achievements and the best score across a restart', async () => {
    const s = game();
    s.status = 'won'; s.day = 1200;
    await gc.syncGameCenter(s);
    s.day = 900;
    await gc.syncGameCenter(s);
    s.day = 1500;
    await gc.syncGameCenter(s);
    expect(mock.native.submitScore).not.toHaveBeenCalled();

    await restart();
    expect(mock.native.authenticate).not.toHaveBeenCalled();
    expect(gc.hasEarnedGameCenterAchievement()).toBe(true);
    expect(await gc.openGameCenterDashboard('achievements')).toBe(true);
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_full_campaign', 100);
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_swift_witness', 100);
    expect(mock.native.submitScore).toHaveBeenCalledTimes(1);
    expect(mock.native.submitScore).toHaveBeenCalledWith(gc.GAME_CENTER_LEADERBOARD_ID, 900);
    expect(mock.native.showDashboard).toHaveBeenCalledWith('achievements');
    expect(mock.native.reportAchievement.mock.invocationCallOrder[0]).toBeLessThan(mock.native.showDashboard.mock.invocationCallOrder[0]);
  });

  it('merges progress recorded while the saved queue is still loading', async () => {
    const s = game();
    s.owned.push('roads');
    await gc.syncGameCenter(s);
    vi.resetModules();
    gc = await import('../src/ui/gameCenter');
    const loading = gc.configureGameCenterStore(store);
    const t = game();
    t.regions[REGIONS.find((r) => r.newWorld)!.id].reached = true;
    const saving = gc.syncGameCenter(t);
    await Promise.all([loading, saving]);
    await restart();
    expect(await gc.authenticateGameCenterExplicit()).toBe(true);
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_first_mission', 100);
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_across_the_sea', 100);
  });

  it('keeps progress when the player declines and reports it when Game Center is opened later', async () => {
    mock.accept = false;
    const s = game(); s.owned.push('roads');
    await gc.syncGameCenter(s);
    expect(await gc.authenticateGameCenterForAchievement()).toBe(false);
    expect(mock.native.reportAchievement).not.toHaveBeenCalled();

    await restart();
    expect(await gc.authenticateGameCenterForAchievement()).toBe(false);
    expect(mock.native.authenticate).toHaveBeenCalledTimes(1);

    mock.accept = true;
    expect(await gc.openGameCenterDashboard('default')).toBe(true);
    expect(mock.native.authenticate).toHaveBeenCalledTimes(2);
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_first_mission', 100);
  });

  it('reconnects a previously signed-in player only when a gameplay achievement triggers it', async () => {
    const s = game(); s.owned.push('roads');
    await gc.syncGameCenter(s);
    expect(await gc.authenticateGameCenterForAchievement()).toBe(true);
    await restart();
    expect(mock.native.authenticate).toHaveBeenCalledTimes(1);
    const next = game(); next.status = 'won'; next.day = 2500;
    await gc.syncGameCenter(next);
    expect(await Promise.all([gc.authenticateGameCenterForAchievement(), gc.authenticateGameCenterForAchievement()])).toEqual([true, false]);
    expect(mock.native.authenticate).toHaveBeenCalledTimes(2);
    expect(mock.native.submitScore).toHaveBeenCalledWith(gc.GAME_CENTER_LEADERBOARD_ID, 2500);
    await gc.syncGameCenter(next);
    expect(mock.native.authenticate).toHaveBeenCalledTimes(2);
  });

  it('retries reports that Game Center did not accept', async () => {
    mock.reportOk = false;
    const s = game(); s.status = 'won'; s.day = 1000;
    await gc.syncGameCenter(s);
    await gc.authenticateGameCenterExplicit();
    await settle();
    mock.reportOk = true;
    mock.native.reportAchievement.mockClear();
    mock.native.submitScore.mockClear();
    await gc.reportPendingGameCenter();
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_full_campaign', 100);
    expect(mock.native.submitScore).toHaveBeenCalledWith(gc.GAME_CENTER_LEADERBOARD_ID, 1000);
  });

  it('recovers wins recorded by earlier versions and ignores a corrupt queue', async () => {
    store.data.set(gc.GAME_CENTER_PENDING_KEY, '{bad');
    await restart();
    await gc.queuePreviousGameCenterWins(2, 1700);
    await gc.openGameCenterDashboard('default');
    expect(mock.native.reportAchievement).toHaveBeenCalledWith('stg_full_campaign', 100);
    expect(mock.native.submitScore).toHaveBeenCalledWith(gc.GAME_CENTER_LEADERBOARD_ID, 1700);
  });
});
