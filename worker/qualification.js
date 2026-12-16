/* eslint-disable */
// Exact-route qualification. Two calls maximum, no retry and no fallback.
// Derived from the bounded qualification pattern used in SUTRA VideoJ.

import {PROVIDERS,exactRoute,admitRoute,settleRoute,failRoute,markRouteFailureUsage} from './control-plane.js';

import {googleEnabled,googleFreeModel,googleModelPriority,quotaDay} from './google-policy.js';
import {claimInvocation,completeInvocation,markInvocationUnknown} from './receipts.js';
const TOOL_PROMPT='For this capability test, call the supplied check tool exactly once with value ready. Do not answer in prose.';
const CHAT_PROMPT='Reply with OK only.';
const TOOL={type:'function',function:{name:'check',description:'Synthetic no-side-effect capability check.',parameters:{type:'object',properties:{value:{type:'string',enum:['ready']}},required:['value'],additionalProperties:false}}};

function headers(env,route){const h={'content-type':'application/json','accept':'application/json',...(route.extraHeaders||{})};if(route.secret&&env[route.secret])h.Authorization='Bearer '+env[route.secret];return h}
function message(body){
  const m=body?.choices?.[0]?.message;if(!m||typeof m!=='object')return null;
  const calls=Array.isArray(m.tool_calls)?m.tool_calls:[];let content=typeof m.content==='string'?m.content:m.content==null?'':Array.isArray(m.content)?m.content.map(x=>typeof x==='string'?x:x?.text||'').join(''):'';
  if(!calls.length&&!content){content=typeof m.reasoning_content==='string'&&m.reasoning_content?m.reasoning_content:(typeof m.reasoning==='string'?m.reasoning:'')}
  return {...m,content};
}
function usage(body){return body?.usage||{}}
async function one(env,route,{tool=false}={}){
  const estimatedTokens=route.platform==='google'?1024:tool?160:64,admit=await admitRoute(env,route,{estimatedTokens,purpose:'qualification'});
  if(!admit.allowed)return {ok:false,code:'ADMISSION_'+String(admit.reason||'REFUSED').toUpperCase().replaceAll('-','_'),calls:0};
  const lease=admit.lease,start=Date.now();let status=599;
  try{
    const body={model:route.model_id,messages:[{role:'user',content:tool?TOOL_PROMPT:CHAT_PROMPT}],stream:false,max_tokens:route.platform==='google'?256:tool?64:32,temperature:0,...(route.platform==='google'?{reasoning_effort:'low'}:{}),...(route.platform==='nvidia'?{chat_template_kwargs:{enable_thinking:false}}:{}),...(tool?{tools:[TOOL],tool_choice:{type:'function',function:{name:'check'}},...(route.platform==='nvidia'?{parallel_tool_calls:false}:{})}:{})};
    const res=await fetch(route.base+'/chat/completions',{method:'POST',headers:headers(env,route),body:JSON.stringify(body),signal:AbortSignal.timeout(30_000)});status=res.status;const latency=Date.now()-start;
    if(!res.ok){const text=(await res.text()).slice(0,route.platform==='google'?8192:500);const f=await failRoute(env,route,lease,{status,response:res,errorText:text});await markRouteFailureUsage(env,route,status,latency);return {ok:false,code:'HTTP_'+status,reason:f.reason,calls:1}}
    const data=await res.json(),m=message(data),u=usage(data);if(!m){await settleRoute(env,lease,{promptTokens:u.prompt_tokens||0,completionTokens:u.completion_tokens||0});return {ok:false,code:'NO_MESSAGE',calls:1,semantic:true}}
    let semantic=null;
    if(tool){
      const calls=Array.isArray(m.tool_calls)?m.tool_calls:[];if(calls.length!==1||calls[0]?.function?.name!=='check'||String(m.content||'').trim())semantic='TOOL_SHAPE';
      if(!semantic){let args;try{args=JSON.parse(String(calls[0].function.arguments||''))}catch{semantic='TOOL_ARGS'}if(!semantic&&(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).length!==1||args.value!=='ready'))semantic='TOOL_ARGS'}
    }else if(!String(m.content||'').trim())semantic='CHAT_EMPTY';
    else if(route.platform==='google'&&!/^OK[.!]?$/i.test(String(m.content).trim()))semantic='CHAT_MISMATCH';
    await settleRoute(env,lease,{promptTokens:u.prompt_tokens||0,completionTokens:u.completion_tokens||0});
    if(semantic)return {ok:false,code:semantic,calls:1,semantic:true,usage:{prompt_tokens:u.prompt_tokens||0,completion_tokens:u.completion_tokens||0}};
    return {ok:true,calls:1,usage:{prompt_tokens:u.prompt_tokens||0,completion_tokens:u.completion_tokens||0}};
  }catch(e){
    const latency=Date.now()-start;try{await failRoute(env,route,lease,{status:599,errorText:String(e?.message||e)});await markRouteFailureUsage(env,route,599,latency)}catch{}
    return {ok:false,code:String(e?.message||e).slice(0,80),calls:1};
  }
}
export async function qualifyExactRoute(env,{platform,model,checkTools=true,force=false}={}){
  const p=String(platform||''),m=String(model||''),existing=await env.DB.prepare("SELECT status,chat_ok,tools_ok,calls,qualified_at,expires_at,error_code FROM provider_qualifications WHERE platform=?1 AND model_id=?2 AND status='passed' AND chat_ok=1").bind(p,m).first();
  if(!force&&existing&&existing.expires_at>Date.now()&&(!checkTools||existing.tools_ok===1))return {status:'passed',provider:p,model:m,calls:0,chatVerified:true,toolCallVerified:existing.tools_ok===1,cached:true,qualifiedAt:existing.qualified_at,expiresAt:existing.expires_at};
  const route=await exactRoute(env,String(platform||''),String(model||''));if(!route)return {status:'refused',code:'ROUTE_NOT_ELIGIBLE',calls:0};
  const started=Date.now(),chat=await one(env,route,{tool:false});let probe=null,calls=chat.calls||0;
  if(calls===0||(existing&&!chat.ok&&(/^HTTP_(429|5\d\d)$/.test(chat.code||'')||!chat.semantic)))return {status:'skipped',provider:p,model:m,code:chat.code,calls,chatVerified:!!existing};
  if(chat.ok&&checkTools===true){probe=await one(env,route,{tool:true});calls+=probe.calls||0}
  const passed=chat.ok,toolsOk=checkTools===true?(probe?.ok===true?1:0):(existing?.tools_ok||0),now=Date.now(),expires=now+7*24*60*60*1000;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO provider_qualifications(platform,model_id,status,chat_ok,tools_ok,calls,qualified_at,expires_at,error_code) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT(platform,model_id) DO UPDATE SET status=excluded.status,chat_ok=excluded.chat_ok,tools_ok=excluded.tools_ok,calls=excluded.calls,qualified_at=excluded.qualified_at,expires_at=excluded.expires_at,error_code=excluded.error_code").bind(route.platform,route.model_id,passed?'passed':'refused',chat.ok?1:0,toolsOk,calls,now,expires,passed?null:(probe?.code||chat.code||'QUALIFICATION_REFUSED')),
    env.DB.prepare("UPDATE provider_models SET supports_tools=CASE WHEN ?3=1 THEN 1 ELSE supports_tools END,tools_qualified=?3 WHERE platform=?1 AND model_id=?2").bind(route.platform,route.model_id,toolsOk)
  ]);
  return {status:passed?'passed':'refused',provider:route.platform,model:route.model_id,calls,chatVerified:chat.ok,toolCallVerified:toolsOk===1,toolCode:checkTools&&probe&&!probe.ok?probe.code:null,elapsedMs:Date.now()-started,code:passed?null:(chat.code||'QUALIFICATION_REFUSED')};
}

