/**
 * Optional email updates sign-up (Modern Life's own mailing list on modernlife.studio).
 * Pure logic plus an injectable fetch, so it can be unit tested without React Native.
 * The email address is stored on the device only while waiting for one retry, and is never written to analytics.
 */
import { createSignupClient, type FetchLike, type SignupClient, type SignupOutcome } from './emailSignup';

export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export const EMAIL_UPDATES_KEY = 'modernlife-email-updates-v1';

export const EMAIL_SUBSCRIBE_URL = 'https://modernlife.studio/api/subscribe.php';
export const EMAIL_LIST = 'modernlife';
export const EMAIL_SOURCE = 'spread-the-gospel-ios';
export const EMAIL_SIGNUP_KEY = 'spread-the-gospel-ios-email-signup-v2';

export const EMAIL_MIN_SESSION = 3;
export const EMAIL_DISMISS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export const EMAIL_COPY = {
  title: 'Email updates',
  body: 'Get new prayers, games and updates from Modern Life by email.',
  placeholder: 'Your email address',
  consent: 'Modern Life saves your email address on its own website, and you can unsubscribe at any time.',
  subscribe: 'Subscribe',
  notNow: 'Not now',
  close: 'Close',
  invalid: 'Please enter a valid email address.',
  success: 'Check your email to confirm',
  already: "You're already subscribed",
  queued: "We couldn't reach the server. We've saved your email address and will try once more the next time you open the app.",
  retryFailed: "We couldn't sign you up. Please check your connection and try again.",
  rateLimited: 'Too many attempts. Please try again later.',
  cancel: 'Cancel saved sign-up',
  error: 'Could not subscribe just now. Please try again later.',
  subscribed: 'You are subscribed to email updates. Thank you!',
} as const;

export type EmailEventName =
  | 'email_signup_shown'
  | 'email_signup_settings_opened'
  | 'email_signup_submitted'
  | 'email_signup_succeeded'
  | 'email_signup_failed'
  | 'email_signup_fallback_opened'
  | 'email_signup_dismissed';

export const EMAIL_EVENTS: EmailEventName[] = [
  'email_signup_shown', 'email_signup_settings_opened', 'email_signup_submitted', 'email_signup_succeeded',
  'email_signup_failed', 'email_signup_fallback_opened', 'email_signup_dismissed',
];

export interface EmailEvent { name: EmailEventName; at: number; placement?: string; result?: string }

export interface EmailUpdatesState {
  v: 1;
  subscribed: boolean;
  subscribedAt: number | null;
  /** "Not now" hides the card until this time. */
  dismissedUntil: number;
  dismissals: number;
  events: EmailEvent[];
}

export const EMAIL_EVENT_CAP = 100;

export function defaultEmailUpdates(): EmailUpdatesState {
  return { v: 1, subscribed: false, subscribedAt: null, dismissedUntil: 0, dismissals: 0, events: [] };
}

export function normaliseEmailUpdates(raw: unknown): EmailUpdatesState {
  const d = defaultEmailUpdates();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<EmailUpdatesState>;
  return {
    v: 1,
    subscribed: r.subscribed === true,
    subscribedAt: typeof r.subscribedAt === 'number' ? r.subscribedAt : null,
    dismissedUntil: typeof r.dismissedUntil === 'number' ? r.dismissedUntil : 0,
    dismissals: typeof r.dismissals === 'number' ? r.dismissals : 0,
    events: Array.isArray(r.events) ? r.events.filter((e) => e && EMAIL_EVENTS.includes(e.name)).slice(-EMAIL_EVENT_CAP) : [],
  };
}

export async function loadEmailUpdates(store: KeyValueStore): Promise<EmailUpdatesState> {
  try { const raw = await store.getItem(EMAIL_UPDATES_KEY); return raw ? normaliseEmailUpdates(JSON.parse(raw)) : defaultEmailUpdates(); } catch { return defaultEmailUpdates(); }
}

