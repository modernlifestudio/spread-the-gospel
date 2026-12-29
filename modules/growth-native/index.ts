import { requireOptionalNativeModule } from 'expo-modules-core';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export interface GrowthNativeModule {
  /** Apple's system rating prompt (SKStoreReviewController). Apple decides whether it is actually shown. */
  requestReview(): Promise<boolean>;
  /** Current permission without asking. */
  notificationPermission(): Promise<NotificationPermission>;
  /** Shows the iOS permission dialog. Call only after the player taps "Turn on reminders". */
  requestNotificationPermission(): Promise<boolean>;
  scheduleReminder(weekday: number, hour: number, minute: number, title: string, body: string, route: string): Promise<boolean>;
  cancelReminders(): Promise<boolean>;
  /** 1.1.0 daily reminder. Optional so older native builds keep working. */
  scheduleDailyReminder?(hour: number, minute: number, title: string, body: string, route: string): Promise<boolean>;
  cancelDailyReminder?(): Promise<boolean>;
  /** In-app App Store product sheet (SKStoreProductViewController). False if it could not be shown. */
  openStoreProduct(appId: string): Promise<boolean>;
  openSystemSettings(): Promise<boolean>;
  /** In-app browser (SFSafariViewController) for https links. False if it could not be shown. */
  openInAppBrowser?(url: string): Promise<boolean>;
  /** Route carried by a tapped reminder, once. */
  consumeNotificationRoute(): Promise<string | null>;
  addListener(event: 'onNotificationTap', listener: (e: { route: string }) => void): { remove(): void };
}

/** Null on Android, web, in tests, or in any build without the iOS GrowthNative module. */
export const GrowthNative = requireOptionalNativeModule<GrowthNativeModule>('GrowthNative');
