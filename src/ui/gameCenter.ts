import { Platform } from 'react-native';
import { REGIONS } from '../content/data';
import { litCount, reachedCount, type GameState } from '../engine/game';
import type { GameCenterDashboardState, GameCenterNative } from '../../modules/game-center';
import type { RetentionState } from '../engine/retention';

export const GAME_CENTER_LEADERBOARD_ID = 'stg_fewest_turns';
export const GAME_CENTER_CHALLENGE_ID = 'stg_swift_campaign_challenge';
export const SWIFT_WITNESS_MAX_DAYS = 1800;
/** 1.1.0: best daily-goal streak (days), highest is best. */
export const GAME_CENTER_STREAK_LEADERBOARD_ID = 'stg_daily_streak';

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

/** 1.1.0 Game Center achievements for mission packs and daily goals (250 points). Earned from saved retention progress. */
export const GAME_CENTER_RETENTION_ACHIEVEMENTS: { id: string; title: string; points: number; done: (r: RetentionState) => boolean }[] = [
  { id: 'stg_apostles_journey', title: 'Roads of the Apostles', points: 50, done: (r) => r.packWins.includes('apostles') },
  { id: 'stg_americas_mission', title: 'Across the Ocean', points: 50, done: (r) => r.packWins.includes('americas') },
  { id: 'stg_asia_mission', title: 'Eastward Ho', points: 50, done: (r) => r.packWins.includes('asia') },
  { id: 'stg_daily_goal', title: 'Daily Devotion', points: 25, done: (r) => r.goalsDone >= 1 },
  { id: 'stg_week_of_light', title: 'Seven Days of Light', points: 75, done: (r) => r.bestStreak >= 7 },
];

/** Records retention achievements and the best streak; reported with the next flush (never asks for sign-in by itself). */
export async function syncGameCenterRetention(r: RetentionState): Promise<void> {
  for (const a of GAME_CENTER_RETENTION_ACHIEVEMENTS) if (a.done(r) && 100 > (pendingProgress.get(a.id) ?? 0)) pendingProgress.set(a.id, 100);
  if (r.bestStreak > pendingBestStreak) pendingBestStreak = r.bestStreak;
  await ensureLoaded();
  await persistPending();
  await flushGameCenter();
}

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
let pendingBestStreak = 0;
let bestSubmittedStreak = 0;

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
    await ensureLoaded();
    const ok = await authenticate(n);
    if (!ok) return false;
    await flushGameCenter();
    return await n.showDashboard(state);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- deferred sign-in
// Game Center sign-in is never requested at launch. It is asked on the first achievement earned
// during play, or whenever the player opens Game Center (dashboard, achievements or leaderboards).

export type GameCenterTrigger = 'launch' | 'achievement' | 'dashboard';

export function shouldAuthenticateGameCenter(trigger: GameCenterTrigger, alreadyTriedForAchievement: boolean): boolean {
  if (trigger === 'launch') return false;
  if (trigger === 'achievement') return !alreadyTriedForAchievement;
  return true;
}

export const GAME_CENTER_TRIED_KEY = 'stg-gc-achievement-auth-tried-v1';
export const GAME_CENTER_PENDING_KEY = 'stg-gc-pending-progress-v1';

interface GameCenterStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

let pendingStore: GameCenterStore | null = null;
const pendingProgress = new Map<string, number>();
let pendingBestDays = Number.POSITIVE_INFINITY;
let loading: Promise<void> | null = null;
let writes: Promise<void> = Promise.resolve();
let savedSnapshot = '';

/** Lets progress earned before sign-in survive an app restart. */
export async function configureGameCenterStore(store: GameCenterStore): Promise<void> {
  if (loading) return loading;
  pendingStore = store;
  loading = (async () => {
    try {
      const raw = await store.getItem(GAME_CENTER_PENDING_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { progress?: Record<string, number>; score?: number; streak?: number };
      if (typeof saved.streak === 'number' && Number.isFinite(saved.streak) && saved.streak > pendingBestStreak) pendingBestStreak = saved.streak;
      for (const [id, v] of Object.entries(saved.progress ?? {})) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0 && v > (pendingProgress.get(id) ?? 0)) pendingProgress.set(id, Math.min(100, v));
      }
      if (typeof saved.score === 'number' && Number.isFinite(saved.score) && saved.score > 0 && saved.score < pendingBestDays) pendingBestDays = saved.score;
      savedSnapshot = raw;
    } catch { /* ignore */ }
  })();
  await loading;
  await persistPending();
}

async function ensureLoaded(): Promise<void> { if (loading) await loading; }

async function persistPending(): Promise<void> {
  if (!pendingStore) return;
  const store = pendingStore;
  const snapshot = JSON.stringify({ progress: Object.fromEntries(pendingProgress), score: Number.isFinite(pendingBestDays) ? pendingBestDays : 0, streak: pendingBestStreak });
  if (snapshot !== savedSnapshot && (snapshot !== JSON.stringify({ progress: {}, score: 0 }) || savedSnapshot !== '')) {
    savedSnapshot = snapshot;
    writes = writes.then(() => store.setItem(GAME_CENTER_PENDING_KEY, snapshot)).catch(() => { savedSnapshot = ''; });
  }
  await writes;
}

