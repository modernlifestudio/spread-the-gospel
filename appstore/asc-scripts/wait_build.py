
import sys,time; sys.path.insert(0,'/workspace'); import asc
A='6846736972'; g=asc.get
for i in range(40):
  bs=g('/builds?filter[app]='+A+'&filter[version]=9&limit=3')['data']
  st=[(b['id'],b['attributes']['processingState']) for b in bs]
  print(time.strftime('%H:%M'),st, flush=True)
  if st and st[0][1] in ('VALID','INVALID','FAILED'): break
  time.sleep(30)
if bs:
  B=bs[0]['id']
  print('GROUPS',[ (x['attributes']['name'],x['attributes'].get('isInternalGroup')) for x in g('/builds/'+B+'/betaGroups')['data']])
  print('ALLGROUPS',[ (x['id'],x['attributes']['name'],x['attributes'].get('isInternalGroup'),x['attributes'].get('hasAccessToAllBuilds')) for x in g('/apps/'+A+'/betaGroups')['data']])
  print('ENC', bs[0]['attributes'].get('usesNonExemptEncryption'), 'BDS', g('/builds/'+B+'/buildBetaDetail')['data']['attributes'])

