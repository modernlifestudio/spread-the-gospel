import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as GR from '../src/ui/growth';

const DAY = GR.DAY_MS;
const T0 = Date.UTC(2026, 11, 27, 12);

function fresh(sessions = 1): GR.GrowthState {
  let g = GR.startSession(null, T0, false);
  for (let i = 1; i < sessions; i++) g = GR.startSession(g, T0 + i * DAY, false);
  return g;
}
const calmReview = (now = T0 + 10 * DAY): GR.ReviewContext => ({ now, onboarding: false, purchasing: false, busy: false });
const calmNotif = (now = T0 + 10 * DAY): GR.NotifContext => ({ now, onboarding: false, busy: false, purchasing: false });

describe('sessions and first open', () => {
  it('counts cold starts as sessions', () => {
    const g = fresh(3);
    expect(g.sessions).toBe(3);
  });
  it('a return from the background is a new session only after 30 minutes', () => {
    const g = fresh(1);
    expect(GR.resumeSession(g, T0 + 10 * 60 * 1000).sessions).toBe(1);
    expect(GR.resumeSession(g, T0 + 31 * 60 * 1000).sessions).toBe(2);
  });
  it('records first_open once for new installs and not for upgrades', () => {
    const g = fresh(3);
    expect(GR.analyticsSummary(g).first_open).toBe(1);
    const up = GR.startSession(null, T0, true);
    expect(up.upgrade).toBe(true);
    expect(GR.analyticsSummary(up).first_open).toBe(0);
  });
  it('players who already saw the old prompt are not asked again straight away', () => {
    let g = GR.startSession(null, T0, true, true);
    g = GR.startSession(g, T0 + DAY, true); g = GR.startSession(g, T0 + 2 * DAY, true);
    g = GR.markReviewMilestone(g);
    expect(GR.reviewBlockReason(g, calmReview(T0 + 3 * DAY))).toBe('too_soon');
  });
});

describe('review prompt guards', () => {
  it('never asks before a milestone', () => {
    expect(GR.reviewBlockReason(fresh(5), calmReview())).toBe('no_milestone');
  });
  it('never asks before the 3rd session, even after the milestone', () => {
    const m1 = GR.markReviewMilestone(fresh(1));
    expect(GR.reviewBlockReason(m1, calmReview())).toBe('early_session');
    const m2 = GR.markReviewMilestone(fresh(2));
    expect(GR.reviewBlockReason(m2, calmReview())).toBe('early_session');
    const m3 = GR.markReviewMilestone(fresh(3));
    expect(GR.canRequestReview(m3, calmReview())).toBe(true);
  });
  it('never asks during onboarding, a purchase, or while something is open', () => {
    const g = GR.markReviewMilestone(fresh(3));
    expect(GR.reviewBlockReason(g, { ...calmReview(), onboarding: true })).toBe('onboarding');
    expect(GR.reviewBlockReason(g, { ...calmReview(), purchasing: true })).toBe('purchasing');
    expect(GR.reviewBlockReason(g, { ...calmReview(), busy: true })).toBe('busy');
  });
  it('caps requests at 3 per rolling 365 days and keeps 120 days between them', () => {
    let g = GR.markReviewMilestone(fresh(3));
    const t1 = T0 + 10 * DAY;
    g = GR.recordReviewRequest(g, t1);
    g = { ...g, sessionPrompt: 'none' };
    expect(GR.reviewBlockReason(g, calmReview(t1 + 100 * DAY))).toBe('too_soon');
    const t2 = t1 + 121 * DAY;
    expect(GR.canRequestReview(g, calmReview(t2))).toBe(true);
    g = GR.recordReviewRequest(g, t2);
    const t3 = t2 + 121 * DAY;
    g = { ...g, sessionPrompt: 'none' };
    expect(GR.canRequestReview(g, calmReview(t3))).toBe(true);
    g = GR.recordReviewRequest(g, t3);
    g = { ...g, sessionPrompt: 'none' };
    const t4 = t3 + 121 * DAY; // t4 - t1 < 365 days
    expect(t4 - t1).toBeLessThan(365 * DAY);
    expect(GR.reviewBlockReason(g, calmReview(t4))).toBe('year_cap');
    expect(GR.canRequestReview(g, calmReview(t1 + 366 * DAY))).toBe(true);
  });
  it('allows only one prompt per session and lets the notification offer go first', () => {
    let g = GR.markReviewMilestone(fresh(3));
    expect(GR.reviewBlockReason(g, { ...calmReview(), notificationOfferDue: true })).toBe('notification_first');
    g = GR.recordNotificationOffer(g, T0);
    expect(GR.reviewBlockReason(g, calmReview())).toBe('prompt_this_session');
  });
  it('records review_prompt_shown when the native prompt is requested', () => {
    const g = GR.recordReviewRequest(GR.markReviewMilestone(fresh(3)), T0);
    expect(GR.analyticsSummary(g).review_prompt_shown).toBe(1);
  });
  it('the app calls the native StoreKit prompt and keeps the write-review link', () => {
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).toContain('requestNativeReview()');
    expect(app).toContain('https://apps.apple.com/app/id6846736972?action=write-review');
    expect(app).not.toMatch(/do you (like|enjoy)/i);
    const swift = readFileSync('modules/growth-native/ios/GrowthNativeModule.swift', 'utf8');
    expect(swift).toContain('SKStoreReviewController.requestReview(in: scene)');
  });
});