export function isGameCenterSignedIn(): boolean {
  const n = getNative();
  if (!n) return false;
  try {
    return n.isAuthenticated();
  } catch {
    return false;
  }
}

/** True once any Game Center achievement has reached 100%. */
export function hasEarnedGameCenterAchievement(): boolean {
  for (const v of pendingProgress.values()) if (v >= 100) return true;
  return false;
}

let authInFlight: Promise<boolean> | null = null;
let achievementAuthTried = false;

async function rememberAuth(ok: boolean): Promise<void> {
  if (!pendingStore) return;
  try { await pendingStore.setItem(GAME_CENTER_TRIED_KEY, ok ? 'signed-in' : '1'); } catch { /* ignore */ }
}

function authenticate(n: GameCenterNative): Promise<boolean> {
  if (n.isAuthenticated()) return Promise.resolve(true);
  if (authInFlight) return authInFlight;
  authInFlight = (async () => {
    let ok = false;
    try { ok = await n.authenticate(); } catch { ok = false; }
    await rememberAuth(ok);
    if (ok) await flushGameCenter();
    return ok;
  })().finally(() => { authInFlight = null; });
  return authInFlight;
}

/** Called during play when an achievement has been earned. Players who declined are not asked again automatically;
 * players who previously signed in are reconnected once per app run, during play, never at launch. */
export async function authenticateGameCenterForAchievement(): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    await ensureLoaded();
    if (n.isAuthenticated()) { await flushGameCenter(); return true; }
    if (!hasEarnedGameCenterAchievement() || achievementAuthTried) return false;
    achievementAuthTried = true;
    let previous: string | null = null;
    try { previous = pendingStore ? await pendingStore.getItem(GAME_CENTER_TRIED_KEY) : null; } catch { /* ignore */ }
    if (!shouldAuthenticateGameCenter('achievement', previous === '1')) return false;
    return await authenticate(n);
  } catch {
    return false;
  }
}

/** The player opened Achievements or Game Center: sign in if needed, then report. */
export async function authenticateGameCenterExplicit(): Promise<boolean> {
  const n = getNative();
  if (!n) return false;
  try {
    await ensureLoaded();
    const ok = await authenticate(n);
    if (ok) await flushGameCenter();
    return ok;
  } catch {
    return false;
  }
}

/** Reports everything earned so far, including progress made before sign-in. Never asks for sign-in. */
export async function reportPendingGameCenter(): Promise<void> {
  try { await ensureLoaded(); await flushGameCenter(); } catch { /* ignore */ }
}

/** Recover a completed campaign from lifetime records saved by earlier versions. */
export async function queuePreviousGameCenterWins(wins: number, bestDays: number | null): Promise<void> {
  await ensureLoaded();
  if (wins > 0) {
    pendingProgress.set('stg_full_campaign', 100);
    if (typeof bestDays === 'number' && bestDays > 0) {
      const days = Math.round(bestDays);
      if (days > 0 && days < pendingBestDays) pendingBestDays = days;
      if (bestDays <= SWIFT_WITNESS_MAX_DAYS) pendingProgress.set('stg_swift_witness', 100);
    }
    await persistPending();
  }
}

export async function syncGameCenter(s: GameState): Promise<void> {
  // Capture progress immediately, even before Game Center sign-in or before the saved queue has loaded.
  for (const item of evaluateGameCenterAchievements(s)) {
    if (item.percent > (pendingProgress.get(item.id) ?? 0)) pendingProgress.set(item.id, item.percent);
  }
  if (s.status === 'won' && s.day > 0) {
    const days = Math.round(s.day);
    if (days > 0 && days < pendingBestDays) pendingBestDays = days;
  }
  await ensureLoaded();
  await persistPending();
  await flushGameCenter();
}

async function flushGameCenter(): Promise<void> {
  const n = getNative();
  if (!n || !n.isAuthenticated()) return;
  for (const [id, percent] of pendingProgress) {
    const prev = reportedProgress.get(id) ?? 0;
    if (percent > prev) {
      reportedProgress.set(id, percent);
      const failed = () => { if (reportedProgress.get(id) === percent) { if (prev > 0) reportedProgress.set(id, prev); else reportedProgress.delete(id); } };
      try {
        n.reportAchievement(id, percent).then((ok) => { if (ok === false) failed(); }, failed);
      } catch { failed(); }
    }
  }
  await flushScore(n);
  if (pendingBestStreak > bestSubmittedStreak) {
    const previous = bestSubmittedStreak;
    const streak = pendingBestStreak;
    bestSubmittedStreak = streak;
    const failed = () => { if (bestSubmittedStreak === streak) bestSubmittedStreak = previous; };
    try {
      n.submitScore(GAME_CENTER_STREAK_LEADERBOARD_ID, streak).then((ok) => { if (ok === false) failed(); }, failed);
    } catch { failed(); }
  }
}

async function flushScore(n: GameCenterNative): Promise<void> {
  if (pendingBestDays < bestSubmittedDays) {
    const previous = bestSubmittedDays;
    const days = pendingBestDays;
    bestSubmittedDays = days;
    const failed = () => { if (bestSubmittedDays === days) bestSubmittedDays = previous; };
    try {
      n.submitScore(GAME_CENTER_LEADERBOARD_ID, days).then((ok) => { if (ok === false) failed(); }, failed);
    } catch { failed(); }
  }
}
