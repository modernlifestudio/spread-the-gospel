/** Spread the Gospel 1.1.0 retention: daily goal, day streak, titles and achievements. Pure logic, stored on the device only. */
import { PACK_SCENARIOS, type ScenarioId } from '../content/data';

export const RETENTION_KEY = 'spreadthegospel.retention.v1';

/** Local calendar day, YYYY-MM-DD. */
export function dayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function dayNumber(key: string): number { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
export function daysBetween(a: string, b: string): number { return dayNumber(b) - dayNumber(a); }

export type GoalKind = 'sparks' | 'regions' | 'decisions' | 'gifts';
export interface DailyGoal { kind: GoalKind; target: number; title: string; line: string }
const GOALS: DailyGoal[] = [
  { kind: 'sparks', target: 5, title: 'Gather 5 Sparks', line: 'Tap the glowing Sparks on the map to gather Grace.' },
  { kind: 'regions', target: 1, title: 'Reach a new region', line: 'Carry the Gospel somewhere it has not yet been heard.' },
  { kind: 'decisions', target: 2, title: 'Answer 2 events', line: 'Choose wisely when the mission faces a decision.' },
  { kind: 'gifts', target: 1, title: 'Receive a gift or work', line: 'Buy one gift or faithful work to strengthen the mission.' },
];
/** The same goal for everyone on a given day; rotates through the four goals. */
export function goalForDay(key: string): DailyGoal { const n = dayNumber(key); return GOALS[((n % GOALS.length) + GOALS.length) % GOALS.length]; }

export interface RetentionState {
  v: 1;
  /** Day the current goal belongs to, and progress towards it. */ goalDay: string; progress: number; goalDone: boolean;
  /** Consecutive days on which the daily goal was completed. */ streak: number; bestStreak: number; lastDoneDay: string | null; goalsDone: number;
  daysPlayed: string[];
  wins: number; packWins: ScenarioId[]; packsStarted: ScenarioId[];
  achievements: string[];
  /** Daily reminder chosen by the player (asked in context after the first completed goal). */ dailyReminder: boolean; dailyAsked: boolean;
}
export function defaultRetention(): RetentionState {
  return { v: 1, goalDay: '', progress: 0, goalDone: false, streak: 0, bestStreak: 0, lastDoneDay: null, goalsDone: 0, daysPlayed: [], wins: 0, packWins: [], packsStarted: [], achievements: [], dailyReminder: false, dailyAsked: false };
}
export function parseRetention(json: string | null | undefined): RetentionState {
  if (!json) return defaultRetention();
  try { const r = JSON.parse(json); return r && r.v === 1 ? { ...defaultRetention(), ...r } : defaultRetention(); } catch { return defaultRetention(); }
}

/** Rolls the goal over to today. A streak survives if the last completed goal was yesterday or today. */
export function refreshDay(r: RetentionState, today: string): RetentionState {
  let n = r;
  if (r.goalDay !== today) n = { ...n, goalDay: today, progress: 0, goalDone: false };
  if (n.lastDoneDay && daysBetween(n.lastDoneDay, today) > 1 && n.streak !== 0) n = { ...n, streak: 0 };
  if (!n.daysPlayed.includes(today)) n = { ...n, daysPlayed: [...n.daysPlayed, today].slice(-60) };
  return n;
}

export interface GoalResult { state: RetentionState; completed: boolean }
/** Adds progress to today's goal. completed is true only on the update that finishes it. */
export function addGoalProgress(r: RetentionState, kind: GoalKind, amount: number, today: string): GoalResult {
  let n = refreshDay(r, today);
  const goal = goalForDay(today);
  if (n.goalDone || kind !== goal.kind || amount <= 0) return { state: n, completed: false };
  const progress = Math.min(goal.target, n.progress + amount);
  n = { ...n, progress };
  if (progress < goal.target) return { state: n, completed: false };
  const streak = n.lastDoneDay && daysBetween(n.lastDoneDay, today) === 1 ? n.streak + 1 : 1;
  n = { ...n, goalDone: true, streak, bestStreak: Math.max(n.bestStreak, streak), lastDoneDay: today, goalsDone: n.goalsDone + 1 };
  return { state: evaluateAchievements(n), completed: true };
}

export function recordStart(r: RetentionState, scenario: ScenarioId, today: string): RetentionState {
  const n = refreshDay(r, today);
  const packsStarted = PACK_SCENARIOS.includes(scenario) && !n.packsStarted.includes(scenario) ? [...n.packsStarted, scenario] : n.packsStarted;
  return evaluateAchievements({ ...n, packsStarted });
}
export function recordFinish(r: RetentionState, scenario: ScenarioId, won: boolean, today: string): RetentionState {
  const n = refreshDay(r, today);
  if (!won) return n;
  const packWins = PACK_SCENARIOS.includes(scenario) && !n.packWins.includes(scenario) ? [...n.packWins, scenario] : n.packWins;
  return evaluateAchievements({ ...n, wins: n.wins + 1, packWins });
}

export interface AchievementDef { id: string; title: string; line: string; done: (r: RetentionState) => boolean }
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_goal', title: 'A Good Day\'s Work', line: 'Complete your first daily goal.', done: (r) => r.goalsDone >= 1 },
  { id: 'streak_3', title: 'Three Days Faithful', line: 'Complete the daily goal three days in a row.', done: (r) => r.bestStreak >= 3 },
  { id: 'streak_7', title: 'A Week of Light', line: 'Complete the daily goal seven days in a row.', done: (r) => r.bestStreak >= 7 },
  { id: 'goals_30', title: 'Thirty Goals', line: 'Complete 30 daily goals.', done: (r) => r.goalsDone >= 30 },
  { id: 'first_win', title: 'World Illuminated', line: 'Win a mission.', done: (r) => r.wins >= 1 },
  { id: 'pack_apostles', title: 'Fellow Traveller', line: "Win The Apostles' Journeys.", done: (r) => r.packWins.includes('apostles') },
  { id: 'pack_americas', title: 'Voice of the Americas', line: 'Win Missions to the Americas.', done: (r) => r.packWins.includes('americas') },
  { id: 'pack_asia', title: 'Friend of the East', line: 'Win Missions to Asia.', done: (r) => r.packWins.includes('asia') },
  { id: 'all_packs', title: 'Mission to All Nations', line: 'Win all three mission packs.', done: (r) => ['apostles', 'americas', 'asia'].every((p) => r.packWins.includes(p as ScenarioId)) },
];