describe('notification pre-prompt timing and cooldowns', () => {
  it('is not offered before something useful is completed, in onboarding, or in the first session', () => {
    const g = fresh(2);
    expect(GR.shouldOfferNotifications(g, calmNotif())).toBe(false);
    const m = GR.markNotificationMilestone(g);
    expect(GR.shouldOfferNotifications(m, calmNotif())).toBe(true);
    expect(GR.shouldOfferNotifications(m, { ...calmNotif(), onboarding: true })).toBe(false);
    expect(GR.shouldOfferNotifications(m, { ...calmNotif(), busy: true })).toBe(false);
    expect(GR.shouldOfferNotifications(GR.markNotificationMilestone(fresh(1)), calmNotif())).toBe(false);
  });
  it('"Not now" hides the offer for 14 days, and there are at most two automatic offers', () => {
    let g = GR.markNotificationMilestone(fresh(2));
    g = GR.recordNotificationOffer(g, T0);
    g = GR.declineNotificationOffer(g, T0);
    g = { ...g, sessionPrompt: 'none' };
    expect(GR.shouldOfferNotifications(g, calmNotif(T0 + 13 * DAY))).toBe(false);
    expect(GR.shouldOfferNotifications(g, calmNotif(T0 + 14 * DAY))).toBe(true);
    g = GR.recordNotificationOffer(g, T0 + 14 * DAY);
    g = GR.declineNotificationOffer(g, T0 + 14 * DAY);
    g = { ...g, sessionPrompt: 'none' };
    expect(GR.shouldOfferNotifications(g, calmNotif(T0 + 60 * DAY))).toBe(false);
  });
  it('is not offered again once answered or when permission was decided', () => {
    let g = GR.markNotificationMilestone(fresh(3));
    const granted = GR.recordNotificationPermission(g, true, T0, 'card');
    expect(GR.shouldOfferNotifications({ ...granted, sessionPrompt: 'none' }, calmNotif())).toBe(false);
    const denied = GR.recordNotificationPermission(g, false, T0, 'card');
    expect(GR.shouldOfferNotifications({ ...denied, sessionPrompt: 'none' }, calmNotif())).toBe(false);
  });
  it('the iOS dialog is only requested from a user tap, and Settings recovers a denial', () => {
    expect(GR.settingsEnableAction('granted')).toBe('schedule');
    expect(GR.settingsEnableAction('undetermined')).toBe('ask_system');
    expect(GR.settingsEnableAction('denied')).toBe('open_settings');
    const app = readFileSync('App.tsx', 'utf8');
    const calls = app.split('\n').filter((l) => l.includes('askNotificationPermission()'));
    expect(calls.length).toBe(3); expect(app).toContain('testID="daily-reminder-yes"');
    expect(app).toContain('testID="toggle-reminders"');
    expect(app).toContain('testID="reminder-card"');
  });
  it('records notification prompt events locally', () => {
    let g = GR.recordNotificationOffer(GR.markNotificationMilestone(fresh(2)), T0);
    g = GR.recordNotificationPermission(g, true, T0, 'card');
    const s = GR.analyticsSummary(g);
    expect(s.notification_prompt_shown).toBe(1);
    expect(s.notification_permission_result).toBe(1);
  });
});

