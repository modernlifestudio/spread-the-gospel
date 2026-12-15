
import sys,json; sys.path.insert(0,'/workspace'); import asc
A='6846736972'; V='17d3fbdf-47be-42ae-8e18-3bebf1a9dc52'; AI='0fd62393-f692-4a08-9936-130eb9c08bdc'
P='/workspace/lux-mundi-game/appstore/'
m=json.load(open(P+'metadata.json')); meta=m['metadata']; desc=m['description']
notes=open(P+'review-notes.md').read().split('\n',1)[1].strip()
g=asc.get; s=asc.send
def show(tag,res): print(tag,res[0], '' if res[0]<300 else json.dumps(res[1].get('errors',[{}]))[:600])
PRIV='https://modernlife.studio/spread-the-gospel-privacy-policy/'
locs={l['attributes']['locale']:l['id'] for l in g('/appInfos/'+AI+'/appInfoLocalizations')['data']}
for loc in ['en-GB','en-US']:
  at={'name':meta['name'],'subtitle':meta['subtitle'],'privacyPolicyUrl':PRIV}
  if loc in locs: show('infoLoc '+loc, s('PATCH','/appInfoLocalizations/'+locs[loc],{'data':{'type':'appInfoLocalizations','id':locs[loc],'attributes':at}}))
  else: show('infoLoc+ '+loc, s('POST','/appInfoLocalizations',{'data':{'type':'appInfoLocalizations','attributes':dict(at,locale=loc),'relationships':{'appInfo':{'data':{'type':'appInfos','id':AI}}}}}))
vl={l['attributes']['locale']:l['id'] for l in g('/appStoreVersions/'+V+'/appStoreVersionLocalizations')['data']}
for loc in ['en-GB','en-US']:
  at={'description':desc,'keywords':meta['keywords_'+loc],'promotionalText':meta['promo'],'supportUrl':'https://modernlife.studio/contact/','marketingUrl':'https://modernlife.studio/'}
  if loc in vl: show('verLoc '+loc, s('PATCH','/appStoreVersionLocalizations/'+vl[loc],{'data':{'type':'appStoreVersionLocalizations','id':vl[loc],'attributes':at}}))
  else: show('verLoc+ '+loc, s('POST','/appStoreVersionLocalizations',{'data':{'type':'appStoreVersionLocalizations','attributes':dict(at,locale=loc),'relationships':{'appStoreVersion':{'data':{'type':'appStoreVersions','id':V}}}}}))
show('version', s('PATCH','/appStoreVersions/'+V,{'data':{'type':'appStoreVersions','id':V,'attributes':{'copyright':'2026 Modern Life Studio','releaseType':'AFTER_APPROVAL'}}}))
rel=lambda i:{'data':{'type':'appCategories','id':i}}
show('categories', s('PATCH','/appInfos/'+AI,{'data':{'type':'appInfos','id':AI,'relationships':{'primaryCategory':rel('GAMES'),'primarySubcategoryOne':rel('GAMES_STRATEGY'),'primarySubcategoryTwo':rel('GAMES_SIMULATION'),'secondaryCategory':rel('EDUCATION')}}}))
age={'advertising':False,'alcoholTobaccoOrDrugUseOrReferences':'NONE','contests':'NONE','gambling':False,'gamblingSimulated':'NONE','gunsOrOtherWeapons':'NONE','healthOrWellnessTopics':False,'lootBox':False,'medicalOrTreatmentInformation':'NONE','messagingAndChat':False,'parentalControls':False,'profanityOrCrudeHumor':'NONE','ageAssurance':False,'sexualContentGraphicAndNudity':'NONE','sexualContentOrNudity':'NONE','socialMedia':False,'horrorOrFearThemes':'NONE','matureOrSuggestiveThemes':'NONE','unrestrictedWebAccess':False,'userGeneratedContent':False,'violenceCartoonOrFantasy':'NONE','violenceRealisticProlongedGraphicOrSadistic':'NONE','violenceRealistic':'NONE','sharedLocation':False,'datingAndRelationships':False}
res=s('PATCH','/ageRatingDeclarations/'+AI,{'data':{'type':'ageRatingDeclarations','id':AI,'attributes':age}}); show('age',res)
if res[0]>=300:
  for k in ['sharedLocation','datingAndRelationships']:
    for val in ['NONE',False]:
      r2=s('PATCH','/ageRatingDeclarations/'+AI,{'data':{'type':'ageRatingDeclarations','id':AI,'attributes':{k:val}}}); print(' try',k,val,r2[0])
      if r2[0]<300: break
show('contentRights', s('PATCH','/apps/'+A,{'data':{'type':'apps','id':A,'attributes':{'contentRightsDeclaration':'DOES_NOT_USE_THIRD_PARTY_CONTENT'}}}))
rd=g('/appStoreVersions/'+V+'/appStoreReviewDetail').get('data')
at={'contactFirstName':'Tom','contactLastName':'Cox','contactPhone':'+447957404875','contactEmail':'hello@modernlife.studio','demoAccountRequired':False,'notes':notes}
if rd: show('review', s('PATCH','/appStoreReviewDetails/'+rd['id'],{'data':{'type':'appStoreReviewDetails','id':rd['id'],'attributes':at}}))
else: show('review+', s('POST','/appStoreReviewDetails',{'data':{'type':'appStoreReviewDetails','attributes':at,'relationships':{'appStoreVersion':{'data':{'type':'appStoreVersions','id':V}}}}}))
print('notes len',len(notes))

