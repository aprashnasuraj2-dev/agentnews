import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';
import {actorFor,applyDecision,enterConsciousnessMission,enterResearchProgram,enterDurableResearchProgram,selectWorkshopLane,saveWorkshopLane,initialState,isWorkshopTick,publicWorkshop,validateDecision} from '../lib/workshop.js';
import {publishWorkshopSnapshot} from './public-snapshots.js';
import {workshopPrompt} from './workshop-prompt.js';
import {WORKSHOP_ROUTE_POLICY} from './workshop-policy.js';

const STOPPED_JOBS=new Set(['morning_thought','morning_release','news_editorial_pilot','research_pilot_step','release_probe','durable_work','accountability','forgotten_check','tick','ingest','corroborate_hourly','analyze','poem','poem_preview','abstract_article','publish_abstract','satire','editorial_probe','research_probe']);
export const legacyJobPaused=(env,job)=>env.AUTONOMOUS_WORKSHOP==='true'&&STOPPED_JOBS.has(job?.type);
export async function init(env){
 await env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_workshop_state (id TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_research_ledger (id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, payload TEXT NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_workshop_revisions (version INTEGER PRIMARY KEY, previous_payload TEXT NOT NULL, saved_at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_recovery_snapshots (profile TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL, cooldowns TEXT NOT NULL, saved_at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_release_guard (profile TEXT PRIMARY KEY, reason TEXT NOT NULL, at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_recovery_ledger (profile TEXT NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(profile,id))"),
  env.DB.prepare("INSERT OR IGNORE INTO autonomous_workshop_state(id,version,payload) VALUES('main',0,?1)").bind(JSON.stringify(initialState()))
 ]);
}
// Durable rollback point, including prior state and research ledger. Only old
// workshop-specific heuristic contract cooldowns are removed.
export async function prepareRecovery(env,row,at,profile=WORKSHOP_ROUTE_POLICY){
 if(await env.DB.prepare("SELECT profile FROM autonomous_recovery_snapshots WHERE profile=?1").bind(profile).first())return;
 const cooldowns=(await env.DB.prepare("SELECT platform,model_id,expires_at_ms,source,reason,hit_count,set_at_ms FROM provider_cooldowns WHERE source='heuristic' AND reason IN ('editorial:WORKSHOP_CONTRACT','editorial:WORKSHOP_EXPERIMENT_CONTRACT','editorial:WORKSHOP_DUPLICATE_EXPERIMENT')").all()).results;
 const result=await env.DB.batch([
  env.DB.prepare("INSERT OR IGNORE INTO autonomous_recovery_snapshots(profile,version,payload,cooldowns,saved_at) SELECT ?1,version,payload,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4").bind(profile,JSON.stringify(cooldowns),at,row.version),
  env.DB.prepare("INSERT OR IGNORE INTO autonomous_recovery_ledger(profile,id,payload,created_at) SELECT ?1,id,payload,created_at FROM autonomous_research_ledger WHERE EXISTS(SELECT 1 FROM autonomous_recovery_snapshots WHERE profile=?1 AND saved_at=?2)").bind(profile,at),
  env.DB.prepare("DELETE FROM provider_cooldowns WHERE source='heuristic' AND reason IN ('editorial:WORKSHOP_CONTRACT','editorial:WORKSHOP_EXPERIMENT_CONTRACT','editorial:WORKSHOP_DUPLICATE_EXPERIMENT') AND EXISTS(SELECT 1 FROM autonomous_recovery_snapshots WHERE profile=?1 AND saved_at=?2)").bind(profile,at)
 ]);
 if(!result[0]?.meta?.changes)throw Error('WORKSHOP_RECOVERY_SNAPSHOT_CONFLICT');
}
export function validPartialWorkshopAction(raw,state,actor){
 try{const value=JSON.parse(raw.trim());if(value?.complete!==false||!['append','draft'].includes(value.action))return false;const d=validateDecision(value,state,actor);return d.action==='draft'&&d.complete===false}catch{return false}
}
export function workshopTaskProfile(state,lane){
 if(state.taskFocus)return state.taskFocus.id;const a=state.active;return [lane??'solo',a?.target??a?.action??'new',a?.phase??'plan',a?.mode??'research'].join(':');
}
export async function workshopTick(env,at,{lock,startRun,finishRun},draft=runAgent){
 if(env.AUTONOMOUS_WORKSHOP!=='true'||!isWorkshopTick(at)||!env.PUBLIC_CACHE||Date.now()-at>900000)return;
 const slot=Math.floor(at/60000),actor=actorFor(at);
 // One model dispatch per assigned hourly agent slot; duplicate deliveries are fenced.
 if(!await lock(env,'workshop:hourly:'+slot,172800))return;
 const run=await startRun(env,'autonomous_workshop','scheduled',{slot,actor,routePolicy:WORKSHOP_ROUTE_POLICY});
 const trace=[],diagnostics={admission:[]};let stage='state',taskProfile=null,lane=null,versionBefore=null,versionAfter=null;
 try{
  await init(env);
  let row=await env.DB.prepare("SELECT version,payload FROM autonomous_workshop_state WHERE id='main'").first();
  versionBefore=row.version;await prepareRecovery(env,row,at);
  let state=JSON.parse(row.payload);
  if(state.version!==row.version)throw Error('WORKSHOP_STATE_VERSION_MISMATCH');
  const guard=await env.DB.prepare('SELECT reason FROM autonomous_release_guard WHERE profile=?1').bind(WORKSHOP_ROUTE_POLICY).first();
  if(guard){await finishRun(env,run,'skipped',{error:'WORKSHOP_RELEASE_QUARANTINED',requests:0,receipt:{receipt:{outcome:'integrity-blocked',reason:guard.reason,versionBefore:row.version}}});return}
  const mission=enterDurableResearchProgram(enterResearchProgram(enterConsciousnessMission(state)));
  if(mission!==state){
   const payload=JSON.stringify(mission);
   const seeds=(mission.experiments??[]).map(e=>env.DB.prepare("INSERT OR IGNORE INTO autonomous_research_ledger(id,created_at,payload) SELECT ?1,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4").bind(e.id,e.at,JSON.stringify(e),row.version));
   const saved=await env.DB.batch([
    ...seeds,
    env.DB.prepare("INSERT OR IGNORE INTO autonomous_workshop_revisions(version,previous_payload,saved_at) SELECT ?1,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4").bind(mission.version,row.payload,Math.floor(at/1000),row.version),
    env.DB.prepare("UPDATE autonomous_workshop_state SET version=?1,payload=?2 WHERE id='main' AND version=?3").bind(mission.version,payload,row.version)
   ]);
   if(!saved.at(-1)?.meta?.changes)throw Error('WORKSHOP_MISSION_CONFLICT');
   row={version:mission.version,payload};state=mission;

  }
  stage='snapshot';
  // Repair an interrupted publication before beginning a fresh step.
  await publishWorkshopSnapshot(env,publicWorkshop(state));
  const selection=selectWorkshopLane(state,actor);state=selection.state;lane=selection.lane;taskProfile=workshopTaskProfile(state,lane);
  const ledger=await env.DB.prepare('SELECT payload FROM autonomous_research_ledger ORDER BY created_at DESC LIMIT 36').all();
  const archived=ledger.results.map(r=>JSON.parse(r.payload)).filter(e=>!(state.experiments??[]).some(x=>x.id===e.id)).slice(0,12);
  stage='admission';
  // Keep per-pair successes as well as failures in the bounded 24h ledger.
  const recent=await env.DB.prepare("SELECT provider,model,state,error,started_at,json_extract(metadata_json,'$.routePolicy') route_policy,json_extract(metadata_json,'$.taskProfile') task_profile,json_extract(metadata_json,'$.receipt.validationDetail') validation_detail,json_extract(metadata_json,'$.receipt.outcome') outcome FROM agent_runs WHERE job_type='autonomous_workshop' AND (state IN ('failed','succeeded') OR (state='skipped' AND json_extract(metadata_json,'$.receipt.outcome')='canary-validated')) AND request_count>0 AND provider IS NOT NULL AND model IS NOT NULL AND started_at>=?1 ORDER BY started_at DESC LIMIT 216").bind(Math.floor(at/1000)-86400).all();
  const probe=[15,35,55].includes(new Date(at).getUTCMinutes());
  const recovery=recent.results.filter(r=>r.route_policy===WORKSHOP_ROUTE_POLICY&&r.task_profile===taskProfile&&r.state==='failed'&&(r.validation_detail||r.error==='WORKSHOP_TRUNCATED')).slice(0,2).map(r=>({error:r.error,detail:r.validation_detail}));
  // Existing scheduled slots provide canaries; no extra provider dispatch or quota.
  const canaries=new Set(recent.results.filter(r=>r.route_policy===WORKSHOP_ROUTE_POLICY&&(r.outcome==='canary-validated'||r.state==='succeeded')).map(r=>r.provider+'|'+r.model));
  const result=await draft({...env,MAX_ROUTE_ATTEMPTS:'1',__trace:trace,__workshopHistory:recent.results.map(r=>r.outcome==='canary-validated'?{...r,state:'succeeded'}:r),__workshopAt:Math.floor(at/1000),__workshopProbe:probe,__workshopProfile:taskProfile,__workshopCanaries:[...canaries],__workshopDiagnostics:diagnostics,__workshopAcceptPartial:raw=>validPartialWorkshopAction(raw,state,actor)},{
    purpose:'autonomous_workshop',tools:[],temperature:.35,maxTokens:state.active?.phase==='draft'?1400:1000,
    limits:{maxModelCalls:1,maxTotalCalls:1,maxSteps:1,maxContextBytes:70000,timeoutMs:70000,maxOutputChars:10000},
    messages:workshopPrompt(state,actor,archived,recovery),
    validate:raw=>{stage='validation';const accepted=validateDecision(parseJsonObject(raw),state,actor);stage='admission';return accepted}
  });
  stage='validation';
  const decision=validateDecision(parseJsonObject(result.text),state,actor);
  if(decision.action==='experiment'&&await env.DB.prepare('SELECT id FROM autonomous_research_ledger WHERE id=?1').bind(decision.id).first())throw Error('WORKSHOP_DUPLICATE_EXPERIMENT');
  const credit=result.route?.provider&&result.route?.model?String(result.route.provider)+' / '+String(result.route.model):null;
  stage='apply';
  const next=saveWorkshopLane(applyDecision(state,decision,{actor,at,credit}),selection.lane);
  const payload=JSON.stringify(next);if(payload.length>450000)throw Error('WORKSHOP_STATE_SIZE');
  const pair=result.route?.provider+'|'+result.route?.model;
  if(!canaries.has(pair)){
   // Shadow-apply only once per qualified model on this revised contract. The original
   // work state and public pages are untouched until the route passes a complete action.
   stage='canary_receipt';
   await finishRun(env,run,'skipped',{provider:result.route?.provider,model:result.route?.model,requests:trace.length,receipt:{taskProfile,receipt:{outcome:'canary-validated',lane,versionBefore,proposedVersion:next.version,action:decision.action,admission:diagnostics.admission.slice(0,180),attempt:trace.at(-1)??null}}});return;
  }
  stage='checkpoint';
  if(next.version!==row.version+1)throw Error('WORKSHOP_CHECKPOINT_VERSION_MISMATCH');
  const stmts=[];
  if((state.active?.phase==='review'&&decision.verdict==='approve')||decision.action==='experiment'||decision.action==='review_experiment')stmts.push(env.DB.prepare("INSERT OR IGNORE INTO autonomous_workshop_revisions(version,previous_payload,saved_at) SELECT ?1,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4").bind(next.version,row.payload,Math.floor(at/1000),row.version));
  stmts.push(env.DB.prepare("UPDATE autonomous_workshop_state SET version=?1,payload=?2 WHERE id='main' AND version=?3").bind(next.version,payload,row.version));
  if(decision.action==='experiment'||decision.action==='review_experiment'){
   const e=next.experiments.find(x=>x.id===decision.id);
   stmts.splice(stmts.length-1,0,env.DB.prepare("INSERT INTO autonomous_research_ledger(id,created_at,payload) SELECT ?1,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4 ON CONFLICT(id) DO UPDATE SET payload=excluded.payload").bind(e.id,e.at,JSON.stringify(e),row.version));
  }
  const saved=await env.DB.batch(stmts);if(!saved.at(-1)?.meta?.changes)throw Error('WORKSHOP_CHECKPOINT_CONFLICT');
  versionAfter=next.version;
  stage='snapshot';
  await publishWorkshopSnapshot(env,publicWorkshop(next));
  await finishRun(env,run,'succeeded',{provider:result.route?.provider,model:result.route?.model,requests:trace.length,receipt:{taskProfile,receipt:{outcome:decision.action==='reflect'?'reflection-saved':'checkpoint-saved',lane,versionBefore,versionAfter,action:decision.action,admission:diagnostics.admission.slice(0,180),attempt:trace.at(-1)??null}}});
 }catch(e){
  const last=trace.at(-1);
  const http=/^provider_http_(\d{3})$/.exec(String(e?.message||''));
  const validationCode=(stage==='validation'||e?.message==='WORKSHOP_CONTRACT'||e?.message==='WORKSHOP_EXPERIMENT_CONTRACT')?(e?.message==='WORKSHOP_EXPERIMENT_CONTRACT'?'WORKSHOP_VALIDATION_EXPERIMENT':e?.message==='WORKSHOP_DUPLICATE_EXPERIMENT'?'WORKSHOP_VALIDATION_DUPLICATE':e instanceof SyntaxError||e?.message==='model output is not JSON'?'WORKSHOP_VALIDATION_JSON':'WORKSHOP_VALIDATION_CONTRACT'):null;
  const code=validationCode??(stage==='admission'?(trace.length?(http?'WORKSHOP_PROVIDER_HTTP_'+http[1]+(http[1]==='400'&&last?.httpCategory?'_'+last.httpCategory:''):e?.message==='truncated_model_output'?'WORKSHOP_TRUNCATED':'WORKSHOP_INFERENCE_FAILED'):'WORKSHOP_NOT_ADMITTED'):'WORKSHOP_'+stage.toUpperCase());
  const detail=typeof e?.workshopDetail==='string'&&/^[a-z0-9_.]+$/.test(e.workshopDetail)?e.workshopDetail:validationCode==='WORKSHOP_VALIDATION_JSON'?'action.json':validationCode?'action.contract':null;
  const integrity=['WORKSHOP_STATE_VERSION_MISMATCH','WORKSHOP_CHECKPOINT_VERSION_MISMATCH','WORKSHOP_CHECKPOINT_CONFLICT','WORKSHOP_MISSION_CONFLICT'].includes(e?.message);
  if(integrity)await env.DB.prepare('INSERT OR IGNORE INTO autonomous_release_guard(profile,reason,at) VALUES(?1,?2,?3)').bind(WORKSHOP_ROUTE_POLICY,e.message,at).run().catch(()=>{});
  const outcome=integrity?'integrity-blocked':code==='WORKSHOP_NOT_ADMITTED'?'admission-denied':validationCode?'task-validation':code==='WORKSHOP_TRUNCATED'?'truncated':stage==='admission'?'provider-inference':'runtime-'+stage;
  if(code==='WORKSHOP_NOT_ADMITTED'&&!diagnostics.admission.length)diagnostics.admission.push({decision:'skipped',reason:'no-eligible-route'});
  await finishRun(env,run,code==='WORKSHOP_NOT_ADMITTED'?'skipped':'failed',{error:code,provider:last?.provider,model:last?.model,requests:trace.length,receipt:{taskProfile,receipt:{outcome,...(integrity?{reason:e.message}:{}),lane,versionBefore,versionAfter,validationDetail:detail,admission:diagnostics.admission.slice(0,180),attempt:last??null}}});
 }
}
