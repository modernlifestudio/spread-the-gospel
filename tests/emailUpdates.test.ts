import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'fs';
import * as EU from '../modules/email-updates/emailUpdates';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 29, 12);
const ctx = (sessions = 3, now = T0): EU.EmailCardContext => ({ sessions, now, onboarding: false, busy: false, purchasing: false });
function memory() {
  const data = new Map<string, string>();
  return { data, getItem: async (k: string) => data.get(k) ?? null, setItem: async (k: string, v: string) => { data.set(k, v); } };
}

describe('email updates eligibility', () => {
  it('offers the card from the third session, never before', () => {
    const s = EU.defaultEmailUpdates();
    for (const n of [0, 1, 2]) expect(EU.shouldShowEmailCard(s, ctx(n))).toBe(false);
    expect(EU.shouldShowEmailCard(s, ctx(3))).toBe(true);
    expect(EU.shouldShowEmailCard(s, ctx(10))).toBe(true);
  });

  it('stays hidden during onboarding, interruptions and purchases', () => {
    const s = EU.defaultEmailUpdates();
    for (const flag of ['onboarding', 'busy', 'purchasing'] as const) {
      expect(EU.shouldShowEmailCard(s, { ...ctx(), [flag]: true })).toBe(false);
    }
  });

  it('"Not now" snoozes for exactly 30 days and survives a restart', async () => {
    const store = memory();
    const d = EU.dismissEmailCard(EU.defaultEmailUpdates(), T0);
    await EU.saveEmailUpdates(store, d);
    const loaded = await EU.loadEmailUpdates(store);
    expect(loaded.dismissedUntil).toBe(T0 + 30 * DAY);
    expect(EU.shouldShowEmailCard(loaded, ctx(3, T0))).toBe(false);
    expect(EU.shouldShowEmailCard(loaded, ctx(4, T0 + 30 * DAY - 1))).toBe(false);
    expect(EU.shouldShowEmailCard(loaded, ctx(4, T0 + 30 * DAY))).toBe(true);
    const again = EU.dismissEmailCard(loaded, T0 + 31 * DAY);
    expect(again.dismissals).toBe(2);
    expect(EU.shouldShowEmailCard(again, ctx(5, T0 + 60 * DAY))).toBe(false);
    expect(EU.shouldShowEmailCard(again, ctx(5, T0 + 61 * DAY))).toBe(true);
  });

  it('never shows the card again once subscribed', async () => {
    const store = memory();
    await EU.saveEmailUpdates(store, EU.markEmailSubscribed(EU.defaultEmailUpdates(), T0));
    const loaded = await EU.loadEmailUpdates(store);
    expect(EU.shouldShowEmailCard(loaded, ctx(3))).toBe(false);
    expect(EU.shouldShowEmailCard(loaded, ctx(100, T0 + 3650 * DAY))).toBe(false);
  });

  it('handles missing or corrupt stored state', async () => {
    const store = memory();
    expect(await EU.loadEmailUpdates(store)).toEqual(EU.defaultEmailUpdates());
    store.data.set(EU.EMAIL_UPDATES_KEY, '{bad');
    expect(await EU.loadEmailUpdates(store)).toEqual(EU.defaultEmailUpdates());
  });
});

describe('Modern Life subscription', () => {
  it('opens the encoded Modern Life subscribe page in the browser by default', async () => {
    const open = vi.fn(async () => true);
    const out = await EU.subscribeByEmail('  Mary+News@Example.co.uk ', undefined, open);
    const url = 'https://modernlifemagazine.substack.com/subscribe?email=mary%2Bnews%40example.co.uk';
    expect(open).toHaveBeenCalledWith(url);
    expect(out).toMatchObject({ kind: 'fallback', url });
    expect(new URL(url).searchParams.get('email')).toBe('mary+news@example.co.uk');
  });

  it('does not send or open anything for an invalid address', async () => {
    const open = vi.fn(async () => true);
    const post = vi.fn();
    expect(await EU.subscribeByEmail('not-an-email', post, open)).toEqual({ kind: 'invalid' });
    expect(post).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });

  it.each([403, 400, 422, 500])('silently falls through to the browser after HTTP %i', async (status) => {
    const open = vi.fn(async () => true);
    const post = vi.fn(async () => ({ status, text: async () => '' }));
    const out = await EU.subscribeByEmail('a@example.com', post, open);
    expect(post).toHaveBeenCalledTimes(1);
    expect(out).toMatchObject({ kind: 'fallback', url: EU.subscribeFallbackUrl('a@example.com') });
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('falls through on network errors and timeouts', async () => {
    const open = vi.fn(async () => true);
    expect((await EU.subscribeByEmail('a@example.com', async () => { throw new Error('offline'); }, open)).kind).toBe('fallback');
    expect((await EU.subscribeByEmail('a@example.com', () => new Promise(() => undefined), open, 5)).kind).toBe('fallback');
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('records a successful optional direct attempt and reports when the browser cannot open', async () => {
    const open = vi.fn(async () => false);
    expect(await EU.subscribeByEmail('a@example.com', async () => ({ status: 200, text: async () => '' }), open)).toEqual({ kind: 'subscribed' });
    expect(open).not.toHaveBeenCalled();
    expect((await EU.subscribeByEmail('a@example.com', undefined, open)).kind).toBe('error');
  });

  it('has a permanent Settings entry and discloses email sign-up in the privacy text', () => {
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).toContain('testID="settings-email-updates"');
    expect(app).toContain('If you choose to sign up for email updates');
    expect(app).not.toContain('does not collect, sell or share personal data');
  });
});
