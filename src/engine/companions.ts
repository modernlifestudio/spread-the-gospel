/** Travelling missionary companions (1.2.0). Pure game logic; old saves without this optional state play exactly as before. */
import { ORIGIN_BY_ID, REGIONS, SCENARIO_BY_ID, REGION_BY_ID, type MissionId, type Mods, type RegionId } from '../content/data';
import { COMPANIONS, COMPANION_BY_ID, MAX_COMPANIONS, type CompanionDef, type CompanionId } from '../content/companions';
import type { GameState } from './game';

export interface CompanionState {
  location: RegionId;
  /** Companions already invited during this journey; inviting a resting companion again costs nothing. */
  recruited: CompanionId[];
  active: CompanionId[];
  /** Historical companions whose time of service has ended. */
  remembered: CompanionId[];
  lastTravel: number;
  /** Kept in step with the Full Mission Unlock entitlement by the app. */
  full: boolean;
}

export const TRAVEL_GAP = 10;
const clamp01 = (v: number) => Math.max(0.001, Math.min(0.995, v));

function note(s: GameState, text: string) {
  s.ticker.unshift({ day: s.day, text });
  if (s.ticker.length > 40) s.ticker.length = 40;
}

export function partyLocation(s: GameState): RegionId {
  return s.companions?.location ?? (ORIGIN_BY_ID[s.origin] ?? ORIGIN_BY_ID.jerusalem).region;
}

function ensure(s: GameState, full: boolean): CompanionState {
  if (!s.companions) s.companions = { location: partyLocation(s), recruited: [], active: [], remembered: [], lastTravel: -TRAVEL_GAP, full };
  s.companions.full = full;
  return s.companions;
}

export function syncCompanionAccess(s: GameState, full: boolean): void {
  if (s.companions) s.companions.full = full;
}

function year(s: GameState): number {
  const sc = SCENARIO_BY_ID[s.scenario]; const tl = sc.timeline; const day = s.day;
  if (!tl) return sc.startYear + day / 365.2425;
  for (let i = 1; i < tl.length; i++) { const [t0, y0] = tl[i - 1], [t1, y1] = tl[i]; if (day <= t1) return y0 + ((day - t0) / (t1 - t0)) * (y1 - y0); }
  const [ta, ya] = tl[tl.length - 2], [tb, yb] = tl[tl.length - 1]; return yb + ((day - tb) / (tb - ta)) * (yb - ya);
}

export function companionInTime(c: CompanionDef, y: number): boolean {
  if (!c.historical) return true;
  const whole = Math.floor(y);
  return whole >= (c.from ?? -Infinity) && whole <= (c.until ?? Infinity);
}

export function activeCompanions(s: GameState): CompanionDef[] {
  const p = s.companions;
  if (!p || !Array.isArray(p.active)) return [];
  return p.active.map((id) => COMPANION_BY_ID[id]).filter((c): c is CompanionDef => !!c && (c.free || p.full));
}

export function companionCapacity(full: boolean): number { return full ? MAX_COMPANIONS : 1; }

export function companionCost(s: GameState, id: CompanionId): number {
  const c = COMPANION_BY_ID[id];
  if (!c || c.free || s.companions?.recruited.includes(id)) return 0;
  return 3 + s.era;
}

/** Why a companion cannot join now, or an empty string if they can. */
export function companionBlock(s: GameState, id: CompanionId, full: boolean): string {
  const c = COMPANION_BY_ID[id];
  if (!c) return 'Unknown companion';
  if (s.status !== 'playing') return 'This journey has ended';
  if (s.companions?.active.includes(id)) return 'Already travelling with you';
  if (!c.free && !full) return 'Included in Full Mission Unlock';
  const y = Math.floor(year(s));
  if (s.companions?.remembered.includes(id) || (c.historical && y > c.until!)) return 'Their time of service has ended';
  if (c.historical && y < c.from!) return 'Available from ' + (c.from! < 1000 ? 'AD ' : '') + c.from!;
  const active = (s.companions?.active ?? []).filter((a) => COMPANION_BY_ID[a] && (COMPANION_BY_ID[a].free || full));
  if (active.length >= companionCapacity(full)) return full ? 'Your party is full: let one companion rest first' : 'Full Mission Unlock opens a larger party';
  const cost = companionCost(s, id);
  if (s.grace < cost) return 'Needs ✦ ' + cost + ' Grace';
  return '';
}

export function recruitCompanion(s: GameState, id: CompanionId, full: boolean): boolean {
  if (companionBlock(s, id, full)) return false;
  const cost = companionCost(s, id);
  const p = ensure(s, full);
  s.grace -= cost;
  if (!p.recruited.includes(id)) p.recruited.push(id);
  p.active.push(id);
  note(s, 'Joined your missionary in ' + REGION_BY_ID[p.location].name + ': ' + COMPANION_BY_ID[id].name + '.');
  return true;
}

export function restCompanion(s: GameState, id: CompanionId): boolean {
  const p = s.companions;
  if (!p || s.status !== 'playing' || !p.active.includes(id)) return false;
  p.active = p.active.filter((a) => a !== id);
  note(s, 'Resting from the journey: ' + COMPANION_BY_ID[id].name + '.');
  return true;
}

