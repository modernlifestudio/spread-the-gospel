
import sys,json; sys.path.insert(0,'/workspace'); import asc
A='6846736972'; B='b1dcbf4e-fbb9-4863-bfcb-c58af6713491'; g=asc.get
print('ALLGROUPS',[ (x['id'],x['attributes']['name'],x['attributes'].get('isInternalGroup'),x['attributes'].get('hasAccessToAllBuilds')) for x in g('/apps/'+A+'/betaGroups')['data']])
r=g('/betaGroups?filter[builds]='+B); print('BUILDGROUPS', [x['attributes']['name'] for x in r.get('data',[])], r.get('errors'))
b=g('/builds/'+B)['data']['attributes']; print('BUILD', b['version'], b['processingState'], b.get('usesNonExemptEncryption'), b.get('expired'))
r=g('/builds/'+B+'/buildBetaDetail'); print('BBD', r.get('data',{}).get('attributes'))

