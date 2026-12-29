/**
 * Cross-app growth standard for Spread the Gospel: pure, on-device logic.
 * No network, no SDK, no remote storage. Everything here is stored locally on the device.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------- storage

export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export const GROWTH_KEY = 'spreadthegospel-growth-v1';

// ---------------------------------------------------------------- analytics (on device only)

export type AnalyticsEventName =
  | 'first_open'
  | 'onboarding_complete'
  | 'paywall_view'
  | 'purchase'
  | 'share_tap'
  | 'review_prompt_shown'
  | 'notification_prompt_shown'
  | 'notification_permission_result'
  | 'deep_link_open'
  | 'cross_link_tap'
  | 'companion_invite'
  | 'companion_rest'
  | 'companion_travel'
  | 'council_convene'
  | 'council_answer'
  | 'council_conclude';

export const ANALYTICS_EVENTS: AnalyticsEventName[] = [
  'first_open', 'onboarding_complete', 'paywall_view', 'purchase', 'share_tap', 'review_prompt_shown',
  'notification_prompt_shown', 'notification_permission_result', 'deep_link_open', 'cross_link_tap', 'companion_invite', 'companion_rest', 'companion_travel', 'council_convene', 'council_answer', 'council_conclude',
];

export const ANALYTICS_CAP = 500;

/** Fixed enum values only. Never free text, names or player content. */
export interface AnalyticsProps { placement?: string; product?: string; route?: string; result?: string }
export interface AnalyticsEvent { name: AnalyticsEventName; at: number; session: number; props?: AnalyticsProps }

// ---------------------------------------------------------------- state

export interface GrowthState {
  v: 1;
  /** Counted app sessions (a return after 30+ minutes in the background starts a new one). */
  sessions: number;
  lastActiveAt: number;
  /** True when the install predates this update, so it is not counted as a first open. */
  upgrade: boolean;
  firstOpenDone: boolean;
  onboardingDone: boolean;
  review: { milestone: boolean; milestoneSession: number; requests: number[] };
  notif: {
    milestone: boolean;
    offers: number;
    snoozeUntil: number;
    enabled: boolean;
    permission: 'unknown' | 'granted' | 'denied';
  };
  /** Which prompt, if any, was shown in the current session (only one per session). */
  sessionPrompt: 'none' | 'notification' | 'review';
  events: AnalyticsEvent[];
}

export function defaultGrowth(): GrowthState {
  return {
    v: 1, sessions: 0, lastActiveAt: 0, upgrade: false, firstOpenDone: false, onboardingDone: false,
    review: { milestone: false, milestoneSession: 0, requests: [] },
    notif: { milestone: false, offers: 0, snoozeUntil: 0, enabled: false, permission: 'unknown' },
    sessionPrompt: 'none', events: [],
  };
}

export function parseGrowth(raw: string | null): GrowthState | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<GrowthState>;
    if (!p || p.v !== 1) return null;
    const d = defaultGrowth();
    return {
      ...d, ...p,
      review: { ...d.review, ...(p.review ?? {}), requests: Array.isArray(p.review?.requests) ? p.review!.requests.filter((x) => typeof x === 'number') : [] },
      notif: { ...d.notif, ...(p.notif ?? {}) },
      events: Array.isArray(p.events) ? p.events.filter((e) => e && ANALYTICS_EVENTS.includes(e.name)) : [],
    };
  } catch { return null; }
}

export async function loadGrowth(store: KeyValueStore): Promise<GrowthState | null> {
  try { return parseGrowth(await store.getItem(GROWTH_KEY)); } catch { return null; }
}
export async function saveGrowth(store: KeyValueStore, g: GrowthState): Promise<void> {
  try { await store.setItem(GROWTH_KEY, JSON.stringify(g)); } catch { /* storage unavailable: never block play */ }
}

// ---------------------------------------------------------------- sessions

