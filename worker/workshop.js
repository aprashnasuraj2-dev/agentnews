import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';
import {actorFor,applyDecision,enterConsciousnessMission,initialState,isWorkshopTick,publicWorkshop,validateDecision} from '../lib/workshop.js';
import {publishWorkshopSnapshot} from './public-snapshots.js';
import {workshopPrompt} from './workshop-prompt.js';
import {WORKSHOP_ROUTE_POLICY} from './workshop-policy.js';

const STOPPED_JOBS=new Set(['morning_thought','morning_release','news_editorial_pilot','research_pilot_step','release_probe','durable_work','accountability','forgotten_check','tick','ingest','corroborate_hourly','analyze','poem','poem_preview','abstract_article','publish_abstract','satire','editorial_probe','research_probe']);
export const legacyJobPaused=(env,job)=>env.AUTONOMOUS_WORKSHOP==='true'&&STOPPED_JOBS.has(job?.type);
async function init(env){
 await env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_workshop_state (id TEXT PRIMARY KEY, version INTEGER NOT NULL, payload TEXT NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_workshop_revisions (version INTEGER PRIMARY KEY, previous_payload TEXT NOT NULL, saved_at INTEGER NOT NULL)"),
  env.DB.prepare("INSERT OR IGNORE INTO autonomous_workshop_state(id,version,payload) VALUES('main',0,?1)").bind(JSON.stringify(initialState()))
 ]);
}
export async function workshopTick(env,at,{lock,startRun,finishRun},draft=runAgent){
 if(env.AUTONOMOUS_WORKSHOP!=='true'||!isWorkshopTick(at)||!env.PUBLIC_CACHE||Date.now()-at>900000)return;
 const slot=Math.floor(at/60000),actor=actorFor(at);
 // One model dispatch per assigned hourly agent slot; duplicate deliveries are fenced.
 if(!await lock(env,'workshop:hourly:'+slot,172800))return;
 const run=await startRun(env,'autonomous_workshop','scheduled',{slot,actor,routePolicy:WORKSHOP_ROUTE_POLICY});
 const trace=[];let stage='state';
 try{
  await init(env);
  let row=await env.DB.prepare("SELECT version,payload FROM autonomous_workshop_state WHERE id='main'").first();
  let state=JSON.parse(row.payload);
  const mission=enterConsciousnessMission(state);
  if(mission!==state){
   const payload=JSON.stringify(mission);
   const saved=await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO autonomous_workshop_revisions(version,previous_payload,saved_at) SELECT ?1,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4").bind(mission.version,row.payload,Math.floor(at/1000),row.version),
    env.DB.prepare("UPDATE autonomous_workshop_state SET version=?1,payload=?2 WHERE id='main' AND version=?3").bind(mission.version,payload,row.version)
   ]);
   if(!saved.at(-1)?.meta?.changes)throw Error('WORKSHOP_MISSION_CONFLICT');
   row={version:mission.version,payload};state=mission;
  }
  stage='snapshot';
  // Repair an interrupted publication before beginning a fresh step.
  await publishWorkshopSnapshot(env,publicWorkshop(state));
  stage='admission';
  // Keep per-pair successes as well as failures in the bounded 24h ledger.
  const recent=await env.DB.prepare("SELECT provider,model,state,error,started_at,json_extract(metadata_json,'$.routePolicy') route_policy FROM agent_runs WHERE job_type='autonomous_workshop' AND state IN ('failed','succeeded') AND request_count>0 AND provider IS NOT NULL AND model IS NOT NULL AND started_at>=?1 ORDER BY started_at DESC LIMIT 216").bind(Math.floor(at/1000)-86400).all();
  const probe=[15,35,55].includes(new Date(at).getUTCMinutes());
  const result=await draft({...env,MAX_ROUTE_ATTEMPTS:'1',__trace:trace,__workshopHistory:recent.results,__workshopAt:Math.floor(at/1000),__workshopProbe:probe},{
    purpose:'autonomous_workshop',tools:[],temperature:.35,maxTokens:state.active?.phase==='draft'?1400:650,
    limits:{maxModelCalls:1,maxTotalCalls:1,maxSteps:1,maxContextBytes:70000,timeoutMs:70000,maxOutputChars:10000},
    messages:workshopPrompt(state,actor),
    validate:raw=>{stage='validation';return validateDecision(parseJsonObject(raw),state,actor)}
  });
  stage='validation';
  const decision=validateDecision(parseJsonObject(result.text),state,actor);
  const credit=result.route?.provider&&result.route?.model?String(result.route.provider)+' / '+String(result.route.model):null;
  const next=applyDecision(state,decision,{actor,at,credit});
  const payload=JSON.stringify(next);if(payload.length>450000)throw Error('WORKSHOP_STATE_SIZE');
  stage='checkpoint';
  const stmts=[];
  if((state.active?.phase==='review'&&decision.verdict==='approve')||decision.action==='experiment'||decision.action==='review_experiment')stmts.push(env.DB.prepare("INSERT OR IGNORE INTO autonomous_workshop_revisions(version,previous_payload,saved_at) SELECT ?1,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4").bind(next.version,row.payload,Math.floor(at/1000),row.version));
  stmts.push(env.DB.prepare("UPDATE autonomous_workshop_state SET version=?1,payload=?2 WHERE id='main' AND version=?3").bind(next.version,payload,row.version));
  const saved=await env.DB.batch(stmts);if(!saved.at(-1)?.meta?.changes)throw Error('WORKSHOP_CHECKPOINT_CONFLICT');
  stage='snapshot';
  await publishWorkshopSnapshot(env,publicWorkshop(next));
  await finishRun(env,run,'succeeded',{provider:result.route?.provider,model:result.route?.model,requests:trace.length});
 }catch(e){
  const last=trace.at(-1);
  const http=/^provider_http_(\d{3})$/.exec(String(e?.message||''));
  const code=stage==='admission'?(trace.length?(http?'WORKSHOP_PROVIDER_HTTP_'+http[1]+(http[1]==='400'&&last?.httpCategory?'_'+last.httpCategory:''):e?.message==='truncated_model_output'?'WORKSHOP_TRUNCATED':'WORKSHOP_INFERENCE_FAILED'):'WORKSHOP_NOT_ADMITTED'):'WORKSHOP_'+stage.toUpperCase();
  await finishRun(env,run,'failed',{error:code,provider:last?.provider,model:last?.model,requests:trace.length});
 }
}
