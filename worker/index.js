import {legacyJobPaused} from './workshop.js';
import {collectiveTick} from './collective.js';
import {evolveSiteDesign} from './site-design.js';
import {runNewsEditorialPilot} from './news-editorial-pilot.js';
import {morningTick,releaseMorning,runMorning} from './morning-thought.js';
import {runResearchPilot} from './research-pilot.js';
import {redirectArticleRequest} from './story-links.js';
import {renderSharedStory} from './story-share.js';
/* eslint-disable */
import {onRequest as publicSnapshot} from '../functions/api/public/[[path]].js';
import {onRequestGet as publicSitemap} from '../functions/sitemap.xml.js';
import {releaseProbe,RELEASE_PROBE_ID,RELEASE_PROBE_KINDS} from './release-probe.js';
import {abstractSlotsForTick,publishEditorAbstract,runAbstractSlot} from './abstract-articles.js';
import {persistWork,pumpWork,executeWork,deferred} from './durable-work.js';
import {runAccountability,accountabilityResponse,publishAccountability} from './accountability.js';
import {correctStory} from './corrections.js';
import {searchPublisher,corroboratePublisher,enrichThinPublisherLead} from './source-diversity.js';
import {blockedLeadIdSql,leadSourceAllowed,preferredLeadIdSql} from './source-lead-policy.js';
import {isPriorityPublisher,readPriorityPublisher} from './priority-publishers.js';
import {parseFeed,canonicalizeUrl,titleKey,bestTitleCluster,bilingualEventKey,cleanFeedExcerpt} from './rss.js';
import {selectIndependentCoverage,corroboratedClaimCount} from './evidence-selection.js';
import {providerStatus} from './providers.js';
import {refreshAllCatalogs,hasQualifiedRoute} from './control-plane.js';
import {NEWS_PLAN,POEM_PLAN,SATIRE_PLAN} from './task-plan.js';
import {claimInvocation,completeInvocation,markInvocationUnknown,sealExecutionReceipt} from './receipts.js';
import {qualifyExactRoute,qualifyGoogleBackup,maintainFreeRoutes} from './qualification.js';
export {RateGovernor} from './control-plane.js';
import {analyzeArticle,createPoem,createSatire} from './editorial.js';
import {researchStatus,searchDiscovery} from './research-tools.js';
import {agentIdForName,publicAgentProfiles} from './agent-styles.js';
import {newsroomPhase,freshAdmissionSlots,NEWS_MAX_AGE_SECONDS} from './hourly-policy.js';
import {publishActivity} from './activity.js';
import {publishStorySnapshot,publishPoemSnapshots,publishFunSnapshot,rebuildPublicSnapshots} from './public-snapshots.js';

const JSON_HEADERS={'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=60, s-maxage=300','x-content-type-options':'nosniff'};
const AGENT_VERSION='aalochak-newsroom/2.5.0';
const nowSec=()=>Math.floor(Date.now()/1000);
const j=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{...JSON_HEADERS,...headers}});
const err=(message,status=400)=>j({ok:false,error:message},status,{'cache-control':'no-store'});
const uid=(prefix='id')=>prefix+'_'+crypto.randomUUID().replaceAll('-','');
async function cachedGet(request,ctx,ttl,produce){
  if(request.method!=='GET'||typeof caches==='undefined')return produce();
  const key=new Request(request.url,{method:'GET',headers:{accept:'application/json'}});
  const hit=await caches.default.match(key);if(hit)return hit;
  const response=await produce();if(!response.ok)return response;
  const h=new Headers(response.headers);h.set('cache-control','public,max-age='+ttl+',s-maxage='+ttl);
  const stored=new Response(response.body,{status:response.status,headers:h});ctx.waitUntil(caches.default.put(key,stored.clone()));return stored;
}
async function sha256(value){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function nptDate(ms=Date.now()){return new Date(ms+20_700_000).toISOString().slice(0,10)}
function safeSlug(value){return value.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,72)||'story'}
function feedAllowed(source){
  try{const feed=new URL(source.feed_url),home=new URL(source.homepage_url);return feed.protocol==='https:'&&home.protocol==='https:'&&((['global-world-bbc','bbc-ne'].includes(source.id)&&feed.hostname==='feeds.bbci.co.uk'&&home.hostname==='bbc.co.uk')||feed.hostname===home.hostname||feed.hostname.endsWith('.'+home.hostname)||home.hostname.endsWith('.'+feed.hostname))}catch{return false}
}
function cors(req,env){
  const canonical=env.PUBLIC_ORIGIN||'https://aalochak-ai.pages.dev',origin=req.headers.get('origin');const allowed=!origin||origin===canonical;
  return allowed?{'access-control-allow-origin':origin||canonical,'vary':'Origin'}:{};
}
async function lock(env,key,ttl=300){
  const now=nowSec(),expires=now+ttl;
  await env.DB.prepare('DELETE FROM publication_locks WHERE expires_at < ?1').bind(now).run();
  const r=await env.DB.prepare('INSERT OR IGNORE INTO publication_locks(key,expires_at) VALUES(?1,?2)').bind(key,expires).run();
  return (r.meta?.changes||0)>0;
}
async function unlock(env,key){await env.DB.prepare('DELETE FROM publication_locks WHERE key=?1').bind(key).run()}
async function event(env,runId,agent,stage,message,metadata={}){
  const row=await env.DB.prepare('SELECT COALESCE(MAX(seq),0)+1 seq FROM agent_events WHERE run_id=?1').bind(runId).first(),agentId=agentIdForName(agent);
  await env.DB.prepare('INSERT INTO agent_events(run_id,seq,agent,agent_id,stage,message_ne,created_at,metadata_json) VALUES(?1,?2,?3,?4,?5,?6,?7,?8)').bind(runId,row?.seq||1,agent,agentId,stage,message,nowSec(),JSON.stringify(metadata)).run();
}
async function startRun(env,type,source,meta={}){const id=uid('run');await env.DB.prepare("INSERT INTO agent_runs(id,job_type,state,source,started_at,metadata_json) VALUES(?1,?2,'running',?3,?4,?5)").bind(id,type,source,nowSec(),JSON.stringify(meta)).run();return id}
async function finishRun(env,id,state,extra={}){if(extra.receipt){await env.DB.prepare("UPDATE agent_runs SET state=?2,finished_at=?3,error=?4,provider=COALESCE(?5,provider),model=COALESCE(?6,model),request_count=request_count+?7,metadata_json=json_patch(COALESCE(metadata_json,\'{}\'),?8) WHERE id=?1").bind(id,state,nowSec(),extra.error||null,extra.provider||null,extra.model||null,extra.requests||0,JSON.stringify(extra.receipt)).run();return}await env.DB.prepare("UPDATE agent_runs SET state=?2,finished_at=?3,error=?4,provider=COALESCE(?5,provider),model=COALESCE(?6,model),request_count=request_count+?7 WHERE id=?1").bind(id,state,nowSec(),extra.error||null,extra.provider||null,extra.model||null,extra.requests||0).run()}
async function enqueue(env,body,delaySeconds=0){if(await persistWork(env,body,delaySeconds))return;await env.JOBS.send(body,{delaySeconds})}
async function recordSourceSuccess(env,sourceId){
  const now=nowSec();await env.DB.prepare("INSERT INTO source_health(source_id,consecutive_failures,next_attempt_at,last_status,last_error,last_success_at) VALUES(?1,0,NULL,200,NULL,?2) ON CONFLICT(source_id) DO UPDATE SET consecutive_failures=0,next_attempt_at=NULL,last_status=200,last_error=NULL,last_success_at=excluded.last_success_at").bind(sourceId,now).run();
}
async function recordSourceFailure(env,sourceId,error){
  const current=await env.DB.prepare("SELECT consecutive_failures FROM source_health WHERE source_id=?1").bind(sourceId).first(),count=Math.min(20,(Number(current?.consecutive_failures)||0)+1),delays=[300,900,3600,21600],delay=delays[Math.min(delays.length-1,count-1)],text=String(error?.message||error).slice(0,300),m=text.match(/returned\s+(\d{3})/i),status=m?Number(m[1]):null,now=nowSec();
  await env.DB.prepare("INSERT INTO source_health(source_id,consecutive_failures,next_attempt_at,last_status,last_error,last_success_at) VALUES(?1,?2,?3,?4,?5,NULL) ON CONFLICT(source_id) DO UPDATE SET consecutive_failures=excluded.consecutive_failures,next_attempt_at=excluded.next_attempt_at,last_status=excluded.last_status,last_error=excluded.last_error").bind(sourceId,count,now+delay,status,text).run();
  return {count,retryAfterSeconds:delay,status};
}

