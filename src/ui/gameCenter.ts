import { Platform } from 'react-native';
import { REGIONS } from '../content/data';
import { litCount, reachedCount, type GameState } from '../engine/game';
import type { GameCenterDashboardState, GameCenterNative } from '../../modules/game-center';

export const GAME_CENTER_LEADERBOARD_ID = 'stg_fewest_turns';
export const GAME_CENTER_CHALLENGE_ID = 'stg_swift_campaign_challenge';
export const SWIFT_WITNESS_MAX_DAYS = 1800;

export interface GameCenterAchievementDef {
  id: string;
  title: string;
  points: number;
  progress: (s: GameState) => number;
}

/** Seven Game Center achievements mapped to real Spread the Gospel triggers (550 points total, max 100 each). */
export const GAME_CENTER_ACHIEVEMENTS: GameCenterAchievementDef[] = [
  {
    id: 'stg_first_mission',
    title: 'First Mission',
    points: 50,
    progress: (s) => (s.owned.length >= 1 || Object.values(s.works ?? {}).some((v) => v >= 1) ? 100 : 0),
  },
  {
    id: 'stg_across_the_sea',
    title: 'Across the Sea',
    points: 75,
    progress: (s) => (REGIONS.some((r) => r.newWorld && s.regions[r.id]?.reached) ? 100 : 0),
  },
  {
    id: 'stg_gathered_community',
    title: 'Gathered Community',
    points: 75,
    progress: (s) => Math.min(100, Math.round((litCount(s) / 5) * 100)),
  },
  {
    id: 'stg_swift_witness',
    title: 'Swift Witness',
    points: 100,
    progress: (s) => (s.status === 'won' && s.day <= SWIFT_WITNESS_MAX_DAYS ? 100 : 0),
  },
  {
    id: 'stg_faithful_works',
    title: 'Faithful Works',
    points: 75,
    progress: (s) => Math.min(100, Math.round((s.owned.length / 10) * 100)),
  },
  {
    id: 'stg_the_whole_map',
    title: 'The Whole Map',
    points: 75,
    progress: (s) => Math.min(100, Math.round((reachedCount(s) / REGIONS.length) * 100)),
  },
  {
    id: 'stg_full_campaign',
    title: 'Full Campaign',
    points: 100,
    progress: (s) => (s.status === 'won' ? 100 : 0),
  },
];

let cachedNative: GameCenterNative | null | undefined;
function getNative(): GameCenterNative | null {
  if (Platform.OS !== 'ios') return null;
  if (cachedNative !== undefined) return cachedNative;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../../modules/game-center') as { GameCenterNativeModule?: GameCenterNative | null };
    cachedNative = mod.GameCenterNativeModule ?? null;
  } catch {
    cachedNative = null;
  }
  return cachedNative;
}

const reportedProgress = new Map<string, number>();
let bestSubmittedDays = Number.POSITIVE_INFINITY;

export function evaluateGameCenterAchievements(s: GameState): { id: string; percent: number }[] {
  return GAME_CENTER_ACHIEVEMENTS
    .map((a) => ({ id: a.id, percent: Math.max(0, Math.min(100, a.progress(s))) }))
    .filter((x) => x.percent > 0);
}

export async function authenticateGameCenter(): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    return await n.authenticate();
  } catch {
    return false;
  }
}

export function setGameCenterAccessPoint(visible: boolean): void {
  const n = getNative();
  if (!n) return;
  try {
    n.setAccessPointVisible(visible);
  } catch {
    /* ignore */
  }
}

export async function openGameCenterDashboard(state: GameCenterDashboardState = 'default'): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    if (!n.isAuthenticated()) {
      const ok = await n.authenticate();
      if (!ok) return false;
    }
    return await n.showDashboard(state);
  } catch {
    return false;
  }
}

export async function syncGameCenter(s: GameState): Promise<void> {
  const n = getNative();
  if (!n || !n.isAuthenticated()) return;
  const items = evaluateGameCenterAchievements(s);
  for (const item of items) {
    const prev = reportedProgress.get(item.id) ?? 0;
    if (item.percent > prev) {
      reportedProgress.set(item.id, item.percent);
      n.reportAchievement(item.id, item.percent).catch(() => undefined);
    }
  }
  if (s.status === 'won' && s.day > 0) {
    const days = Math.round(s.day);
    if (days < bestSubmittedDays) {
      bestSubmittedDays = days;
      n.submitScore(GAME_CENTER_LEADERBOARD_ID, days).catch(() => undefined);
    }
  }
}
