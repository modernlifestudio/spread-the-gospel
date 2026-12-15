# Spread the Gospel 1.0.0 (9): App Store submission package

Prepared 13 Dec 2026 (UK time). Nothing has been created or changed in App Store Connect (ASC), no build has been triggered and nothing has been submitted.

## Files
| What | Path |
|---|---|
| Name, subtitle, keywords (GB 97/100, US 98/100), promo, description, What's New, URLs, length checks | appstore/metadata.md (+ metadata.json, description.txt) |
| IAP reference name, product ID, display name, 53/55-char description, review notes | appstore/iap.md, appstore/iap-review-screenshot.png |
| App Review notes | appstore/review-notes.md |
| Age rating answers (4+) | appstore/age-rating.md |
| App Privacy answers (Data Not Collected) | appstore/app-privacy.md |
| Featuring nomination | appstore/featuring-nomination.md |
| 6.9-inch screenshots, 7 x 1320x2868 | appstore/screenshots/6.9/ |
| 6.5-inch screenshots, 7 x 1284x2778 | appstore/screenshots/6.5/ |
| App Preview, 22.7 s, 886x1920, H.264 30 fps + silent stereo AAC | appstore/preview/app-preview-886x1920.mp4 (poster: preview/poster-frame.png) |
| Raw captures (real web export of this build) | appstore/raw/ |

Screenshot captions (2 to 4 words, white on navy): Light Up the World; Begin in AD 33; Unlock 57 Gifts (regenerated from build 9 on 15 Dec 2026); Five Eras of History; Send Regional Missions; Choose Wisely; The World Rejoices. Slot 1 is the brightest late-game map so the first three slots read in search.
Preview: opens on a near-full gold map at 2x ("Light Up the World") for the 2-second hook, then AD 33 play and gifts, the Broadcast Era card, a decision event and the victory screen.
Rebuild: npx expo export --platform web --output-dir dist-web; serve it; npx tsx scripts/qa-states-v4.ts; MODE=store|video|qa node scripts/qa-v4.cjs (PW=path to playwright-core, PORT); python3 scripts/compose_screens.py; ffmpeg command in this README's history (commit message); python3 scripts/build_store_metadata.py (run inside appstore/).

## Submission audit (App Review Guidelines)
| Check | Result |
|---|---|
| 2.1 Completeness | Full game, no placeholders. Paywall shows StoreKit's localised price on device; falls back to "Unlock Full Mission" if the store is unreachable. |
| 2.3 Accurate metadata | Copy matches build 7: 5 eras, 57 gifts (16/14/12 plus 15 Paths), 8 cities (4 ancient for The Great Commission), 14 regions, 84 events (incl. 22 opposing forces), 25 feasts, 3 modes, 3 difficulties, ~20 min campaign. Free/paid split stated exactly. "Neural Prayer Links" gift kept out of screenshots and copy. |
| 2.3.7 Screenshots/preview | Real captures of this build (web export of the same React Native code), no device frames or hands; captions only. |
| 3.1.1 IAP | Non-consumable via StoreKit (react-native-iap 12.16.4, same as Pontifex and President Sim). Restore Purchase on the paywall and in Settings. Pending/Ask to Buy and interrupted transactions caught by purchaseUpdatedListener; transactions finished. |
| 3.1.2 | Not a subscription, so no subscription disclosures needed. Terms of Use and Privacy Policy links on the paywall anyway (both HTTP 200). |
| 4.2 Minimum functionality | Rich native game; offline. |
| 5.1.1 Privacy | Privacy Policy URL and in-app summary; Data Not Collected; no ATT. Privacy manifest in app.json. |
| Export compliance | ITSAppUsesNonExemptEncryption false (Info.plist) and usesNonExemptEncryption false. |
| iPad | supportsTablet false: iPhone-only, runs in iPhone compatibility mode on iPad; no iPad screenshots needed. |
| Launch screen | splash.png on navy #0B1E3D (contain), then a parchment loading view until saves load. |
| Links | spread-the-gospel-privacy-policy/ (HTTP 200, 13 Dec 2026), terms/, contact/ (Support URL, HTTP 200), mailto support: all work. |
| Age rating | 4+ (see age-rating.md for the one judgement call). |
| Wording | Banned-word check passed (scripted); British English. |

## App Store Connect state (15 Dec 2026, build 9, set through the ASC API)
Tom's changes of 15 Dec: only Era 1 (AD 33 to 500) is free, the unlock card appears at AD 500, Full Mission Unlock is £0.99 / $0.99 (app free to download).
Done and verified by API read-back: build 9 uploaded (EAS, modernlifestudio account), VALID, internal TestFlight only (Team (Expo), internal state IN_BETA_TESTING; external untouched) and attached to version 1.0; release AFTER_APPROVAL (automatic); copyright 2026 Modern Life Studio; name, subtitle, privacy URL (en-GB, en-US); description, keywords, promo, support and marketing URLs (en-GB, en-US); categories Games > Strategy, Simulation, secondary Education; age rating answers (all None/No incl. Location Sharing and Dating = No); content rights; review contact and notes; app price free with GBR base; availability all 175 territories; 7 screenshots each for 6.9-inch and 6.5-inch in both locales (all COMPLETE); IAP fullunlock priced £0.99 GBR / $0.99 USA manual, all territories, new review screenshot (AD 500 unlock screen, 1290x2796, COMPLETE), review note updated. Family Sharing left off. App Preview not uploaded (optional; it shows build 7 play).
Web-only steps left (the API refuses them): China mainland App Compliance Security Assessment and AIGC questions; App Privacy publish (Data Not Collected); tick Full Mission Unlock on the 1.0 version page (Apple: the first non-consumable must be submitted with a version); then Add for Review and Submit. An empty draft review submission (da9046be-af70-43e9-920f-81c11f48a3d5) was created by an API probe and could not be cancelled; the web flow reuses it.

## Privacy policy page (13 Dec 2026, build 5)
https://modernlife.studio/spread-the-gospel-privacy-policy/ is live (HTTP 200, byte-identical to appstore/privacy-page/spread-the-gospel-privacy-policy/index.html). It was added with the add-only method: branch site-spread-the-gospel-privacy-policy of modernlifestudio/spread-the-gospel cloned into the new folder with hosting_git_deploy-website-repository. The site listing went from 542 to 544 entries, adding only that folder and its index.html. The home page, /privacy-policy/, /terms/, /contact/, /president-sim-privacy-policy/ and all 83 sitemap URLs still return 200 and are byte-identical to before. App.tsx, description.txt, metadata and app-privacy.md now link to the new page.
