/**
 * Optional email updates sign-up (Modern Life Substack list). Shared module: the same file is
 * copied into each app under modules/email-updates. Pure logic plus an injectable fetch, so it
 * can be unit tested without React Native. The email address is sent only to the Substack
 * subscribe endpoint; it is never stored on the device and never written to analytics.
 */

export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export const EMAIL_UPDATES_KEY = 'modernlife-email-updates-v1';

export const SUBSTACK_BASE = 'https://modernlifemagazine.substack.com';
/** Same endpoint Substack's own no-JavaScript embed form posts to. */
export const SUBSTACK_SUBSCRIBE_URL = SUBSTACK_BASE + '/api/v1/free?nojs=true';

export const EMAIL_MIN_SESSION = 3;
export const EMAIL_DISMISS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export const EMAIL_COPY = {
  title: 'Email updates',
  body: 'Get new prayers, games and updates from Modern Life by email.',
  placeholder: 'Your email address',
  consent: 'By subscribing you agree to receive emails from Modern Life. Unsubscribe at any time.',
  subscribe: 'Subscribe',
  notNow: 'Not now',
  close: 'Close',
  invalid: 'Please enter a valid email address.',
  success: 'Thank you. Please check your inbox to confirm your subscription.',
  fallback: 'Please finish subscribing on the page that opened.',
  confirm: 'I have subscribed',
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
  /** The subscription page was opened; the player confirms completion. */
  browserOpened?: boolean;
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
    ...(r.browserOpened === true ? { browserOpened: true } : {}),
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

export function subscribeFallbackUrl(email: string): string {
  return SUBSTACK_BASE + '/subscribe?email=' + encodeURIComponent(normaliseEmail(email));
}

export type SubscribeOutcome =
  | { kind: 'invalid' }
  | { kind: 'subscribed' }
  | { kind: 'fallback'; url: string; reason: string }
  | { kind: 'error'; reason: string };

export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ status: number; url?: string; text(): Promise<string> }>;

/**
 * Primary path: open the Substack subscribe page in the in-app browser.
 * A direct POST is only an optional first attempt. Any failure silently falls through to the browser.
 */
export const DIRECT_ATTEMPT_TIMEOUT_MS = 4000;

export async function subscribeByEmail(input: string, fetchFn: FetchLike | undefined, openFallback: (url: string) => Promise<boolean>, timeoutMs = DIRECT_ATTEMPT_TIMEOUT_MS): Promise<SubscribeOutcome> {
  if (!isValidEmail(input)) return { kind: 'invalid' };
  const email = normaliseEmail(input);
  let reason = 'browser';
  if (fetchFn) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const attempt = async (): Promise<boolean> => {
        const res = await fetchFn(SUBSTACK_SUBSCRIBE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'text/html,application/json' },
          body: 'email=' + encodeURIComponent(email),
        });
        const status = res.status;
        if (status >= 200 && status < 300) {
          let body = '';
          try { body = await res.text(); } catch { body = ''; }
          const bad = /went terribly wrong|captcha|challenge-platform/i.test(body) || /\/error/i.test(res.url ?? '');
          if (!bad) return true;
          reason = 'error_page';
        } else {
          reason = 'http_' + status;
        }
        return false;
      };
      const timeout = new Promise<boolean>((resolve) => { timer = setTimeout(() => { reason = 'timeout'; resolve(false); }, timeoutMs); });
      if (await Promise.race([attempt(), timeout])) return { kind: 'subscribed' };
    } catch {
      reason = 'network';
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }
  const url = subscribeFallbackUrl(email);
  try {
    if (await openFallback(url)) return { kind: 'fallback', url, reason };
  } catch { /* ignore */ }
  return { kind: 'error', reason };
}