// Reuse the six-hour catalog job. No separate cron and at most one synthetic chat probe per refresh.
export async function qualifyGoogleBackup(env,{runId}={}){
 if(!googleEnabled(env))return {status:'skipped',reason:'free-project-not-confirmed-or-secret-missing',calls:0};
 const time=Date.now(),day=quotaDay('google',time);
 const rows=(await env.DB.prepare("SELECT m.model_id,q.status,q.expires_at,q.qualified_at FROM provider_models m LEFT JOIN provider_qualifications q ON q.platform=m.platform AND q.model_id=m.model_id WHERE m.platform='google' AND m.enabled=1 AND m.free_eligible=1 ORDER BY m.model_id").all()).results;
 const candidates=rows.filter(r=>googleFreeModel(r.model_id)&&!(r.status==='passed'&&r.expires_at>time+24*3600000)&&!(r.status==='refused'&&r.qualified_at>time-24*3600000)).sort((a,b)=>googleModelPriority(a.model_id)-googleModelPriority(b.model_id));
 for(const r of candidates){
  const operationKey='google:qualify:'+r.model_id+':'+day;
  if(!await claimInvocation(env,{operationKey,runId:runId||'google_'+crypto.randomUUID(),version:'google-backup/1'}))continue;
  try{const result=await qualifyExactRoute(env,{platform:'google',model:r.model_id,checkTools:false,force:true});await completeInvocation(env,operationKey);return result}
  catch(e){await markInvocationUnknown(env,operationKey).catch(()=>{});return {status:'refused',reason:'qualification-failed',calls:1}}
 }
 return {status:'skipped',reason:'qualified-or-no-eligible-candidate',calls:0};
}

