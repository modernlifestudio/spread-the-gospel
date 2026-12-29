/** Full Mission Unlock: one non-consumable in-app purchase. Pure logic only (no React Native imports) so it can be unit tested. */
import { PACK_SCENARIOS, type Difficulty, type ScenarioId } from '../content/data';
import type { GameState } from './game';

export const FULL_UNLOCK_PRODUCT_ID = 'com.modernlifestudio.spreadthegospel.fullunlock';
/** Eras of The Great Commission that are free: Eras 1 and 2, the Early Church and Christendom & Print (indexes 0 and 1), AD 33 to 1900. Widened from Era 1 by Tom on 28 Dec 2026 (Option B). */
export const FREE_CAMPAIGN_ERAS = 2;
export const FREE_SCENARIOS: ScenarioId[] = ['campaign', 'modern'];
export const FREE_DIFFICULTIES: Difficulty[] = ['pilgrim', 'missionary'];

/** Mission packs (1.1.0): non-consumable, £0.99 / $0.99 each. Each opens one pack scenario. */
export type PackId = 'apostles' | 'americas' | 'asia';
export const PACK_IDS: PackId[] = ['apostles', 'americas', 'asia'];
export const PACK_PRODUCT_IDS: Record<PackId, string> = {
  apostles: 'com.modernlifestudio.spreadthegospel.pack.apostles',
  americas: 'com.modernlifestudio.spreadthegospel.pack.americas',
  asia: 'com.modernlifestudio.spreadthegospel.pack.asia',
};
export const PACK_PRICE_FALLBACK = '£0.99';
export const ALL_PRODUCT_IDS = [FULL_UNLOCK_PRODUCT_ID, ...PACK_IDS.map((id) => PACK_PRODUCT_IDS[id])];
export function packForProduct(productId: string | null | undefined): PackId | null { return PACK_IDS.find((id) => PACK_PRODUCT_IDS[id] === productId) ?? null; }
export function packForScenario(scenario: ScenarioId): PackId | null { return (PACK_SCENARIOS as string[]).includes(scenario) ? (scenario as PackId) : null; }

export interface Entitlements { v: 1; fullUnlock: boolean; source?: 'purchase' | 'restore'; transactionId?: string; at?: number; /** Owned mission packs (1.1.0). Absent on saves from earlier versions. */ packs?: PackId[]; }
export const FREE_ENTITLEMENTS: Entitlements = { v: 1, fullUnlock: false };
export function parseEntitlements(json: string | null | undefined): Entitlements {
  if (!json) return { ...FREE_ENTITLEMENTS };
  try { const e = JSON.parse(json); if (!(e && e.v === 1 && typeof e.fullUnlock === 'boolean')) return { ...FREE_ENTITLEMENTS }; const packs = Array.isArray(e.packs) ? PACK_IDS.filter((id) => e.packs.includes(id)) : []; return { ...FREE_ENTITLEMENTS, ...e, packs }; } catch { return { ...FREE_ENTITLEMENTS }; }
}
/** Grants the Full Mission Unlock and keeps any mission packs already owned. */
export function grantFullUnlock(source: 'purchase' | 'restore', transactionId?: string, at = Date.now(), prev?: Entitlements): Entitlements { return { v: 1, fullUnlock: true, source, transactionId, at, packs: [...(prev?.packs ?? [])] }; }
export const ownedPacks = (e: Pick<Entitlements, 'packs'> | null | undefined): PackId[] => e?.packs ?? [];
export function hasPack(e: Pick<Entitlements, 'packs'> | null | undefined, pack: PackId): boolean { return ownedPacks(e).includes(pack); }
/** Adds a mission pack without touching the Full Mission Unlock or other packs. */
export function grantPack(prev: Entitlements, pack: PackId): Entitlements { return hasPack(prev, pack) ? { ...prev, packs: ownedPacks(prev) } : { ...prev, packs: [...ownedPacks(prev), pack] }; }
/**
 * Applies the purchases StoreKit reports (restore, or transactions finished outside the purchase call).
 * Never removes anything already owned on this device. Returns the merged entitlements and which packs were newly restored.
 */
export function applyRestoredPurchases(prev: Entitlements, productIds: (string | null | undefined)[], at = Date.now()): { entitlements: Entitlements; restoredFull: boolean; restoredPacks: PackId[] } {
  let e: Entitlements = { ...prev, packs: [...ownedPacks(prev)] };
  const restoredFull = productIds.includes(FULL_UNLOCK_PRODUCT_ID);
  if (restoredFull && !e.fullUnlock) e = grantFullUnlock('restore', undefined, at, e);
  const restoredPacks: PackId[] = [];
  for (const pid of productIds) { const pack = packForProduct(pid); if (pack && !hasPack(e, pack)) { e = grantPack(e, pack); restoredPacks.push(pack); } }
  return { entitlements: e, restoredFull, restoredPacks };
}

export const scenarioIsFree = (id: ScenarioId) => FREE_SCENARIOS.includes(id);
export const difficultyIsFree = (id: Difficulty) => FREE_DIFFICULTIES.includes(id);
/** Pack scenarios open only with their own pack (the Full Mission Unlock does not include mission packs). */
export function scenarioOpen(id: ScenarioId, full: boolean, packs: PackId[] = []): boolean { const pack = packForScenario(id); if (pack) return packs.includes(pack); return full || scenarioIsFree(id); }
export function difficultyOpen(id: Difficulty, full: boolean): boolean { return full || difficultyIsFree(id); }
/** True when a Great Commission run has reached a paid era (AD 1900, Era 3: Broadcast Era) without the unlock: the game pauses on the unlock card. */
export function campaignLocked(s: Pick<GameState, 'scenario' | 'era'>, full: boolean): boolean { return !full && s.scenario === 'campaign' && s.era >= FREE_CAMPAIGN_ERAS; }
/** A new run may only start with an open scenario and difficulty. */
export function canStart(scenario: ScenarioId, difficulty: Difficulty, full: boolean, packs: PackId[] = []): boolean { return scenarioOpen(scenario, full, packs) && difficultyOpen(difficulty, full); }