describe('deep links', () => {
  const cases: [string, GR.DeepLinkRoute][] = [
    ['spreadthegospel://play', { route: 'play' }],
    ['spreadthegospel://setup', { route: 'setup' }],
    ['spreadthegospel://setup/modern', { route: 'setup', scenario: 'modern' }],
    ['spreadthegospel://setup/renewal', { route: 'setup', scenario: 'renewal' }],
    ['spreadthegospel://setup/unknown', { route: 'setup' }],
    ['spreadthegospel://start/rome', { route: 'start', origin: 'rome' }],
    ['spreadthegospel://start/atlantis', { route: 'setup' }],
    ['spreadthegospel://map', { route: 'map' }],
    ['spreadthegospel://regions', { route: 'regions' }],
    ['spreadthegospel://region/southAsia', { route: 'region', id: 'southAsia' }],
    ['spreadthegospel://region/nowhere', { route: 'regions' }],
    ['spreadthegospel://gifts/mercy', { route: 'gifts', tree: 'mercy' }],
    ['spreadthegospel://gifts/paths', { route: 'gifts', tree: 'paths' }],
    ['spreadthegospel://chronicle', { route: 'chronicle' }],
    ['spreadthegospel://unlock', { route: 'unlock' }],
    ['spreadthegospel://play?ppid=abc', { route: 'play' }],
    ['spreadthegospel://nope', { route: 'home' }],
    ['spreadthegospel://map/extra/deep', { route: 'home' }],
    ['https://example.com/map', { route: 'home' }],
  ];
  it.each(cases)('%s', (url, expected) => { expect(GR.parseDeepLink(url)).toEqual(expected); });
  it('handles empty input', () => { expect(GR.parseDeepLink(null)).toEqual({ route: 'home' }); });
  it('the app listens for cold and warm links and never starts or overwrites a game from a link', () => {
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).toContain('Linking.getInitialURL()');
    expect(app).toContain("Linking.addEventListener('url'");
    const body = app.slice(app.indexOf('const applyLink'), app.indexOf('const queueLink'));
    expect(body).not.toContain('E.newGame');
    expect(body).not.toContain('start(');
    expect(body).not.toContain('saveRun(null)');
    expect(JSON.parse(readFileSync('app.json', 'utf8')).expo.scheme).toBe('spreadthegospel');
  });
});

describe('cross-links and brand separation', () => {
  it('links to the Catholic apps and Modern Life Studio, with Catholic Family hidden', () => {
    const ids = GR.crossLinks().map((x) => x.id);
    expect(ids).toEqual(['prayer_life', 'pontifex', 'prayer_life_web', 'pontifex_web', 'stg_web', 'catholic_books', 'modern_life']);
    expect(GR.SHOW_CATHOLIC_FAMILY).toBe(false);
    expect(GR.crossLinks(true).map((x) => x.id)).toContain('catholic_family');
  });
  it('never links to President Sim or Housekeeping Club', () => {
    const all = JSON.stringify(GR.crossLinks(true)) + JSON.stringify(GR.crossLinks());
    expect(all).not.toContain('6846552727');
    expect(all.toLowerCase()).not.toContain('president');
    expect(all.toLowerCase()).not.toContain('housekeeping');
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).not.toContain('6846552727');
    expect(app.toLowerCase()).not.toContain('housekeeping');
    expect(app).not.toMatch(/president sim/i);
  });
  it('uses the in-app App Store sheet for app links', () => {
    const swift = readFileSync('modules/growth-native/ios/GrowthNativeModule.swift', 'utf8');
    expect(swift).toContain('SKStoreProductViewController');
  });
});