function link(a: RegionId, b: RegionId, m: Mods): boolean {
  const A = REGION_BY_ID[a], B = REGION_BY_ID[b];
  if (A.neighbours.includes(b)) return true;
  if (A.sea && B.sea && (!(A.newWorld || B.newWorld) || m.oceanic > 0)) return true;
  return m.air > 0 && A.air && B.air;
}

/** The missionary and companions can travel between communities already reached, using open routes. */
export function travelBlock(s: GameState, to: RegionId, m: Mods): string {
  if (s.status !== 'playing') return 'This journey has ended';
  if (!REGION_BY_ID[to]) return 'Unknown region';
  const from = partyLocation(s);
  if (from === to) return 'Your missionary is already here';
  const dest = s.regions[to];
  if (!dest.reached) return 'Plant a Mission to travel here with your companions';
  if (dest.closed > 0) return 'Borders are closed here';
  if (dest.war > 0) return 'A holy war blocks the way';
  const p = s.companions;
  if (p && s.day - p.lastTravel < TRAVEL_GAP) return 'Can travel again in ' + (TRAVEL_GAP - (s.day - p.lastTravel)) + ' days';
  const seen = new Set<RegionId>([from]);
  const queue: RegionId[] = [from];
  while (queue.length) {
    const at = queue.shift()!;
    for (const r of REGIONS) {
      if (seen.has(r.id) || !link(at, r.id, m)) continue;
      const st = s.regions[r.id];
      if (!st.reached || st.closed > 0 || st.war > 0) continue;
      if (r.id === to) return '';
      seen.add(r.id); queue.push(r.id);
    }
  }
  return 'No open route from ' + REGION_BY_ID[from].name;
}

function move(s: GameState, to: RegionId, full: boolean): void {
  const p = ensure(s, full);
  if (p.location === to) return;
  p.location = to;
  p.lastTravel = s.day;
  const names = activeCompanions(s).map((c) => c.name);
  note(s, 'Your missionary travels to ' + REGION_BY_ID[to].name + (names.length ? ' with ' + names.join(', ') : '') + '.');
}

export function travelParty(s: GameState, to: RegionId, m: Mods, full: boolean): boolean {
  if (travelBlock(s, to, m)) return false;
  move(s, to, full);
  return true;
}

/** Companions who help with this mission: planting takes the whole party along; other missions are helped only where the party is. */
export function missionCompanions(s: GameState, k: MissionId, id?: RegionId): CompanionDef[] {
  if (!s.companions || k === 'lielow') return [];
  const active = activeCompanions(s);
  if (k === 'plant') return active;
  return id !== undefined && id === s.companions.location ? active : [];
}

export function companionDiscountCost(s: GameState, k: MissionId, id: RegionId | undefined, cost: number): number {
  if (cost <= 1) return cost;
  let discount = 0;
  for (const c of missionCompanions(s, k, id)) discount += (c.discounts as Partial<Record<MissionId, number>>)[k] ?? 0;
  return discount ? Math.max(1, cost - discount) : cost;
}

export function afterCompanionMission(s: GameState, k: MissionId, id: RegionId, helpers: CompanionDef[]): void {
  const p = s.companions;
  if (!p || k === 'lielow') return;
  if (k === 'plant') move(s, id, p.full);
  if (!helpers.length) return;
  const st = s.regions[id];
  for (const c of helpers) {
    if (k === 'plant' && c.plantFaith) st.f = clamp01(st.f + c.plantFaith);
    if (k === 'boost' && c.boostDays) st.boostUntil += c.boostDays;
    if (k === 'shield' && c.shieldDays) st.shieldUntil += c.shieldDays;
    // Free prayer vigils do not repeat the additional rewards of paid missions.
    if (k !== 'vigil') {
      if (c.faith && st.reached) st.f = clamp01(st.f + c.faith);
      if (c.calm) s.tension = Math.max(0, s.tension - c.calm);
      if (c.drift) s.drift = Math.max(0, s.drift - c.drift);
    }
  }
}

export function companionGrowth(s: GameState, id: RegionId): number {
  if (!s.companions || s.companions.location !== id) return 1;
  let bonus = 0;
  for (const c of activeCompanions(s)) bonus += c.home?.includes(id) ? c.growth + 0.1 : c.growth;
  return 1 + bonus;
}

/** Historical companions complete their service when their own time ends. */
export function tickCompanions(s: GameState, previousYear: number): void {
  const p = s.companions;
  if (!p) return;
  const before = Math.floor(previousYear), now = Math.floor(year(s));
  if (before === now) return;
  for (const c of COMPANIONS) {
    if (!c.historical) continue;
    if (before < c.from! && now >= c.from! && now <= c.until!) {
      note(s, 'A historical companion is ready to join your missionary: ' + c.name + '.');
    }
    if (now > c.until! && p.recruited.includes(c.id)) {
      p.recruited = p.recruited.filter((id) => id !== c.id);
      p.active = p.active.filter((id) => id !== c.id);
      if (!p.remembered.includes(c.id)) p.remembered.push(c.id);
      note(s, 'The mission gives thanks for the faithful service of ' + c.name + '.');
    }
  }
}
