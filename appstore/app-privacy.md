# App Privacy answers (App Store Connect > App Privacy)

Answer: **Data Not Collected.**

Basis (checked in code for build 1.0.0 (5)):
- No analytics, crash-reporting, advertising or tracking SDKs are in package.json.
- Progress, settings and the unlock flag are stored only on the device (AsyncStorage).
- In-app purchases go through Apple's StoreKit (react-native-iap). Apple processes the payment; the developer receives no personal data from it, so purchase history is not "collected" by the developer.
- No account, no sign-in, no server.
- Email support is the user's own choice outside the app and is not collected by the app.

Privacy manifest (app.json ios.privacyManifests): NSPrivacyTracking false, no tracking domains, no collected data types; required-reason APIs declared: UserDefaults CA92.1, FileTimestamp C617.1/0A2A.1/3B52.1, SystemBootTime 35F9.1, DiskSpace E174.1/85F4.1.

Privacy Policy URL: https://modernlife.studio/spread-the-gospel-privacy-policy/ (HTTP 200 on 13 Dec 2026).
Tracking (App Tracking Transparency): not used, no prompt.
