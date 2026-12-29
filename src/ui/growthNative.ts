import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GrowthNative, type NotificationPermission } from '../../modules/growth-native';
import type { KeyValueStore } from './growth';

export const growthStore: KeyValueStore = {
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
};

const native = () => (Platform.OS === 'ios' ? GrowthNative : null);

export async function requestNativeReview(): Promise<boolean> {
  const n = native(); if (!n) return false;
  try { return await n.requestReview(); } catch { return false; }
}

export async function notificationPermission(): Promise<NotificationPermission> {
  const n = native(); if (!n) return 'undetermined';
  try { return await n.notificationPermission(); } catch { return 'undetermined'; }
}

/** Only call after the player taps "Turn on reminders" or switches reminders on in Settings. */
export async function askNotificationPermission(): Promise<boolean> {
  const n = native(); if (!n) return false;
  try { return await n.requestNotificationPermission(); } catch { return false; }
}

/** Weekly reminder, Sunday evening. Local only; tapping it opens the given route. */
export async function scheduleWeeklyReminder(title: string, body: string, route: string): Promise<boolean> {
  const n = native(); if (!n) return false;
  try { return await n.scheduleReminder(1, 18, 0, title, body, route); } catch { return false; }
}

/** Daily reminder at the chosen hour (1.1.0). Local only; tapping it opens the given route. */
export async function scheduleDailyReminder(hour: number, minute: number, title: string, body: string, route: string): Promise<boolean> {
  const n = native(); if (!n || !n.scheduleDailyReminder) return false;
  try { return await n.scheduleDailyReminder(hour, minute, title, body, route); } catch { return false; }
}
export async function cancelDailyReminder(): Promise<void> {
  const n = native(); if (!n || !n.cancelDailyReminder) return;
  try { await n.cancelDailyReminder(); } catch { /* ignore */ }
}

export async function cancelReminders(): Promise<void> {
  const n = native(); if (!n) return;
  try { await n.cancelReminders(); } catch { /* ignore */ }
}

export async function openSystemSettings(): Promise<void> {
  const n = native();
  try { if (n) { await n.openSystemSettings(); return; } await Linking.openSettings(); } catch { /* ignore */ }
}

/** Opens another of our apps in the in-app App Store sheet; falls back to the App Store link. */
export async function openCrossLinkApp(appId: string, url: string): Promise<void> {
  const n = native();
  try { if (n && (await n.openStoreProduct(appId))) return; } catch { /* fall back */ }
  try { await Linking.openURL(url); } catch { /* ignore */ }
}

export async function openWebLink(url: string): Promise<void> { try { await Linking.openURL(url); } catch { /* ignore */ } }

/** Route of a tapped reminder: delivered live, or stored when the tap launched the app. */
export function listenForReminderTaps(onRoute: (route: string) => void): () => void {
  const n = native(); if (!n) return () => undefined;
  n.consumeNotificationRoute().then((r) => { if (r) onRoute(r); }).catch(() => undefined);
  try { const sub = n.addListener('onNotificationTap', (e) => { if (e?.route) { n.consumeNotificationRoute().catch(() => undefined); onRoute(e.route); } }); return () => sub.remove(); } catch { return () => undefined; }
}

/** Opens an https link in the in-app browser; falls back to the system browser. True if either opened. */
export async function openInAppBrowser(url: string): Promise<boolean> {
  const n = native();
  try { if (n?.openInAppBrowser && (await n.openInAppBrowser(url))) return true; } catch { /* fall back */ }
  try { await Linking.openURL(url); return true; } catch { return false; }
}