export async function saveEmailUpdates(store: KeyValueStore, s: EmailUpdatesState): Promise<void> {
  try { await store.setItem(EMAIL_UPDATES_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

/** On-device analytics only. Never records the email address. */
export function recordEmailEvent(s: EmailUpdatesState, name: EmailEventName, at: number, extra?: { placement?: string; result?: string }): EmailUpdatesState {
  const e: EmailEvent = { name, at };
  if (extra?.placement) e.placement = extra.placement;
  if (extra?.result) e.result = extra.result;
  return { ...s, events: [...s.events, e].slice(-EMAIL_EVENT_CAP) };
}

export interface EmailCardContext {
  sessions: number;
  now: number;
  onboarding: boolean;
  busy: boolean;
  purchasing: boolean;
}

/** Optional card after the 3rd session; never once subscribed; hidden for 30 days after "Not now". */
export function shouldShowEmailCard(s: EmailUpdatesState, c: EmailCardContext): boolean {
  if (s.subscribed) return false;
  if (c.sessions < EMAIL_MIN_SESSION) return false;
  if (c.now < s.dismissedUntil) return false;
  if (c.onboarding || c.busy || c.purchasing) return false;
  return true;
}

export function dismissEmailCard(s: EmailUpdatesState, now: number): EmailUpdatesState {
  const n = { ...s, dismissedUntil: now + EMAIL_DISMISS_DAYS * DAY_MS, dismissals: s.dismissals + 1 };
  return recordEmailEvent(n, 'email_signup_dismissed', now);
}

export function markEmailSubscribed(s: EmailUpdatesState, now: number): EmailUpdatesState {
  if (s.subscribed) return s;
  return { ...s, subscribed: true, subscribedAt: s.subscribedAt ?? now };
}

export function normaliseEmail(input: string): string {
  return (input ?? '').trim().toLowerCase();
}

export function isValidEmail(input: string): boolean {
  const e = normaliseEmail(input);
  if (!e || e.length > 254) return false;
  return /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/.test(e);
}

export type { FetchLike, SignupOutcome };
export type SubscribeOutcome = SignupOutcome;

export function createEmailSignupClient(store: KeyValueStore, fetchFn?: FetchLike, timeoutMs?: number): SignupClient {
  return createSignupClient({
    store, key: EMAIL_SIGNUP_KEY, endpoint: EMAIL_SUBSCRIBE_URL,
    list: EMAIL_LIST, source: EMAIL_SOURCE, isValid: isValidEmail, fetchFn, timeoutMs,
  });
}

let currentClient: SignupClient | null = null;
const configurationListeners = new Set<() => void>();
export function getEmailSignupClient(): SignupClient | null { return currentClient; }
export function listenEmailSignupClient(listener: () => void): () => void {
  configurationListeners.add(listener);
  return () => { configurationListeners.delete(listener); };
}

/** Starts the single launch retry, if an earlier sign-up could not be sent. */
export function startEmailSignups(store: KeyValueStore, legacySubscribed: boolean): Promise<SubscribeOutcome | null> {
  if (!currentClient) {
    currentClient = createEmailSignupClient(store);
    for (const l of configurationListeners) l();
  }
  const client = currentClient;
  return (async () => {
    try {
      await client.load();
      if (legacySubscribed) {
        await client.cancel();
        const status = client.get()?.status;
        return status ? { kind: status } as SubscribeOutcome : null;
      }
      return await client.retryOnLaunch();
    } catch { return null; }
  })();
}

export async function subscribeByEmail(input: string, fetchFn?: FetchLike, firstName?: string, client: SignupClient | null = currentClient): Promise<SubscribeOutcome> {
  if (!isValidEmail(normaliseEmail(input))) return { kind: 'invalid' };
  if (!client) return { kind: 'error', reason: 'not_ready' };
  return client.submit(normaliseEmail(input), firstName, fetchFn);
}

export function rateLimitMessage(seconds: number | null): string {
  if (!seconds || seconds <= 0) return EMAIL_COPY.rateLimited;
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return 'Too many attempts. Please try again in ' + minutes + (minutes === 1 ? ' minute.' : ' minutes.');
}
