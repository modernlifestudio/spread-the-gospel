
import sys,json; sys.path.insert(0,'/workspace'); import asc
A='6846736972'; V='17d3fbdf-47be-42ae-8e18-3bebf1a9dc52'; g=asc.get; s=asc.send
c,j=s('POST','/reviewSubmissions',{'data':{'type':'reviewSubmissions','attributes':{'platform':'IOS'},'relationships':{'app':{'data':{'type':'apps','id':A}}}}}); print('reviewSubmission',c, json.dumps(j.get('errors'))[:400] if c>=300 else j['data']['id'])
R=j['data']['id']
c,j=s('POST','/reviewSubmissionItems',{'data':{'type':'reviewSubmissionItems','relationships':{'reviewSubmission':{'data':{'type':'reviewSubmissions','id':R}},'appStoreVersion':{'data':{'type':'appStoreVersions','id':V}}}}})
print('item',c)
if c>=300:
  for e in j.get('errors',[]):
    print(' E',e.get('code'),e.get('detail'))
    for k,v in (e.get('meta',{}).get('associatedErrors') or {}).items():
      for x in v: print('  ',k, x.get('code'), '|', x.get('title'), '|', x.get('detail'))
else:
  IT=j['data']['id']; print('item ok -> removing item to leave web flow clean', s('DELETE','/reviewSubmissionItems/'+IT,{})[0])
print('cancel draft', s('PATCH','/reviewSubmissions/'+R,{'data':{'type':'reviewSubmissions','id':R,'attributes':{'canceled':True}}})[0])
print('SUBS', [ (x['id'],x['attributes'].get('state')) for x in g('/reviewSubmissions?filter[app]='+A).get('data',[])])