function sourceDesk(source){return source.language==='ne'?'domestic':source.id.startsWith('global-tech-')?'tech':source.id.startsWith('global-world-')?'international':null}
function inSourceDesk(source,item){
 const desk=sourceDesk(source);if(!desk)return false;
 const title=String(item.title||'').normalize('NFC'),path=String(item.url||'').toLowerCase();
 const domesticEN=/\b(nepal|nepali|kathmandu|pokhara|lalitpur|biratnagar)\b/i.test(title);
 if(desk!=='domestic')return !domesticEN&&/[A-Za-z]/.test(title);
 if(!/[\u0900-\u097f]/u.test(title))return false;
 // Explicit international/technology desks are covered by English feeds, not duplicate domestic editions.
 return !/\/(?:international|world|technology|tech|ai)(?:\/|$|[?#])/i.test(path);
}

async function ingestSource(env,source,runId){
  if(!feedAllowed(source))throw new Error('feed origin refused for '+source.id);
  const headers={'user-agent':'AalochakBot/1.5 (+https://aalochak-ai.pages.dev/methodology)','accept':'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5'};
  if(source.etag)headers['if-none-match']=source.etag;if(source.last_modified)headers['if-modified-since']=source.last_modified;
  let items=[],res=null;
  if(isPriorityPublisher(source)){items=await readPriorityPublisher(source,{known:async url=>Boolean(await env.DB.prepare('SELECT id FROM raw_articles WHERE source_id=?1 AND canonical_url=?2 LIMIT 1').bind(source.id,url).first())})}else if(source.kind==='search'){items=await searchPublisher(env,source)}else{
  res=await fetch(source.feed_url,{headers,signal:AbortSignal.timeout(12_000)});
  if(res.status===304){await env.DB.prepare('UPDATE sources SET last_fetched_at=?2 WHERE id=?1').bind(source.id,nowSec()).run();await recordSourceSuccess(env,source.id);await event(env,runId,'सङ्कलक','collect','स्रोतमा नयाँ RSS सामग्री भेटिएन।',{source:source.id});return 0}
  if(!res.ok)throw new Error('feed '+source.id+' returned '+res.status);
  const type=res.headers.get('content-type')||'',body=(await res.text()).slice(0,2_000_000);items=parseFeed(body).slice(0,6);
  if(!items.length)throw new Error('feed '+source.id+' contained no parseable items ('+type+')');
  }
  const recent=(await env.DB.prepare("SELECT r.id,r.source_id,r.title,r.author,r.cluster_key,r.published_at,r.fetched_at,s.language FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.source_id<>?1 AND r.fetched_at>?2 AND s.enabled=1 ORDER BY r.fetched_at DESC LIMIT 60").bind(source.id,nowSec()-18*3600).all()).results;
  const ready=await hasQualifiedRoute(env,{requiresTools:env.AGENT_TOOLS_ENABLED==='true'});
  let inserted=0,matched=0;
  for(const item of items){
    if(!inSourceDesk(source,item))continue;
    let canonical;try{canonical=canonicalizeUrl(item.url)}catch{continue}
    const snippet=cleanFeedExcerpt(item.snippet).slice(0,2800);
    const hash=await sha256(source.id+'\n'+canonical+'\n'+item.title+'\n'+snippet),id='article_'+hash.slice(0,24),fetched=nowSec();
    const old=await env.DB.prepare('SELECT id,title,content_hash FROM raw_articles WHERE url=?1').bind(canonical).first();
    if(old){if(old.title!==item.title)await env.DB.prepare('INSERT OR IGNORE INTO headline_history(article_id,title,seen_at) VALUES(?1,?2,?3)').bind(old.id,item.title,fetched).run();continue}
    const itemAt=item.publishedAt??fetched,eventKey=bilingualEventKey(item.title);
    const freshCoverage=recent.filter(r=>Math.abs((r.published_at??r.fetched_at)-itemAt)<=8*3600 && (r.language===source.language||(eventKey&&eventKey===bilingualEventKey(r.title))));
    const match=bestTitleCluster(item.title,freshCoverage,{threshold:.58});
    const key=match?.row?.cluster_key||titleKey(item.title),status=(item.publishedAt??fetched)<fetched-NEWS_MAX_AGE_SECONDS?'ignored':'new';
    await env.DB.prepare(`INSERT OR IGNORE INTO raw_articles(id,source_id,url,canonical_url,title,author,published_at,fetched_at,snippet,raw_text,content_hash,status,cluster_key)
      VALUES(?1,?2,?3,?3,?4,?5,?6,?7,?8,NULL,?9,?10,?11)`).bind(id,source.id,canonical,item.title,item.author||null,item.publishedAt,fetched,snippet,hash,status,key).run();
    await env.DB.prepare('INSERT OR IGNORE INTO headline_history(article_id,title,seen_at) VALUES(?1,?2,?3)').bind(id,item.title,fetched).run();
    inserted++;if(match)matched++;
  }
  await env.DB.prepare('UPDATE sources SET last_fetched_at=?2,etag=?3,last_modified=?4 WHERE id=?1').bind(source.id,nowSec(),res?.headers.get('etag')||null,res?.headers.get('last-modified')||null).run();
  await recordSourceSuccess(env,source.id);
  await event(env,runId,'सङ्कलक','collect','RSS metadata सङ्कलन र cross-outlet clustering पूरा भयो।',{source:source.id,items:items.length,inserted,matched,queuedForAnalysis:0,inferenceReady:ready});
  return inserted;
}
async function handleIngest(env,job){
  const runId=await startRun(env,'ingest','queue',job);try{
    const now=nowSec(),feedBatch=Math.max(2,Math.min(6,Number(env.NEWS_FEEDS_PER_TICK)||4)),rows=job.sourceId?(await env.DB.prepare("SELECT s.* FROM sources s LEFT JOIN source_health h ON h.source_id=s.id WHERE s.id=?1 AND s.enabled=1 AND (s.kind<>'discovery' OR s.id IN ("+preferredLeadIdSql+")) AND (h.next_attempt_at IS NULL OR h.next_attempt_at<=?2)").bind(job.sourceId,now).all()).results:(await env.DB.prepare("SELECT s.* FROM sources s LEFT JOIN source_health h ON h.source_id=s.id WHERE s.enabled=1 AND (s.kind<>'discovery' OR s.id IN ("+preferredLeadIdSql+")) AND (s.last_fetched_at IS NULL OR s.last_fetched_at<=?1-(s.fetch_interval_min*60)) AND (h.next_attempt_at IS NULL OR h.next_attempt_at<=?1) ORDER BY COALESCE(s.last_fetched_at,0) ASC LIMIT "+feedBatch).bind(now).all()).results;
    let total=0,failures=0;for(const source of rows){try{total+=await ingestSource(env,source,runId)}catch(e){failures++;const health=await recordSourceFailure(env,source.id,e);await event(env,runId,'सङ्कलक','error','स्रोत सङ्कलन असफल भयो; backoff लागू गरियो।',{source:source.id,error:String(e?.message||e).slice(0,300),health})}}
    await finishRun(env,runId,rows.length&&failures===rows.length?'failed':'succeeded',{error:rows.length&&failures===rows.length?'all selected sources failed':null});return total;
  }catch(e){await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,500),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e}
}
async function handleAnalyze(env,job){
  const runId=await startRun(env,'analyze','queue',job);let operationKey=null;
  try{
    const article=await env.DB.prepare('SELECT * FROM raw_articles WHERE id=?1').bind(job.articleId).first();if(!article||(!job.force&&['analyzed','ignored'].includes(article.status))){await finishRun(env,runId,'skipped');return}
    const source=await env.DB.prepare('SELECT * FROM sources WHERE id=?1').bind(article.source_id).first();if(!source)throw new Error('source missing');
    if(!leadSourceAllowed(source,article)){await env.DB.prepare("UPDATE raw_articles SET status='new' WHERE id=?1 AND status='queued'").bind(article.id).run();await finishRun(env,runId,'skipped',{error:'publisher_secondary_only'});return;}
    if((job.force&&['analyzed','ignored','error'].includes(article.status))||(!job.force&&article.status==='error')){await env.DB.prepare("UPDATE raw_articles SET status='queued' WHERE id=?1").bind(article.id).run();article.status='queued'}
    if(!job.force&&(article.published_at??article.fetched_at)<nowSec()-NEWS_MAX_AGE_SECONDS){await env.DB.prepare("UPDATE raw_articles SET status='ignored' WHERE id=?1 AND status IN ('new','queued','error') AND NOT EXISTS(SELECT 1 FROM story_sources ss WHERE ss.article_id=raw_articles.id)").bind(article.id).run();await finishRun(env,runId,'skipped',{error:'stale_news_6h'});return;}
    if(!(await hasQualifiedRoute(env,{requiresTools:false}))){if(env.__work)throw deferred('no_qualified_route',3600);await finishRun(env,runId,'skipped',{error:'no qualified inference route'});return}
    if(!job.force&&(!source.enabled||!inSourceDesk(source,{title:article.title,url:article.url}))){await env.DB.prepare("UPDATE raw_articles SET status='ignored' WHERE id=?1 AND status='queued'").bind(article.id).run();await finishRun(env,runId,'skipped',{error:'outside_active_news_desk'});return;}
    // Analysis uses only the hourly collected evidence bucket.
    const cluster=(await env.DB.prepare("SELECT r.*,s.name outlet,s.language source_language FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.cluster_key=?1 AND ABS(COALESCE(r.published_at,r.fetched_at)-?2)<=28800 AND s.enabled=1 AND r.id<>?3 ORDER BY r.published_at DESC LIMIT 8").bind(article.cluster_key,article.published_at??article.fetched_at,article.id).all()).results;
    const related=selectIndependentCoverage({...article,outlet:source.name,source_language:source.language},cluster.filter(r=>r.source_language===source.language||(bilingualEventKey(article.title)&&bilingualEventKey(article.title)===bilingualEventKey(r.title))));
    const sourceCount=related.length;
    if(!sourceCount){await env.DB.prepare("UPDATE raw_articles SET status='ignored' WHERE id=?1").bind(article.id).run();await finishRun(env,runId,'skipped',{error:'no source evidence'});return}
    operationKey=job.force?'analysis-repair:'+article.id+':'+String(job.revision||'repair-v1'):'analysis-cluster:'+await sha256(article.cluster_key);
    if(!(await claimInvocation(env,{operationKey,runId,version:AGENT_VERSION}))){await env.DB.prepare("UPDATE raw_articles SET status='ignored' WHERE id=?1 AND status='queued'").bind(article.id).run();await finishRun(env,runId,'skipped',{error:'cluster already dispatched'});return}
    const expanded=await enrichThinPublisherLead(source,article);
    const writingArticle=expanded?{...article,snippet:expanded}:article;
    const sourceContextHash=expanded?await sha256(expanded):null;
    await event(env,runId,'सङ्कलक','context','स्वतन्त्र स्रोत, headline history र discovery context को सीमित bundle तयार भयो।',{articleId:article.id,sourceCount,sourceContextHash,plan:NEWS_PLAN.schema});
    await event(env,runId,'लेखक','write','एकै सीमित AI call भित्र नेपाली लेखन, विश्लेषण र आलोचना शैली लागू हुँदैछ।',{articleId:article.id});
    const x=await analyzeArticle({...env,RESEARCH_ENRICHMENT_ENABLED:'false'},writingArticle,source,{related_coverage:related},{singleSource:sourceCount===1,expandedLead:Boolean(expanded)});
    if(sourceDesk(source)==='tech')x.category='tech';else if(sourceDesk(source)==='international'&&!['tech','market','economy','health','environment','sports','entertainment'].includes(x.category))x.category='international';
    await event(env,runId,'विश्लेषक','analyze','दाबी, त्यसको आधार र छुटेको सन्दर्भ केलाइयो।',{confidence:x.confidence});
    const editorialIssues=[];
    const evidenceIds=new Set(related.map(r=>r.id));
    for(const c of x.claims){c.evidence_ids=(Array.isArray(c.evidence_ids)?c.evidence_ids:[]).filter(id=>evidenceIds.has(id));if(c.status==='supported'&&!c.evidence_ids.length)c.status='uncertain'}
    const grounded=x.claims.filter(c=>c.evidence_ids.length>0&&c.status==='supported');
    x.corroborated_claim_count=corroboratedClaimCount(grounded,related);
    const publishable=grounded.length>0&&x.editorial_action!=='discard',status='published';
    if(!publishable){await env.DB.prepare("UPDATE raw_articles SET status='ignored' WHERE id=?1").bind(article.id).run();await completeInvocation(env,operationKey);await finishRun(env,runId,'skipped',{error:'no_grounded_claim',provider:x._route.provider,model:x._route.model,requests:x._receipt?.modelCalls||1});return;}
    const base=await sha256(article.id+'\n'+x.headline_ne),previous=job.force?await env.DB.prepare("SELECT s.id,s.slug FROM stories s JOIN story_sources ss ON ss.story_id=s.id WHERE ss.article_id=?1 AND s.status IN ('rejected','published','corrected') ORDER BY s.updated_at DESC LIMIT 1").bind(article.id).first():null,id=previous?.id||'story_'+base.slice(0,20),slug=previous?.slug||safeSlug(x.headline_ne)+'-'+base.slice(0,6),ts=nowSec(),published=publishable?ts:null;
    await env.DB.prepare(`INSERT OR IGNORE INTO stories(id,slug,headline_ne,summary_ne,analysis_ne,missing_ne,impact_ne,simple_ne,entities_json,category,status,confidence,framing_score,source_count,published_at,updated_at,agent_version,provider,model,is_demo)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,0)`).bind(id,slug,x.headline_ne,x.summary_ne,x.analysis_ne,x.missing_ne,x.impact_ne,x.simple_ne,JSON.stringify(x.entities_ne),x.category,'review',x.confidence,x.framing_score,sourceCount,null,ts,AGENT_VERSION,x._route.provider,x._route.model).run();
    if(job.force){await env.DB.prepare("UPDATE stories SET headline_ne=?2,summary_ne=?3,analysis_ne=?4,missing_ne=?5,impact_ne=?6,simple_ne=?7,entities_json=?8,category=?9,status='review',confidence=?10,framing_score=?11,source_count=?12,published_at=NULL,updated_at=?13,agent_version=?14,provider=?15,model=?16 WHERE id=?1").bind(id,x.headline_ne,x.summary_ne,x.analysis_ne,x.missing_ne,x.impact_ne,x.simple_ne,JSON.stringify(x.entities_ne),x.category,x.confidence,x.framing_score,sourceCount,ts,AGENT_VERSION,x._route.provider,x._route.model).run();await env.DB.prepare("DELETE FROM claims WHERE story_id=?1").bind(id).run()}
    const headlineMap=new Map((x.source_headlines_ne||[]).map(v=>[v.article_id,v.headline_ne]));for(const r of related){const display=r.source_language==='ne'?r.title:(headlineMap.get(r.id)||'मूल अङ्ग्रेजी शीर्षक हेर्नुहोस्');await env.DB.prepare(`INSERT OR IGNORE INTO story_sources(story_id,article_id,outlet_name,original_headline,headline_ne,url,published_at,content_hash) VALUES(?1,?2,?3,?4,?5,?6,?7,?8)`).bind(id,r.id,r.outlet,r.title,display,r.url,r.published_at,r.content_hash).run()}
    for(const claim of x.claims){const cid=uid('claim'); const evidence=related.filter(r=>claim.evidence_ids?.includes(r.id));await env.DB.prepare(`INSERT INTO claims(id,story_id,text_ne,status,explanation_ne,evidence_json,confidence) VALUES(?1,?2,?3,?4,?5,?6,?7)`).bind(cid,id,claim.text_ne,claim.status==='supported'&&!evidence.length?'uncertain':claim.status,claim.explanation_ne,JSON.stringify(evidence.slice(0,4).map(r=>({article_id:r.id,url:r.url}))),claim.confidence).run()}
    await env.DB.prepare('INSERT INTO story_versions(story_id,version,payload_json,reason,created_at,provider,model) SELECT ?1,COALESCE(MAX(version),0)+1,?2,?3,?4,?5,?6 FROM story_versions WHERE story_id=?1').bind(id,JSON.stringify({...x,primary_source_id:source.id,_route:undefined,_receipt:undefined}),job.force?'reprocessed after publication repair':'initial agent publication',ts,x._route.provider,x._route.model).run();
    await env.DB.prepare("UPDATE raw_articles SET status='analyzed' WHERE id=?1").bind(article.id).run();
    await event(env,runId,'तथ्य','verify',x.corroborated_claim_count>0?'कम्तीमा एउटा दाबीका लागि अलग मूल स्रोत भेटिए।':sourceCount>=2?'अलग स्रोत भेटिए; एउटै दाबीको स्वतन्त्र पुष्टि स्थापित छैन।':'एक स्रोतको समाचार; स्वतन्त्र पुष्टि बाँकी रहेको खुलाइएको छ।',{sourceCount,confidence:x.confidence});
    await event(env,runId,'आलोचक','critique','फ्रेमिङ, छुटेको सन्दर्भ र प्रभाव समीक्षा गरियो।',{storyId:id,confidence:x.confidence});
    await event(env,runId,'सम्पादक',publishable?'publish':'hold',publishable?'विश्लेषण प्रकाशित भयो।':'सम्पादकीय परीक्षण पूरा नभएकाले सामग्री समीक्षाका लागि रोकियो।',{storyId:id,editorialIssues});
    await env.DB.prepare('UPDATE agent_runs SET story_id=?2,artifact_id=?2 WHERE id=?1').bind(runId,id).run();
    await completeInvocation(env,operationKey);
    const receipt=await sealExecutionReceipt(env,{runId,operationKey,version:AGENT_VERSION,plan:NEWS_PLAN,subjectId:article.id,artifactId:id,status,route:x._route,execution:x._receipt,sourceHashes:[...related.map(r=>r.content_hash),...(sourceContextHash?[sourceContextHash]:[])]});
    await event(env,runId,'सम्पादक','receipt','प्रकाशन निर्णयको सामग्री-रहित execution receipt सील गरियो।',{receiptPin:receipt.receiptPin});
    await finishRun(env,runId,'succeeded',{provider:x._route.provider,model:x._route.model,requests:x._receipt?.modelCalls||1});if(publishable){await env.DB.prepare("UPDATE stories SET status='published',published_at=?2 WHERE id=?1").bind(id,published).run();await enqueue(env,{type:'story_snapshot',id})}
  }catch(e){if(operationKey)await markInvocationUnknown(env,operationKey).catch(()=>{});if(e?.code!=='NEWSROOM_DEFER')await env.DB.prepare("UPDATE raw_articles SET status='error' WHERE id=?1").bind(job.articleId).run().catch(()=>{});await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,500),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e}
}
// Privileged queue only. No public route, poem row, story event or public snapshot.
// One fence per test ID; the private result expires automatically.
async function handlePoemPreview(env,job){
 const id=job.id;
 if(typeof id!=='string'||!/^poem-test-[a-f0-9]{32}$/u.test(id))return;
 const date=nptDate(),key='private:poetry-preview:'+id;
 const runId=await startRun(env,'poem_preview','queue',{date,id});
 if(!await claimInvocation(env,{operationKey:key,runId,version:AGENT_VERSION})){
  await finishRun(env,runId,'skipped',{error:'preview already attempted'});return;
 }
 const options={expirationTtl:86400};
 try{
  const x=await draftDailyPoem({...env,MAX_ROUTE_ATTEMPTS:'1',__trace:[]},date,true);
  await env.PUBLIC_CACHE.put(key,JSON.stringify({date,title_ne:x.title_ne,form:x.form,lines_ne:x.lines_ne,poet_note_ne:x.poet_note_ne,provider:x._route.provider,model:x._route.model,model_calls:x._receipt.modelCalls}),options);
  await completeInvocation(env,key);
  await finishRun(env,runId,'succeeded',{provider:x._route.provider,model:x._route.model,requests:1});
 }catch(e){
  await markInvocationUnknown(env,key).catch(()=>{});
  const error=String(e?.message||e).slice(0,240);
  if(!await env.PUBLIC_CACHE.get(key))await env.PUBLIC_CACHE.put(key,JSON.stringify({date,error}),options);
  await finishRun(env,runId,'failed',{error});
 }
}
async function draftDailyPoem(env,date,includeToday=false,stories){
 const source=stories??(await env.DB.prepare("SELECT id,headline_ne,category,impact_ne FROM stories WHERE status IN ('published','corrected') ORDER BY published_at DESC LIMIT 12").all()).results;
 const op=includeToday?'<=':'<';
 const prior=(await env.DB.prepare("SELECT title_ne,lines_json FROM poems WHERE published_date"+op+"?1 AND status='published' AND is_demo=0 ORDER BY published_date DESC LIMIT 3").bind(date).all()).results.map(p=>{try{const lines=JSON.parse(p.lines_json);return {title_ne:p.title_ne,lines_ne:Array.isArray(lines)?lines:[]}}catch{return {title_ne:p.title_ne,lines_ne:[]}}});
 return createPoem(env,source,date,prior);
}
async function handlePoem(env,job){
  const date=job.date||nptDate(),key='poem:'+date;if(!(await lock(env,key,900))){if(env.__work)throw deferred('poem_lock_busy',900);return;}
  const runId=await startRun(env,'poem','queue',{date});let operationKey=null;
  try{
    if(await env.DB.prepare('SELECT 1 ok FROM poems WHERE published_date=?1').bind(date).first()){await finishRun(env,runId,'skipped');return}
    if(!(await hasQualifiedRoute(env))){if(env.__work)throw deferred('no_qualified_route',3600);await finishRun(env,runId,'skipped',{error:'no qualified inference route'});return}
    if(await env.DB.prepare("SELECT 1 ok FROM execution_fences f LEFT JOIN agent_runs r ON r.id=f.run_id WHERE f.operation_key LIKE 'poem:%:'||?1 AND NOT (f.state='consumed_or_unknown' AND COALESCE(r.state,'')='failed' AND COALESCE(r.error,'')='invalid poem lines') LIMIT 1").bind(date).first()){await finishRun(env,runId,'skipped',{error:'legacy daily poem fence'});return}
    operationKey='poem:'+date;if(!(await claimInvocation(env,{operationKey,runId,version:AGENT_VERSION}))){await finishRun(env,runId,'skipped',{error:'duplicate or previously uncertain invocation'});return}
    const stories=(await env.DB.prepare("SELECT id,headline_ne,category,impact_ne FROM stories WHERE status IN ('published','corrected') ORDER BY published_at DESC LIMIT 12").all()).results;
    // On quiet days the poet can choose an independent literary theme.
    await event(env,runId,'कवि','inspire','दिनका व्यापक मानवीय विषयबाट सीमित एक-call कविता सिर्जना हुँदैछ।',{storyCount:stories.length,plan:POEM_PLAN.schema});
    const x=await draftDailyPoem(env,date,false,stories),id='poem_'+date.replaceAll('-',''),ts=nowSec();
    await env.DB.prepare(`INSERT INTO poems(id,published_date,title_ne,lines_json,theme,mood,inspiration_ne,poet_note_ne,inspired_story_ids_json,status,created_at,agent_version,provider,model,is_demo)
      VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,'published',?10,?11,?12,?13,0)`).bind(id,date,x.title_ne,JSON.stringify(x.lines_ne),x.theme,x.mood,x.inspiration_ne,x.poet_note_ne,JSON.stringify(stories.slice(0,6).map(s=>s.id)),ts,AGENT_VERSION,x._route.provider,x._route.model).run();
    await event(env,runId,'सम्पादक','publish','आजको मौलिक एआई कविता प्रकाशित भयो।',{poemId:id,date});
    await completeInvocation(env,operationKey);await sealExecutionReceipt(env,{runId,operationKey,version:AGENT_VERSION,plan:POEM_PLAN,subjectId:date,artifactId:id,status:'published',route:x._route,execution:x._receipt,sourceHashes:[]});
    await finishRun(env,runId,'succeeded',{provider:x._route.provider,model:x._route.model,requests:x._receipt?.modelCalls||1});await publishPoemSnapshots(env,id);
  }catch(e){if(operationKey)await markInvocationUnknown(env,operationKey).catch(()=>{});await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,500),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e}finally{await unlock(env,key)}
}
async function handleSatire(env,job){
  const runId=await startRun(env,'satire','queue',job);let operationKey=null;
  try{
    const story=job.storyId?await env.DB.prepare("SELECT * FROM stories WHERE id=?1 AND status IN ('published','corrected')").bind(job.storyId).first():await env.DB.prepare("SELECT * FROM stories WHERE status IN ('published','corrected') ORDER BY published_at DESC LIMIT 1").first();
    if(!story){if(env.__work)throw deferred('no_eligible_published_story',3600);await finishRun(env,runId,'skipped');return}
    if(story.category==='health'||/मृत्यु|हत्या|पीडित|दुर्घटना|बाढी|भूकम्प/i.test(story.headline_ne)){await finishRun(env,runId,'skipped',{error:'dignity guardrail'});return}
    if(!(await hasQualifiedRoute(env))){if(env.__work)throw deferred('no_qualified_route',3600);await finishRun(env,runId,'skipped',{error:'no qualified inference route'});return}
    const satireDay=job.day||nptDate(),start=Math.floor(Date.parse(satireDay+'T00:00:00Z')/1000)-20700;
    if(await env.DB.prepare("SELECT 1 ok FROM creative_items WHERE kind='satire' AND status='published' AND published_at>=?1 AND published_at<?2 LIMIT 1").bind(start,start+86400).first()||await env.DB.prepare("SELECT 1 ok FROM execution_fences WHERE operation_key LIKE 'satire:%:'||?1 LIMIT 1").bind(satireDay).first()){await finishRun(env,runId,'skipped',{error:'legacy daily satire fence or publication'});return}
    operationKey='satire:'+satireDay;if(!(await claimInvocation(env,{operationKey,runId,version:AGENT_VERSION}))){await finishRun(env,runId,'skipped',{error:'duplicate or previously uncertain invocation'});return}
    const x=await createSatire(env,story),id=uid('satire');
    await env.DB.prepare(`INSERT INTO creative_items(id,kind,story_id,title_ne,body_ne,metadata_json,status,published_at,provider,model,agent_version) VALUES(?1,'satire',?2,?3,?4,?5,'published',?6,?7,?8,?9)`).bind(id,story.id,x.title_ne,x.body_ne,JSON.stringify({tone:x.tone||'dry'}),nowSec(),x._route.provider,x._route.model,AGENT_VERSION).run();
    await completeInvocation(env,operationKey);await sealExecutionReceipt(env,{runId,operationKey,version:AGENT_VERSION,plan:SATIRE_PLAN,subjectId:story.id,artifactId:id,status:'published',route:x._route,execution:x._receipt,sourceHashes:[]});
    await finishRun(env,runId,'succeeded',{provider:x._route.provider,model:x._route.model,requests:x._receipt?.modelCalls||1});await publishFunSnapshot(env);
  }catch(e){if(operationKey)await markInvocationUnknown(env,operationKey).catch(()=>{});await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,500),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e}
}
async function handleCleanup(env){
  const runId=await startRun(env,'cleanup','scheduled');try{
    const raw=nowSec()-14*86400,logs=nowSec()-30*86400;
    let cleared=0,deleted=0,discarded=0;
    for(let i=0;i<10;i++){const r=await env.DB.prepare(`UPDATE raw_articles SET raw_text=NULL,snippet='' WHERE id IN (SELECT id FROM raw_articles WHERE (raw_text IS NOT NULL OR COALESCE(snippet,'')<>'') AND fetched_at<?1 LIMIT 500)`).bind(raw).run();cleared+=r.meta?.changes||0;if((r.meta?.changes||0)<500)break}
    for(let i=0;i<10;i++){const r=await env.DB.prepare(`DELETE FROM raw_articles WHERE id IN (SELECT r.id FROM raw_articles r WHERE r.fetched_at<?1 AND r.status IN ('new','ignored','error','analyzed') AND NOT EXISTS(SELECT 1 FROM story_sources ss WHERE ss.article_id=r.id) LIMIT 500)`).bind(raw).run();discarded+=r.meta?.changes||0;if((r.meta?.changes||0)<500)break}
    for(let i=0;i<10;i++){const r=await env.DB.prepare(`DELETE FROM agent_runs WHERE id IN (SELECT id FROM agent_runs WHERE finished_at IS NOT NULL AND finished_at<?1 LIMIT 500)`).bind(logs).run();deleted+=r.meta?.changes||0;if((r.meta?.changes||0)<500)break}
    await env.DB.prepare('DELETE FROM research_cache WHERE expires_at<?1').bind(nowSec()).run();await env.DB.prepare('DELETE FROM external_quota_windows WHERE updated_at<?1').bind(nowSec()-40*86400).run();
    await rebuildPublicSnapshots(env,{full:false});for(const kind of ['prediction','debate'])await publishAccountability(env,kind);
    await event(env,runId,'सम्पादक','cleanup','पुरानो अस्थायी सामग्री हटाइयो; प्रकाशित सामग्री र कविता स्थायी राखियो; सार्वजनिक index snapshot मर्मत गरियो।',{clearedRaw:cleared,discardedRaw:discarded,deletedRuns:deleted});
    await finishRun(env,runId,'succeeded');
  }catch(e){await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,500),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e}
}
async function handleQualification(env,job){
  const runId=await startRun(env,'qualify_route','manual',job);try{
    const result=await qualifyExactRoute(env,job);await event(env,runId,'राउटर','qualify','ठ्याक्कै provider/model मा सीमित qualification चलाइयो; fallback वा retry भएन।',{result});
    await finishRun(env,runId,result.status==='passed'?'succeeded':'failed',{error:result.code||null,requests:result.calls||0,provider:result.provider||null,model:result.model||null});
    if(result.status==='passed'){
      const pending=(await env.DB.prepare("SELECT id FROM raw_articles WHERE status='queued' ORDER BY fetched_at DESC LIMIT 5").all()).results;
      for(let n=0;n<pending.length;n++)await enqueue(env,{type:'analyze',articleId:pending[n].id},n*15);
    }
    return result;
  }catch(e){await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,500),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e}
}
async function handleCatalogRefresh(env){const runId=await startRun(env,'catalog_refresh','scheduled');try{const result=await refreshAllCatalogs(env),maintenance=await maintainFreeRoutes(env,{runId}),google=await qualifyGoogleBackup(env,{runId});await event(env,runId,'राउटर','catalog','प्रदायक model catalog refresh र सीमित Google backup qualification सम्पन्न।',{result,maintenance,google});await finishRun(env,runId,'succeeded',{requests:(maintenance.calls||0)+(google.calls||0)})}catch(e){await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,500),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e}}
async function refillNews(env){
  const now=nowSec(),cap=4,age=NEWS_MAX_AGE_SECONDS;
  const pending=await env.DB.prepare("SELECT COUNT(*) n,COALESCE(SUM(CASE WHEN attempts=0 AND state='waiting' THEN 1 ELSE 0 END),0) fresh FROM newsroom_work WHERE type='analyze' AND id NOT LIKE 'analysis-repair:%' AND state IN ('waiting','leased') AND expires_at>?1").bind(now).first();
  const slots=freshAdmissionSlots({total:Number(pending?.n||0),fresh:Number(pending?.fresh||0),cap});
  for(let i=0;i<slots;i++){
    const candidate=await env.DB.prepare("SELECT r.id FROM raw_articles r JOIN sources src ON src.id=r.source_id LEFT JOIN (SELECT ss.outlet_name,COUNT(DISTINCT ss.story_id) live_count FROM story_sources ss JOIN stories st ON st.id=ss.story_id WHERE st.status IN ('published','corrected') GROUP BY ss.outlet_name) live ON live.outlet_name=src.name WHERE r.status='new' AND r.fetched_at>=?1 AND COALESCE(r.published_at,r.fetched_at)>=?1 AND src.enabled=1 AND src.id NOT IN ("+blockedLeadIdSql+") AND length(trim(COALESCE(r.snippet,'')))>=15 AND NOT EXISTS(SELECT 1 FROM newsroom_work w WHERE w.id='analysis:'||r.id) AND NOT EXISTS(SELECT 1 FROM story_sources ss JOIN raw_articles prior ON prior.id=ss.article_id JOIN stories st ON st.id=ss.story_id WHERE prior.cluster_key=r.cluster_key AND st.status IN ('published','corrected')) AND NOT EXISTS(SELECT 1 FROM newsroom_work w JOIN raw_articles wr ON w.id='analysis:'||wr.id WHERE (wr.source_id=r.source_id OR wr.cluster_key=r.cluster_key) AND w.state IN ('waiting','leased')) ORDER BY CAST(COALESCE(r.published_at,r.fetched_at)/900 AS INTEGER) DESC, CASE WHEN length(trim(r.snippet))>=500 THEN 2 WHEN length(trim(r.snippet))>=240 THEN 1 ELSE 0 END DESC, CASE WHEN src.id IN ("+preferredLeadIdSql+") THEN 0 ELSE 1 END,COALESCE(live.live_count,0) ASC,COALESCE(r.published_at,r.fetched_at) DESC,r.fetched_at DESC LIMIT 1").bind(now-age).first();
    if(!candidate)break;
    await enqueue(env,{type:'analyze',articleId:candidate.id});
    await env.DB.prepare("UPDATE raw_articles SET status='queued' WHERE id=?1 AND status='new' AND EXISTS(SELECT 1 FROM newsroom_work w WHERE w.id='analysis:'||raw_articles.id AND w.state IN ('waiting','leased'))").bind(candidate.id).run();
  }
}
async function expireStaleNews(env){
  await env.DB.batch([
  env.DB.prepare("UPDATE newsroom_work SET state='done',reason='publisher_secondary_only',updated_at=unixepoch() WHERE type='analyze' AND state='waiting' AND phase='before_dispatch' AND NOT EXISTS(SELECT 1 FROM newsroom_checkpoints c WHERE c.work_id=newsroom_work.id) AND NOT EXISTS(SELECT 1 FROM newsroom_inference_attempts a WHERE a.work_id=newsroom_work.id AND a.status='sent') AND EXISTS(SELECT 1 FROM raw_articles r WHERE r.id=json_extract(newsroom_work.payload_json,'$.articleId') AND r.source_id IN ("+blockedLeadIdSql+"))"),
  env.DB.prepare("UPDATE raw_articles SET status='new' WHERE status='queued' AND source_id IN ("+blockedLeadIdSql+") AND NOT EXISTS(SELECT 1 FROM newsroom_work w WHERE w.type='analyze' AND json_extract(w.payload_json,'$.articleId')=raw_articles.id AND w.state IN ('waiting','leased','uncertain'))"),
  env.DB.prepare("UPDATE newsroom_work SET state='failed',reason='analysis_retry_limit',updated_at=unixepoch() WHERE type='analyze' AND state='waiting' AND phase='before_dispatch' AND attempts>=2 AND NOT EXISTS(SELECT 1 FROM newsroom_checkpoints c WHERE c.work_id=newsroom_work.id) AND NOT EXISTS(SELECT 1 FROM newsroom_inference_attempts a WHERE a.work_id=newsroom_work.id AND a.status='sent')"),
  env.DB.prepare("UPDATE newsroom_work SET state='expired',reason='stale_news_6h',updated_at=unixepoch() WHERE type='analyze' AND id LIKE 'analysis:%' AND state='waiting' AND phase='before_dispatch' AND NOT EXISTS(SELECT 1 FROM newsroom_checkpoints c WHERE c.work_id=newsroom_work.id) AND EXISTS(SELECT 1 FROM raw_articles r WHERE r.id=json_extract(newsroom_work.payload_json,'$.articleId') AND coalesce(r.published_at,r.fetched_at)<unixepoch()-21600)"),
  env.DB.prepare("UPDATE raw_articles AS r SET status='ignored' WHERE r.status IN ('new','queued','error') AND coalesce(r.published_at,r.fetched_at)<unixepoch()-21600 AND NOT EXISTS (SELECT 1 FROM story_sources ss WHERE ss.article_id=r.id) AND NOT EXISTS (SELECT 1 FROM newsroom_work w WHERE w.type='analyze' AND json_extract(w.payload_json,'$.articleId')=r.id AND (w.state='leased' OR w.state='uncertain' OR (w.state='waiting' AND (w.id LIKE 'analysis-repair:%' OR w.phase='dispatched' OR EXISTS(SELECT 1 FROM newsroom_checkpoints c WHERE c.work_id=w.id)))))")]);
}
async function collectHourly(env){
  const now=nowSec(),cap=Math.max(4,Math.min(16,Number(env.NEWS_FEEDS_PER_HOUR)||12));
  const rows=(await env.DB.prepare("SELECT s.id FROM sources s LEFT JOIN source_health h ON h.source_id=s.id WHERE s.enabled=1 AND (s.kind<>'discovery' OR s.id IN ("+preferredLeadIdSql+")) AND (s.last_fetched_at IS NULL OR s.last_fetched_at<=?1-3600) AND (h.next_attempt_at IS NULL OR h.next_attempt_at<=?1) ORDER BY CASE WHEN s.id IN ("+preferredLeadIdSql+") THEN 0 ELSE 1 END,COALESCE(s.last_fetched_at,0) ASC LIMIT "+cap).bind(now).all()).results;
  // One invocation per source, serialized by the queue; no job shares a batch of external fetches.
  for(const row of rows)await enqueue(env,{type:'ingest',sourceId:row.id,collectionOnly:true});
  // Corroborate at most one likely story per hour during collection. Search remains a lead, not evidence.
  if(env.RESEARCH_ENRICHMENT_ENABLED==='true')await enqueue(env,{type:'corroborate_hourly'});
}
async function corroborateHourly(env){
  const row=await env.DB.prepare("SELECT r.* FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.status IN ('new','queued') AND s.enabled=1 AND s.id NOT IN ("+blockedLeadIdSql+") AND r.fetched_at>=?1 AND length(trim(COALESCE(r.snippet,'')))>=15 AND NOT EXISTS(SELECT 1 FROM raw_articles x WHERE x.cluster_key=r.cluster_key AND x.source_id<>r.source_id) ORDER BY r.fetched_at DESC LIMIT 1").bind(nowSec()-3600).first();
  if(!row)return;
  const source=await env.DB.prepare('SELECT * FROM sources WHERE id=?1').bind(row.source_id).first(),extra=await corroboratePublisher(env,row,source);
  if(extra){const {source:other,item}=extra,canonical=item.url,hash=await sha256(other.id+'\n'+canonical+'\n'+item.title+'\n'+item.snippet),id='article_'+hash.slice(0,24);if(selectIndependentCoverage(row,[{id,source_id:other.id,url:item.url,author:item.author,snippet:item.snippet}],2).length===2)await env.DB.prepare("INSERT OR IGNORE INTO raw_articles(id,source_id,url,canonical_url,title,author,published_at,fetched_at,snippet,raw_text,content_hash,status,cluster_key) VALUES(?1,?2,?3,?3,?4,?5,?6,?7,?8,NULL,?9,'new',?10)").bind(id,other.id,canonical,item.title,item.author||null,Math.floor(item.publishedAt),nowSec(),item.snippet,hash,row.cluster_key).run()}
}
async function handleTick(env,job){
 const time=job.scheduledAt||Date.now(),d=new Date(time),m=d.getUTCMinutes(),h=d.getUTCHours(),day=nptDate(time),phase=newsroomPhase(time);
 if(m===5&&h%6===0){await enqueue(env,{type:'catalog_refresh'});return}
 if(phase.collect){
   if(!await lock(env,'news-collect:'+Math.floor(time/60000),7200))return;
   await expireStaleNews(env);
   await collectHourly(env);
   await publishActivity(env);
   // Reconcile only orphaned work; never reset uncertain external dispatches.
   await env.DB.prepare("UPDATE stories SET status='rejected' WHERE status IN ('draft','review') AND updated_at<?1").bind(nowSec()-86400).run();
   await env.DB.prepare("UPDATE raw_articles SET status='analyzed' WHERE status='queued' AND EXISTS(SELECT 1 FROM story_sources ss JOIN stories st ON st.id=ss.story_id WHERE ss.article_id=raw_articles.id AND st.status IN ('published','corrected'))").run();
   await env.DB.prepare("UPDATE raw_articles SET status='new' WHERE status='queued' AND fetched_at>=?1 AND NOT EXISTS(SELECT 1 FROM newsroom_work w WHERE w.id='analysis:'||raw_articles.id) AND NOT EXISTS(SELECT 1 FROM story_sources ss WHERE ss.article_id=raw_articles.id)").bind(nowSec()-86400).run();
   for(const body of [{type:'poem',date:day},{type:'accountability',kind:'prediction',day},{type:'accountability',kind:'debate',day},{type:'satire',day}])await enqueue(env,body);
   // Creative work has its own opportunity, outside the news publication window.
   await pumpWork(env,'poem');
   return
 }
 if(phase.publish&&await lock(env,'news-dispatch:'+Math.floor(time/60000),7200)){
   await refillNews(env);
   // One dispatch per existing tick. A due retry waiting 20 minutes can beat fresh work.
   await pumpWork(env,'analyze','analysis:%');
 }
 // One extra creative slot per tick; no generic drain which could repeatedly consume the same job.
 if(phase.minute===10)await pumpWork(env,'accountability');
 else if(phase.minute===20)await pumpWork(env,'satire');
 else if(phase.minute===30)await pumpWork(env,'accountability');
 const abstractSlots=env.ABSTRACT_ARTICLES_ENABLED==='false'?[]:abstractSlotsForTick(time);
 if(abstractSlots.length&&await lock(env,'abstract-dispatch:'+Math.floor(time/60000),7200)){
   for(const body of abstractSlots)await persistWork(env,body);
   await pumpWork(env,'abstract_article');
 }
 if(h===20&&m===35)await enqueue(env,{type:'cleanup'});
}
// Authenticated queue-only diagnostic: exact qualified route, one editorial call,
 // existing public source metadata, no publication/claims/receipt mutation.
