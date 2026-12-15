
import sys,json,requests,hashlib,os,glob,time; sys.path.insert(0,'/workspace'); import asc
V='17d3fbdf-47be-42ae-8e18-3bebf1a9dc52'; I='6846855249'; g=asc.get; s=asc.send
V2=asc.B.replace('/v1','/v2'); P='/workspace/lux-mundi-game/appstore/'
def up(kind, rel, relid, f, attrs_type):
  b=open(f,'rb').read()
  c,j=s('POST','/'+kind,{'data':{'type':kind,'attributes':{'fileName':os.path.basename(f),'fileSize':len(b)},'relationships':{rel:{'data':{'type':attrs_type,'id':relid}}}}})
  if c>=300: print('ERR',f,json.dumps(j)[:400]); return
  a=j['data']['id']
  for op in j['data']['attributes']['uploadOperations']:
    requests.request(op['method'],op['url'],headers={h['name']:h['value'] for h in op['requestHeaders']},data=b[op['offset']:op['offset']+op['length']])
  c2,j2=s('PATCH','/'+kind+'/'+a,{'data':{'type':kind,'id':a,'attributes':{'uploaded':True,'sourceFileChecksum':hashlib.md5(b).hexdigest()}}})
  print(kind,os.path.basename(f),c2)
# IAP review screenshot
old=requests.get(V2+'/inAppPurchases/'+I+'/appStoreReviewScreenshot',headers=asc.h()).json().get('data')
if old: print('del old iap shot', s('DELETE','/inAppPurchaseAppStoreReviewScreenshots/'+old['id'],{})[0])
up('inAppPurchaseAppStoreReviewScreenshots','inAppPurchaseV2',I,P+'iap-review-screenshot.png','inAppPurchases')
vl={l['attributes']['locale']:l['id'] for l in g('/appStoreVersions/'+V+'/appStoreVersionLocalizations')['data']}
for loc in ['en-GB','en-US']:
  L=vl[loc]
  sets={x['attributes']['screenshotDisplayType']:x['id'] for x in g('/appStoreVersionLocalizations/'+L+'/appScreenshotSets')['data']}
  for dt,d in [('APP_IPHONE_67','6.9'),('APP_IPHONE_65','6.5')]:
    sid=sets.get(dt)
    if not sid:
      c,j=s('POST','/appScreenshotSets',{'data':{'type':'appScreenshotSets','attributes':{'screenshotDisplayType':dt},'relationships':{'appStoreVersionLocalization':{'data':{'type':'appStoreVersionLocalizations','id':L}}}}}); sid=j['data']['id']
    for o in g('/appScreenshotSets/'+sid+'/appScreenshots')['data']: s('DELETE','/appScreenshots/'+o['id'],{})
    for f in sorted(glob.glob(P+'screenshots/'+d+'/*.png')): up('appScreenshots','appScreenshotSet',sid,f,'appScreenshotSets')
time.sleep(30)
for loc in ['en-GB','en-US']:
  for x in g('/appStoreVersionLocalizations/'+vl[loc]+'/appScreenshotSets')['data']:
    st=[y['attributes']['assetDeliveryState']['state'] for y in g('/appScreenshotSets/'+x['id']+'/appScreenshots')['data']]
    print('STATE',loc,x['attributes']['screenshotDisplayType'],st)
x=requests.get(V2+'/inAppPurchases/'+I+'/appStoreReviewScreenshot',headers=asc.h()).json().get('data'); print('IAPSHOT', x and x['attributes']['assetDeliveryState'], x and x['attributes'].get('imageAsset'))

