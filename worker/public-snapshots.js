import {WORKSHOP_KEY} from '../lib/workshop.js';
import {SITE_DESIGN_KEY,publicSiteDesign} from '../lib/site-design.js';
import {publishActivity} from './activity.js';
import {projectCorrections} from './public-corrections.js';
// Publication snapshots: write once during publication, read many times without touching D1.
// KV is the current public snapshot store. R2 can replace/augment it when the account enables R2.

const INDEX_KEY='public:index:v1',FUN_KEY='public:fun:v1',POEMS_KEY='public:poems:v1',TODAY_POEM_KEY='public:poem:today:v1',MANIFEST_KEY='public:manifest:v1';
const origin=env=>env.PUBLIC_ORIGIN||'https://aalochak-ai.pages.dev';
const internal=path=>'https://agentnews.internal'+path;
const safeJson=v=>JSON.stringify(v);
const now=()=>Math.floor(Date.now()/1000);
function eventRows(rows){return rows.map(e=>({id:e.id,seq:e.seq,agent:e.agent,agent_id:e.agent_id,stage:e.stage,message_ne:e.message_ne,created_at:e.created_at,job_type:e.job_type,state:e.state,story_id:e.story_id,provider:e.provider,model:e.model,request_count:e.request_count}))}
async function putEdge(path,value,ttl=86400){if(typeof caches==='undefined')return;try{const body=safeJson(value),r=new Response(body,{headers:{'content-type':'application/json; charset=utf-8','cache-control':'public,max-age=300,s-maxage='+ttl+',stale-while-revalidate=86400','x-aalochak-snapshot':'1'}});await caches.default.put(new Request(internal(path)),r)}catch{}}
async function put(env,key,value,path){if(!env.PUBLIC_CACHE)return;const body=safeJson(value);await env.PUBLIC_CACHE.put(key,body,{metadata:{version:value.version||String(value.generated_at||now())}});if(path)await putEdge(path,value)}
async function storyBundle(env,id){
  const story=await env.DB.prepare("SELECT s.*,(SELECT CASE WHEN json_valid(sv.payload_json) THEN json_extract(sv.payload_json,'$.editorial_format') END FROM story_versions sv WHERE sv.story_id=s.id ORDER BY sv.version DESC LIMIT 1) editorial_format,(SELECT CASE WHEN json_valid(sv.payload_json) THEN json_extract(sv.payload_json,'$.corroborated_claim_count') END FROM story_versions sv WHERE sv.story_id=s.id ORDER BY sv.version DESC LIMIT 1) corroborated_claim_count,(SELECT CASE WHEN json_valid(sv.payload_json) THEN json_extract(sv.payload_json,'$.editorial_handoff') END FROM story_versions sv WHERE sv.story_id=s.id ORDER BY sv.version DESC LIMIT 1) editorial_handoff FROM stories s WHERE s.id=?1 AND s.status IN ('published','corrected') AND is_demo=0").bind(id).first();if(!story)return null;
  const [sources,claims,events,receipt,corrections]=await Promise.all([
    env.DB.prepare('SELECT article_id,outlet_name,COALESCE(headline_ne,?2) headline_ne,url,published_at,content_hash FROM story_sources WHERE story_id=?1 ORDER BY published_at DESC LIMIT 12').bind(id,story.headline_ne).all(),
    env.DB.prepare('SELECT id,text_ne,status,explanation_ne,evidence_json,confidence FROM claims WHERE story_id=?1 ORDER BY id').bind(id).all(),
    env.DB.prepare("SELECT e.id,e.seq,e.agent,e.agent_id,e.stage,e.message_ne,e.created_at,r.job_type,r.state,r.story_id,r.provider,r.model,r.request_count FROM agent_events e JOIN agent_runs r ON r.id=e.run_id WHERE r.story_id=?1 ORDER BY e.id ASC LIMIT 120").bind(id).all(),
    env.DB.prepare("SELECT er.receipt_pin,er.previous_receipt_pin,er.created_at FROM execution_receipts er JOIN agent_runs r ON r.id=er.run_id WHERE r.story_id=?1 ORDER BY er.created_at DESC LIMIT 1").bind(id).first(),
    story.status==='corrected'?env.DB.prepare('SELECT id,created_at,before_json,after_json FROM corrections WHERE story_id=?1 ORDER BY created_at DESC,id DESC LIMIT 5').bind(id).all():{results:[]}
  ]);
  if(typeof story.editorial_handoff==='string'){try{story.editorial_handoff=JSON.parse(story.editorial_handoff)}catch{delete story.editorial_handoff}}
  let trace=eventRows(events.results),pin=receipt;
  if(trace.length){await env.DB.prepare('INSERT OR IGNORE INTO publication_traces(story_id,events_json,receipt_json) VALUES(?1,?2,?3)').bind(id,JSON.stringify(trace),JSON.stringify(pin)).run()}
  else{const saved=await env.DB.prepare('SELECT events_json,receipt_json FROM publication_traces WHERE story_id=?1').bind(id).first();if(saved){trace=JSON.parse(saved.events_json);pin=JSON.parse(saved.receipt_json)}}
  return {ok:true,schema:'aalochak-public-story/v1',version:String(story.updated_at||story.published_at||now()),content_language:'ne',story:{...story,content_language:'ne',corrections:projectCorrections(corrections.results),sources:sources.results,claims:claims.results.map(c=>({...c,evidence:JSON.parse(c.evidence_json||'[]'),evidence_json:undefined}))},events:trace,receipt:pin||null};
}
export async function publishStorySnapshot(env,id){
  if(!env.PUBLIC_CACHE)return null;const bundle=await storyBundle(env,id);if(!bundle)return null;
  await Promise.all([put(env,'story:'+id,bundle,'/api/public/story/'+encodeURIComponent(id)),put(env,'story:'+bundle.story.slug,bundle,'/api/public/story/'+encodeURIComponent(bundle.story.slug))]);
  await Promise.all([publishIndexSnapshot(env),publishActivity(env)]);return bundle;
}
export async function publishIndexSnapshot(env,announce=true){
  if(!env.PUBLIC_CACHE)return null;
  const rows=(await env.DB.prepare("SELECT id,slug,headline_ne,summary_ne,analysis_ne,missing_ne,impact_ne,simple_ne,entities_json,category,confidence,framing_score,source_count,published_at,updated_at,agent_version,provider,model,status,(SELECT CASE WHEN json_valid(sv.payload_json) THEN json_extract(sv.payload_json,'$.editorial_format') END FROM story_versions sv WHERE sv.story_id=s.id ORDER BY sv.version DESC LIMIT 1) editorial_format,(SELECT CASE WHEN json_valid(sv.payload_json) THEN json_extract(sv.payload_json,'$.corroborated_claim_count') END FROM story_versions sv WHERE sv.story_id=s.id ORDER BY sv.version DESC LIMIT 1) corroborated_claim_count FROM stories s WHERE s.status IN ('published','corrected') AND s.is_demo=0 AND s.published_at IS NOT NULL ORDER BY s.published_at DESC LIMIT 120").all()).results;
  const sources=(await env.DB.prepare("SELECT ss.story_id,ss.article_id,ss.outlet_name,COALESCE(ss.headline_ne,s.headline_ne) headline_ne,ss.url,ss.published_at,ss.content_hash FROM story_sources ss JOIN stories s ON s.id=ss.story_id WHERE s.status IN ('published','corrected') AND s.is_demo=0 AND s.published_at IS NOT NULL ORDER BY s.published_at DESC,ss.published_at DESC LIMIT 1000").all()).results;
  const claims=(await env.DB.prepare("SELECT c.id,c.story_id,c.text_ne,c.status,c.explanation_ne FROM claims c JOIN (SELECT id,published_at FROM stories WHERE status IN ('published','corrected') AND is_demo=0 AND published_at IS NOT NULL ORDER BY published_at DESC LIMIT 40) s ON c.story_id=s.id ORDER BY s.published_at DESC,c.id LIMIT 180").all()).results;
  const byClaim=new Map();for(const claim of claims){if(!byClaim.has(claim.story_id))byClaim.set(claim.story_id,[]);if(byClaim.get(claim.story_id).length<5)byClaim.get(claim.story_id).push(claim)}
  const by=new Map();for(const s of sources){if(!by.has(s.story_id))by.set(s.story_id,[]);if(by.get(s.story_id).length<6)by.get(s.story_id).push(s)}
  const latest=rows[0],trace=latest?(await env.DB.prepare("SELECT e.id,e.seq,e.agent,e.agent_id,e.stage,e.message_ne,e.created_at,r.job_type,r.state,r.story_id,r.provider,r.model,r.request_count FROM agent_events e JOIN agent_runs r ON r.id=e.run_id WHERE r.story_id=?1 ORDER BY e.id ASC LIMIT 120").bind(latest.id).all()).results:[];
  // Tiny projection for the desktop/mobile shelf; shares the existing index request.
  let abstract_articles=[];
  try{abstract_articles=(await env.DB.prepare("SELECT id,published_date,slot,title_ne,dek_ne,theme_ne,published_at,provenance FROM abstract_articles ORDER BY published_date DESC,slot DESC LIMIT 2").all()).results}catch{}
  let site_design=null,site_design_expires=null;
  if(env.SITE_FREE_MODE==='true')try{const stored=await env.PUBLIC_CACHE.get(SITE_DESIGN_KEY,'json');site_design=publicSiteDesign(stored);site_design_expires=site_design?stored.expires:null;}catch{}
  let workshop=null;
  if(env.AUTONOMOUS_WORKSHOP==='true')try{workshop=await env.PUBLIC_CACHE.get(WORKSHOP_KEY,'json')}catch{}
  const version=String(rows.reduce((m,r)=>Math.max(m,Number(r.updated_at)||0),0)||now()),payload={ok:true,schema:'aalochak-public-index/v1',version,generated_at:now(),content_language:'ne',workshop,site_design,site_design_expires,abstract_articles,items:rows.map(r=>({...r,analysis_ne:String(r.analysis_ne||'').split(/\n\s*\n/)[0].slice(0,1200),sources:by.get(r.id)||[],claims:byClaim.get(r.id)||[]})),latest_trace:latest?{story_id:latest.id,events:eventRows(trace)}:null};
  await put(env,INDEX_KEY,payload,'/api/public/index');if(announce)await publishManifest(env,{index_version:version});return payload;
}
// Patch the shared cached index; no reader polling or Pages build per creation.
export async function publishCollectiveProjectSnapshot(env,project){
 if(!env.PUBLIC_CACHE||!project?.id)return;const key="collective-project:"+project.id,old=await env.PUBLIC_CACHE.get(key,"json");
 if(old?.project?.updatedAt===project.updatedAt&&old?.project?.phase===project.phase)return;
 await put(env,key,{ok:true,schema:"collective-project/v1",project},"/api/public/collective-project/"+project.id);
}
export async function publishWorkshopSnapshot(env,workshop){
 if(!env.PUBLIC_CACHE)return;
 const key=await env.PUBLIC_CACHE.get(WORKSHOP_KEY,'json'),index=await env.PUBLIC_CACHE.get(INDEX_KEY,'json');
 if(key?.version!==workshop.version||key?.enabled!==workshop.enabled)await put(env,WORKSHOP_KEY,workshop);
 if(!index){await publishIndexSnapshot(env);return}
 if(index.workshop?.version===workshop.version&&index.workshop?.enabled===workshop.enabled)return;
 const next={...index,workshop,version:String(index.version)+'-w'+workshop.version,generated_at:now()};
 // Bound version length even after many autonomous steps.
 next.version=String(index.version).split('-w')[0]+'-w'+workshop.version;
 await put(env,INDEX_KEY,next,'/api/public/index');
 await publishManifest(env,{index_version:next.version});
}
export async function publishPoemSnapshots(env,id=null,announce=true){
  if(!env.PUBLIC_CACHE)return null;
  const rows=(await env.DB.prepare("SELECT * FROM poems WHERE status='published' AND is_demo=0 ORDER BY published_date DESC").all()).results.map(p=>({...p,content_language:'ne',lines:JSON.parse(p.lines_json),inspired_story_ids:JSON.parse(p.inspired_story_ids_json),lines_json:undefined,inspired_story_ids_json:undefined}));
  const todayDate=new Date(Date.now()+20_700_000).toISOString().slice(0,10),today=rows.find(p=>p.published_date===todayDate)||null,version=String(rows[0]?.created_at||now()),index={ok:true,schema:'aalochak-public-poems/v1',version,generated_at:now(),content_language:'ne',items:rows};
  await put(env,POEMS_KEY,index,'/api/public/poems');await put(env,TODAY_POEM_KEY,{ok:Boolean(today),schema:'aalochak-public-poem-today/v1',version,content_language:'ne',poem:today},'/api/public/poem/today');
  if(id){const poem=rows.find(p=>p.id===id);if(poem)await put(env,'poem:'+id,{ok:true,schema:'aalochak-public-poem/v1',version:String(poem.created_at),content_language:'ne',poem},'/api/public/poem/'+encodeURIComponent(id))}
  if(announce)await publishManifest(env,{poem_version:version});
  return index;
}
export async function publishFunSnapshot(env,announce=true){
  if(!env.PUBLIC_CACHE)return null;const items=(await env.DB.prepare("SELECT id,kind,story_id,title_ne,body_ne,metadata_json,published_at,provider,model,agent_version FROM creative_items WHERE status='published' ORDER BY published_at DESC LIMIT 100").all()).results,version=String(items[0]?.published_at||now()),payload={ok:true,schema:'aalochak-public-fun/v1',version,generated_at:now(),content_language:'ne',items};await put(env,FUN_KEY,payload,'/api/public/fun');if(announce)await publishManifest(env,{fun_version:version});return payload;
}
export async function publishManifest(env,extra={}){
  if(!env.PUBLIC_CACHE)return null;let old={};try{old=JSON.parse(await env.PUBLIC_CACHE.get(MANIFEST_KEY)||'{}')}catch{}const payload={ok:true,schema:'aalochak-public-manifest/v1',...old,...extra,version:crypto.randomUUID(),generated_at:now(),origin:origin(env)};await put(env,MANIFEST_KEY,payload,'/api/public/manifest');return payload;
}
export async function rebuildPublicSnapshots(env,{full=false}={}){
  if(!env.PUBLIC_CACHE)return {enabled:false};
  const [index,poems,fun]=await Promise.all([publishIndexSnapshot(env,false),publishPoemSnapshots(env,null,false),publishFunSnapshot(env,false),publishActivity(env)]);
  if(full)for(const poem of poems.items){const key='poem:'+poem.id;if(!await env.PUBLIC_CACHE.get(key))await put(env,key,{ok:true,schema:'aalochak-public-poem/v1',version:String(poem.created_at),content_language:'ne',poem})}
  let stories=0;if(full){for(const row of index?.items||[]){const b=await storyBundle(env,row.id);if(!b)continue;await Promise.all([put(env,'story:'+row.id,b,'/api/public/story/'+encodeURIComponent(row.id)),put(env,'story:'+row.slug,b,'/api/public/story/'+encodeURIComponent(row.slug))]);stories++}}
  await publishManifest(env,{index_version:index?.version||null,poem_version:poems?.version||null,fun_version:fun?.version||null,full_rebuild:full});return {enabled:true,stories,indexItems:index?.items?.length||0,poems:poems?.items?.length||0,fun:fun?.items?.length||0};
}
