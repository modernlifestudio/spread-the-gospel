
import sys,json,requests; sys.path.insert(0,'/workspace'); import asc
A='6846736972'; I='6846855249'; g=asc.get; s=asc.send
V2=asc.B.replace('/v1','/v2')
def err(j): return json.dumps(j.get('errors',[{}]))[:500]
# 1 app price: free, base GBR
pp=g('/apps/'+A+'/appPricePoints?filter[territory]=GBR&limit=3')
free=[p for p in pp['data'] if float(p['attributes']['customerPrice'])==0][0]['id']
lid='$'+'{p0}'
c,j=s('POST','/appPriceSchedules',{'data':{'type':'appPriceSchedules','relationships':{'app':{'data':{'type':'apps','id':A}},'baseTerritory':{'data':{'type':'territories','id':'GBR'}},'manualPrices':{'data':[{'type':'appPrices','id':lid}]}}},'included':[{'type':'appPrices','id':lid,'attributes':{'startDate':None},'relationships':{'appPricePoint':{'data':{'type':'appPricePoints','id':free}}}}]})
print('app price free',c, err(j) if c>=300 else '')
# 2 app availability: all territories
terr=[t['id'] for t in g('/territories?limit=200')['data']]; print('territories',len(terr))
inc=[];rels=[]
for i,t in enumerate(terr):
  l='$'+'{ta'+str(i)+'}'; inc.append({'type':'territoryAvailabilities','id':l,'attributes':{'available':True},'relationships':{'territory':{'data':{'type':'territories','id':t}}}}); rels.append({'type':'territoryAvailabilities','id':l})
r=requests.post(V2+'/appAvailabilities',headers=asc.h(),data=json.dumps({'data':{'type':'appAvailabilities','attributes':{'availableInNewTerritories':True},'relationships':{'app':{'data':{'type':'apps','id':A}},'territoryAvailabilities':{'data':rels}}},'included':inc}))
print('app avail',r.status_code, r.text[:300] if r.status_code>=300 else '')
# 3 IAP price 0.99 GBR base + USA manual
def pt(terr, price):
  url=V2+'/inAppPurchases/'+I+'/pricePoints?filter[territory]='+terr+'&limit=200'
  while url:
    d=requests.get(url,headers=asc.h()).json()
    for p in d['data']:
      if abs(float(p['attributes']['customerPrice'])-price)<0.001: return p['id']
    url=d.get('links',{}).get('next')
gb=pt('GBR',0.99); us=pt('USA',0.99); print('points', bool(gb), bool(us))
body={'data':{'type':'inAppPurchasePriceSchedules','relationships':{'inAppPurchase':{'data':{'type':'inAppPurchases','id':I}},'baseTerritory':{'data':{'type':'territories','id':'GBR'}},'manualPrices':{'data':[{'type':'inAppPurchasePrices','id':'$'+'{gb}'},{'type':'inAppPurchasePrices','id':'$'+'{us}'}]}}},
 'included':[{'type':'inAppPurchasePrices','id':'$'+'{gb}','attributes':{'startDate':None},'relationships':{'inAppPurchasePricePoint':{'data':{'type':'inAppPurchasePricePoints','id':gb}}}},{'type':'inAppPurchasePrices','id':'$'+'{us}','attributes':{'startDate':None},'relationships':{'inAppPurchasePricePoint':{'data':{'type':'inAppPurchasePricePoints','id':us}}}}]}
c,j=s('POST','/inAppPurchasePriceSchedules',body); print('iap price',c, err(j) if c>=300 else '')
ps=g('/inAppPurchasePriceSchedules/'+I+'/manualPrices?include=inAppPurchasePricePoint,territory&limit=10'); print('IAP MANUAL', [(i['attributes'].get('customerPrice'), i['relationships'].get('territory',{}).get('data',{}).get('id') if i.get('relationships') else None) for i in ps.get('included',[]) if i['type']=='inAppPurchasePricePoints'])
# 4 IAP availability all territories
av=g('/inAppPurchaseAvailabilities/'+I+'/availableTerritories?limit=200'); print('iap terr now', len(av.get('data',[])))
c,j=s('POST','/inAppPurchaseAvailabilities',{'data':{'type':'inAppPurchaseAvailabilities','attributes':{'availableInNewTerritories':True},'relationships':{'inAppPurchase':{'data':{'type':'inAppPurchases','id':I}},'availableTerritories':{'data':[{'type':'territories','id':t} for t in terr]}}}})
print('iap avail',c, err(j) if c>=300 else '')
# 5 IAP review note
note='The unlock screen appears when a Great Commission run reaches AD 1900 (the start of Era 3), or at once by tapping Apostle difficulty or Age of Renewal on the mission screen, or Settings > See Full Mission Unlock. Restore Purchase is on that screen and in Settings.'
r=requests.patch(V2+'/inAppPurchases/'+I,headers=asc.h(),data=json.dumps({'data':{'type':'inAppPurchases','id':I,'attributes':{'reviewNote':note}}})); print('iap note',r.status_code, r.text[:300] if r.status_code>=300 else '')