export const NEW_SESSION_GAP_MS = 30 * 60 * 1000;

/**
 * Starts the app. `existingUser` is true when saved progress from before this update exists.
 * A cold start always counts as a new session.
 */
export function startSession(prev: GrowthState | null, now: number, existingUser: boolean, previouslyAskedForReview = false): GrowthState {
  const g = prev ? { ...prev } : defaultGrowth();
  if (!prev) {
    g.upgrade = existingUser;
    if (existingUser) g.firstOpenDone = true;
    // Players who already saw the old automatic prompt are not asked again straight away.
    if (previouslyAskedForReview) g.review = { ...g.review, requests: [now] };
  }
  g.sessions = g.sessions + 1;
  g.lastActiveAt = now;
  g.sessionPrompt = 'none';
  if (!g.firstOpenDone) { g.firstOpenDone = true; record(g, 'first_open', now); }
  return g;
}

/** Returning from the background: a new session only after a long gap. */
export function resumeSession(g: GrowthState, now: number): GrowthState {
  if (g.lastActiveAt && now - g.lastActiveAt >= NEW_SESSION_GAP_MS) {
    return { ...g, sessions: g.sessions + 1, lastActiveAt: now, sessionPrompt: 'none' };
  }
  return { ...g, lastActiveAt: now };
}

export function touch(g: GrowthState, now: number): GrowthState { return { ...g, lastActiveAt: now }; }

// ---------------------------------------------------------------- analytics

function record(g: GrowthState, name: AnalyticsEventName, now: number, props?: AnalyticsProps): void {
  const clean: AnalyticsProps = {};
  if (props) for (const k of ['placement', 'product', 'route', 'result'] as const) { const v = props[k]; if (typeof v === 'string' && /^[a-z0-9_\-/]{1,40}$/i.test(v)) clean[k] = v; }
  const e: AnalyticsEvent = Object.keys(clean).length ? { name, at: now, session: g.sessions, props: clean } : { name, at: now, session: g.sessions };
  g.events = [...g.events, e].slice(-ANALYTICS_CAP);
}

export function track(g: GrowthState, name: AnalyticsEventName, now: number, props?: AnalyticsProps): GrowthState {
  const n = { ...g, events: [...g.events] };
  record(n, name, now, props);
  return n;
}

/** Records onboarding completion once. */
export function markOnboardingComplete(g: GrowthState, now: number): GrowthState {
  if (g.onboardingDone) return g;
  return track({ ...g, onboardingDone: true }, 'onboarding_complete', now);
}

export function analyticsSummary(g: GrowthState): Record<AnalyticsEventName, number> {
  const out = Object.fromEntries(ANALYTICS_EVENTS.map((n) => [n, 0])) as Record<AnalyticsEventName, number>;
  for (const e of g.events) out[e.name] += 1;
  return out;
}

// ---------------------------------------------------------------- review prompt

export const REVIEW_MIN_SESSION = 3;
export const REVIEW_MAX_PER_YEAR = 3;
export const REVIEW_YEAR_MS = 365 * DAY_MS;
export const REVIEW_MIN_GAP_MS = 120 * DAY_MS;

export function markReviewMilestone(g: GrowthState): GrowthState {
  if (g.review.milestone) return g;
  return { ...g, review: { ...g.review, milestone: true, milestoneSession: g.sessions } };
}

export interface ReviewContext {
  now: number;
  /** Tutorial, setup, title before any play, or first-run screens. */
  onboarding: boolean;
  /** A paywall, purchase sheet or purchase in progress. */
  purchasing: boolean;
  /** A modal, event, era card or other interruption is open. */
  busy: boolean;
  /** The notification offer is due now: it goes first and the review waits. */
  notificationOfferDue?: boolean;
}

export type ReviewBlock = 'no_milestone' | 'onboarding' | 'early_session' | 'purchasing' | 'busy' | 'prompt_this_session' | 'year_cap' | 'too_soon' | 'notification_first';

