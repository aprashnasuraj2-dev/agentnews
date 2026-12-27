/* eslint-disable */
// Cloudflare-native inference control plane.
// Inspired by SUTRA's explicit execution budgets/capability admission and
// FreeLLMAPI's discovery, provisional leases, quota pools and cooldown model.

import {googleModelId,googleFreeModel,googleModelPriority,googleEnabled,quotaDay,nextGoogleReset,googleLimits,criticalPurpose,googleErrorQuota,googleRetryMs} from './google-policy.js';
const MINUTE=60_000,HOUR=60*MINUTE,DAY=24*HOUR;
const LEASE_MAX_AGE_MS=14*MINUTE;
const CATALOG_DEFAULT_TTL_MS=6*HOUR;
const MODEL_ID=/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,159}$/;

export const PROVIDERS=Object.freeze({
  nvidia:Object.freeze({base:'https://integrate.api.nvidia.com/v1',secret:'nvidia',rpm:40,hourly:null,maxConcurrent:2,activeMinutes:40,freePolicy:'configured-free-tier'}),
  groq:Object.freeze({base:'https://api.groq.com/openai/v1',secret:'groq',rpm:null,hourly:null,maxConcurrent:1,activeMinutes:60,freePolicy:'configured-free-tier'}),
  kilo:Object.freeze({base:'https://api.kilo.ai/api/gateway/v1',catalogUrl:'https://api.kilo.ai/api/gateway/models',secret:null,rpm:null,hourly:200,maxConcurrent:1,activeMinutes:60,freePolicy:'catalog-zero-price'}),
  cerebras:Object.freeze({base:'https://api.cerebras.ai/v1',secret:'cerebras',rpm:null,hourly:null,maxConcurrent:1,activeMinutes:60,freePolicy:'configured-free-tier'}),
  openrouter:Object.freeze({base:'https://openrouter.ai/api/v1',secret:'openrouter',rpm:null,hourly:null,maxConcurrent:1,activeMinutes:60,freePolicy:'catalog-zero-price',extraHeaders:{'HTTP-Referer':'https://aalochak-ai.pages.dev','X-Title':'AalochakBot'}}),
  google:Object.freeze({base:'https://generativelanguage.googleapis.com/v1beta/openai',secret:'google',rpm:3,hourly:null,maxConcurrent:1,activeMinutes:60,freePolicy:'verified-free-allowlist'}),
  llm7:Object.freeze({base:'https://api.llm7.io/v1',secret:null,rpm:null,hourly:100,maxConcurrent:1,activeMinutes:60,freePolicy:'keyless-no-billing'})
});

function nowMs(){return Date.now()}
function nptMinute(ms=Date.now()){return new Date(ms+20_700_000).getUTCMinutes()}
function finiteInt(v,min=0,max=Number.MAX_SAFE_INTEGER){const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null}
function asArray(v){return Array.isArray(v)?v:[]}
function asText(v,max=500){return typeof v==='string'?v.slice(0,max):''}
function priceZero(v){return v===0||v==='0'||v==='0.0'||v==='0.00'}
function freeRecord(platform,row){
  const def=PROVIDERS[platform],id=String(row?.id||''),p=row?.pricing||row?.price||{};
  if(platform==='google')return googleFreeModel(id);
  if(def?.freePolicy!=='catalog-zero-price')return true;
  return id.endsWith(':free')||(priceZero(p.prompt)&&priceZero(p.completion));
}
function chatLike(id){
  return !/(embed|rerank|image|vision-only|audio|speech|tts|whisper|moderation|guard|safety|ocr)/i.test(id);
}
function supportsTools(row){
  const flat=[...asArray(row?.supported_parameters),...asArray(row?.capabilities),...asArray(row?.features)].map(String);
  if(flat.some(x=>/tool|function/i.test(x)))return 1;
  if(row?.supports_tools===true||row?.tool_call===true||row?.function_calling===true)return 1;
  return 0;
}
function contextWindow(row){
  return finiteInt(row?.context_window??row?.context_length??row?.max_context_length,1,10_000_000);
}
function catalogRows(body){return asArray(body?.data).length?body.data:asArray(body?.models)}
function providerHeaders(env,def){
  const h={accept:'application/json',...(def.extraHeaders||{})};
  const key=def.secret?env[def.secret]:null;
  if(def.secret&&typeof key==='string'&&key.length>=8)h.Authorization='Bearer '+key;
  return h;
}
function catalogTtl(env){return (finiteInt(env.CATALOG_TTL_SECONDS,300,86_400)||21_600)*1000}

