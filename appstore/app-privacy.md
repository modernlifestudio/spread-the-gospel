# App Privacy answers (App Store Connect > App Privacy)

Answer from 1.0.4: **Contact Info → Email Address**, **Linked to You**, **Developer's Advertising or Marketing**. **Not used for tracking.**
This is required even though email sign-up is optional.

Basis:
- Optional email sign-up: the player's email address is sent to Modern Life's own website (modernlife.studio) to send new prayers, games and updates. The app stores the email address on the device only to retry a failed sign-up once on the next launch, and never writes it to analytics; it also stores subscription and dismissal flags.
- No analytics, crash-reporting, advertising or tracking SDKs are in package.json.
- Progress, settings and the unlock flag are stored only on the device (AsyncStorage).
- If the player connects Game Center, achievements and scores are reported to Apple Game Center.
- In-app purchases go through Apple's StoreKit (react-native-iap). Apple processes the payment; the developer receives no personal data from it, so purchase history is not "collected" by the developer.

Privacy manifest (app.json ios.privacyManifests): NSPrivacyTracking false, no tracking domains; NSPrivacyCollectedDataTypeEmailAddress, linked to the user, not tracking, purpose NSPrivacyCollectedDataTypePurposeDeveloperAdvertising; required-reason APIs declared: UserDefaults CA92.1, FileTimestamp C617.1/0A2A.1/3B52.1, SystemBootTime 35F9.1, DiskSpace E174.1/85F4.1.

Privacy Policy URL: https://modernlife.studio/spread-the-gospel-privacy-policy/
Tracking (App Tracking Transparency): not used, no prompt.