export function reviewBlockReason(g: GrowthState, c: ReviewContext): ReviewBlock | null {
  if (!g.review.milestone) return 'no_milestone';
  if (c.onboarding) return 'onboarding';
  if (g.sessions < REVIEW_MIN_SESSION) return 'early_session';
  if (c.purchasing) return 'purchasing';
  if (c.busy) return 'busy';
  if (g.sessionPrompt !== 'none') return 'prompt_this_session';
  const recent = g.review.requests.filter((t) => c.now - t < REVIEW_YEAR_MS);
  if (recent.length >= REVIEW_MAX_PER_YEAR) return 'year_cap';
  const last = g.review.requests.length ? Math.max(...g.review.requests) : 0;
  if (last && c.now - last < REVIEW_MIN_GAP_MS) return 'too_soon';
  if (c.notificationOfferDue) return 'notification_first';
  return null;
}

export function canRequestReview(g: GrowthState, c: ReviewContext): boolean { return reviewBlockReason(g, c) === null; }

/** Call right before asking Apple for the native prompt. Records the request (Apple does not report whether it was shown). */
export function recordReviewRequest(g: GrowthState, now: number): GrowthState {
  const n: GrowthState = { ...g, review: { ...g.review, requests: [...g.review.requests, now].slice(-10) }, sessionPrompt: 'review' };
  record(n, 'review_prompt_shown', now, { placement: 'milestone' });
  return n;
}

// ---------------------------------------------------------------- notification pre-prompt

export const NOTIF_SNOOZE_MS = 14 * DAY_MS;
export const NOTIF_MAX_OFFERS = 2;
export const NOTIF_MIN_SESSION = 2;

export function markNotificationMilestone(g: GrowthState): GrowthState {
  if (g.notif.milestone) return g;
  return { ...g, notif: { ...g.notif, milestone: true } };
}

export interface NotifContext { now: number; onboarding: boolean; busy: boolean; purchasing: boolean }

export function shouldOfferNotifications(g: GrowthState, c: NotifContext): boolean {
  if (!g.notif.milestone) return false;
  if (c.onboarding || c.busy || c.purchasing) return false;
  if (g.sessions < NOTIF_MIN_SESSION) return false;
  if (g.notif.enabled || g.notif.permission === 'granted' || g.notif.permission === 'denied') return false;
  if (g.notif.offers >= NOTIF_MAX_OFFERS) return false;
  if (c.now < g.notif.snoozeUntil) return false;
  if (g.sessionPrompt !== 'none') return false;
  return true;
}

export function recordNotificationOffer(g: GrowthState, now: number): GrowthState {
  const n: GrowthState = { ...g, notif: { ...g.notif, offers: g.notif.offers + 1 }, sessionPrompt: 'notification' };
  record(n, 'notification_prompt_shown', now, { placement: 'card' });
  return n;
}

export function declineNotificationOffer(g: GrowthState, now: number): GrowthState {
  return { ...g, notif: { ...g.notif, snoozeUntil: now + NOTIF_SNOOZE_MS } };
}

export function recordNotificationPermission(g: GrowthState, granted: boolean, now: number, placement: 'card' | 'settings'): GrowthState {
  const n: GrowthState = { ...g, notif: { ...g.notif, permission: granted ? 'granted' : 'denied', enabled: granted } };
  record(n, 'notification_permission_result', now, { placement, result: granted ? 'granted' : 'denied' });
  return n;
}

export function setRemindersEnabled(g: GrowthState, enabled: boolean): GrowthState {
  return { ...g, notif: { ...g.notif, enabled } };
}

/** Settings toggle: what should happen when the player switches reminders on. */
export function settingsEnableAction(permission: 'unknown' | 'granted' | 'denied' | 'undetermined'): 'schedule' | 'ask_system' | 'open_settings' {
  if (permission === 'granted') return 'schedule';
  if (permission === 'denied') return 'open_settings';
  return 'ask_system';
}

