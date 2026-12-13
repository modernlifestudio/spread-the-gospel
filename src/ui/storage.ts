import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GameState } from '../engine/game';
import type { Difficulty, ScenarioId } from '../content/data';
export interface Meta { wins: number; winsBy: Partial<Record<Difficulty, number>>; best: number; bestDays: number | null; played: number; tutorialDone: boolean; rated: boolean; sound: boolean; haptics: boolean; saints: string[]; }
export const DEFAULT_META: Meta = { wins: 0, winsBy: {}, best: 0, bestDays: null, played: 0, tutorialDone: false, rated: false, sound: true, haptics: true, saints: [] };
const RUN = 'spreadthegospel-run-v1', META = 'spreadthegospel-meta-v1';
export async function loadRun(): Promise<GameState | null> { try { const s = await AsyncStorage.getItem(RUN); if (!s) return null; const g = JSON.parse(s) as GameState; return g && g.v === 1 && g.status === 'playing' ? g : null; } catch { return null; } }
export async function saveRun(g: GameState | null) { try { if (!g || g.status !== 'playing') await AsyncStorage.removeItem(RUN); else await AsyncStorage.setItem(RUN, JSON.stringify(g)); } catch { /* storage full or unavailable: never block play */ } }
export async function loadMeta(): Promise<Meta> { try { const s = await AsyncStorage.getItem(META); return s ? { ...DEFAULT_META, ...JSON.parse(s) } : { ...DEFAULT_META }; } catch { return { ...DEFAULT_META }; } }
export async function saveMeta(m: Meta) { try { await AsyncStorage.setItem(META, JSON.stringify(m)); } catch { /* ignore */ } }
export function unlockedScenarios(m: Meta): ScenarioId[] { const u: ScenarioId[] = ['modern']; if (m.wins > 0) u.push('apostolic'); if ((m.winsBy.missionary ?? 0) + (m.winsBy.apostle ?? 0) > 0) u.push('renewal'); return u; }
export function unlockedDifficulties(m: Meta): Difficulty[] { const u: Difficulty[] = ['pilgrim', 'missionary']; if ((m.winsBy.missionary ?? 0) + (m.winsBy.apostle ?? 0) > 0) u.push('apostle'); return u; }
