
import sys,json; sys.path.insert(0,'/workspace'); import asc
A='6846736972'; g=asc.get
v=g('/apps/'+A+'/appStoreVersions?limit=5')
for x in v.get('data',[]): print('VER',x['id'],x['attributes']['versionString'],x['attributes']['appStoreState'],x['attributes'].get('releaseType'),x['attributes'].get('copyright'))
print('APP', {k:g('/apps/'+A)['data']['attributes'].get(k) for k in ['name','bundleId','primaryLocale','contentRightsDeclaration']})
ai=g('/apps/'+A+'/appInfos')
for x in ai['data']:
  print('INFO',x['id'],x['attributes'].get('appStoreState'),x['attributes'].get('state'))
  for k in ['primaryCategory','primarySubcategoryOne','primarySubcategoryTwo']:
    print(' ',k,(g('/appInfos/'+x['id']+'/'+k).get('data') or {}).get('id'))
  for l in g('/appInfos/'+x['id']+'/appInfoLocalizations')['data']: print('  LOC',l['id'],l['attributes']['locale'],l['attributes']['name'],l['attributes'].get('subtitle'),l['attributes'].get('privacyPolicyUrl'))
  ar=g('/appInfos/'+x['id']+'/ageRatingDeclaration').get('data'); print('  AGE',ar and ar['id'], ar and ar['attributes'])
if v.get('data'):
  vid=v['data'][0]['id']
  for l in g('/appStoreVersions/'+vid+'/appStoreVersionLocalizations')['data']:
    a=l['attributes']; print('VLOC',l['id'],a['locale'],'kw',(a.get('keywords') or '')[:40],'desc',len(a.get('description') or ''),'promo',len(a.get('promotionalText') or ''),'support',a.get('supportUrl'))
    for s in g('/appStoreVersionLocalizations/'+l['id']+'/appScreenshotSets')['data']:
      n=len(g('/appScreenshotSets/'+s['id']+'/appScreenshots')['data']); print('   SS',s['attributes']['screenshotDisplayType'],n)
  print('BUILD',g('/appStoreVersions/'+vid+'/build').get('data'))
  rd=g('/appStoreVersions/'+vid+'/appStoreReviewDetail').get('data'); print('REVIEWDETAIL', rd and {k:(v if k!='notes' else (v or '')[:60]) for k,v in rd['attributes'].items()})
for p in g('/apps/'+A+'/inAppPurchasesV2?limit=20').get('data',[]):
  a=p['attributes']; print('IAP',p['id'],a['productId'],a['name'],a['state'],a.get('familySharable'))
print('SUBS', [ (s['id'],s['attributes'].get('state')) for s in g('/reviewSubmissions?filter[app]='+A).get('data',[])])
mp=g('/appPriceSchedules/'+A+'/manualPrices?include=appPricePoint&limit=5'); print('APPPRICE', mp.get('errors',[{}])[0].get('detail') if 'errors' in mp else [i['attributes'].get('customerPrice') for i in mp.get('included',[])])
av=g('/apps/'+A+'/appAvailabilityV2'); print('AVAIL', av.get('data',{}).get('attributes') if 'data' in av else av.get('errors',[{}])[0].get('detail'))
bs=g('/builds?filter[app]='+A+'&sort=-uploadedDate&limit=3')
for b in bs['data']: print('BLD',b['id'],b['attributes']['version'],b['attributes']['processingState'],b['attributes'].get('uploadedDate'))

