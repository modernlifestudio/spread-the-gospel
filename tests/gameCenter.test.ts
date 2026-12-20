import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
import * as E from '../src/engine/game';
import { REGIONS } from '../src/content/data';
import {
  GAME_CENTER_ACHIEVEMENTS,
  GAME_CENTER_LEADERBOARD_ID,
  SWIFT_WITNESS_MAX_DAYS,
  evaluateGameCenterAchievements,
  authenticateGameCenter,
  openGameCenterDashboard,
  syncGameCenter,
} from '../src/ui/gameCenter';

describe('Spread the Gospel Game Center integration', () => {
  it('enables entitlement and local module and defines 7 achievements <= 1000 pts', () => {
    const j = JSON.parse(readFileSync('app.json', 'utf8'));
    expect(j.expo.ios.entitlements['com.apple.developer.game-center']).toBe(true);
    expect(readFileSync('modules/game-center/expo-module.config.json', 'utf8')).toContain('GameCenterModule');
    expect(GAME_CENTER_ACHIEVEMENTS.length).toBe(7);
    const total = GAME_CENTER_ACHIEVEMENTS.reduce((s, a) => s + a.points, 0);
    expect(total).toBe(550);
    expect(total).toBeLessThanOrEqual(1000);
    for (const a of GAME_CENTER_ACHIEVEMENTS) {
      expect(a.points).toBeGreaterThan(0);
      expect(a.points).toBeLessThanOrEqual(100);
    }
    expect(GAME_CENTER_LEADERBOARD_ID).toBe('stg_fewest_turns');
  });

  it('triggers real achievements from GameState', () => {
    const s = E.newGame({ origin: 'levant', difficulty: 'pilgrim', seed: 11 });
    s.owned.push('roads');
    const nw = REGIONS.find((r) => r.newWorld)!;
    s.regions[nw.id].reached = true;
    for (const r of REGIONS) {
      s.regions[r.id].reached = true;
      s.regions[r.id].lit = true;
    }
    s.owned.push('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i');
    s.status = 'won';
    s.day = SWIFT_WITNESS_MAX_DAYS - 100;

    const map = new Map(evaluateGameCenterAchievements(s).map((x) => [x.id, x.percent]));
    expect(map.get('stg_first_mission')).toBe(100);
    expect(map.get('stg_across_the_sea')).toBe(100);
    expect(map.get('stg_gathered_community')).toBe(100);
    expect(map.get('stg_swift_witness')).toBe(100);
    expect(map.get('stg_faithful_works')).toBe(100);
    expect(map.get('stg_the_whole_map')).toBe(100);
    expect(map.get('stg_full_campaign')).toBe(100);
  });

  it('degrades to safe no-ops on non-iOS platforms', async () => {
    expect(await authenticateGameCenter()).toBe(false);
    expect(await openGameCenterDashboard('default')).toBe(false);
    const s = E.newGame({ origin: 'levant', difficulty: 'pilgrim', seed: 11 });
    await expect(syncGameCenter(s)).resolves.toBeUndefined();
  });
});
