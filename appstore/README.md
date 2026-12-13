# Spread the Gospel 1.0.0 (4): App Store submission package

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

Screenshot captions (2 to 4 words, white on navy): Light Up the World; Begin in AD 33; Unlock 42 Gifts; Five Eras of History; Send Regional Missions; Choose Wisely; The World Rejoices. Slot 1 is the brightest late-game map so the first three slots read in search.
Preview: opens on a near-full gold map at 2x ("Light Up the World") for the 2-second hook, then AD 33 play and gifts, the Broadcast Era card, a decision event and the victory screen.
Rebuild: npx expo export --platform web --output-dir dist-web; serve it; npx tsx scripts/qa-states-v4.ts; MODE=store|video|qa node scripts/qa-v4.cjs (PW=path to playwright-core, PORT); python3 scripts/compose_screens.py; ffmpeg command in this README's history (commit message); python3 scripts/build_store_metadata.py (run inside appstore/).

## Submission audit (App Review Guidelines)
| Check | Result |
|---|---|
| 2.1 Completeness | Full game, no placeholders. Paywall shows StoreKit's localised price on device; falls back to "Unlock Full Mission" if the store is unreachable. |
| 2.3 Accurate metadata | Copy matches build 4: 5 eras, 42 gifts (16/14/12), 8 cities (4 ancient for The Great Commission), 14 regions, 62 events, 25 feasts, 3 modes, 3 difficulties, ~16 min campaign. Free/paid split stated exactly. "Neural Prayer Links" gift kept out of screenshots and copy. |
| 2.3.7 Screenshots/preview | Real captures of this build (web export of the same React Native code), no device frames or hands; captions only. |
| 3.1.1 IAP | Non-consumable via StoreKit (react-native-iap 12.16.4, same as Pontifex and President Sim). Restore Purchase on the paywall and in Settings. Pending/Ask to Buy and interrupted transactions caught by purchaseUpdatedListener; transactions finished. |
| 3.1.2 | Not a subscription, so no subscription disclosures needed. Terms of Use and Privacy Policy links on the paywall anyway (both HTTP 200). |
| 4.2 Minimum functionality | Rich native game; offline. |
| 5.1.1 Privacy | Privacy Policy URL and in-app summary; Data Not Collected; no ATT. Privacy manifest in app.json. |
| Export compliance | ITSAppUsesNonExemptEncryption false (Info.plist) and usesNonExemptEncryption false. |
| iPad | supportsTablet false: iPhone-only, runs in iPhone compatibility mode on iPad; no iPad screenshots needed. |
| Launch screen | splash.png on navy #0B1E3D (contain), then a parchment loading view until saves load. |
| Links | privacy-policy/, terms/, mailto support: all work. |
| Age rating | 4+ (see age-rating.md for the one judgement call). |
| Wording | Banned-word check passed (scripted); British English. |

## Still to do in App Store Connect (needs Tom's go-ahead; not done)
1. Approve the price (recommended £3.99 / $3.99).
2. Create the non-consumable IAP exactly as in iap.md, set the price, add the review screenshot, turn Family Sharing on if wanted.
3. Build 1.0.0 (4) from main through the GitHub workflow and let it process.
4. On the 1.0 version: paste metadata, add en-US locale, set categories, upload the 6.9-inch and 6.5-inch screenshots and the preview, attach the IAP, select build 4, fill age rating, App Privacy and review notes.
5. Tom plays build 4 in TestFlight, including a sandbox purchase and restore, before submission.

## Privacy policy page (13 Dec 2026, follow-up)
/privacy-policy/ is the Catholic Prayer Life policy, so Spread the Gospel needs its own page at https://modernlife.studio/spread-the-gospel-privacy-policy/. The draft is ready in appstore/privacy-policy-spread-the-gospel.md, with publish-ready HTML in appstore/privacy-page/spread-the-gospel-privacy-policy/index.html, built from the live /president-sim-privacy-policy/ page layout. **Not published yet**: that URL returned 404 at 20:4x UK time, and the add-only publishing method (/workspace/mls-ops/modernlife-studio-add-page-howto.md) was not available. The app and package still point at /privacy-policy/ until the new page returns 200. The Support URL is now https://modernlife.studio/contact/ (HTTP 200).
