import ExpoModulesCore
import Foundation
import SafariServices
import StoreKit
import UIKit
import UserNotifications

/// Local-only reminders (no push entitlement, no server), the system rating prompt and the in-app product sheet.
public class GrowthNativeModule: Module {
  static let reminderId = "growth-reminder"
  static let dailyReminderId = "spreadthegospel.daily.reminder"
  static var pendingRoute: String?
  static let taps = GrowthNotificationDelegate()

  public func definition() -> ModuleDefinition {
    Name("GrowthNative")
    Events("onNotificationTap")

    OnCreate {
      UNUserNotificationCenter.current().delegate = GrowthNativeModule.taps
      GrowthNativeModule.taps.onTap = { [weak self] route in
        self?.sendEvent("onNotificationTap", ["route": route])
      }
    }

    AsyncFunction("requestReview") { () -> Bool in
      DispatchQueue.main.async {
        if let scene = GrowthNativeModule.activeScene() {
          SKStoreReviewController.requestReview(in: scene)
        }
      }
      return true
    }

    AsyncFunction("notificationPermission") { (promise: Promise) in
      UNUserNotificationCenter.current().getNotificationSettings { settings in
        switch settings.authorizationStatus {
        case .authorized, .provisional, .ephemeral: promise.resolve("granted")
        case .denied: promise.resolve("denied")
        default: promise.resolve("undetermined")
        }
      }
    }

    AsyncFunction("requestNotificationPermission") { (promise: Promise) in
      UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { granted, _ in
        promise.resolve(granted)
      }
    }

    // weekday: 1 = Sunday ... 7 = Saturday (Calendar convention). Repeats weekly.
    AsyncFunction("scheduleReminder") { (weekday: Int, hour: Int, minute: Int, title: String, body: String, route: String) -> Bool in
      let center = UNUserNotificationCenter.current()
      center.removePendingNotificationRequests(withIdentifiers: [GrowthNativeModule.reminderId])
      let content = UNMutableNotificationContent()
      content.title = title
      content.body = body
      content.sound = UNNotificationSound.default
      content.userInfo = ["route": route]
      var parts = DateComponents()
      parts.weekday = weekday
      parts.hour = hour
      parts.minute = minute
      let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: true)
      center.add(UNNotificationRequest(identifier: GrowthNativeModule.reminderId, content: content, trigger: trigger), withCompletionHandler: nil)
      return true
    }

    // 1.1.0: a daily reminder at the chosen hour, with its own identifier so the weekly reminder is untouched.
    AsyncFunction("scheduleDailyReminder") { (hour: Int, minute: Int, title: String, body: String, route: String) -> Bool in
      let center = UNUserNotificationCenter.current()
      center.removePendingNotificationRequests(withIdentifiers: [GrowthNativeModule.dailyReminderId])
      let content = UNMutableNotificationContent()
      content.title = title
      content.body = body
      content.sound = UNNotificationSound.default
      content.userInfo = ["route": route]
      var parts = DateComponents()
      parts.hour = hour
      parts.minute = minute
      let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: true)
      center.add(UNNotificationRequest(identifier: GrowthNativeModule.dailyReminderId, content: content, trigger: trigger), withCompletionHandler: nil)
      return true
    }

    AsyncFunction("cancelDailyReminder") { () -> Bool in
      UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [GrowthNativeModule.dailyReminderId])
      return true
    }

    AsyncFunction("cancelReminders") { () -> Bool in
      UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [GrowthNativeModule.reminderId])
      return true
    }

    AsyncFunction("openStoreProduct") { (appId: String, promise: Promise) in
      DispatchQueue.main.async {
        guard let id = Int(appId), let root = GrowthNativeModule.topViewController() else { promise.resolve(false); return }
        let sheet = SKStoreProductViewController()
        sheet.loadProduct(withParameters: [SKStoreProductParameterITunesItemIdentifier: NSNumber(value: id)]) { loaded, _ in
          if !loaded { sheet.dismiss(animated: true, completion: nil) }
        }
        root.present(sheet, animated: true) { promise.resolve(true) }
      }
    }

    AsyncFunction("openSystemSettings") { () -> Bool in
      DispatchQueue.main.async {
        if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url, options: [:], completionHandler: nil) }
      }
      return true
    }

    /// In-app browser (SFSafariViewController), used if the email sign-up request cannot be completed directly.
    AsyncFunction("openInAppBrowser") { (url: String, promise: Promise) in
      DispatchQueue.main.async {
        guard let link = URL(string: url), link.scheme == "https", let root = GrowthNativeModule.topViewController() else { promise.resolve(false); return }
        let browser = SFSafariViewController(url: link)
        root.present(browser, animated: true) { promise.resolve(true) }
      }
    }

    AsyncFunction("consumeNotificationRoute") { () -> String? in
      let r = GrowthNativeModule.pendingRoute
      GrowthNativeModule.pendingRoute = nil
      return r
    }
  }

  static func activeScene() -> UIWindowScene? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    return scenes.first(where: { $0.activationState == .foregroundActive }) ?? scenes.first
  }

  static func topViewController() -> UIViewController? {
    let window = activeScene()?.windows.first(where: { $0.isKeyWindow }) ?? activeScene()?.windows.first
    var top = window?.rootViewController
    while let presented = top?.presentedViewController { top = presented }
    return top
  }
}

/// Keeps reminders quiet while the app is open and remembers the route of a tapped reminder.
public class GrowthNotificationDelegate: NSObject, UNUserNotificationCenterDelegate {
  var onTap: ((String) -> Void)?

  public func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
    completionHandler([])
  }

  public func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
    let route = (response.notification.request.content.userInfo["route"] as? String) ?? "play"
    GrowthNativeModule.pendingRoute = route
    onTap?(route)
    completionHandler()
  }
}
