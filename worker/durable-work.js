import {blockedLeadIdSql} from './source-lead-policy.js';
// Existing Cron drives a bounded persistent queue; no sleeping Worker or retry storm.
const now=()=>Math.floor(Date.now()/1000);
const DAY=86400;
export const dayNpt=(ms=Date.now())=>new Date(ms+20700000).toISOString().slice(0,10);
const dayEnd=day=>Date.parse(day+'T00:00:00Z')/1000-20700+DAY;
export function workSpec(job,t=now()){
 const day=job.date||job.day||dayNpt(t*1000);
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)return null;
 switch(job.type){
  case'release_probe':if(!['analysis','poem','satire','prediction','debate'].includes(job.kind)||!/^launch-[0-9-]+-v\d+$/.test(job.release||''))return null;return {id:'probe:'+job.release+':'+job.kind,priority:9,expires:t+2*DAY,payload:{type:'release_probe',release:job.release,kind:job.kind}};
  case'abstract_article':if(job.slot!==1&&job.slot!==2)return null;return {id:'abstract:'+day+':'+job.slot,priority:job.slot,expires:dayEnd(day),payload:{type:'abstract_article',date:day,slot:job.slot}};
  case'poem':return {id:'poem:'+day,priority:2,expires:dayEnd(day)+2*DAY,payload:{type:'poem',date:day}};
  case'accountability':if(!['prediction','debate'].includes(job.kind))return null;return {id:job.kind+':'+day,priority:job.kind==='debate'?3:4,expires:dayEnd(day),payload:{type:'accountability',kind:job.kind,day}};
  case'forgotten_check':return {id:'forgotten:'+day,priority:5,expires:dayEnd(day),payload:{type:'forgotten_check',day}};
  case'satire':return {id:'satire:'+day,priority:6,expires:dayEnd(day),payload:{type:'satire',day,...(job.storyId?{storyId:job.storyId}:{})}};
  case'analyze':{if(!job.articleId)return null;const revision=String(job.revision||'repair-v1').replace(/[^A-Za-z0-9_-]/g,'').slice(0,48)||'repair-v1';return {id:job.force?'analysis-repair:'+job.articleId+':'+revision:'analysis:'+job.articleId,priority:job.force?1:0,expires:t+DAY,payload:{type:'analyze',articleId:job.articleId,...(job.force?{force:true,revision}:{})}};}
  default:return null;
 }
}
export function deferred(reason='quota_wait',retrySeconds=1800){const e=new Error(reason);e.code='NEWSROOM_DEFER';e.retrySeconds=retrySeconds;return e}
export function retryDelay(attempts,requested=0){return Math.min(21600,Math.max(900,Number(requested)||0,900*2**Math.min(5,Math.max(0,attempts-1))))}
export async function persistWork(env,job,delay=0){
 const t=now(),w=workSpec(job,t);if(!w)return false;
 if(w.expires<=t)return true;
 if(job.type==='analyze'){
  const repair=Boolean(job.force),row=await env.DB.prepare("SELECT COUNT(*) n FROM newsroom_work WHERE type='analyze' AND state IN ('waiting','leased') AND expires_at>?1 AND "+(repair?"id LIKE 'analysis-repair:%'":"id NOT LIKE 'analysis-repair:%'")).bind(t).first();
  if(Number(row?.n||0)>=(repair?2:4))return true;
 }
 await env.DB.prepare("INSERT OR IGNORE INTO newsroom_work(id,type,payload_json,priority,state,created_at,due_at,expires_at,updated_at) VALUES(?1,?2,?3,?4,'waiting',?5,?6,?7,?5)").bind(w.id,job.type,JSON.stringify(w.payload),w.priority,t,t+Math.max(0,delay),w.expires).run();return true;
}
async function recover(env,t){
 // Only unsent work may release its own execution fence. Unknown dispatches are quarantined.
 const stale=(await env.DB.prepare("SELECT id,lease_token,phase,operation_key,run_id,expires_at,attempts,EXISTS(SELECT 1 FROM newsroom_checkpoints c WHERE c.work_id=newsroom_work.id) checkpoint FROM newsroom_work WHERE state='leased' AND lease_until<=?1 ORDER BY lease_until LIMIT 4").bind(t).all()).results;
 for(const w of stale){
  const recoverCourt=!w.checkpoint&&(w.id.startsWith('debate:')||/^probe:.*:debate$/.test(w.id)),safe=w.phase==='before_dispatch'||recoverCourt,resumable=safe||Boolean(w.checkpoint),next=resumable?(w.expires_at<=t?'expired':w.attempts>=16?'failed':'waiting'):'uncertain';
  const guard="EXISTS(SELECT 1 FROM newsroom_work WHERE id=?1 AND lease_token=?2 AND state='leased' AND lease_until<=?3)";
  const stmts=[];
  if(recoverCourt&&w.phase==='dispatched')stmts.push(env.DB.prepare("UPDATE newsroom_inference_attempts SET status='uncertain_failure',finished_at=?2 WHERE work_id=?1 AND status='sent' AND EXISTS(SELECT 1 FROM newsroom_work WHERE id=?1 AND lease_token=?3 AND state='leased' AND lease_until<=?2)").bind(w.id,t,w.lease_token));
  if(safe&&w.operation_key&&w.run_id)stmts.push(env.DB.prepare("DELETE FROM execution_fences WHERE operation_key=?4 AND run_id=?5 AND state='consumed_or_unknown' AND "+guard).bind(w.id,w.lease_token,t,w.operation_key,w.run_id));
  if(w.run_id&&(!w.checkpoint||next!=='waiting'))stmts.push(env.DB.prepare("UPDATE agent_runs SET state='failed',finished_at=?3,error=?5 WHERE id=?4 AND state='running' AND "+guard).bind(w.id,w.lease_token,t,w.run_id,safe?'interrupted_work_lease':w.checkpoint?'checkpoint_publication_window_closed':'dispatch_outcome_unknown'));
  stmts.push(env.DB.prepare("UPDATE newsroom_work SET state=?3,reason=?4,due_at=?5,lease_token=NULL,lease_until=NULL,updated_at=?6 WHERE id=?1 AND lease_token=?2 AND state='leased' AND lease_until<=?6").bind(w.id,w.lease_token,next,w.checkpoint?'validated_checkpoint_waiting':safe?'interrupted_before_dispatch':'dispatch_outcome_unknown',t+900,t));
  await env.DB.batch(stmts);
 }
}
export async function pumpWork(env,preferredType=null,preferredPrefix=null,freshOnly=false){
 const t=now();await recover(env,t);
 await env.DB.prepare("UPDATE newsroom_work SET state='expired',reason='publication_window_closed',updated_at=?1 WHERE id IN (SELECT id FROM newsroom_work WHERE state='waiting' AND expires_at<=?1 LIMIT 20)").bind(t).run();
 if(preferredType==='analyze'){const active=await env.DB.prepare("SELECT COUNT(*) n FROM newsroom_work WHERE type='analyze' AND state='leased' AND lease_until>?1").bind(t).first();if(Number(active?.n||0)>=1)return false;}
 const token=crypto.randomUUID(),args=[token,t+840,t];let slot=4,filter='';
 if(preferredType){filter+='AND type=?'+slot+' ';args.push(preferredType);slot++}
 if(preferredPrefix){filter+='AND id LIKE ?'+slot+' ';args.push(preferredPrefix)}
 if(freshOnly)filter+='AND attempts=0 ';
 if(preferredType==='analyze')filter+="AND attempts<2 AND EXISTS(SELECT 1 FROM raw_articles r WHERE r.id=json_extract(newsroom_work.payload_json,'$.articleId') AND r.status IN ('new','queued','error') AND r.source_id NOT IN ("+blockedLeadIdSql+") AND COALESCE(r.published_at,r.fetched_at)>=?3-21600) ";
 const sql="UPDATE newsroom_work SET state='leased',phase=CASE WHEN EXISTS(SELECT 1 FROM newsroom_checkpoints WHERE work_id=newsroom_work.id) THEN 'dispatched' ELSE 'before_dispatch' END,lease_token=?1,lease_until=?2,attempts=attempts+1,operation_key=CASE WHEN EXISTS(SELECT 1 FROM newsroom_checkpoints WHERE work_id=newsroom_work.id) THEN operation_key ELSE NULL END,run_id=CASE WHEN EXISTS(SELECT 1 FROM newsroom_checkpoints WHERE work_id=newsroom_work.id) THEN run_id ELSE NULL END,updated_at=?3 WHERE id=(SELECT id FROM newsroom_work WHERE state='waiting' "+filter+"AND attempts<16 AND due_at<=?3 AND expires_at>?3 ORDER BY CASE WHEN type='analyze' AND attempts=1 AND due_at<=?3-1200 THEN 0 WHEN type='analyze' AND attempts=0 THEN 1 WHEN type='analyze' THEN 2 ELSE 3 END,priority,due_at,created_at,id LIMIT 1) RETURNING id,payload_json";
 const row=await env.DB.prepare(sql).bind(...args).first();
 if(!row)return false;
 // One bounded dispatch per pump call. Dedicated lanes call this explicitly; no recursive drain loop.
 await env.JOBS.send({type:'durable_work',id:row.id,token});return true;
}
export async function bindFence(env,operationKey,runId){
 const w=env.__work;if(!w)return;
 const r=await env.DB.prepare("UPDATE newsroom_work SET operation_key=?3,run_id=?4,updated_at=?5 WHERE id=?1 AND lease_token=?2 AND state='leased' AND phase='before_dispatch' AND lease_until>?5").bind(w.id,w.token,operationKey,runId,now()).run();
 if(!r.meta?.changes)throw deferred('work_lease_lost');
}
export async function markDispatch(env,route,purpose,estimatedTokens,attemptId){
 const w=env.__work;if(!w)return;
 const results=await env.DB.batch([
 env.DB.prepare("UPDATE newsroom_work SET phase='dispatched',updated_at=?3 WHERE id=?1 AND lease_token=?2 AND state='leased' AND phase='before_dispatch' AND lease_until>?3 AND expires_at>?3 AND (SELECT COUNT(*) FROM newsroom_inference_attempts WHERE work_id=?1)<?4 AND (SELECT COUNT(*) FROM newsroom_inference_attempts WHERE work_id=?1 AND purpose=?5)<4").bind(w.id,w.token,now(),purpose.startsWith('court:')?8:4,purpose),
 env.DB.prepare("INSERT INTO newsroom_inference_attempts(id,work_id,provider,model,purpose,started_at,estimated_tokens) SELECT ?3,id,?4,?5,?6,?7,?8 FROM newsroom_work WHERE id=?1 AND lease_token=?2 AND state='leased' AND phase='dispatched' AND NOT EXISTS(SELECT 1 FROM newsroom_inference_attempts WHERE work_id=?1 AND status='sent')").bind(w.id,w.token,attemptId,route.platform,route.model_id,purpose,now(),estimatedTokens)
 ]);
 if(!results[0].meta?.changes||!results[1].meta?.changes)throw deferred('work_lease_or_dispatch_limit',3600);
}
export async function markRejected(env){
 const w=env.__work;if(!w)return;
 const r=await env.DB.prepare("UPDATE newsroom_work SET phase='before_dispatch',updated_at=?3 WHERE id=?1 AND lease_token=?2 AND state='leased' AND phase='dispatched'").bind(w.id,w.token,now()).run();
 if(!r.meta?.changes)throw new Error('rejected_dispatch_lease_lost');
}
export async function saveCheckpoint(env,payload){
 const w=env.__work;if(!w)return;
 const raw=JSON.stringify(payload);if(raw.length>100000)throw new Error('CHECKPOINT_LIMIT');
 const r=await env.DB.prepare("INSERT OR IGNORE INTO newsroom_checkpoints(work_id,operation_key,run_id,payload_json,created_at) SELECT id,operation_key,run_id,?3,?4 FROM newsroom_work WHERE id=?1 AND lease_token=?2 AND state='leased' AND phase='dispatched' AND lease_until>?4 AND operation_key=?5 AND run_id=?6").bind(w.id,w.token,raw,now(),payload.operationKey,payload.runId).run();
 if(!r.meta?.changes)throw new Error('CHECKPOINT_LEASE_OR_DUPLICATE');
 w.checkpoint=payload;
}
export async function isResumable(env){
 const w=env.__work;if(!w)return false;
 const row=await env.DB.prepare("SELECT phase,EXISTS(SELECT 1 FROM newsroom_checkpoints WHERE work_id=newsroom_work.id) checkpoint FROM newsroom_work WHERE id=?1 AND lease_token=?2 AND state='leased'").bind(w.id,w.token).first();
 return !!row&&(row.phase==='before_dispatch'||Boolean(row.checkpoint));
}
export async function executeWork(env,message,consume){
 const w=await env.DB.prepare("SELECT * FROM newsroom_work WHERE id=?1 AND lease_token=?2 AND state='leased' AND lease_until>?3").bind(message.id,message.token,now()).first();if(!w)return;
 if(w.expires_at<=now()){await env.DB.prepare("UPDATE newsroom_work SET state='expired',reason='publication_window_closed',lease_token=NULL,lease_until=NULL,updated_at=?3 WHERE id=?1 AND lease_token=?2 AND state='leased'").bind(w.id,w.lease_token,now()).run();return;}
 const claimed=await env.DB.prepare("UPDATE newsroom_work SET lease_until=?3,updated_at=?4 WHERE id=?1 AND lease_token=?2 AND state='leased' AND lease_until>?4").bind(w.id,w.lease_token,now()+840,now()).run();if(!claimed.meta?.changes)return;
 const checkpoint=await env.DB.prepare('SELECT payload_json FROM newsroom_checkpoints WHERE work_id=?1').bind(w.id).first();
 const scoped={...env,__work:{id:w.id,token:w.lease_token,checkpoint:checkpoint?JSON.parse(checkpoint.payload_json):null},__trace:[]};
 try{
  await consume(scoped,JSON.parse(w.payload_json));
  await env.DB.prepare("UPDATE newsroom_work SET state='done',lease_token=NULL,lease_until=NULL,reason=NULL,updated_at=?3 WHERE id=?1 AND lease_token=?2 AND state='leased'").bind(w.id,w.lease_token,now()).run();
 }catch(e){
  const current=await env.DB.prepare("SELECT * FROM newsroom_work WHERE id=?1 AND lease_token=?2 AND state='leased'").bind(w.id,w.lease_token).first();if(!current)return;
  const t=now(),safe=current.phase==='before_dispatch',resumable=safe||!!(await env.DB.prepare('SELECT 1 ok FROM newsroom_checkpoints WHERE work_id=?1').bind(w.id).first()),retry=resumable&&current.attempts<(w.type==='analyze'?2:16)&&current.expires_at>t+120;
  const reason=e?.code==='NEWSROOM_DEFER'||e?.code==='COURT_STAGE_NEXT'?String(e.message).slice(0,100):safe?'interrupted_before_dispatch':resumable?'validated_checkpoint_waiting':'dispatch_or_publication_uncertain';
  const next=e?.code==='INFERENCE_ATTEMPT_LIMIT'?'failed':retry?'waiting':resumable?(current.expires_at<=t+900?'expired':'failed'):'uncertain';
  const stmts=[];
  if(safe&&current.operation_key&&current.run_id)stmts.push(env.DB.prepare("DELETE FROM execution_fences WHERE operation_key=?1 AND run_id=?2 AND state='consumed_or_unknown' AND EXISTS(SELECT 1 FROM newsroom_work WHERE id=?3 AND lease_token=?4 AND state='leased' AND phase='before_dispatch')").bind(current.operation_key,current.run_id,w.id,w.lease_token));
  stmts.push(env.DB.prepare("UPDATE newsroom_work SET state=?3,reason=?4,due_at=?5,lease_token=NULL,lease_until=NULL,updated_at=?6 WHERE id=?1 AND lease_token=?2 AND state='leased'").bind(w.id,w.lease_token,next,reason,t+(e?.code==='COURT_STAGE_NEXT'?60:w.type==='analyze'&&String(e?.message||'').startsWith('inference_retry:')?Math.min(600,120*2**Math.min(3,Math.max(0,current.attempts-1))):retryDelay(current.attempts,e?.retrySeconds)),t));
  await env.DB.batch(stmts);
 }
}
