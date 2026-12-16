import {publicProjection} from './public-projection.js';
// Publish safe, bounded public telemetry from actual work, never from browser activity.
const now=()=>Math.floor(Date.now()/1000);
const courtRoles={'court:for-open':'adhivakta','court:against-challenge':'pratibadi','court:for-rebuttal':'adhivakta','court:against-rebuttal':'pratibadi','court:judge':'nyayadhish'};
export const activityRole=purpose=>courtRoles[purpose]||({analysis:'lekhak',abstract_article:'lekhak',poem:'kavi',satire:'byangyakar',prediction:'aalochak',debate:'aalochak',ingest:'sankalak'}[purpose]||'');
export function publicAttempt(row,t){
 const agent=activityRole(row.purpose);if(!agent)return null;
 const deadline=row.started_at+((row.purpose==='analysis'||row.purpose==='debate'||row.purpose.startsWith('court:'))?300:180);
 const running=row.status==='sent'&&row.work_state==='leased'&&row.phase==='dispatched'&&row.lease_until>t&&deadline>t;
 return {id:row.id,agent,purpose:row.purpose,provider:row.provider,model:row.model,started_at:row.started_at,finished_at:row.finished_at,status:running?'running':row.status==='sent'?'unconfirmed':row.status,valid_until:running?Math.min(deadline,row.lease_until):null,actual_tokens:row.actual_tokens,latency_ms:row.latency_ms,day:row.work_id.startsWith('debate:')?row.work_id.slice(7):null};
}
function safeJson(raw,fallback){try{return JSON.parse(raw)||fallback}catch{return fallback}}
export async function publishActivity(env){
 if(!env.PUBLIC_CACHE)return;
 try{
  const t=now(),day=new Date((t+20700)*1000).toISOString().slice(0,10),window=new Date(t*1000).toISOString().slice(0,10);
  // Atomic daily cap and minimum interval; preserve other KV write capacity. No separate Cron.
  const admitted=await env.DB.prepare("INSERT INTO external_quota_windows(kind,window_key,units,requests,updated_at) VALUES('public_activity',?1,1,1,?2) ON CONFLICT(kind,window_key) DO UPDATE SET units=units+1,requests=requests+1,updated_at=excluded.updated_at WHERE requests<240 AND updated_at<=excluded.updated_at-30 RETURNING requests").bind(window,t).first();
  if(!admitted)return;
  const [attempts,ingest,caseRow,daily,work,feed,events,queue]=await Promise.all([
   env.DB.prepare("SELECT a.id,a.work_id,a.purpose,a.provider,a.model,a.started_at,a.finished_at,a.status,a.actual_tokens,a.latency_ms,w.state work_state,w.phase,w.lease_until FROM newsroom_inference_attempts a JOIN newsroom_work w ON w.id=a.work_id WHERE a.rowid>=(SELECT max(1,COALESCE(MAX(rowid),1)-500) FROM newsroom_inference_attempts) AND w.type<>'release_probe' AND a.started_at>=?1 ORDER BY a.started_at DESC LIMIT 30").bind(t-86400).all(),
   env.DB.prepare("SELECT id,state,started_at,finished_at FROM agent_runs WHERE job_type='ingest' AND started_at>=?1 ORDER BY started_at DESC LIMIT 8").bind(t-3600).all(),
   env.DB.prepare("SELECT story_id,context_json,stage,rounds_json,trace_json,updated_at FROM court_progress WHERE case_id=?1 AND origin='newsroom'").bind(day).first(),
   env.DB.prepare("SELECT state,reason,story_id,published_at FROM accountability_daily WHERE kind='debate' AND day=?1").bind(day).first(),
   env.DB.prepare("SELECT state,phase,due_at,reason FROM newsroom_work WHERE id=?1").bind('debate:'+day).first(),
   env.DB.prepare("SELECT COUNT(*) enabled,MAX(h.last_success_at) last_success_at FROM sources s LEFT JOIN source_health h ON h.source_id=s.id WHERE s.enabled=1").first(),
   env.DB.prepare("SELECT e.id,e.run_id,e.seq,e.agent_id agent,e.stage,e.message_ne,e.created_at,r.job_type FROM agent_events e JOIN agent_runs r ON r.id=e.run_id WHERE e.id>=(SELECT max(1,COALESCE(MAX(id),1)-500) FROM agent_events) AND r.started_at>=?1 AND e.created_at>=?2 AND r.job_type IN ('ingest','analyze','poem','satire','prediction','debate','abstract_article') AND e.agent_id IS NOT NULL ORDER BY e.created_at DESC,e.id DESC LIMIT 72").bind(t-3600,t-3600).all(),
   env.DB.prepare("SELECT id,type,state,phase,due_at,priority,reason FROM newsroom_work WHERE type<>'release_probe' AND state IN ('waiting','leased') AND expires_at>?1 ORDER BY CASE WHEN state='leased' THEN 0 WHEN due_at<=?1 THEN 1 ELSE 2 END,CASE WHEN due_at<=?1 THEN priority ELSE due_at END,priority,due_at LIMIT 8").bind(t).all()
  ]);
  const activity=attempts.results.map(r=>publicAttempt(r,t)).filter(Boolean);
  for(const r of ingest.results){const active=r.state==='running'&&r.started_at+90>t;activity.push({id:r.id,agent:'sankalak',purpose:'ingest',started_at:r.started_at,finished_at:r.finished_at,status:active?'running':r.state==='running'?'unconfirmed':r.state,valid_until:active?r.started_at+90:null,provider:null,model:null,day:null})}
  activity.sort((a,b)=>b.started_at-a.started_at);
  const context=caseRow?safeJson(caseRow.context_json,null):null,rounds=caseRow?safeJson(caseRow.rounds_json,[]):[],trace=caseRow?safeJson(caseRow.trace_json,[]):[];
  const court={day,state:daily?.state==='published'?'published':work?.state==='failed'||work?.state==='uncertain'||work?.state==='expired'?work.state:work?.state==='waiting'?'waiting':daily?.state||'waiting',headline_ne:context?.story?.headline_ne||null,completed:daily?.state==='published'?5:caseRow?.stage||0,rounds,trace,sources:(Array.isArray(context?.sources)?context.sources:[]).map(({article_id,outlet_name,headline_ne,url})=>({article_id,outlet_name,headline_ne,url})),next_attempt_at:work?.state==='waiting'?work.due_at:null,reason:!caseRow&&!daily?.story_id?'awaiting_evidence':work?.state==='waiting'?'scheduled_retry':null};
  const journal=events.results.map(e=>({id:e.id,run:e.run_id,seq:e.seq,agent:e.agent,stage:e.stage,message:String(e.message_ne||'').slice(0,240),at:e.created_at,kind:e.job_type}));
  const pending=queue.results.map(w=>({id:w.id,type:w.type,agent:activityRole(w.id.startsWith('analysis:')?'analysis':w.id.startsWith('debate:')?(['court:for-open','court:against-challenge','court:for-rebuttal','court:against-rebuttal','court:judge'][caseRow?.stage||0]||'debate'):w.id.split(':')[0])|| (w.type==='forgotten_check'?'aalochak':'sampadak'),state:w.state,due_at:w.due_at,reason:w.reason?.startsWith('inference_retry:')?'inference_retry':w.reason==='insufficient_published_evidence'||w.reason==='no_eligible_published_story'||w.reason==='waiting_for_independent_sources'?'awaiting_evidence':w.reason?'scheduled_retry':null}));
  const snapshot={ok:true,schema:'aalochak-activity/v1',journal,pending,generated_at:t,day,activity,court,feeds:{enabled:feed?.enabled||0,last_success_at:feed?.last_success_at||null,collection_interval_minutes:60,max_feeds_per_collection:Math.max(4,Math.min(16,Number(env.NEWS_FEEDS_PER_HOUR)||12))}};
  await env.PUBLIC_CACHE.put('public:activity:v1',JSON.stringify(publicProjection(snapshot)),{metadata:{generated_at:t}});
 }catch(e){console.warn('public_activity_snapshot_unavailable',String(e?.message||e).slice(0,160))}
}
