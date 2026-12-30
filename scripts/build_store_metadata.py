import re, json
meta = {
 'name': 'Spread the Gospel: Mission',
 'subtitle': 'Christian World Strategy Game',
 'keywords_en-GB': 'catholic,church,saints,history,simulator,evangelisation,map,pope,religion,rome,prayer,holy,peace',
 'keywords_en-US': 'bible,faith,missionary,jesus,apostles,evangelism,offline,jerusalem,scripture,god,grace',
 'promo': 'From AD 33 to radio, the internet and beyond: carry the Gospel through five eras of history and light up every region of the world.',
 'whats_new': 'New: Daily Saint Quiz brings one short quiz a day about a saint, the same for everyone, with a streak and a share card. Weekly World Race challenges you to light the whole world fastest each week, with a family challenge: share your result by link or code and compare progress on this week's board. You can now optionally sign up for new prayers, games and updates from Modern Life by email, whenever you like in Settings. Game Center now offers sign-in after your first achievement or when you open Game Center, and keeps the progress you earn before then.',
}
desc = open('description.txt').read().strip()
limits = {'name':30,'subtitle':30,'keywords_en-GB':100,'keywords_en-US':100,'promo':170,'whats_new':4000}
checks=[(k,len(v),limits[k],len(v)<=limits[k]) for k,v in meta.items()]
checks.append(('description',len(desc),4000,len(desc)<=4000))
iap = {'reference_name':'Full Mission Unlock','product_id':'com.modernlifestudio.spreadthegospel.fullunlock','type':'Non-Consumable','display_name':'Full Mission Unlock','description':'Every era of history, Age of Renewal and Apostle mode'}
checks.append(('iap_display_name',len(iap['display_name']),30,len(iap['display_name'])<=30))
checks.append(('iap_description',len(iap['description']),55,len(iap['description'])<=55))
alltext=' '.join(list(meta.values())+[desc]+list(iap.values()))
for f in ['review-notes.md','featuring-nomination.md','age-rating.md','app-privacy.md']: alltext += open(f).read()
assert not re.search(r'\bAI\b', alltext), 'AI word found'
for k in ['keywords_en-GB','keywords_en-US']:
    ws=meta[k].split(','); assert len(ws)==len(set(ws)) and ', ' not in meta[k]
    for w in ws: assert w not in (meta['name']+' '+meta['subtitle']).lower().replace(':','').split(), w
assert all(c[3] for c in checks), checks
L=['# Spread the Gospel 1.0.0 (9): App Store metadata (en-GB primary, add en-US)\n','Paste-ready; generated and checked by scripts/build_store_metadata.py. Category: Games, subcategories Strategy and Simulation; secondary Education.\n',
'## Name (both locales)\n'+meta['name']+'\n','## Subtitle (both locales)\n'+meta['subtitle']+'\n','## Keywords, en-GB\n'+meta['keywords_en-GB']+'\n','## Keywords, en-US\n'+meta['keywords_en-US']+'\n',
'## Promotional text (both locales)\n'+meta['promo']+'\n','## Description (both locales; same text as description.txt)\n'+desc+'\n',
"## What's New (both locales)\n"+meta['whats_new']+"\n\nApple does not show What's New on a first version; keep it ready for 1.0.1.\n",
'## URLs\n- Support URL: https://modernlife.studio/contact/ (HTTP 200 on 13 Dec 2026; email hello@modernlife.studio)\n- Privacy Policy URL: https://modernlife.studio/spread-the-gospel-privacy-policy/ (HTTP 200 on 13 Dec 2026)\n- Terms: https://modernlife.studio/terms/ (HTTP 200 on 13 Dec 2026)\n- Copyright: 2026 Modern Life Studio\n',
'## Verification\n| Field | Length | Limit | OK |\n|---|---|---|---|']+['| %s | %d | %d | %s |'%c for c in checks]+['\nAlso checked: the banned-word check passed across the package, no space after commas, no duplicate keywords, no keyword repeats a name or subtitle word.']
open('metadata.md','w').write('\n'.join(L)+'\n')
I=['# In-app purchase: Full Mission Unlock (App Store Connect)\n','| Field | Value |','|---|---|','| Type | Non-Consumable |',
'| Reference name | '+iap['reference_name']+' |','| Product ID | '+iap['product_id']+' (must match src/engine/entitlements.ts exactly) |',
'| Display name (%d/30) | %s |'%(len(iap['display_name']),iap['display_name']),'| Description (%d/55) | %s |'%(len(iap['description']),iap['description']),
"| Price | £0.99 (UK) / $0.99 (US), set by Tom on 15 Dec 2026 (replaces £1.99). The app itself is free to download. |",'| Family Sharing | Recommended on (store copy does not claim it, so either is safe) |','| Availability | All territories the app is in |',
'| App Review screenshot | appstore/iap-review-screenshot.png (the real in-game unlock screen at AD 500, build 9) |',
'| Review notes | The unlock screen appears when a Great Commission run reaches AD 1900 (the start of Era 3), or at once by tapping Apostle difficulty or Age of Renewal on the mission screen, or Settings > See Full Mission Unlock. Restore Purchase is on that screen and in Settings. |',
'\nThis is the app\'s first IAP, so it must be attached to the 1.0 version page (In-App Purchases and Subscriptions section) and submitted with it.\n',
'## What it unlocks (matches the code)\n- Eras 3 to 5 of The Great Commission: Broadcast, Digital and Future Horizon (a free run pauses on the unlock screen at AD 1900; progress is saved)\n- Age of Renewal mission\n- Apostle difficulty\n\nFree: Quick Modern Run, and Eras 1 and 2 of The Great Commission, the Early Church and Christendom and Print, AD 33 to 1900 (about 7.5 minutes at normal speed), on Pilgrim and Missionary. A full free win is possible in the Quick Modern Run.']
open('iap.md','w').write('\n'.join(I)+'\n')
json.dump({'metadata':meta,'description':desc,'iap':iap,'checks':checks},open('metadata.json','w'),indent=1,ensure_ascii=False)
for c in checks: print(c)