// ---------------------------------------------------------------- share links (CPP-ready)

export const APP_STORE_ID = '6846736972';

/** Plain App Store link, or the matching Custom Product Page link when an approved ppid is supplied. */
export function storeLink(ppid?: string | null, campaign?: string | null): string {
  const base = 'https://apps.apple.com/app/id' + APP_STORE_ID;
  const q: string[] = [];
  if (ppid && /^[A-Za-z0-9-]{8,64}$/.test(ppid)) q.push('ppid=' + ppid);
  if (campaign && /^[A-Za-z0-9_-]{1,40}$/.test(campaign)) q.push('ct=' + campaign);
  return q.length ? base + '?' + q.join('&') : base;
}

/** Approved CPP ids per share placement. Empty until IOS Optimisation supplies approved ids; the plain link is used meanwhile. */
export const SHARE_CPP: Partial<Record<'result' | 'map' | 'settings', string>> = {};

export function shareMessage(text: string, placement: 'result' | 'map' | 'settings'): string {
  return text + '\n' + storeLink(SHARE_CPP[placement] ?? null, 'share_' + placement);
}

// ---------------------------------------------------------------- cross-links

/** Build flag: Catholic Family links stay hidden until Catholic Family 1.0 is publicly available. */
export const SHOW_CATHOLIC_FAMILY = false;

export interface CrossLink { id: string; title: string; subtitle: string; kind: 'app' | 'web'; appId?: string; url: string }

const CATALOGUE: (CrossLink & { hidden?: boolean })[] = [
  { id: 'prayer_life', title: 'Catholic Prayer Life', subtitle: 'Daily prayer, saints and Scripture', kind: 'app', appId: '6820480958', url: 'https://apps.apple.com/app/id6820480958' },
  { id: 'pontifex', title: 'Pontifex: The Papal Dynasty', subtitle: 'Guide the Church, one month at a time', kind: 'app', appId: '6846537971', url: 'https://apps.apple.com/app/id6846537971' },
  { id: 'catholic_family', title: 'Catholic Family', subtitle: 'Faith and routines for family life', kind: 'app', appId: '6827214727', url: 'https://apps.apple.com/app/id6827214727', hidden: true },
  { id: 'prayer_life_web', title: 'Catholic Prayer Life on the web', subtitle: 'Daily prayer, saints and Scripture at modernlife.studio', kind: 'web', url: 'https://modernlife.studio/catholic-prayer-life/?from=spreadthegospel' },
  { id: 'pontifex_web', title: 'Pontifex on the web', subtitle: 'The papal strategy game at modernlife.studio', kind: 'web', url: 'https://modernlife.studio/apps/pontifex/?from=spreadthegospel' },
  { id: 'stg_web', title: 'Spread the Gospel on the web', subtitle: 'News, guides and updates for this game', kind: 'web', url: 'https://modernlife.studio/apps/spread-the-gospel/?from=spreadthegospel' },
  { id: 'catholic_books', title: 'Catholic books', subtitle: 'Prayer books and journals from Modern Life Studio', kind: 'web', url: 'https://modernlife.studio/catholic-prayers-book/?from=spreadthegospel' },
  { id: 'modern_life', title: 'Modern Life Studio', subtitle: 'More from Modern Life Studio', kind: 'web', url: 'https://modernlife.studio/?from=spreadthegospel' },
];

export function crossLinks(showCatholicFamily: boolean = SHOW_CATHOLIC_FAMILY): CrossLink[] {
  return CATALOGUE.filter((x) => !x.hidden || showCatholicFamily).map(({ hidden: _h, ...x }) => x);
}

// ---------------------------------------------------------------- deep links