describe('share links', () => {
  it('uses the plain App Store link and supports CPP ppid links', () => {
    expect(GR.storeLink()).toBe('https://apps.apple.com/app/id6846736972');
    expect(GR.storeLink('0a1b2c3d-1111-2222-3333-444455556666')).toBe('https://apps.apple.com/app/id6846736972?ppid=0a1b2c3d-1111-2222-3333-444455556666');
    expect(GR.shareMessage('Hello', 'map')).toContain('https://apps.apple.com/app/id6846736972');
  });
  it('sharing gives no rewards', () => {
    const app = readFileSync('App.tsx', 'utf8');
    const share = app.slice(app.indexOf('const share ='), app.indexOf('const rate ='));
    expect(share).not.toMatch(/grace|reward/i);
  });
});

describe('on-device analytics', () => {
  it('records the required events and caps stored events at 500', () => {
    let g = fresh(1);
    for (const n of ['onboarding_complete', 'paywall_view', 'purchase', 'share_tap', 'review_prompt_shown'] as GR.AnalyticsEventName[]) g = GR.track(g, n, T0);
    const s = GR.analyticsSummary(g);
    for (const n of ['first_open', 'onboarding_complete', 'paywall_view', 'purchase', 'share_tap', 'review_prompt_shown'] as GR.AnalyticsEventName[]) expect(s[n]).toBe(1);
    for (let i = 0; i < 600; i++) g = GR.track(g, 'share_tap', T0);
    expect(g.events.length).toBe(GR.ANALYTICS_CAP);
  });
  it('drops free-text properties', () => {
    const g = GR.track(fresh(1), 'share_tap', T0, { placement: 'Tom Cox wrote this', route: 'map' });
    expect(g.events[g.events.length - 1].props).toEqual({ route: 'map' });
  });
  it('onboarding completion is recorded once', () => {
    let g = GR.markOnboardingComplete(fresh(1), T0);
    g = GR.markOnboardingComplete(g, T0);
    expect(GR.analyticsSummary(g).onboarding_complete).toBe(1);
  });
  it('stores locally only, with no analytics SDK or network call', () => {
    const src = readFileSync('src/ui/growth.ts', 'utf8') + readFileSync('src/ui/growthNative.ts', 'utf8');
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|amplitude|segment\.io|firebase|mixpanel|posthog/i);
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(Object.keys(pkg.dependencies).some((d) => /amplitude|segment\.io|firebase|mixpanel|posthog|sentry/i.test(d))).toBe(false);
    const manifest = JSON.parse(readFileSync('app.json', 'utf8')).expo.ios.privacyManifests;
    expect(manifest.NSPrivacyCollectedDataTypes).toEqual([{
      NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeEmailAddress',
      NSPrivacyCollectedDataTypeLinked: true,
      NSPrivacyCollectedDataTypeTracking: false,
      NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeDeveloperAdvertising'],
    }]);
    expect(manifest.NSPrivacyTracking).toBe(false);
  });
  it('round-trips through local storage', async () => {
    const mem = new Map<string, string>();
    const store = { getItem: async (k: string) => mem.get(k) ?? null, setItem: async (k: string, v: string) => { mem.set(k, v); } };
    const g = GR.markReviewMilestone(fresh(2));
    await GR.saveGrowth(store, g);
    expect(await GR.loadGrowth(store)).toEqual(g);
  });
});

describe('zero AI wording', () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|json|swift)$/.test(f)) files.push(p); } };
  walk('src'); walk('modules');
  it('no user-facing source mentions AI, artificial intelligence or chatbot', () => {
    const bad = /\bAI\b|artificial intelligence|chatbot/i;
    const hits = ['App.tsx', 'app.json', ...files].filter((f) => bad.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});