export interface TitleDef { id: string; name: string; line: string; unlocked: (r: RetentionState) => boolean }
/** Titles unlock with progress. The highest unlocked title is shown on the home screen. */
export const TITLES: TitleDef[] = [
  { id: 'seeker', name: 'Seeker', line: 'Every mission starts here.', unlocked: () => true },
  { id: 'pilgrim', name: 'Faithful Pilgrim', line: 'Complete a daily goal.', unlocked: (r) => r.goalsDone >= 1 },
  { id: 'herald', name: 'Herald of the Gospel', line: 'Win a mission.', unlocked: (r) => r.wins >= 1 },
  { id: 'keeper', name: 'Keeper of the Flame', line: 'Complete the daily goal three days in a row.', unlocked: (r) => r.bestStreak >= 3 },
  { id: 'traveller', name: 'Companion of the Apostles', line: "Win The Apostles' Journeys.", unlocked: (r) => r.packWins.includes('apostles') },
  { id: 'missionary', name: 'Missionary of the Nations', line: 'Win three missions.', unlocked: (r) => r.wins >= 3 },
  { id: 'voyager', name: 'Voyager of the Oceans', line: 'Win Missions to the Americas and Missions to Asia.', unlocked: (r) => r.packWins.includes('americas') && r.packWins.includes('asia') },
  { id: 'light', name: 'Light of the Nations', line: 'Win five missions and keep a seven-day streak.', unlocked: (r) => r.wins >= 5 && r.bestStreak >= 7 },
];
export function unlockedTitles(r: RetentionState): TitleDef[] { return TITLES.filter((t) => t.unlocked(r)); }
export function currentTitle(r: RetentionState): TitleDef { const u = unlockedTitles(r); return u[u.length - 1]; }
export function nextTitle(r: RetentionState): TitleDef | null { return TITLES.find((t) => !t.unlocked(r)) ?? null; }

export function evaluateAchievements(r: RetentionState): RetentionState {
  const earned = ACHIEVEMENTS.filter((a) => a.done(r)).map((a) => a.id);
  const merged = Array.from(new Set([...r.achievements, ...earned]));
  return merged.length === r.achievements.length ? r : { ...r, achievements: merged };
}

/** Ask about a daily reminder in context: right after the first completed daily goal, once, and only if reminders are not already on. */
/** permissionDenied: the player has refused notifications, so do not ask again in the app. */
export function shouldAskDailyReminder(r: RetentionState, justCompleted: boolean, permissionDenied: boolean): boolean {
  return justCompleted && !r.dailyAsked && !r.dailyReminder && !permissionDenied;
}

export interface DailyCard { goal: DailyGoal; progress: number; done: boolean; streak: number; title: string; nextTitle: string | null; achievements: number; total: number }
export function dailyCard(r: RetentionState, today: string): DailyCard {
  const n = r.goalDay === today ? r : { ...r, progress: 0, goalDone: false };
  const goal = goalForDay(today);
  const streakAlive = n.lastDoneDay && daysBetween(n.lastDoneDay, today) <= 1 ? n.streak : 0;
  return { goal, progress: Math.min(goal.target, n.progress), done: n.goalDone, streak: streakAlive, title: currentTitle(n).name, nextTitle: nextTitle(n)?.name ?? null, achievements: n.achievements.length, total: ACHIEVEMENTS.length };
}