async function handleEditorialProbe(env,job){
 const platform=String(job.platform||''),model=String(job.model||'');
 if(!['groq','nvidia','google','kilo'].includes(platform)||!model||model.length>160)return;
 const runId=await startRun(env,'editorial_probe','manual',{platform,model});let scoped={...env,MAX_ROUTE_ATTEMPTS:'1',RESEARCH_ENRICHMENT_ENABLED:'false',__onlyRoute:{platform,model},__trace:[]};
 try{
  const article=await env.DB.prepare("SELECT r.* FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE s.enabled=1 AND r.status='new' AND s.language='ne' AND length(r.snippet) BETWEEN 100 AND 700 ORDER BY r.fetched_at DESC LIMIT 1").first();
  if(!article)throw new Error('no eligible probe evidence');
  const source=await env.DB.prepare('SELECT * FROM sources WHERE id=?1').bind(article.source_id).first();
  const result=await analyzeArticle(scoped,article,source,{related_coverage:[]},{singleSource:true});
  if(result.editorial_action==='discard'||!result.claims.some(c=>c.status==='supported'))throw new Error('probe output not publishable');
  await finishRun(env,runId,'succeeded',{provider:platform,model,requests:scoped.__trace.length});
 }catch(e){await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,200),provider:platform,model,requests:scoped.__trace.length})}
}
async function handleResearchProbe(env,job){const runId=await startRun(env,'research_probe','manual',{});try{const probeEnv=['langsearch','tavily'].includes(job.engine)?{...env,SEARCH_ENGINE_ORDER:job.engine,SEARCH_MAX_ATTEMPTS:'1'}:env;const search=await searchDiscovery(probeEnv,job.query||'नेपाल समसामयिक समाचार',{maxResults:3,sourceLanguage:'ne'});await event(env,runId,'अनुसन्धान','probe','निःशुल्क multi-engine discovery को सीमित probe पूरा भयो।',{searchProvider:search.provider,searchResults:search.results?.length||0,providersTried:search.providers_tried||[]});await finishRun(env,runId,'succeeded');return {search}}catch(e){await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,500),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e}}
async function handleReleaseProbe(env,job){
 if(env.RELEASE_PROBES_ENABLED!=='true'||job.release!==RELEASE_PROBE_ID||!RELEASE_PROBE_KINDS.includes(job.kind))return;
 if(!env.__work){await persistWork(env,job);return pumpWork(env,'release_probe')}
 const runId=await startRun(env,'release_probe_'+job.kind,'release-probe',{release:job.release,kind:job.kind}),operationKey='release-probe:'+job.release+':'+job.kind;
 if(!(await hasQualifiedRoute(env))){await finishRun(env,runId,'skipped',{error:'no qualified route'});throw deferred('no_qualified_route',3600)}
 if(!await claimInvocation(env,{operationKey,runId,version:AGENT_VERSION})){await finishRun(env,runId,'skipped',{error:'already attempted'});return}
 try{const x=await releaseProbe(env,job.kind);await completeInvocation(env,operationKey);await finishRun(env,runId,'succeeded',{provider:x._route.provider,model:x._route.model,requests:env.__trace?.length||1});}
 catch(e){await markInvocationUnknown(env,operationKey);await finishRun(env,runId,(e?.code==='NEWSROOM_DEFER'||e?.code==='COURT_STAGE_NEXT')?'skipped':'failed',{error:String(e?.message||e).slice(0,300),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__trace?.length||0});throw e;}
}
async function consume(env,job){if(legacyJobPaused(env,job))return;switch(job.type){case'morning_thought':return runMorning(env,job,{startRun,finishRun});case'morning_release':return releaseMorning(env,job);case'news_editorial_pilot':return runNewsEditorialPilot(env,job,{startRun,finishRun,event,publishStorySnapshot});case'research_pilot_step':return runResearchPilot(env,job);case'release_probe':return handleReleaseProbe(env,job);case'durable_work':return executeWork(env,job,consume);case'accountability':return runAccountability(env,job,{startRun,finishRun,event});case'forgotten_check':return;case'tick':return handleTick(env,job);case'catalog_refresh':return handleCatalogRefresh(env);case'qualify_route':return handleQualification(env,job);case'research_probe':return handleResearchProbe(env,job);case'editorial_probe':return handleEditorialProbe(env,job);case'correct_story':return correctStory(env,job,publishStorySnapshot);case'story_snapshot':return publishStorySnapshot(env,job.id);case'snapshot_rebuild':{const result=await rebuildPublicSnapshots(env,{full:Boolean(job.full)});for(const kind of ['prediction','debate'])await publishAccountability(env,kind);return result;}case'ingest':return handleIngest(env,job);case'corroborate_hourly':return corroborateHourly(env);case'analyze':return handleAnalyze(env,job);case'poem':return handlePoem(env,job);case'poem_preview':return handlePoemPreview(env,job);case'abstract_article':return runAbstractSlot(env,job,{startRun,finishRun});case'publish_abstract':return publishEditorAbstract(env,job);case'satire':return handleSatire(env,job);case'cleanup':return handleCleanup(env);default:throw new Error('unknown job '+job.type)}}
async function storyList(env,url){
  const category=url.searchParams.get('category'),search=String(url.searchParams.get('search')||'').trim().slice(0,80),page=Math.max(1,Number(url.searchParams.get('page'))||1),pageSize=Math.max(1,Math.min(24,Number(url.searchParams.get('pageSize')||url.searchParams.get('limit'))||12)),offset=(page-1)*pageSize,maxFraming=Number(url.searchParams.get('maxFraming'))||100,days=Math.max(0,Math.min(365,Number(url.searchParams.get('days'))||0)),cutoff=days?nowSec()-days*86400:0,sort=url.searchParams.get('sort')==='coverage'?'source_count DESC,published_at DESC':'published_at DESC';
  const clauses=["status='published'","published_at IS NOT NULL","framing_score<=?1","published_at>=?2"],args=[maxFraming,cutoff];if(category){clauses.push('category=?'+(args.length+1));args.push(category)}if(search){clauses.push("(headline_ne LIKE ?"+(args.length+1)+" OR summary_ne LIKE ?"+(args.length+2)+")");args.push('%'+search+'%','%'+search+'%')}
  const where=clauses.join(' AND '),count=await env.DB.prepare('SELECT COUNT(*) total FROM stories WHERE '+where).bind(...args).first(),total=Number(count?.total)||0;
  const rows=(await env.DB.prepare('SELECT id,slug,headline_ne,summary_ne,analysis_ne,missing_ne,impact_ne,simple_ne,entities_json,category,confidence,framing_score,source_count,published_at,agent_version,provider,model FROM stories WHERE '+where+' ORDER BY '+sort+' LIMIT ?'+(args.length+1)+' OFFSET ?'+(args.length+2)).bind(...args,pageSize,offset).all()).results;
  return j({ok:true,content_language:'ne',items:rows,total,page,pageSize,pages:Math.max(1,Math.ceil(total/pageSize))},200,{'cache-control':'public,max-age=60,s-maxage=300'});
}
async function detail(env,id){
  const story=await env.DB.prepare("SELECT * FROM stories WHERE (id=?1 OR slug=?1) AND status IN ('published','corrected')").bind(id).first();if(!story)return err('story not found',404);
  const [sources,claims]=await Promise.all([env.DB.prepare('SELECT outlet_name,COALESCE(headline_ne,?2) headline_ne,url,published_at,content_hash FROM story_sources WHERE story_id=?1 ORDER BY published_at DESC').bind(story.id,story.headline_ne).all(),env.DB.prepare('SELECT id,text_ne,status,explanation_ne,evidence_json,confidence FROM claims WHERE story_id=?1').bind(story.id).all()]);
  return j({ok:true,content_language:'ne',story:{...story,content_language:'ne',sources:sources.results,claims:claims.results.map(c=>({...c,evidence:JSON.parse(c.evidence_json||'[]'),evidence_json:undefined}))}},200,{'cache-control':'public,max-age=120,s-maxage=600'});
}
async function todayPoem(env){
  const date=nptDate(),p=await env.DB.prepare("SELECT * FROM poems WHERE published_date=?1 AND status='published'").bind(date).first();if(!p)return err('poem not published yet',404);
  return j({ok:true,content_language:'ne',poem:{...p,content_language:'ne',lines:JSON.parse(p.lines_json),inspired_story_ids:JSON.parse(p.inspired_story_ids_json),lines_json:undefined,inspired_story_ids_json:undefined}},200,{'cache-control':'public,max-age=300,s-maxage=3600'});
}
async function poemArchive(env,url){
  const theme=url.searchParams.get('theme'),page=Math.max(1,Number(url.searchParams.get('page'))||1),size=14,off=(page-1)*size;
  const q=theme?env.DB.prepare("SELECT id,published_date,title_ne,theme,mood,inspiration_ne,poet_note_ne,agent_version,provider,model,is_demo FROM poems WHERE status='published' AND theme=?1 ORDER BY published_date DESC LIMIT ?2 OFFSET ?3").bind(theme,size,off):env.DB.prepare("SELECT id,published_date,title_ne,theme,mood,inspiration_ne,poet_note_ne,agent_version,provider,model,is_demo FROM poems WHERE status='published' ORDER BY published_date DESC LIMIT ?1 OFFSET ?2").bind(size,off);
  return j({ok:true,content_language:'ne',items:(await q.all()).results,page},200,{'cache-control':'public,max-age=300,s-maxage=3600'});
}
async function health(env,deep){
  const db=await env.DB.prepare('SELECT (SELECT COUNT(*) FROM stories) stories,(SELECT COUNT(*) FROM poems) poems,(SELECT COUNT(*) FROM sources WHERE enabled=1) sources').first();
  const body={ok:true,service:'agentnews',version:AGENT_VERSION,domain:env.PUBLIC_ORIGIN||'https://aalochak-ai.pages.dev',database:db,server_time:new Date().toISOString(),npt_date:nptDate()};
  if(deep){body.publication=JSON.parse(await env.PUBLIC_CACHE.get('public:manifest:v1')||'null');body.latest=await env.DB.prepare("SELECT (SELECT MAX(published_at) FROM stories WHERE status IN ('published','corrected')) story,(SELECT MAX(published_date) FROM poems) poem").first();body.sources=(await env.DB.prepare('SELECT source_id,consecutive_failures,last_status,next_attempt_at,last_success_at FROM source_health').all()).results;body.qualifications=(await env.DB.prepare('SELECT platform,model_id,status,expires_at FROM provider_qualifications ORDER BY expires_at DESC LIMIT 30').all()).results;body.providers=await providerStatus(env);body.research=await researchStatus(env);body.durable_work=(await env.DB.prepare('SELECT state,COUNT(*) count FROM newsroom_work GROUP BY state ORDER BY state').all()).results}return j(body,200,{'cache-control':'no-store'});
}
export default{
  async fetch(request,env,ctx){
    const url=new URL(request.url),path=url.pathname;
    // Worker-hosted static fallback: public routes use KV only.
    if(url.hostname.endsWith('.workers.dev')||url.hostname===new URL(env.PUBLIC_ORIGIN||'https://nepaliaiagent.pages.dev').hostname||url.hostname==='agentnews.internal'){
      const articleAlias=redirectArticleRequest(request);if(articleAlias)return articleAlias;
      if(/^\/(ne|en)\/story\/read\/?$/.test(path))return renderSharedStory(env,request,ctx);
      if(path.startsWith('/api/public/'))return publicSnapshot({request,env,params:{path:path.slice('/api/public/'.length).split('/')},waitUntil:p=>ctx.waitUntil(p)});
      if(path==='/sitemap.xml')return publicSitemap({request,env,waitUntil:p=>ctx.waitUntil(p)});
      if(path==='/robots.txt')return new Response(['User-agent: *','Allow: /','Disallow: /api/','Disallow: /ne/story/story-','Disallow: /en/story/story-','Sitemap: '+url.origin+'/sitemap.xml'].join('\n'),{headers:{'content-type':'text/plain; charset=utf-8','cache-control':'public,max-age=3600'}});
      if(path==='/api/health')return j({ok:true});
      if(path==='/api/agents/profiles')return j({ok:true,items:publicAgentProfiles(env.AUTONOMOUS_WORKSHOP==='true')});
      if(path.startsWith('/api/'))return err('not found',404);
      return env.ASSETS?env.ASSETS.fetch(request):err('not found',404);
    }
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors(request,env),'access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'content-type'}});
    try{
      let response;
      if(path==='/api/health')response=j({ok:true});
      else if(path.startsWith('/api/public/accountability/')){if(request.method!=='GET')response=err('method not allowed',405);else{const kind=path.slice('/api/public/accountability/'.length);if(kind==='forgotten')return err('not found',404);const canonical=new Request(url.origin+'/api/public/accountability/'+kind);response=await cachedGet(canonical,ctx,300,()=>accountabilityResponse(env,kind));}}
      else if(path==='/api/stories')response=await cachedGet(request,ctx,120,()=>storyList(env,url));
      else if(path.startsWith('/api/stories/'))response=await cachedGet(request,ctx,600,()=>detail(env,decodeURIComponent(path.slice(13))));
      else if(path==='/api/poem/today')response=await cachedGet(request,ctx,900,()=>todayPoem(env));
      else if(path==='/api/poem/archive')response=await cachedGet(request,ctx,900,()=>poemArchive(env,url));
      else if(path.startsWith('/api/poem/')){const id=decodeURIComponent(path.slice(10));const p=await env.DB.prepare("SELECT * FROM poems WHERE id=?1 AND status='published'").bind(id).first();response=p?j({ok:true,content_language:'ne',poem:{...p,content_language:'ne',lines:JSON.parse(p.lines_json),inspired_story_ids:JSON.parse(p.inspired_story_ids_json)}}):err('poem not found',404)}
      else if(path==='/api/fun')response=await cachedGet(request,ctx,300,async()=>j({ok:true,content_language:'ne',items:(await env.DB.prepare("SELECT * FROM creative_items WHERE status='published' ORDER BY published_at DESC LIMIT 20").all()).results}));
      else if(path==='/api/agents/profiles')response=j({ok:true,content_language:'ne',items:publicAgentProfiles(env.AUTONOMOUS_WORKSHOP==='true')},200,{'cache-control':'public,max-age=3600,s-maxage=86400'});
      else if(path==='/api/agents/events')response=await cachedGet(request,ctx,5,async()=>{const storyId=url.searchParams.get('story');const q=storyId?env.DB.prepare("SELECT e.id,e.seq,e.agent,e.agent_id,e.stage,e.message_ne,e.created_at,r.job_type,r.state,r.story_id,r.provider,r.model,r.request_count FROM agent_events e JOIN agent_runs r ON r.id=e.run_id WHERE r.story_id=?1 ORDER BY e.id DESC LIMIT 100").bind(storyId):env.DB.prepare("SELECT e.id,e.seq,e.agent,e.agent_id,e.stage,e.message_ne,e.created_at,r.job_type,r.state,r.story_id,r.provider,r.model,r.request_count FROM agent_events e JOIN agent_runs r ON r.id=e.run_id ORDER BY e.id DESC LIMIT 100");const rows=(await q.all()).results;return j({ok:true,content_language:'ne',items:rows.reverse()},200,{'cache-control':'public,max-age=5,s-maxage=10'})})
      else response=err('not found',404);
      const h=new Headers(response.headers);for(const [k,v] of Object.entries(cors(request,env)))h.set(k,v);return new Response(response.body,{status:response.status,headers:h});
    }catch(e){console.error('request_error',String(e?.stack||e));return err('internal error',500)}
  },
  async scheduled(controller,env,ctx){const at=controller.scheduledTime;if(env.AUTONOMOUS_WORKSHOP==='true'){const d=new Date(at);if(d.getUTCMinutes()===5&&d.getUTCHours()%6===0)ctx.waitUntil(enqueue(env,{type:'catalog_refresh'}));else ctx.waitUntil(collectiveTick(env,at,{lock,startRun,finishRun}));return}if((new Date(at).getUTCHours()===6&&new Date(at).getUTCMinutes()===35)||new Date(at).toISOString().slice(0,16)==='2026-12-22T02:15')ctx.waitUntil(evolveSiteDesign(env,at,{lock,startRun,finishRun}));ctx.waitUntil(handleTick(env,{scheduledAt:at}));const morning=morningTick(at);if(morning&&env.MORNING_THOUGHT_ENABLED!=='false'){ctx.waitUntil(morning.type==='morning_release'?releaseMorning(env,morning):at%3600000===900000?releaseMorning(env,morning).then(done=>done?undefined:env.JOBS.send(morning)):env.JOBS.send(morning));}},
  async queue(batch,env){
    for(const message of batch.messages){try{await consume(env,message.body);message.ack()}catch(e){console.error('job_error',message.body?.type,String(e?.stack||e));message.retry({delaySeconds:Math.min(300,15*(message.attempts||1))})}}
  }
};
