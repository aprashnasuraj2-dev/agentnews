import {collectNewsPilotEvidence} from './news-evidence-pilot.js';
import {reviewNewsPilot} from './news-review-pilot.js';
import {claimInvocation,completeInvocation,markInvocationUnknown,sealExecutionReceipt} from './receipts.js';
import {compileTaskPlan} from './task-plan.js';
import {meaningChangingTranslation,unsupportedNumericTokens} from './editorial.js';

export const EDITORIAL_PILOT='editorial-five-2026-12-v1';
const FIELDS=['headline_ne','summary_ne','analysis_ne','missing_ne','impact_ne','simple_ne'];
const PLAN=compileTaskPlan([
 {id:'source_context',agent:'sankalak',execution:'deterministic',dependsOn:[]},
 {id:'independent_critic',agent:'aalochak',execution:'model',dependsOn:['source_context']},
 {id:'publication_gate',agent:'sampadak',execution:'deterministic',dependsOn:['independent_critic']}
]);
// Closed sample: historical editions, not a new source scraper or a recurring task.
const FIXTURES=[
 {id:'story_e5d115ca2b8e74dfbf88',desk:{
  headline_ne:'शुक्रबारको धार्मिक पात्रोमा सन्तोषी माता र वैभवलक्ष्मीको पूजा',
  summary_ne:'खबरहबको धार्मिक पात्रोअनुसार, २०८३ पुस ३ गते शुक्रबार सन्तोषी माता र वैभवलक्ष्मीको पूजाआराधना गर्ने प्रचलन छ। उक्त सामग्रीले कतै विशेष पूजा सम्पन्न भएको भने पुष्टि गर्दैन।',
  claim_ne:'खबरहबको धार्मिक पात्रोले शुक्रबार सन्तोषी माता र वैभवलक्ष्मीको पूजा गर्ने प्रचलन उल्लेख गरेको छ।',
  reason_ne:'मूल सामग्री धार्मिक पात्रो थियो, सम्पन्न कार्यक्रमको समाचार थिएन। शीर्षक र विवरण सच्याएर अनुमान हटाइयो।'}},
 {id:'story_a0e1210533f1e1c794bf',desk:{
  headline_ne:'सन् २०२७ मा काम गर्न सक्ने एआईबारे एउटा प्रविधि लेखको आकलन',
  summary_ne:'टेक एक्सप्लोरमा प्रकाशित लेखले सन् २०२७ मा प्रश्नको उत्तर दिनुका साथै प्रयोगकर्ताका तर्फबाट काम गर्न सक्ने एआईको प्रयोगबारे सम्भावना औँल्याएको छ। यो भविष्यबारे लेखको आकलन हो, पुष्टि भएको विवरण होइन।',
  claim_ne:'टेक एक्सप्लोरको लेखले प्रयोगकर्ताका तर्फबाट काम गर्न सक्ने एआईको सम्भावित विस्तार चर्चा गरेको छ।',
  reason_ne:'एकल विचार लेखलाई भविष्यको पुष्टि भएको खबरझैँ प्रस्तुत नगरी स्रोतसहित संक्षेपमा राखियो।'}},
 {id:'story_0af4616ca562e3cf6e65',docs:[{articleId:'article_16f953e11165c155a9905a7a',id:'primary_tiktok_dsa_20261217',url:'https://ec.europa.eu/commission/presscorner/detail/en/ip_26_2854',outlet:'European Commission',source_language:'en',relevanceTerms:['TikTok','Digital Services Act','1.91 billion']}],desk:{
  requiresDocument:true,headline_ne:'युरोपेली आयोगले टिकटकलाई १.९१ अर्ब युरो जरिवाना गर्‍यो',
  summary_ne:'युरोपेली आयोगले डिजिटल सेवा ऐन उल्लङ्घन भएको भन्दै टिकटकलाई १.९१ अर्ब युरो जरिवाना गरेको जनाएको छ। आयोगले अनन्त स्क्रोललगायत प्रयोगकर्तालाई लामो समय रोक्ने सुविधा परिवर्तन गर्न पनि निर्देशन दिएको छ।',
  claim_ne:'युरोपेली आयोगले टिकटकलाई १.९१ अर्ब युरो जरिवाना गरेको जनाएको छ।',
  reason_ne:'आयोगको आधिकारिक निर्णयअनुसार जरिवानाको रकम ठ्याक्कै राखियो। प्रयोगकर्ताको व्यवहार वा आम्दानीबारे पुष्टि नभएको अनुमान हटाइयो।'}},
 {id:'story_21fde5ae1387dab989d1',docs:[{articleId:'article_a9b93bdea0188182c3e18f99',url:'https://www.gov.uk/government/news/prime-minister-launches-hope-for-britain-a-ten-year-plan-to-put-people-and-places-back-in-control',outlet:'UK Prime Minister’s Office',source_language:'en',relevanceTerms:['House of Lords','Senate of the Nations and Regions','Burnham']}],desk:{
  headline_ne:'बेलायतका प्रधानमन्त्रीले हाउस अफ लर्ड्सको सट्टा सिनेट बनाउने योजना अघि सारे',
  summary_ne:'डोइचे वेलेका अनुसार, बेलायतका प्रधानमन्त्री एन्डी बर्नहमले हाउस अफ लर्ड्सलाई सिनेटले प्रतिस्थापन गर्ने योजना सार्वजनिक गरेका छन्। अहिले सार्वजनिक भएको कुरा प्रस्ताव हो, माथिल्लो सदन बदलिएको होइन।',
  claim_ne:'प्रधानमन्त्री एन्डी बर्नहमले हाउस अफ लर्ड्सको सट्टा सिनेट प्रस्ताव गरेका छन्।',
  reason_ne:'प्रस्ताव र कानुन लागू भएको अवस्थालाई छुट्याइयो। स्रोतले नदिएको नतिजा अनुमान गरिएन।'}},
 {id:'story_eb00888a6db98c4fa5b7',docs:[{articleId:'article_c991392a79847d09facd57d0',id:'primary_newsweek_filing_20261217',url:'https://www.cohenmilstein.com/newsweek-files-first-in-the-nation-copyright-class-action-against-openai/',outlet:'Cohen Milstein, counsel for Newsweek',source_language:'en',relevanceTerms:['Newsweek','OpenAI','complaint']}],desk:{
  requiresDocument:true,headline_ne:'एआई प्रशिक्षणमा प्रतिलिपि अधिकार उल्लङ्घनको आरोप लगाउँदै न्युजविकद्वारा मुद्दा',
  summary_ne:'न्युजविकका कानुनी प्रतिनिधिले एआई मोडेलको प्रशिक्षणमा आफ्ना सामग्री अनुमति बिना प्रयोग गरिएको आरोपमा ओपनएआईविरुद्ध मुद्दा दायर भएको जनाएका छन्। यी वादीका आरोप हुन्, अदालतबाट पुष्टि भएका निष्कर्ष होइनन्।',
  claim_ne:'न्युजविकका कानुनी प्रतिनिधिले ओपनएआईविरुद्ध प्रतिलिपि अधिकारसम्बन्धी मुद्दा दायर भएको जानकारी दिएका छन्।',
  reason_ne:'वादीको दाबी र अदालतको निष्कर्ष अलग गरियो। सम्भावित क्षतिपूर्तिबारे आधार नभएको निष्कर्ष हटाइयो।'}}
];
const official=x=>x?.evidence_origin==='official_document'||/^pilot_doc_|^primary_/u.test(String(x?.id||''));
const cleanBrief='स्रोतमा पुष्टि भएको विवरण मात्र समेटिएको छ।';
const safeLink=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u.href:null}catch{return null}};
const core=s=>({headline_ne:s.headline_ne,summary_ne:s.summary_ne,analysis_ne:'',missing_ne:'',impact_ne:'',simple_ne:'',claims:[]});
const routeCredit=r=>typeof r?.model==='string'&&/^[a-z0-9._:/-]{1,150}$/i.test(r.model)&&typeof r.provider==='string'&&/^[a-z0-9_-]{1,30}$/i.test(r.provider)?r.provider+' / '+r.model:null;
const plain=(s,max)=>typeof s==='string'&&!/[<>]/u.test(s)?s.trim().slice(0,max):'';
const now=()=>Math.floor(Date.now()/1000);
const articleFrom=(row)=>({...row,id:row.article_id,title:row.original_headline,outlet:row.outlet_name});
const srcFrom=(row)=>({id:row.source_id,name:row.outlet_name,language:row.source_language,url:row.source_home,kind:row.source_kind});
const loadRows=(env,id)=>env.DB.prepare("SELECT r.*,ss.article_id,ss.outlet_name,ss.original_headline,ss.url,s.language source_language,s.homepage_url source_home,s.kind source_kind FROM story_sources ss JOIN raw_articles r ON r.id=ss.article_id JOIN sources s ON s.id=r.source_id WHERE ss.story_id=?1 ORDER BY ss.published_at DESC LIMIT 8").bind(id).all();
export function decidePilotPatch({draft,evidence,result,fixture,primary}){
 const byId=new Map(evidence.map(e=>[e.id,e]));
 const refs=(Array.isArray(result?.handoff?.evidence_ids)?result.handoff.evidence_ids:[]).map(id=>byId.get(id)).filter(Boolean);
 const route=routeCredit(result?.route),requested=result?.verdict;
 let patch=null,handoff=null,claims=null,state='held',why='no_valid_approval';
 if(['approve','rewrite','brief'].includes(requested)&&route&&refs.length){
  const next=result.story||draft,joined=evidence.map(s=>s.title+' '+s.snippet).join('\n');
  const valid=typeof next.headline_ne==='string'&&typeof next.summary_ne==='string'&&!/अपरिचित सदन|योजना.*कानुन बन्यो|उल्लङ्घन प्रमाणित भएको/u.test(next.headline_ne)&&!!next.headline_ne.trim()&&!!next.summary_ne.trim()&&!meaningChangingTranslation(core(next),evidence)&&!unsupportedNumericTokens(core(next),joined).length;
  const material=next.headline_ne!==draft.headline_ne||next.summary_ne!==draft.summary_ne;
  if(valid){
   const wantsAnalysis=requested!=='brief',analysis=String(next.analysis_ne||'').trim();
   // An approval is a decision, not a claim of independent corroboration.
   if(!wantsAnalysis||analysis.split(/\n\s*\n/).filter(Boolean).length>=2){
    handoff={decision:requested,change_ne:plain(result.handoff.change_ne,650),reason_ne:plain(result.handoff.reason_ne,650),uncertainty_ne:plain(result.handoff.uncertainty_ne,650),model_credit:route,evidence:refs.map(e=>({label:plain(e.outlet||e.title,150),url:safeLink(e.url)})).filter(e=>e.url)};
    if(handoff.reason_ne&&handoff.evidence.length&&handoff.uncertainty_ne&&(requested==='approve'||handoff.change_ne)){
     patch=Object.fromEntries(FIELDS.map(k=>[k,plain(next[k],4400)]));
     if(!wantsAnalysis)Object.assign(patch,{analysis_ne:'',impact_ne:'',missing_ne:cleanBrief,simple_ne:patch.summary_ne});
     patch.editorial_format=wantsAnalysis?'analysis':'brief';
     patch.editorial_handoff=handoff;
     if(material||requested==='rewrite'||requested==='brief')claims=(next.claims||[]).filter(c=>c.status==='supported'&&Array.isArray(c.evidence_ids)&&c.evidence_ids.length&&c.evidence_ids.every(i=>byId.has(i))).map(c=>({text_ne:plain(c.text_ne,700),status:'supported',explanation_ne:plain(c.explanation_ne,700)||handoff.reason_ne,evidence_ids:c.evidence_ids,confidence:Number.isInteger(c.confidence)?Math.max(0,Math.min(100,c.confidence)):80})).filter(c=>c.text_ne).slice(0,5);
     state={approve:'approved',rewrite:'rewritten',brief:'brief'}[requested];why='independent_review';
    }
   }
  }
 }
 if(!patch&&fixture.desk){
  const f=fixture.desk,doc=evidence.find(official);
  if(!f.requiresDocument||doc){
   const supporting=doc||primary;
   patch={headline_ne:f.headline_ne,summary_ne:f.summary_ne,analysis_ne:'',impact_ne:'',missing_ne:cleanBrief,simple_ne:f.summary_ne,editorial_format:'brief',editorial_handoff:null};
   claims=[{text_ne:f.claim_ne,status:'supported',evidence_ids:[supporting.id],explanation_ne:f.reason_ne,confidence:85}];
   state='brief';why='verified_desk_fallback';
  }
 }
 return {patch,claims,state,why,handoff:patch?.editorial_handoff||null};
}
async function writePatch(env,{fixture,slot,id,runId,row,draft,version,evidence,review,result}){
 const tick=now(),changed=FIELDS.some(k=>(row[k]||'')!==result.patch[k]);
 const release=EDITORIAL_PILOT+':'+slot;
 const factChanged=result.patch.headline_ne!==row.headline_ne||result.patch.summary_ne!==row.summary_ne;
 const document=evidence.filter(x=>official(x)&&safeLink(x.url));
 const combined={...draft,...result.patch,editorial_pilot_release:release};
 // Do not carry obsolete claim prose into the new version or display prior corroboration after rewriting facts.
 if(factChanged||result.claims){combined.claims=result.claims||[];combined.corroborated_claim_count=0;}
 const payload=JSON.stringify(combined),diffReason=fixture.desk?.reason_ne&&result.why==='verified_desk_fallback'?fixture.desk.reason_ne:(result.handoff?.reason_ne||'सम्पादकीय परीक्षणपछि विवरण अद्यावधिक।');
 const fence="EXISTS(SELECT 1 FROM story_versions WHERE story_id=?1 AND version=?2 AND json_extract(payload_json,'$.editorial_pilot_release')=?3)";
 const v=version.version+1;
 const statements=[env.DB.prepare("INSERT INTO story_versions(story_id,version,payload_json,reason,created_at,provider,model) SELECT ?1,?2,?3,?4,?5,?6,?7 WHERE (SELECT MAX(version) FROM story_versions WHERE story_id=?1)=?8 AND EXISTS(SELECT 1 FROM stories WHERE id=?1 AND status IN ('published','corrected') AND is_demo=0)").bind(id,v,payload,diffReason,tick,row.provider,row.model,version.version)];
 if(changed)statements.push(env.DB.prepare("INSERT INTO corrections(story_id,reason,before_json,after_json,created_at) SELECT ?1,?4,?5,?6,?7 WHERE "+fence).bind(id,v,release,diffReason,version.payload_json,payload,tick));
 statements.push(env.DB.prepare("UPDATE stories SET "+FIELDS.map((k,i)=>k+'=?'+(4+i)).join(',')+",source_count=MAX(source_count,?10),updated_at=MAX(updated_at+1,?11),status=CASE WHEN ?12=1 THEN 'corrected' ELSE status END WHERE id=?1 AND "+fence).bind(id,v,release,...FIELDS.map(k=>result.patch[k]),new Set(evidence.map(e=>safeLink(e.url)).filter(Boolean)).size,tick,changed?1:0));
 if(factChanged||result.claims){
  statements.push(env.DB.prepare('DELETE FROM claims WHERE story_id=?1 AND '+fence).bind(id,v,release));
  for(const c of result.claims||[]){
   const e=evidence.filter(x=>c.evidence_ids.includes(x.id)&&safeLink(x.url)).map(x=>({article_id:x.id,url:safeLink(x.url)}));
   statements.push(env.DB.prepare("INSERT INTO claims(id,story_id,text_ne,status,explanation_ne,evidence_json,confidence) SELECT ?4,?1,?5,'supported',?6,?7,?8 WHERE "+fence).bind(id,v,release,'claim_'+crypto.randomUUID().replaceAll('-',''),c.text_ne,c.explanation_ne,JSON.stringify(e),c.confidence));
  }
 }
 for(const d of document){
  const u=safeLink(d.url),src='pilot_source_'+new URL(u).hostname.replace(/[^a-z0-9]/giu,'_'),digest=d.content_hash||d.id;
  statements.push(env.DB.prepare("INSERT OR IGNORE INTO sources(id,name,kind,feed_url,homepage_url,language,enabled) SELECT ?4,?5,'pilot_primary',?6,?7,?8,0 WHERE "+fence).bind(id,v,release,src,d.outlet,new URL(u).origin+'/agentnews-pilot-disabled-feed',new URL(u).origin,d.source_language||'en'));
  statements.push(env.DB.prepare("INSERT OR IGNORE INTO raw_articles(id,source_id,url,canonical_url,title,fetched_at,snippet,content_hash,status) SELECT ?4,?5,?6,?6,?7,?8,?9,?10,'analyzed' WHERE "+fence).bind(id,v,release,d.id,src,u,d.title,tick,plain(d.snippet,7000),digest));
  statements.push(env.DB.prepare("INSERT OR IGNORE INTO story_sources(story_id,article_id,outlet_name,original_headline,headline_ne,url,published_at,content_hash) SELECT ?1,r.id,?4,?5,?6,?7,NULL,r.content_hash FROM raw_articles r WHERE r.url=?7 AND "+fence).bind(id,v,release,d.outlet,d.title,d.source_language==='ne'?d.title:'आधिकारिक स्रोतको मूल दस्तावेज',u));
 }
 statements.push(env.DB.prepare("UPDATE news_editorial_pilot SET state=?4,finished_at=?5,published_version=?2,review_calls=?6,detail_json=?7 WHERE story_id=?1 AND run_id=?8 AND "+fence).bind(id,v,release,result.state,tick,Number(review?.requests)||0,JSON.stringify({mode:result.why,verdict:review?.verdict||null,eligible:evidence.length>1,review_model:routeCredit(review?.route)}),runId));
 const r=await env.DB.batch(statements);
 return (r[0].meta?.changes||0)>0;
}
export async function runNewsEditorialPilot(env,job,services){
 if(job.release!==EDITORIAL_PILOT||!Number.isInteger(job.slot)||job.slot<1||job.slot>FIXTURES.length)return;
 const fixture=FIXTURES[job.slot-1],id=fixture.id,{startRun,finishRun,event,publishStorySnapshot}=services;
 const previous=await env.DB.prepare('SELECT * FROM news_editorial_pilot WHERE story_id=?1').bind(id).first();
 if(previous){
  if(previous.published_version&&!previous.snapshot_at){await publishStorySnapshot(env,id);await env.DB.prepare("UPDATE news_editorial_pilot SET snapshot_at=?2 WHERE story_id=?1 AND snapshot_at IS NULL").bind(id,now()).run();}
  return;
 }
 const row=await env.DB.prepare("SELECT * FROM stories WHERE id=?1 AND status IN ('published','corrected') AND is_demo=0").bind(id).first();
 const version=await env.DB.prepare("SELECT version,payload_json FROM story_versions WHERE story_id=?1 ORDER BY version DESC LIMIT 1").bind(id).first();
 if(!row||!version)return;
 const draft={...JSON.parse(version.payload_json),...Object.fromEntries(FIELDS.map(k=>[k,row[k]||'']))},raw=(await loadRows(env,id)).results.map(articleFrom);
 if(!raw.length)return;
 const binding=fixture.docs?.[0],primary=raw.find(x=>x.id===(binding?.articleId||draft.primary_source_article_id))||raw.find(x=>x.source_id===draft.primary_source_id)||raw[0];
 const runId=await startRun(env,'news_editorial_pilot','queue',{release:EDITORIAL_PILOT,slot:job.slot});
 const claimed=await env.DB.prepare("INSERT OR IGNORE INTO news_editorial_pilot(story_id,slot,state,run_id,input_version) VALUES(?1,?2,'started',?3,?4)").bind(id,job.slot,runId,version.version).run();
 if(!claimed.meta?.changes){await finishRun(env,runId,'skipped');return;}
 const key=EDITORIAL_PILOT+':'+job.slot;
 let review=null;
 try{
  const packet=await collectNewsPilotEvidence(env,{article:primary,source:srcFrom(primary),related:raw.filter(x=>x.id!==primary.id),approvedDocument:binding},{approvedHosts:['www.cohenmilstein.com']});
  const evidence=packet.evidence;
  await env.DB.prepare('UPDATE agent_runs SET story_id=?2 WHERE id=?1').bind(runId,id).run();
  if(packet.eligible&&await claimInvocation(env,{operationKey:key,runId,version:EDITORIAL_PILOT})){
   review=await reviewNewsPilot({...env,__trace:[]},{draft,evidence,runId});
   await completeInvocation(env,key);
  }
  const result=decidePilotPatch({draft,evidence,result:review,fixture,primary});
  if(!result.patch){
   await env.DB.prepare("UPDATE news_editorial_pilot SET state='held',finished_at=?2,review_calls=?3,detail_json=?4 WHERE story_id=?1 AND run_id=?5").bind(id,now(),Number(review?.requests)||0,JSON.stringify({reason:packet.reason||result.why,verdict:review?.verdict||null}),runId).run();
   await finishRun(env,runId,'skipped',{error:'editorial_pilot_held',provider:review?.route?.provider,model:review?.route?.model,requests:review?.requests||0});return;
  }
  const written=await writePatch(env,{fixture,slot:job.slot,id,runId,row,draft,version,evidence,review,result});
  if(!written)throw Error('EDITORIAL_PILOT_STALE_VERSION');
  if(result.handoff){
   await event(env,runId,'आलोचक','critic_veto',result.handoff.change_ne||result.handoff.reason_ne);
   await event(env,runId,'सम्पादक','publish',result.state==='brief'?'आलोचनापछि पुष्टि भएको संक्षिप्त खबर प्रकाशित भयो।':'स्वतन्त्र समीक्षा भएको विश्लेषण प्रकाशित भयो।');
  }else await event(env,runId,'सम्पादक','publish','मूल स्रोतमा पुष्टि भएको विवरण मात्र संक्षिप्त खबरका रूपमा राखियो।');
  if(review?.route&&review?.requests)await sealExecutionReceipt(env,{runId,operationKey:key,version:EDITORIAL_PILOT,plan:PLAN,subjectId:primary.id,artifactId:id,status:result.state,route:review.route,execution:{modelCalls:review.requests,totalCalls:review.requests,steps:review.requests},sourceHashes:evidence.map(x=>x.content_hash).filter(Boolean)});
  await finishRun(env,runId,'succeeded',{...review?.route,requests:review?.requests||0});
 }catch(e){
  await markInvocationUnknown(env,key).catch(()=>{});await env.DB.prepare("UPDATE news_editorial_pilot SET state='failed',finished_at=?2,detail_json=?3 WHERE story_id=?1 AND state='started'").bind(id,now(),JSON.stringify({error:String(e?.message||e).slice(0,200)})).run();
  await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,200),requests:review?.requests||0}).catch(()=>{});
 }
 const saved=await env.DB.prepare('SELECT published_version,snapshot_at FROM news_editorial_pilot WHERE story_id=?1').bind(id).first();
 if(saved?.published_version&&!saved.snapshot_at){await publishStorySnapshot(env,id);await env.DB.prepare("UPDATE news_editorial_pilot SET snapshot_at=?2 WHERE story_id=?1 AND snapshot_at IS NULL").bind(id,now()).run();}
}
