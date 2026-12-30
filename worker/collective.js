import {fetchWorldBank} from '../lib/collective-data.js';
import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';
import {actorFor,isWorkshopTick,publicWorkshop} from '../lib/workshop.js';
import {init,prepareRecovery} from './workshop.js';
import {publishWorkshopSnapshot,publishCollectiveProjectSnapshot} from './public-snapshots.js';
import {COLLECTIVE_POLICY,COLLECTIVE_MISSION,enterCollective,selectCollectiveTask,taskProfile,collectivePrompt,validateCollective,applyCollective,failCollectiveTask,collectiveProjection,archiveCollective,publicCollectiveProject,signature} from '../lib/collective.js';
async function repairPublicProjects(env,s){
 for(const p of s.collective.projects.filter(p=>p.phase==='published'||p.phase==='retired'))await publishCollectiveProjectSnapshot(env,publicCollectiveProject(p));
}
const projection=s=>({...publicWorkshop(s),mission:COLLECTIVE_MISSION,phase:s.collective.projects.some(p=>p.phase==='review')?'review':s.collective.projects.some(p=>['draft','build','interpret'].includes(p.phase))?'draft':'explore',last_actor:s.collective.journal.at(-1)?.actor??null,last_at:s.collective.journal.at(-1)?.at??null,collective:collectiveProjection(s)});
const recentSQL="SELECT provider,model,state,error,started_at,json_extract(metadata_json,'$.routePolicy') route_policy,json_extract(metadata_json,'$.taskProfile') task_profile,json_extract(metadata_json,'$.receipt.validationDetail') validation_detail,json_extract(metadata_json,'$.receipt.outcome') outcome FROM agent_runs WHERE job_type='autonomous_workshop' AND (state IN ('failed','succeeded') OR (state='skipped' AND json_extract(metadata_json,'$.receipt.outcome')='canary-validated')) AND request_count>0 AND provider IS NOT NULL AND model IS NOT NULL AND started_at>=?1 ORDER BY started_at DESC LIMIT 216";
async function schema(env){
 await init(env);await env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_collective_claims (id TEXT PRIMARY KEY, base TEXT NOT NULL, slot INTEGER UNIQUE NOT NULL, actor TEXT NOT NULL, status TEXT NOT NULL, at INTEGER NOT NULL, state_version INTEGER NOT NULL, task_json TEXT NOT NULL, detail TEXT, receipt TEXT)"),
  env.DB.prepare("CREATE INDEX IF NOT EXISTS collective_claim_base ON autonomous_collective_claims(base,status)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_collective_designs (fingerprint TEXT PRIMARY KEY, task_id TEXT NOT NULL, at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_collective_projects (id TEXT PRIMARY KEY, title TEXT NOT NULL, question TEXT NOT NULL, deliverable TEXT NOT NULL, payload TEXT NOT NULL, updated_at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE INDEX IF NOT EXISTS collective_projects_updated ON autonomous_collective_projects(updated_at DESC)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_collective_topics (signature TEXT PRIMARY KEY,project_id TEXT NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS autonomous_collective_data_quota (day TEXT PRIMARY KEY,requests INTEGER NOT NULL)")
 ]);
}
function details(e,stage){if(e?.message==='WORKSHOP_CONTRACT')return e.workshopDetail??'collective.contract';if(stage==='validation')return e instanceof SyntaxError||e?.message==='model output is not JSON'?'collective.json':'collective.contract';return null;}
async function save(env,row,next,project,t,at,{status='completed',detail=null,receipt=null,revision=false}={}){
 const payload=JSON.stringify(next);if(payload.length>450000)throw Error('WORKSHOP_STATE_SIZE');if(next.version!==row.version+1)throw Error('WORKSHOP_CHECKPOINT_VERSION_MISMATCH');
 const statements=[];
 if(status==='completed'&&t.kind==='propose'&&project)for(const [prefix,value] of [['title:',project.title],['question:',project.question]])statements.push(env.DB.prepare("INSERT INTO autonomous_collective_topics(signature,project_id) SELECT ?1,?2 FROM autonomous_workshop_state WHERE id='main' AND version=?3").bind(prefix+signature(value),project.id,row.version));
 if(revision)statements.push(env.DB.prepare("INSERT OR IGNORE INTO autonomous_workshop_revisions(version,previous_payload,saved_at) SELECT ?1,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4").bind(next.version,row.payload,Math.floor(at/1000),row.version));
 // Upsert every changed project, including an independently approved revision of another project.
 for(const p of next.collective.projects.filter(p=>p.id===project?.id||p.updatedAt===at))statements.push(env.DB.prepare("INSERT INTO autonomous_collective_projects(id,title,question,deliverable,payload,updated_at) SELECT ?1,?2,?3,?4,?5,?6 FROM autonomous_workshop_state WHERE id='main' AND version=?7 ON CONFLICT(id) DO UPDATE SET title=excluded.title,question=excluded.question,deliverable=excluded.deliverable,payload=excluded.payload,updated_at=excluded.updated_at").bind(p.id,p.title,p.question,p.deliverable,JSON.stringify(p),p.updatedAt,row.version));
 statements.push(env.DB.prepare("UPDATE autonomous_collective_claims SET status=?1,detail=?2,receipt=?3 WHERE id=?4 AND status='claimed' AND EXISTS(SELECT 1 FROM autonomous_workshop_state WHERE id='main' AND version=?5)").bind(status,detail,receipt?JSON.stringify(receipt):null,t.id,row.version));
 statements.push(env.DB.prepare("UPDATE autonomous_workshop_state SET version=?1,payload=?2 WHERE id='main' AND version=?3 AND EXISTS(SELECT 1 FROM autonomous_collective_claims WHERE id=?4 AND status=?5)").bind(next.version,payload,row.version,t.id,status));
 const results=await env.DB.batch(statements);if(!results.at(-1)?.meta?.changes||!results.at(-2)?.meta?.changes)throw Error('WORKSHOP_CHECKPOINT_CONFLICT');
}
export async function collectiveTick(env,at,{lock,startRun,finishRun},draft=runAgent,fetcher=fetch){
 if(env.AUTONOMOUS_WORKSHOP!=='true'||!isWorkshopTick(at)||!env.PUBLIC_CACHE||Date.now()-at>900000)return;
 const slot=Math.floor(at/60000),actor=actorFor(at);if(!await lock(env,'workshop:hourly:'+slot,172800))return;
 const run=await startRun(env,'autonomous_workshop','scheduled',{slot,actor,routePolicy:COLLECTIVE_POLICY});const trace=[],diagnostics={admission:[]};let stage='state',row,state,task,profile=null,versionBefore=null,versionAfter=null,claim=false;
 const report=(status,error,outcome,extra={})=>finishRun(env,run,status,{...(error?{error}:{}),provider:trace.at(-1)?.provider,model:trace.at(-1)?.model,requests:trace.length,receipt:{taskProfile:profile,receipt:{outcome,taskId:task?.id??null,projectId:task?.projectId??null,role:task?.role??null,versionBefore,versionAfter,admission:diagnostics.admission.slice(0,180),attempt:trace.at(-1)??null,...extra}}});
 try{
  await schema(env);row=await env.DB.prepare("SELECT version,payload FROM autonomous_workshop_state WHERE id='main'").first();versionBefore=row.version;state=JSON.parse(row.payload);if(state.version!==row.version)throw Error('WORKSHOP_STATE_VERSION_MISMATCH');
  await prepareRecovery(env,row,at,COLLECTIVE_POLICY);
  const guard=await env.DB.prepare('SELECT reason FROM autonomous_release_guard WHERE profile=?1').bind(COLLECTIVE_POLICY).first();if(guard){await report('skipped','WORKSHOP_RELEASE_QUARANTINED','integrity-blocked',{reason:guard.reason});return}
  const migration=enterCollective(state);
  if(migration!==state){const payload=JSON.stringify(migration);const result=await env.DB.batch([env.DB.prepare("INSERT OR IGNORE INTO autonomous_workshop_revisions(version,previous_payload,saved_at) SELECT ?1,?2,?3 FROM autonomous_workshop_state WHERE id='main' AND version=?4").bind(migration.version,row.payload,Math.floor(at/1000),row.version),env.DB.prepare("UPDATE autonomous_workshop_state SET version=?1,payload=?2 WHERE id='main' AND version=?3").bind(migration.version,payload,row.version)]);if(!result.at(-1)?.meta?.changes)throw Error('WORKSHOP_MISSION_CONFLICT');row={version:migration.version,payload};state=migration;}
  stage='snapshot';await repairPublicProjects(env,state);
  // Only move published projects out of the active state after their durable KV page exists.
  if(state.collective.projects.length>30){const old=state.collective.projects.filter(p=>p.phase==='published').sort((a,b)=>a.updatedAt-b.updatedAt).slice(0,state.collective.projects.length-30);const archived=archiveCollective(state,old.map(p=>p.id));if(archived!==state){const payload=JSON.stringify(archived),saved=await env.DB.prepare("UPDATE autonomous_workshop_state SET version=?1,payload=?2 WHERE id='main' AND version=?3").bind(archived.version,payload,row.version).run();if(!saved.meta?.changes)throw Error('WORKSHOP_CHECKPOINT_CONFLICT');state=archived;row={version:state.version,payload};}}
  await publishWorkshopSnapshot(env,projection(state));
  stage='claim';// a stale lease can never dispatch twice, even after a crash.
  await env.DB.prepare("UPDATE autonomous_collective_claims SET status='interrupted',detail='expired claim; no replay' WHERE status='claimed' AND at<?1").bind(at-240000).run();
  const claims=(await env.DB.prepare("SELECT base,status,at FROM autonomous_collective_claims WHERE at>=?1 ORDER BY at DESC LIMIT 216").bind(at-86400000).all()).results;
  const reserved=new Set((await env.DB.prepare('SELECT fingerprint FROM autonomous_collective_designs ORDER BY at DESC LIMIT 1200').all()).results.map(x=>x.fingerprint));
  const history=(await env.DB.prepare('SELECT title,question,deliverable FROM autonomous_collective_projects ORDER BY updated_at DESC LIMIT 96').all()).results;
  task=selectCollectiveTask(state,actor,slot,claims,reserved);if(!task){await report('skipped','WORKSHOP_NO_ELIGIBLE_TASK','scheduler-idle',{reason:'all remaining tasks require an independent reviewer or unique preflight'});return}profile=taskProfile(task);
  const claimed=await env.DB.prepare("INSERT OR IGNORE INTO autonomous_collective_claims(id,base,slot,actor,status,at,state_version,task_json) SELECT ?1,?2,?3,?4,'claimed',?5,?6,?7 FROM autonomous_workshop_state WHERE id='main' AND version=?6 AND NOT EXISTS(SELECT 1 FROM autonomous_collective_claims WHERE status='claimed')").bind(task.id,task.base,slot,actor,at,row.version,JSON.stringify(task)).run();if(!claimed.meta?.changes){await report('skipped','WORKSHOP_CLAIM_BUSY','scheduler-idle',{reason:'exclusive claim in progress'});return}claim=true;
  if(task.options){const result=await env.DB.batch(task.options.map(o=>env.DB.prepare('INSERT OR IGNORE INTO autonomous_collective_designs(fingerprint,task_id,at) VALUES(?1,?2,?3)').bind(o.fingerprint,task.id,at)));if(result.some(r=>!r.meta?.changes))throw Error('WORKSHOP_DESIGN_RESERVATION_CONFLICT');}
  if(task.kind==='build'&&task.projectKind==='data'){
   stage='data';const p=state.collective.projects.find(x=>x.id===task.projectId),day=new Date(at).toISOString().slice(0,10);
   // Separate, small public-data limit. No inference or paid route is consumed.
   await env.DB.prepare('INSERT OR IGNORE INTO autonomous_collective_data_quota(day,requests) VALUES(?1,0)').bind(day).run();
   const admitted=await env.DB.prepare('UPDATE autonomous_collective_data_quota SET requests=requests+1 WHERE day=?1 AND requests<4').bind(day).run();
   if(!admitted.meta?.changes){await env.DB.prepare("UPDATE autonomous_collective_claims SET status='deferred',detail='public data daily cap' WHERE id=?1").bind(task.id).run();claim=false;await report('skipped','WORKSHOP_DATA_CAP','admission-denied',{reason:'public data daily cap'});return}
   const artifact=await fetchWorldBank(p.indicator,p.countries,fetcher);const {next,project}=applyCollective(state,task,{artifact},{at,credit:'World Bank WDI / deterministic retrieval'});
   stage='checkpoint';await save(env,row,next,project,task,at,{receipt:{action:'data-retrieval',source:artifact.url},revision:true});claim=false;versionAfter=next.version;stage='snapshot';await publishWorkshopSnapshot(env,projection(next));await report('succeeded',null,'deterministic-data-saved',{action:'data-retrieval',projectId:project.id,projectPhase:project.phase});return;
  }
  stage='admission';const recent=(await env.DB.prepare(recentSQL).bind(Math.floor(at/1000)-86400).all()).results;
  const probe=[15,35,55].includes(new Date(at).getUTCMinutes());const verified=new Set(recent.filter(r=>r.route_policy===COLLECTIVE_POLICY&&(r.state==='succeeded'||r.outcome==='canary-validated')).map(r=>r.provider+'|'+r.model));
  const validate=raw=>{stage='validation';const accepted=validateCollective(parseJsonObject(raw),state,task,history);stage='admission';return accepted};
  const result=await draft({...env,MAX_ROUTE_ATTEMPTS:'1',__trace:trace,__workshopHistory:recent.map(r=>r.outcome==='canary-validated'?{...r,state:'succeeded'}:r),__workshopAt:Math.floor(at/1000),__workshopProbe:probe,__workshopProfile:profile,__workshopCanaries:[...verified],__workshopDiagnostics:diagnostics,__workshopAcceptPartial:raw=>{try{validateCollective(parseJsonObject(raw),state,task,history);return true}catch{return false}}},{purpose:'autonomous_workshop',tools:[],temperature:.3,maxTokens:task.kind==='draft'||task.kind==='interpret'?600:480,limits:{maxModelCalls:1,maxTotalCalls:1,maxSteps:1,maxContextBytes:18000,timeoutMs:70000,maxOutputChars:4000},messages:collectivePrompt(state,task,history),validate});
  stage='validation';const decision=validateCollective(parseJsonObject(result.text),state,task,history);if(task.kind==='propose'&&await env.DB.prepare('SELECT project_id FROM autonomous_collective_topics WHERE signature IN (?1,?2)').bind('title:'+signature(decision.title),'question:'+signature(decision.question)).first()){const e=Error('WORKSHOP_CONTRACT');e.workshopDetail='collective.duplicate_proposal';throw e}const pair=result.route?.provider+'|'+result.route?.model,credit=result.route?.provider&&result.route?.model?String(result.route.provider)+' / '+String(result.route.model):null;
  stage='apply';const {next,project}=applyCollective(state,task,decision,{at,credit});
  if(!verified.has(pair)){
   await env.DB.prepare("UPDATE autonomous_collective_claims SET status='shadow',receipt=?1 WHERE id=?2 AND status='claimed'").bind(JSON.stringify({kind:task.kind,credit}),task.id).run();claim=false;await report('skipped',null,'canary-validated',{action:task.kind,proposedVersion:next.version});return;
  }
  stage='checkpoint';await save(env,row,next,project,task,at,{receipt:{action:task.kind,credit,decision},revision:task.kind==='review'||task.kind==='build'});claim=false;versionAfter=next.version;
  stage='snapshot';await repairPublicProjects(env,next);await publishWorkshopSnapshot(env,projection(next));await report('succeeded',null,'checkpoint-saved',{action:task.kind,projectId:project.id,projectPhase:project.phase});
 }catch(e){
  const dataDetail=stage==='data'?(/^COLLECTIVE_DATA_(?:SPEC|INSUFFICIENT|TIMEOUT|NETWORK|HTTP_[1-5]\d\d|REDIRECT|EMPTY|LIMIT|INVALID_JSON)$/.test(String(e?.message))?e.message:'COLLECTIVE_DATA_RUNTIME'):null;const detail=details(e,stage),http=/^provider_http_(\d{3})$/.exec(String(e?.message||'')),integrity=['WORKSHOP_STATE_VERSION_MISMATCH','WORKSHOP_CHECKPOINT_VERSION_MISMATCH','WORKSHOP_CHECKPOINT_CONFLICT','WORKSHOP_MISSION_CONFLICT'].includes(e?.message);
  const error=detail?'WORKSHOP_VALIDATION_CONTRACT':stage==='admission'?(trace.length?(http?'WORKSHOP_PROVIDER_HTTP_'+http[1]:e?.message==='truncated_model_output'?'WORKSHOP_TRUNCATED':'WORKSHOP_INFERENCE_FAILED'):'WORKSHOP_NOT_ADMITTED'):'WORKSHOP_'+stage.toUpperCase();
  const outcome=integrity?'integrity-blocked':detail?'task-validation':error==='WORKSHOP_TRUNCATED'?'truncated':error==='WORKSHOP_NOT_ADMITTED'?'admission-denied':stage==='admission'?'provider-inference':'runtime-'+stage;
  if(claim){try{if((detail||error==='WORKSHOP_TRUNCATED')&&trace.length||stage==='data'){const failed=failCollectiveTask(state,task,detail??(stage==='data'?dataDetail:'truncated output'),at);await save(env,row,failed.next,failed.project,task,at,{status:'rejected',detail:detail??dataDetail??error});versionAfter=failed.next.version;await publishWorkshopSnapshot(env,projection(failed.next));}else await env.DB.prepare("UPDATE autonomous_collective_claims SET status='failed',detail=?1 WHERE id=?2 AND status='claimed'").bind(error,task.id).run();}catch{await env.DB.prepare("UPDATE autonomous_collective_claims SET status='interrupted',detail='checkpoint failure' WHERE id=?1 AND status='claimed'").bind(task.id).run().catch(()=>{});await env.DB.prepare('INSERT OR IGNORE INTO autonomous_release_guard(profile,reason,at) VALUES(?1,?2,?3)').bind(COLLECTIVE_POLICY,'WORKSHOP_FAILURE_CHECKPOINT',at).run().catch(()=>{});}}
  if(integrity)await env.DB.prepare('INSERT OR IGNORE INTO autonomous_release_guard(profile,reason,at) VALUES(?1,?2,?3)').bind(COLLECTIVE_POLICY,e.message,at).run().catch(()=>{});
  await report(error==='WORKSHOP_NOT_ADMITTED'?'skipped':'failed',error,outcome,{validationDetail:detail??null,...(dataDetail?{dataDetail}:{}),...(integrity?{reason:e.message}:{})});
 }
}
