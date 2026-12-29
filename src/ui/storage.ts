import { difficultyOpen, scenarioOpen, type PackId } from '../engine/entitlements';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GameState } from '../engine/game';
import type { Difficulty, ScenarioId } from '../content/data';
export interface Meta { wins: number; winsBy: Partial<Record<Difficulty, number>>; best: number; bestDays: number | null; played: number; tutorialDone: boolean; rated: boolean; sound: boolean; haptics: boolean; saints: string[]; }
export const DEFAULT_META: Meta = { wins: 0, winsBy: {}, best: 0, bestDays: null, played: 0, tutorialDone: false, rated: false, sound: true, haptics: true, saints: [] };
const RUN = 'spreadthegospel-run-v2', META = 'spreadthegospel-meta-v1';
export async function loadRun(): Promise<GameState | null> { try { const s = await AsyncStorage.getItem(RUN); if (!s) return null; const g = JSON.parse(s) as GameState; return g && g.v === 4 && g.status === 'playing' ? g : null; } catch { return null; } }
export async function saveRun(g: GameState | null) { try { if (!g || g.status !== 'playing') await AsyncStorage.removeItem(RUN); else await AsyncStorage.setItem(RUN, JSON.stringify(g)); } catch { /* storage full or unavailable: never block play */ } }
export async function loadMeta(): Promise<Meta> { try { const s = await AsyncStorage.getItem(META); return s ? { ...DEFAULT_META, ...JSON.parse(s) } : { ...DEFAULT_META }; } catch { return { ...DEFAULT_META }; } }
export async function saveMeta(m: Meta) { try { await AsyncStorage.setItem(META, JSON.stringify(m)); } catch { /* ignore */ } }
export function unlockedScenarios(_m: Meta, full = false, packs: PackId[] = []): ScenarioId[] { return (['campaign', 'modern', 'renewal', 'apostles', 'americas', 'asia'] as ScenarioId[]).filter((id) => scenarioOpen(id, full, packs)); }
export function unlockedDifficulties(_m: Meta, full = false): Difficulty[] { return (['pilgrim', 'missionary', 'apostle'] as Difficulty[]).filter((id) => difficultyOpen(id, full)); }