/* Keep the whole free-route pool healthy, not just Google. One probe per
   existing catalog tick, prioritizing providers with no current chat route. */
export async function maintainFreeRoutes(env,{runId}={}){
 const t=Date.now(),day=new Date(t).toISOString().slice(0,10);
 const rows=(await env.DB.prepare("SELECT m.platform,m.model_id,m.failure_count,m.verification_basis,q.status,q.expires_at,q.qualified_at FROM provider_models m LEFT JOIN provider_qualifications q ON q.platform=m.platform AND q.model_id=m.model_id WHERE m.enabled=1 AND m.free_eligible=1 AND m.platform<>'google' ORDER BY m.platform,m.failure_count,m.model_id LIMIT 250").all()).results;
 const ready=new Set(rows.filter(x=>x.status==='passed'&&x.expires_at>t+36*3600000).map(x=>x.platform));
 const allowed=new Set(['nvidia','groq','kilo','cerebras','openrouter','llm7']);
 const candidates=rows.filter(x=>allowed.has(x.platform)&&(!PROVIDERS[x.platform].secret||typeof env[PROVIDERS[x.platform].secret]==='string')&&!(x.status==='passed'&&x.expires_at>t+36*3600000)&&!(x.status==='refused'&&x.qualified_at>t-24*3600000));
 const rank=x=>(ready.has(x.platform)?100:0)+(['nvidia','groq','kilo','cerebras','openrouter','llm7'].indexOf(x.platform))*3+(x.verification_basis==='inference_verified'?-10:0)+(x.status==='passed'?-5:0)+Math.min(20,x.failure_count||0)+( /nemotron|qwen|llama|gpt-oss|auto\/free/i.test(x.model_id)?-2:0);
 candidates.sort((a,b)=>rank(a)-rank(b));
 for(const c of candidates.slice(0,12)){
  if(!await exactRoute(env,c.platform,c.model_id))continue;
  const operationKey='route-maintenance:'+c.platform+':'+c.model_id+':'+day;
  if(!await claimInvocation(env,{operationKey,runId:runId||'maintenance_'+crypto.randomUUID(),version:'route-maintenance/1'}))continue;
  try{const result=await qualifyExactRoute(env,{platform:c.platform,model:c.model_id,checkTools:false,force:true});await completeInvocation(env,operationKey);return result}
  catch(e){await markInvocationUnknown(env,operationKey).catch(()=>{});return {status:'refused',reason:'maintenance-failed',calls:1}}
 }
 return {status:'skipped',reason:'qualified-or-no-free-candidate',calls:0};
}
