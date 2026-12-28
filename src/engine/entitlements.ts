/** Full Mission Unlock: one non-consumable in-app purchase. Pure logic only (no React Native imports) so it can be unit tested. */
import type { Difficulty, ScenarioId } from '../content/data';
import type { GameState } from './game';

export const FULL_UNLOCK_PRODUCT_ID = 'com.modernlifestudio.spreadthegospel.fullunlock';
/** Eras of The Great Commission that are free: Eras 1 and 2, the Early Church and Christendom & Print (indexes 0 and 1), AD 33 to 1900. Widened from Era 1 by Tom on 28 Dec 2026 (Option B). */
export const FREE_CAMPAIGN_ERAS = 2;
export const FREE_SCENARIOS: ScenarioId[] = ['campaign', 'modern'];
export const FREE_DIFFICULTIES: Difficulty[] = ['pilgrim', 'missionary'];

export interface Entitlements { v: 1; fullUnlock: boolean; source?: 'purchase' | 'restore'; transactionId?: string; at?: number; }
export const FREE_ENTITLEMENTS: Entitlements = { v: 1, fullUnlock: false };
export function parseEntitlements(json: string | null | undefined): Entitlements {
  if (!json) return { ...FREE_ENTITLEMENTS };
  try { const e = JSON.parse(json); return e && e.v === 1 && typeof e.fullUnlock === 'boolean' ? { ...FREE_ENTITLEMENTS, ...e } : { ...FREE_ENTITLEMENTS }; } catch { return { ...FREE_ENTITLEMENTS }; }
}
export function grantFullUnlock(source: 'purchase' | 'restore', transactionId?: string, at = Date.now()): Entitlements { return { v: 1, fullUnlock: true, source, transactionId, at }; }

export const scenarioIsFree = (id: ScenarioId) => FREE_SCENARIOS.includes(id);
export const difficultyIsFree = (id: Difficulty) => FREE_DIFFICULTIES.includes(id);
export function scenarioOpen(id: ScenarioId, full: boolean): boolean { return full || scenarioIsFree(id); }
export function difficultyOpen(id: Difficulty, full: boolean): boolean { return full || difficultyIsFree(id); }
/** True when a Great Commission run has reached a paid era (AD 1900, Era 3: Broadcast Era) without the unlock: the game pauses on the unlock card. */
export function campaignLocked(s: Pick<GameState, 'scenario' | 'era'>, full: boolean): boolean { return !full && s.scenario === 'campaign' && s.era >= FREE_CAMPAIGN_ERAS; }
/** A new run may only start with an open scenario and difficulty. */
export function canStart(scenario: ScenarioId, difficulty: Difficulty, full: boolean): boolean { return scenarioOpen(scenario, full) && difficultyOpen(difficulty, full); }
