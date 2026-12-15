
import sys,json; sys.path.insert(0,'/workspace'); import asc
A='6846736972'; V='17d3fbdf-47be-42ae-8e18-3bebf1a9dc52'; B='b1dcbf4e-fbb9-4863-bfcb-c58af6713491'; I='6846855249'; g=asc.get; s=asc.send
def err(j): return json.dumps(j.get('errors',[{}]))[:900]
c,j=s('PATCH','/appStoreVersions/'+V+'/relationships/build',{'data':{'type':'builds','id':B}}); print('attach build',c, err(j) if c>=300 else '')
print('version build now', g('/appStoreVersions/'+V+'/build').get('data',{}).get('id'))
c,j=s('POST','/inAppPurchaseSubmissions',{'data':{'type':'inAppPurchaseSubmissions','relationships':{'inAppPurchaseV2':{'data':{'type':'inAppPurchases','id':I}}}}}); print('iap submit',c, err(j) if c>=300 else j['data']['id'])