async function catalogState(env,platform){
  return env.DB.prepare('SELECT platform,last_refresh_at,next_refresh_at,last_error FROM provider_catalog_state WHERE platform=?1').bind(platform).first();
}
async function setCatalogState(env,platform,ok,error=null){
  const now=nowMs(),next=now+catalogTtl(env);
  await env.DB.prepare("INSERT INTO provider_catalog_state(platform,last_refresh_at,next_refresh_at,last_error) VALUES(?1,?2,?3,?4) ON CONFLICT(platform) DO UPDATE SET last_refresh_at=excluded.last_refresh_at,next_refresh_at=excluded.next_refresh_at,last_error=excluded.last_error").bind(platform,now,next,error).run();
}
export async function refreshProviderCatalog(env,platform,{force=false}={}){
  const def=PROVIDERS[platform];if(!def)throw new Error('unknown provider');
  if(def.secret&&!(typeof env[def.secret]==='string'&&env[def.secret].length>=8))return {platform,skipped:'secret-unavailable'};
  const state=await catalogState(env,platform);
  if(!force&&state?.next_refresh_at&&Number(state.next_refresh_at)>nowMs())return {platform,skipped:'fresh'};
  let res;
  try{res=await fetch(def.catalogUrl||def.base+'/models',{headers:providerHeaders(env,def),signal:AbortSignal.timeout(8000)});}
  catch(e){await setCatalogState(env,platform,false,'catalog transport: '+asText(e?.message||e));return {platform,error:'transport'};}
  if(!res.ok){await setCatalogState(env,platform,false,'catalog http '+res.status);return {platform,error:'http '+res.status};}
  let body;try{body=await res.json()}catch{await setCatalogState(env,platform,false,'catalog json');return {platform,error:'json'};}
  const rows=catalogRows(body).map(r=>platform==='google'?{...r,id:googleModelId(r.id||r.name)}:r).filter(r=>MODEL_ID.test(String(r?.id||''))&&chatLike(String(r.id))).sort((a,b)=>Number(freeRecord(platform,b))-Number(freeRecord(platform,a))).slice(0,100);
  const discovered=nowMs();
  if(!rows.length){await setCatalogState(env,platform,false,'empty or unsupported catalog');return {platform,error:'empty catalog; previous models retained'};}
  const statements=[];
  for(const row of rows){
    const id=String(row.id),display=asText(row.name||row.display_name||id,180)||id;
    const free=freeRecord(platform,row)?1:0,tools=supportsTools(row),ctx=contextWindow(row);
    statements.push(env.DB.prepare("INSERT INTO provider_models(platform,model_id,display_name,enabled,free_eligible,supports_tools,context_window,source,verification_basis,discovered_at) VALUES(?1,?2,?3,1,?4,?5,?6,'discovered',COALESCE((SELECT verification_basis FROM provider_models WHERE platform=?1 AND model_id=?2),'models_only'),?7) ON CONFLICT(platform,model_id) DO UPDATE SET display_name=excluded.display_name,enabled=1,free_eligible=excluded.free_eligible,supports_tools=MAX(provider_models.supports_tools,excluded.supports_tools),context_window=COALESCE(excluded.context_window,provider_models.context_window),source='discovered',discovered_at=excluded.discovered_at").bind(platform,id,display,free,tools,ctx,discovered));
  }
  if(statements.length)await env.DB.batch(statements);
  await setCatalogState(env,platform,true,null);
  return {platform,models:rows.length,freeEligible:rows.filter(r=>freeRecord(platform,r)).length};
}
export async function refreshAllCatalogs(env,{force=false}={}){
  const out=[];for(const p of Object.keys(PROVIDERS)){try{out.push(await refreshProviderCatalog(env,p,{force}))}catch(e){out.push({platform:p,error:asText(e?.message||e)})}}return out;
}

