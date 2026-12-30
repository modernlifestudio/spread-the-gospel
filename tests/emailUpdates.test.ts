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
  it('has a permanent Settings entry and discloses email sign-up in the privacy text', () => {
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).toContain('testID="settings-email-updates"');
    expect(app).toContain('If you choose to sign up for email updates');
    expect(app).not.toContain('does not collect, sell or share personal data');
  });
});
