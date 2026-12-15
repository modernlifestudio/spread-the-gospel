
import sys,json; sys.path.insert(0,'/workspace'); import asc
g=asc.get; I='6846855249'
V2=asc.B.replace('/v1','/v2')
import requests
r=requests.get(V2+'/inAppPurchases/'+I,headers=asc.h()).json(); print('IAP',r['data']['attributes'])
for rel in ['inAppPurchaseLocalizations','appStoreReviewScreenshot','iapPriceSchedule','inAppPurchaseAvailability','content']:
  x=requests.get(V2+'/inAppPurchases/'+I+'/'+rel,headers=asc.h()).json(); print(rel, json.dumps(x.get('data', x.get('errors')))[:500])
ps=g('/inAppPurchasePriceSchedules/'+I+'/manualPrices?include=inAppPurchasePricePoint,territory&limit=10'); print('MANUAL', [ (i['type'],i['attributes'].get('customerPrice'),i['id'][:20]) for i in ps.get('included',[])], ps.get('errors'))
bt=g('/inAppPurchasePriceSchedules/'+I+'/baseTerritory'); print('BASE', bt.get('data',{}).get('id') if 'data' in bt else bt.get('errors'))