function providerPriority(platform){
  const active=nptMinute()<Math.max(1,Math.min(60,Number(PROVIDERS.nvidia.activeMinutes)||40));
  if(platform==='google')return 4;
  if(active)return platform==='nvidia'?0:platform==='groq'?1:2;
  return platform==='groq'?0:platform==='kilo'?1:2;
}
function available(env,platform,model){const d=PROVIDERS[platform];return !!d&&(!d.secret||(typeof env[d.secret]==='string'&&env[d.secret].length>=8))&&(platform!=='google'||(googleEnabled(env)&&googleFreeModel(model)))}
function modelScore(row,requiresTools){
  let score=100-providerPriority(row.platform)*25;
  if(row.verification_basis==='inference_verified')score+=12;
  if(requiresTools&&row.supports_tools)score+=10;
  if(Number(row.context_window)>=32768)score+=4;
  if(/(nemotron|llama|qwen|gpt|mixtral|gemma|instruct|chat)/i.test(row.model_id))score+=3;
  if(row.platform==='google')score-=googleModelPriority(row.model_id)*3;
  if(row.failure_count>0)score-=Math.min(20,row.failure_count*2);
  return score;
}
async function readRoutes(env,requiresTools){
  const sql="SELECT m.platform,m.model_id,m.display_name,m.free_eligible,m.supports_tools,m.tools_qualified,m.context_window,m.rpm_limit,m.rpd_limit,m.tpm_limit,m.tpd_limit,m.verification_basis,m.failure_count,q.chat_ok,q.tools_ok,q.expires_at FROM provider_models m JOIN provider_qualifications q ON q.platform=m.platform AND q.model_id=m.model_id WHERE m.enabled=1 AND m.free_eligible=1 AND q.status='passed' AND q.chat_ok=1 AND q.expires_at>?1 AND NOT EXISTS(SELECT 1 FROM provider_cooldowns c WHERE c.platform=m.platform AND c.model_id=m.model_id AND c.expires_at_ms>?1)"+(requiresTools?" AND m.supports_tools=1 AND m.tools_qualified=1 AND q.tools_ok=1":"")+" ORDER BY m.platform,m.model_id LIMIT 180";
  const rows=(await env.DB.prepare(sql).bind(Date.now()).all()).results;
  return rows.map(r=>{const d=PROVIDERS[r.platform];return {...r,base:d?.base,secret:d?.secret,extraHeaders:d?.extraHeaders||null,providerRpm:r.platform==='nvidia'?(finiteInt(env.NVIDIA_RPM_CAP,1,40)||40):d?.rpm,providerHourCap:d?.hourly||null,maxConcurrent:d?.maxConcurrent||1,activeMinutes:r.platform==='nvidia'?(finiteInt(env.NVIDIA_ACTIVE_MINUTES,1,60)||40):(d?.activeMinutes||60)}}).filter(r=>r.base&&available(env,r.platform,r.model_id)&&!(r.platform==='nvidia'&&nptMinute()>=r.activeMinutes)).map(r=>r.platform==='google'?{...r,...googleLimits(env,r)}:r).sort((a,b)=>modelScore(b,requiresTools)-modelScore(a,requiresTools));
}
export async function hasQualifiedRoute(env,{requiresTools=false}={}){
  return (await readRoutes(env,requiresTools)).length>0;
}
export async function exactRoute(env,platform,model){
  const r=await env.DB.prepare("SELECT platform,model_id,display_name,free_eligible,supports_tools,tools_qualified,context_window,rpm_limit,rpd_limit,tpm_limit,tpd_limit,verification_basis,failure_count FROM provider_models WHERE platform=?1 AND model_id=?2 AND enabled=1 AND free_eligible=1").bind(platform,model).first();
  if(!r||!available(env,platform,model))return null;const d=PROVIDERS[platform];if(!d)return null;
  return {...r,base:d.base,secret:d.secret,extraHeaders:d.extraHeaders||null,providerRpm:platform==='nvidia'?(finiteInt(env.NVIDIA_RPM_CAP,1,40)||40):d.rpm,providerHourCap:d.hourly||null,maxConcurrent:d.maxConcurrent||1,activeMinutes:platform==='nvidia'?(finiteInt(env.NVIDIA_ACTIVE_MINUTES,1,60)||40):(d.activeMinutes||60),...(platform==='google'?googleLimits(env,r):{})};
}
export async function routeCandidates(env,{requiresTools=false,max=12,diagnostics=null}={}){
  const rows=await readRoutes(env,requiresTools);
  if(diagnostics){
    // Summarize the existing catalog gate; do not qualify or probe any additional model.
    const now=Date.now(), activeMinutes=finiteInt(env.NVIDIA_ACTIVE_MINUTES,1,60)||40;
    const candidates=(await env.DB.prepare("SELECT m.platform,m.model_id,m.enabled,m.free_eligible,m.verification_basis,q.status,q.chat_ok,q.expires_at,c.expires_at_ms,c.source,c.reason FROM provider_models m LEFT JOIN provider_qualifications q USING(platform,model_id) LEFT JOIN provider_cooldowns c USING(platform,model_id) WHERE m.enabled=1 AND m.free_eligible=1 AND q.model_id IS NOT NULL ORDER BY m.platform,m.model_id LIMIT 180").all()).results;
    for(const r of candidates){
      const reason=r.status!=='passed'||r.chat_ok!==1?'qualification-failed':Number(r.expires_at)<=now?'qualification-expired':!available(env,r.platform,r.model_id)?'provider-unavailable':r.platform==='nvidia'&&nptMinute(now)>=activeMinutes?'provider-window':Number(r.expires_at_ms)>now?'catalog-cooldown':r.verification_basis!=='inference_verified'?'not-inference-verified':null;
      if(reason)diagnostics.push({provider:r.platform,model:r.model_id,decision:'skipped',reason,retryAt:reason==='catalog-cooldown'?Math.ceil(r.expires_at_ms/1000):null});
    }
    if(!rows.length&&!diagnostics.length)diagnostics.push({decision:'skipped',reason:'no-current-free-qualified-catalog-route'});
  }
  // Catalog refresh is scheduled separately, never on every failed inference.
  if(!rows.length)return [];
  const groups=new Map();for(const row of rows){if(!groups.has(row.platform))groups.set(row.platform,[]);groups.get(row.platform).push(row)}
  // Consider the best model from every provider before additional models of one provider.
  const diversified=[];while(groups.size){for(const [name,group] of groups){diversified.push(group.shift());if(!group.length)groups.delete(name)}}
  return diversified.slice(0,Math.max(1,Math.min(30,max)));
}