export type DeepLinkRoute =
  | { route: 'play' }
  | { route: 'setup'; scenario?: 'campaign' | 'modern' | 'renewal' | 'apostles' | 'americas' | 'asia' }
  | { route: 'packs' }
  | { route: 'start'; origin: string }
  | { route: 'map' }
  | { route: 'regions' }
  | { route: 'region'; id: string }
  | { route: 'gifts'; tree: 'outreach' | 'mercy' | 'steadfast' | 'paths' }
  | { route: 'chronicle' }
  | { route: 'companions' }
  | { route: 'councils' }
  | { route: 'unlock' }
  | { route: 'home' };

export const DEEP_LINK_SCHEME = 'spreadthegospel';
export const STG_SCENARIOS = ['campaign', 'modern', 'renewal', 'apostles', 'americas', 'asia'] as const;
export const STG_ORIGINS = ['jerusalem', 'rome', 'antioch', 'alexandria', 'ireland', 'manila', 'mexico', 'kampala', 'lima'] as const;
export const STG_REGIONS = ['westernEurope', 'britishIsles', 'northernEurope', 'easternEurope', 'northAmerica', 'centralAmerica', 'southAmerica', 'subSaharanAfrica', 'mena', 'southAsia', 'eastAsia', 'southeastAsia', 'oceania', 'northAsia'] as const;
export const STG_TREES = ['outreach', 'mercy', 'steadfast', 'paths'] as const;

/** Splits scheme://a/b?x into [a, b]; null when the scheme is not ours. */
export function linkSegments(url: string | null | undefined, scheme: string): string[] | null {
  if (!url) return null;
  const m = /^([a-z][a-z0-9+.-]*):\/\/([^?#]*)/i.exec(url.trim());
  if (!m || m[1].toLowerCase() !== scheme.toLowerCase()) return null;
  return m[2].split('/').map((s) => { try { return decodeURIComponent(s); } catch { return s; } }).filter((s) => s.length > 0);
}

const lower = <T extends string>(list: readonly T[], v: string | undefined): T | undefined => list.find((x) => x.toLowerCase() === (v ?? '').toLowerCase());

/** Parses an incoming link. Unknown or foreign links fall back to the normal start screen ('home'). */
export function parseDeepLink(url: string | null | undefined): DeepLinkRoute {
  const seg = linkSegments(url, DEEP_LINK_SCHEME);
  if (!seg || seg.length === 0) return { route: 'home' };
  const head = seg[0].toLowerCase(); const arg = seg[1];
  if (seg.length > 2) return { route: 'home' };
  switch (head) {
    case 'play': return seg.length === 1 ? { route: 'play' } : { route: 'home' };
    case 'setup': {
      if (seg.length === 1) return { route: 'setup' };
      const sc = lower(STG_SCENARIOS, arg);
      return sc ? { route: 'setup', scenario: sc } : { route: 'setup' };
    }
    case 'start': { const o = lower(STG_ORIGINS, arg); return o ? { route: 'start', origin: o } : { route: 'setup' }; }
    case 'map': return { route: 'map' };
    case 'regions': return { route: 'regions' };
    case 'region': { const r = STG_REGIONS.find((x) => x.toLowerCase() === (arg ?? '').toLowerCase()); return r ? { route: 'region', id: r } : { route: 'regions' }; }
    case 'gifts': { const t = lower(STG_TREES, arg); return { route: 'gifts', tree: t ?? 'outreach' }; }
    case 'chronicle': return { route: 'chronicle' };
    case 'companions': return seg.length === 1 ? { route: 'companions' } : { route: 'home' };
    case 'councils': return seg.length === 1 ? { route: 'councils' } : { route: 'home' };
    case 'unlock': return { route: 'unlock' };
    case 'packs': return seg.length === 1 ? { route: 'packs' } : { route: 'home' };
    default: return { route: 'home' };
  }
}

/** Name recorded in analytics for a route (enum only). */
export function routeName(r: DeepLinkRoute): string { return r.route; }