function governor(env){const id=env.RATE_GOVERNOR.idFromName('global-v2');return env.RATE_GOVERNOR.get(id)}
async function governorCall(env,path,body){
  const res=await governor(env).fetch('https://quota.local'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  let data={};try{data=await res.json()}catch{}
  return {ok:res.ok,status:res.status,...data};
}
export async function admitRoute(env,route,{estimatedTokens,purpose}={}){
  if(route.platform==='google'&&(!googleEnabled(env)||!googleFreeModel(route.model_id)||estimatedTokens>32768))return {allowed:false,reason:'google-policy'};
  return governorCall(env,'/admit',{provider:route.platform,model:route.model_id,providerRpm:route.providerRpm,providerHourCap:route.providerHourCap,providerRpd:route.providerRpd,providerTpd:route.providerTpd,providerTpm:route.providerTpm,reserveRequests:route.reserveRequests,reserveTokens:route.reserveTokens,critical:criticalPurpose(purpose),rpm:route.rpm_limit,tpm:route.tpm_limit,rpd:route.rpd_limit,tpd:route.tpd_limit,maxConcurrent:route.maxConcurrent,activeMinutes:route.activeMinutes,estimatedTokens:Math.max(1,Math.min(32768,Number(estimatedTokens)||1))});
}
export async function settleRoute(env,lease,{promptTokens=0,completionTokens=0}={}){
  return governorCall(env,'/settle',{lease,promptTokens:Math.max(0,Number(promptTokens)||0),completionTokens:Math.max(0,Number(completionTokens)||0)});
}
function retryAfterMs(res){
  const raw=res.headers.get('retry-after');if(!raw)return null;
  const sec=Number(raw);if(Number.isFinite(sec)&&sec>=0)return Math.min(DAY,Math.ceil(sec*1000));
  const when=Date.parse(raw);return Number.isFinite(when)?Math.max(0,Math.min(DAY,when-Date.now())):null;
}
export function parseProviderLimit(message){
  const text=String(message||'');
  const axes=[['tpd',/(tokens per day|TPD)/i],['tpm',/(tokens per minute|TPM)/i],['rpd',/(requests per day|RPD)/i],['rpm',/(requests per minute|RPM)/i]];
  const limit=text.match(/Limit\s*[:=]?\s*([0-9][0-9,]*)/i);if(!limit)return null;
  const n=Number(limit[1].replaceAll(',',''));if(!Number.isSafeInteger(n)||n<1)return null;
  for(const [kind,re] of axes)if(re.test(text))return {kind,limit:n};
  return null;
}
export async function failRoute(env,route,lease,{status=599,response,errorText=''}={}){
  const retry=(response?retryAfterMs(response):null)||(route.platform==='google'?googleRetryMs(errorText):null),learned=(route.platform==='google'?googleErrorQuota(errorText):null)||parseProviderLimit(errorText);
  const outcome=await governorCall(env,'/fail',{lease,status,retryAfterMs:retry,limitKind:learned?.kind||null,limitValue:learned?.limit||null});
  const now=nowMs();
  const writes=[];
  if(learned?.limit){
    const column={rpm:'rpm_limit',rpd:'rpd_limit',tpm:'tpm_limit',tpd:'tpd_limit'}[learned.kind];
    if(column)writes.push(env.DB.prepare("UPDATE provider_models SET "+column+"=CASE WHEN "+column+" IS NULL OR "+column+">?3 THEN ?3 ELSE "+column+" END WHERE platform=?1 AND model_id=?2").bind(route.platform,route.model_id,learned.limit));
  }
  writes.push(env.DB.prepare("UPDATE provider_models SET failure_count=failure_count+1,last_failure_at=?3 WHERE platform=?1 AND model_id=?2").bind(route.platform,route.model_id,now));
  if(outcome.cooldownUntil)writes.push(env.DB.prepare("INSERT INTO provider_cooldowns(platform,model_id,expires_at_ms,source,reason,hit_count,set_at_ms) VALUES(?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(platform,model_id) DO UPDATE SET expires_at_ms=MAX(provider_cooldowns.expires_at_ms,excluded.expires_at_ms),source=excluded.source,reason=excluded.reason,hit_count=excluded.hit_count,set_at_ms=excluded.set_at_ms").bind(route.platform,route.model_id,outcome.cooldownUntil,outcome.source||'heuristic',outcome.reason||'failure',outcome.hitCount||1,now));
  if(writes.length)await env.DB.batch(writes);
  return {...outcome,learned};
}
export async function markRouteSuccess(env,route,usage,status=200,latencyMs=0){
  const now=nowMs(),start=Math.floor(now/3_600_000)*3_600;
  const prompt=Number(usage?.prompt_tokens)||0,completion=Number(usage?.completion_tokens)||0;
  await env.DB.batch([
    env.DB.prepare("UPDATE provider_models SET verification_basis='inference_verified',failure_count=0,last_success_at=?3 WHERE platform=?1 AND model_id=?2").bind(route.platform,route.model_id,now),
    env.DB.prepare("DELETE FROM provider_cooldowns WHERE platform=?1 AND model_id=?2 AND source='heuristic'").bind(route.platform,route.model_id),
    env.DB.prepare("INSERT INTO provider_usage(provider,window_start,requests,prompt_tokens,completion_tokens,failures,last_status,last_latency_ms) VALUES(?1,?2,1,?3,?4,0,?5,?6) ON CONFLICT(provider,window_start) DO UPDATE SET requests=requests+1,prompt_tokens=prompt_tokens+excluded.prompt_tokens,completion_tokens=completion_tokens+excluded.completion_tokens,last_status=excluded.last_status,last_latency_ms=excluded.last_latency_ms").bind(route.platform,start,prompt,completion,status,latencyMs)
  ]);
}
// Successful HTTP transport is not successful editorial inference. Cool a model
 // after three consecutive locally rejected responses, preserving paid/free caps.
export function semanticCooldownMs(failures){return failures>=3?Math.min(3600000,600000*2**Math.min(3,failures-3)):0}
export async function markSemanticFailure(env,route,reason){
 const t=Date.now(),row=await env.DB.prepare("UPDATE provider_models SET failure_count=failure_count+1,last_failure_at=?3 WHERE platform=?1 AND model_id=?2 RETURNING failure_count").bind(route.platform,route.model_id,t).first();
 const delay=semanticCooldownMs(Number(row?.failure_count)||0);
 if(delay)await env.DB.prepare("INSERT INTO provider_cooldowns(platform,model_id,expires_at_ms,source,reason,hit_count,set_at_ms) VALUES(?1,?2,?3,'heuristic',?4,1,?5) ON CONFLICT(platform,model_id) DO UPDATE SET expires_at_ms=MAX(provider_cooldowns.expires_at_ms,excluded.expires_at_ms),source=excluded.source,reason=excluded.reason,hit_count=provider_cooldowns.hit_count+1,set_at_ms=excluded.set_at_ms").bind(route.platform,route.model_id,t+delay,'editorial:'+String(reason).slice(0,100),t).run();
}
// A model can complete its HTTP request yet produce an unusable workshop action.
// Preserve actual usage; do not mutate global provider quality or cooldown state.
export async function markWorkshopResponseUsage(env,route,usage,latencyMs=0){
 const start=Math.floor(nowMs()/3_600_000)*3_600;
 const prompt=Number(usage?.prompt_tokens)||0,completion=Math.max(Number(usage?.completion_tokens)||0,(Number(usage?.total_tokens)||0)-prompt);
 await env.DB.prepare("INSERT INTO provider_usage(provider,window_start,requests,prompt_tokens,completion_tokens,failures,last_status,last_latency_ms) VALUES(?1,?2,1,?3,?4,0,200,?5) ON CONFLICT(provider,window_start) DO UPDATE SET requests=requests+1,prompt_tokens=prompt_tokens+excluded.prompt_tokens,completion_tokens=completion_tokens+excluded.completion_tokens,last_status=excluded.last_status,last_latency_ms=excluded.last_latency_ms").bind(route.platform,start,prompt,completion,latencyMs).run();
}
export async function markRouteFailureUsage(env,route,status=599,latencyMs=0){
  const start=Math.floor(nowMs()/3_600_000)*3_600;
  await env.DB.prepare("INSERT INTO provider_usage(provider,window_start,requests,failures,last_status,last_latency_ms) VALUES(?1,?2,1,1,?3,?4) ON CONFLICT(provider,window_start) DO UPDATE SET requests=requests+1,failures=failures+1,last_status=excluded.last_status,last_latency_ms=excluded.last_latency_ms").bind(route.platform,start,status,latencyMs).run();
}
export async function catalogStatus(env){
  const rows=(await env.DB.prepare("SELECT platform,COUNT(*) models,SUM(CASE WHEN enabled=1 AND free_eligible=1 THEN 1 ELSE 0 END) free_models,MAX(discovered_at) discovered_at,SUM(CASE WHEN verification_basis='inference_verified' THEN 1 ELSE 0 END) verified_models,SUM(CASE WHEN tools_qualified=1 THEN 1 ELSE 0 END) tool_qualified_models FROM provider_models GROUP BY platform ORDER BY platform").all()).results;
  const states=(await env.DB.prepare('SELECT platform,last_refresh_at,next_refresh_at,last_error FROM provider_catalog_state ORDER BY platform').all()).results;
  return {providers:rows,catalog:states};
}

export class RateGovernor{
  constructor(ctx){this.ctx=ctx;this.key='control-plane-v2'}
  async load(){return await this.ctx.storage.get(this.key)||{providers:{},leases:{}}}
  async save(state){await this.ctx.storage.put(this.key,state)}
  prune(state,now){
    for(const [id,l] of Object.entries(state.leases||{}))if(now-Number(l.createdAt)>LEASE_MAX_AGE_MS){
      if(l.provider==='google'){const p=this.provider(state,l.provider),m=this.model(p,l.model,l.provider);if(p.day===quotaDay(l.provider,now)){p.dayRequests++;p.dayTokens+=Number(l.estimatedTokens)||0}if(m.day===quotaDay(l.provider,now)){m.dayRequests++;m.dayTokens+=Number(l.estimatedTokens)||0}}
      delete state.leases[id];
    }
    for(const [provider,p] of Object.entries(state.providers||{})){
      p.requests=asArray(p.requests).filter(t=>now-Number(t)<MINUTE);
      p.tokens=asArray(p.tokens).filter(x=>now-Number(x.t)<MINUTE);
      p.failures=asArray(p.failures).filter(t=>now-Number(t)<DAY);
      if(p.day!==quotaDay(provider,now)){p.day=quotaDay(provider,now);p.dayRequests=0;p.dayTokens=0}const hk=Math.floor(now/HOUR);if(p.hour!==hk){p.hour=hk;p.hourRequests=0}
      for(const m of Object.values(p.models||{})){m.requests=asArray(m.requests).filter(t=>now-Number(t)<MINUTE);m.tokens=asArray(m.tokens).filter(x=>now-Number(x.t)<MINUTE);if(m.day!==quotaDay(provider,now)){m.day=quotaDay(provider,now);m.dayRequests=0;m.dayTokens=0}}
    }
  }
  provider(state,name){
    if(!state.providers[name])state.providers[name]={requests:[],tokens:[],failures:[],active:0,day:quotaDay(name),dayRequests:0,dayTokens:0,hour:Math.floor(nowMs()/HOUR),hourRequests:0,cooldown:null,models:{}};
    return state.providers[name];
  }
  model(p,name,provider){
    if(!p.models[name])p.models[name]={requests:[],tokens:[],day:quotaDay(provider),dayRequests:0,dayTokens:0,cooldown:null,hits:[]};
    return p.models[name];
  }
  async fetch(req){return this.ctx.blockConcurrencyWhile(()=>this.handle(req))}
  async handle(req){
    if(req.method!=='POST')return Response.json({error:'method'},{status:405});
    let body;try{body=await req.json()}catch{return Response.json({error:'json'},{status:400})}
    const url=new URL(req.url),now=nowMs(),state=await this.load();this.prune(state,now);
    if(url.pathname==='/admit'){
      const provider=String(body.provider||''),model=String(body.model||''),def=PROVIDERS[provider];
      if(!def||!MODEL_ID.test(model))return Response.json({allowed:false,reason:'route'},{status:400});
      const p=this.provider(state,provider),m=this.model(p,model,provider),activeMinutes=Math.max(1,Math.min(60,Number(body.activeMinutes)||60));
      if(provider==='nvidia'&&nptMinute(now)>=activeMinutes)return Response.json({allowed:false,reason:'provider-window'},{status:429});
      if(p.cooldown&&p.cooldown.until>now)return Response.json({allowed:false,reason:'provider-cooldown',retryAfterMs:p.cooldown.until-now},{status:429});
      if(m.cooldown&&m.cooldown.until>now)return Response.json({allowed:false,reason:'model-cooldown',retryAfterMs:m.cooldown.until-now},{status:429});
      const active=Object.values(state.leases).filter(l=>l.provider===provider).length,maxConcurrent=Math.max(1,Math.min(8,Number(body.maxConcurrent)||1));
      if(active>=maxConcurrent)return Response.json({allowed:false,reason:'concurrency'},{status:429});
      const providerRpm=finiteInt(body.providerRpm,1,10000),providerHourCap=finiteInt(body.providerHourCap,1,100000),rpm=finiteInt(body.rpm,1,10000),rpd=finiteInt(body.rpd,1,10_000_000),tpm=finiteInt(body.tpm,1,100_000_000),tpd=finiteInt(body.tpd,1,1_000_000_000),est=Math.max(1,Math.min(32768,Number(body.estimatedTokens)||1));
      if(providerRpm&&p.requests.length+active>=providerRpm)return Response.json({allowed:false,reason:'provider-rpm'},{status:429});if(providerHourCap&&p.hourRequests+active>=providerHourCap)return Response.json({allowed:false,reason:'provider-hour'},{status:429});
      if(provider==='google'){
        const leases=Object.values(state.leases).filter(l=>l.provider===provider),reserved=leases.reduce((sum,l)=>sum+(Number(l.estimatedTokens)||0),0),rpmTokens=p.tokens.reduce((sum,x)=>sum+Number(x.n||0),0);
        const rpd=finiteInt(body.providerRpd,1,1000),tpd=finiteInt(body.providerTpd,1,10000000),tpm=finiteInt(body.providerTpm,1,1000000);
        const rr=body.critical?0:Math.max(0,Number(body.reserveRequests)||0),rt=body.critical?0:Math.max(0,Number(body.reserveTokens)||0);
        if(!rpd||!tpd||!tpm||!googleFreeModel(model))return Response.json({allowed:false,reason:'google-budget-missing'},{status:429});
        if(p.dayRequests+active>=rpd-rr)return Response.json({allowed:false,reason:'provider-rpd-reserve'},{status:429});
        if(p.dayTokens+reserved+est>tpd-rt)return Response.json({allowed:false,reason:'provider-tpd-reserve'},{status:429});
        if(rpmTokens+reserved+est>tpm)return Response.json({allowed:false,reason:'provider-tpm'},{status:429});
      }
      const modelActive=Object.values(state.leases).filter(l=>l.provider===provider&&l.model===model).length;
      if(rpm&&m.requests.length+modelActive>=rpm)return Response.json({allowed:false,reason:'model-rpm'},{status:429});
      const minuteTokens=m.tokens.reduce((s,x)=>s+Number(x.n||0),0)+Object.values(state.leases).filter(l=>l.provider===provider&&l.model===model).reduce((s,l)=>s+Number(l.estimatedTokens||0),0);
      if(tpm&&minuteTokens+est>tpm)return Response.json({allowed:false,reason:'model-tpm'},{status:429});
      if(rpd&&m.dayRequests+modelActive>=rpd-(provider==='google'&&!body.critical&&rpd>1?1:0))return Response.json({allowed:false,reason:'model-rpd'},{status:429});
      if(tpd&&m.dayTokens+Object.values(state.leases).filter(l=>l.provider===provider&&l.model===model).reduce((sum,l)=>sum+Number(l.estimatedTokens||0),0)+est>tpd)return Response.json({allowed:false,reason:'model-tpd'},{status:429});
      const lease='lease_'+crypto.randomUUID().replaceAll('-','');state.leases[lease]={provider,model,createdAt:now,estimatedTokens:est};await this.save(state);
      return Response.json({allowed:true,lease},{status:200});
    }
    const lease=String(body.lease||''),l=state.leases[lease];
    if(!l)return Response.json({error:'lease'},{status:409});
    const p=this.provider(state,l.provider),m=this.model(p,l.model,l.provider);delete state.leases[lease];
    if(url.pathname==='/settle'){
      const measured=Math.max(0,Number(body.promptTokens)||0)+Math.max(0,Number(body.completionTokens)||0),tokens=measured||Number(l.estimatedTokens)||0;
      p.requests.push(now);m.requests.push(now);p.tokens.push({t:now,n:tokens});m.tokens.push({t:now,n:tokens});p.dayRequests++;m.dayRequests++;p.hourRequests++;p.dayTokens+=tokens;m.dayTokens+=tokens;
      if(p.cooldown?.source==='heuristic')p.cooldown=null;if(m.cooldown?.source==='heuristic')m.cooldown=null;m.hits=[];
      await this.save(state);return Response.json({ok:true},{status:200});
    }
    if(url.pathname==='/fail'){
      p.requests.push(now);m.requests.push(now);p.dayRequests++;m.dayRequests++;p.hourRequests++;const est=Number(l.estimatedTokens)||0;p.tokens.push({t:now,n:est});m.tokens.push({t:now,n:est});p.dayTokens+=est;m.dayTokens+=est;
      const status=Number(body.status)||599,retry=Math.max(0,Math.min(DAY,Number(body.retryAfterMs)||0));m.hits=asArray(m.hits).filter(t=>now-Number(t)<HOUR);m.hits.push(now);
      let duration=0,source='heuristic',reason='transient',target='model';
      if(status===401){duration=5*MINUTE;reason='authentication';target='provider'}
      else if(status===402){duration=DAY;source='credit';reason='credit'}
      else if(status===403){duration=DAY;source='tier';reason='tier';if(l.provider==='google')target='provider'}
      else if(status===404){duration=6*HOUR;reason='model-route'}
      else if(status===429){duration=l.provider==='google'&&['rpd','tpd'].includes(body.limitKind)?Math.max(retry,nextGoogleReset(now)-now):retry||90_000;source=retry||(l.provider==='google'&&['rpd','tpd'].includes(body.limitKind))?'authoritative':'heuristic';reason=body.limitKind?String(body.limitKind):'rate-limit';if(!retry&&m.hits.length>=3&&!(l.provider==='google'&&['rpd','tpd'].includes(body.limitKind)))duration=Math.min(10*MINUTE,2*MINUTE*Math.pow(2,Math.min(2,m.hits.length-3)))}
      else if(status>=500||status===0||status===599){duration=90_000;reason='provider-transient';target='provider'}
      const cooldown=duration?{until:now+duration,source,reason}:null;if(cooldown){if(target==='provider')p.cooldown=cooldown;else m.cooldown=cooldown}
      await this.save(state);return Response.json({ok:true,cooldownUntil:cooldown?.until||null,source,reason,hitCount:m.hits.length},{status:200});
    }
    await this.save(state);return Response.json({error:'path'},{status:404});
  }
}
