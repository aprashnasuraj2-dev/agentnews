/* eslint-disable */
import {PROVIDERS,routeCandidates,admitRoute,settleRoute,failRoute,markRouteSuccess,markRouteFailureUsage,markWorkshopResponseUsage,markSemanticFailure,catalogStatus} from './control-plane.js';

import {deferred,markDispatch,markRejected} from './durable-work.js';
import {MAX_DURABLE_DISPATCHES,orderRoutes,requestDeadline,retryableStatus,estimateInputTokens} from './inference-policy.js';
import {googleTokenEstimate} from './google-policy.js';
import {workshopRoutes,workshopTokenBudget,workshopHttpCategory,prioritizeCanaries} from './workshop-policy.js';

function estimateTokens(messages,maxTokens){return Math.max(64,estimateInputTokens(messages)+(Number(maxTokens)||0))}
function secretFor(env,route){return route.secret?env[route.secret]:null}
function headers(env,route){const h={'content-type':'application/json','accept':'application/json',...(route.extraHeaders||{})};const key=secretFor(env,route);if(key)h.Authorization='Bearer '+key;return h}
function maxAttempts(env){const n=Number(env.MAX_ROUTE_ATTEMPTS);return Number.isInteger(n)&&n>=1&&n<=5?n:3}
function assistantMessage(body){
  const msg=body?.choices?.[0]?.message;if(!msg||typeof msg!=='object')throw new Error('provider returned no assistant message');
  const tool_calls=Array.isArray(msg.tool_calls)?msg.tool_calls.map(c=>({id:String(c?.id||''),type:'function',function:{name:String(c?.function?.name||''),arguments:String(c?.function?.arguments||'')}})):[];
  let content=typeof msg.content==='string'?msg.content:msg.content==null?null:Array.isArray(msg.content)?msg.content.map(x=>typeof x==='string'?x:x?.text||'').join(''):'';
  if(typeof content==='string')content=content.replace(/^\s*<think>[\s\S]*?<\/think>\s*/i,'');
  return {role:'assistant',content,tool_calls:tool_calls.length?tool_calls:undefined};
}
function escapeJsonStringControls(raw){
 let out='',inside=false,escaped=false;
 for(const ch of raw){
  if(inside){
   if(escaped){out+=ch;escaped=false;continue}
   if(ch==='\\'){out+=ch;escaped=true;continue}
   if(ch==='"'){out+=ch;inside=false;continue}
   if(ch==='\n'){out+='\\n';continue}
   if(ch==='\r'){out+='\\r';continue}
   if(ch==='\t'){out+='\\t';continue}
   out+=ch;continue;
  }
  out+=ch;if(ch==='"')inside=true;
 }
 return out;
}
export function parseJsonObject(raw){
  const clean=String(raw).replace(/^\s*\x60\x60\x60(?:json)?/i,'').replace(/\x60\x60\x60\s*$/,'').trim(),a=clean.indexOf('{'),b=clean.lastIndexOf('}');if(a<0||b<=a)throw new Error('model output is not JSON');const slice=clean.slice(a,b+1);try{return JSON.parse(slice)}catch(first){try{return JSON.parse(escapeJsonStringControls(slice))}catch{throw first}}
}
// Analysis requires a complete bounded JSON reply; this auto/free route repeatedly truncated it in production.
export function purposeRouteAllowed(purpose,route){
 if(purpose==='research_pilot')return route.platform==='nvidia';
 if(purpose==='analysis'&&route.platform==='kilo')return false;
 // This exact free route repeatedly produced malformed Abstract JSON below the output cap.
 return !(purpose==='abstract_article'&&route.platform==='kilo'&&route.model_id==='upstage/solar-mini-4-5-free');
}
export async function infer(env,{messages,tools,temperature=.25,maxTokens=1200,purpose='editorial',signal,validate,jsonSchema}={}){
 const requiresTools=Array.isArray(tools)&&tools.length>0,history=env.__work?(await env.DB.prepare('SELECT provider,model,purpose FROM newsroom_inference_attempts WHERE work_id=?1 ORDER BY started_at').bind(env.__work.id).all()).results:[],trace=env.__trace||[];
 const court=purpose.startsWith('court:'),stageHistory=court?history.filter(x=>x.purpose===purpose):history;
 if(history.length>=(court?8:MAX_DURABLE_DISPATCHES)||stageHistory.length>=MAX_DURABLE_DISPATCHES){const e=new Error('bounded inference attempts exhausted');e.code='INFERENCE_ATTEMPT_LIMIT';throw e}
 const workshop=purpose==='autonomous_workshop'&&Array.isArray(env.__workshopHistory),diagnostics=workshop?env.__workshopDiagnostics:null;
 const allCandidates=(await routeCandidates(env,{requiresTools,max:16,diagnostics:diagnostics?.admission??null})).filter(r=>purposeRouteAllowed(purpose,r)&&(!workshop||r.verification_basis==='inference_verified')),rawCandidates=env.__onlyRoute?allCandidates.filter(r=>r.platform===env.__onlyRoute.platform&&r.model_id===env.__onlyRoute.model):allCandidates,structuredEditorial=Boolean(validate)&&!requiresTools;
 const providerRank=p=>p==='groq'?0:p==='nvidia'?1:p==='google'?2:p==='kilo'?3:4;
 const preferred=structuredEditorial?[...rawCandidates].sort((a,b)=>providerRank(a.platform)-providerRank(b.platform)):rawCandidates;
 const candidates=workshop?prioritizeCanaries(workshopRoutes(preferred,env.__workshopHistory,env.__workshopAt,env.__workshopProbe,env.__workshopProfile,diagnostics?.admission),env.__workshopHistory,env.__workshopCanaries,env.__workshopProbe):orderRoutes(preferred,[...stageHistory,...(env.__routeAvoid||[]),...trace]),decisions=[],limit=env.__work?1:maxAttempts(env);
 let dispatched=0,lastError=null;
 for(const route of candidates){
  if(dispatched>=limit||signal?.aborted)break;
  const routeTokens=workshop?workshopTokenBudget(route,maxTokens,env.__workshopHistory,env.__workshopAt,env.__workshopProfile):purpose==='analysis'&&route.platform==='nvidia'?Math.min(4800,Math.ceil(maxTokens*1.6)):maxTokens;
  const est=route.platform==='google'?googleTokenEstimate(messages,routeTokens):estimateTokens(messages,routeTokens);
  if(route.context_window&&est>route.context_window){const d={provider:route.platform,model:route.model_id,decision:'skipped',reason:'context-limit'};decisions.push(d);diagnostics?.admission.push(d);continue}
  const admission=await admitRoute(env,route,{estimatedTokens:est,purpose:court?'debate':purpose});
  if(!admission.allowed){const d={provider:route.platform,model:route.model_id,decision:'skipped',reason:admission.reason||'governor-denied',retryAfterMs:Number(admission.retryAfterMs)||null};decisions.push(d);diagnostics?.admission.push(d);continue}
  const lease=admission.lease,attemptId=crypto.randomUUID(),start=Date.now(),record={provider:route.platform,model:route.model_id,status:'sent',...(workshop?{reservedTokens:est,maxOutputTokens:routeTokens}: {})};
  if(env.__work){try{await markDispatch(env,route,purpose,est,attemptId)}catch(e){await settleRoute(env,lease,{}).catch(()=>{});throw e}}
  dispatched++;trace.push(record);
  let status=599,settled=false,usage={},retryable=false;
  const finish=async result=>{record.status=result;record.latencyMs=Date.now()-start;if(env.__work)await env.DB.prepare('UPDATE newsroom_inference_attempts SET status=?2,finished_at=?3,actual_tokens=?4,latency_ms=?5 WHERE id=?1').bind(attemptId,result,Math.floor(Date.now()/1000),Number(usage.total_tokens)||null,record.latencyMs).run()};
  try{
   const groqOss=route.platform==='groq'&&/gpt-oss/i.test(route.model_id);
   const payload={model:route.model_id,messages,temperature,...(route.platform==='groq'?{max_completion_tokens:routeTokens}:{max_tokens:routeTokens}),stream:false,...(jsonSchema&&groqOss&&!requiresTools&&purpose!=='analysis'?{response_format:{type:'json_schema',json_schema:{name:'aalochak_forecast',strict:true,schema:jsonSchema}}}:validate&&!requiresTools&&['groq','google','openrouter'].includes(route.platform)&&!(workshop&&route.platform==='groq')?{response_format:{type:'json_object'}}:{}),...(requiresTools?{tools,tool_choice:'auto',...(route.platform==='nvidia'?{parallel_tool_calls:false}:{})}:{}),...(route.platform==='nvidia'?{chat_template_kwargs:{enable_thinking:false}}:{}),...(route.platform==='google'?{reasoning_effort:'low'}:groqOss?{reasoning_effort:'low'}:{})};
   const timeout=AbortSignal.timeout(requestDeadline(purpose)),requestSignal=signal?AbortSignal.any([signal,timeout]):timeout;
   const res=await fetch(route.base+'/chat/completions',{method:'POST',headers:headers(env,route),body:JSON.stringify(payload),signal:requestSignal});status=res.status;if(workshop)record.httpStatus=status;
   if(!res.ok){const raw=(await res.text()).slice(0,route.platform==='google'?8192:700);if(workshop&&status===400)record.httpCategory=workshopHttpCategory(raw);await failRoute(env,route,lease,{status,response:res,errorText:raw});settled=true;await markRouteFailureUsage(env,route,status,Date.now()-start);retryable=retryableStatus(status);throw new Error('provider_http_'+status)}
   const body=await res.json();usage=body?.usage||{};if(workshop){record.promptTokens=usage.prompt_tokens==null?null:Number(usage.prompt_tokens)||0;record.completionTokens=usage.completion_tokens==null&&usage.total_tokens==null?null:Math.max(Number(usage.completion_tokens)||0,(Number(usage.total_tokens)||0)-(Number(usage.prompt_tokens)||0));record.finishReason=['stop','length','content_filter','tool_calls'].includes(body?.choices?.[0]?.finish_reason)?body.choices[0].finish_reason:'unknown'}
   await settleRoute(env,lease,{promptTokens:usage.prompt_tokens||0,completionTokens:Math.max(Number(usage.completion_tokens)||0,(Number(usage.total_tokens)||0)-(Number(usage.prompt_tokens)||0))});settled=true;
   retryable=true;const message=assistantMessage(body);
   if(body?.choices?.[0]?.finish_reason==='length'){
    // Only a fully parsed, independently validated incomplete draft action is recoverable.
    // Never infer missing fields or salvage experiments/reviews from cut-off output.
    if(!(workshop&&env.__workshopAcceptPartial?.(message.content||'')))throw new Error('truncated_model_output');
    record.recoveredPartial=true;
   }
   if(workshop&&message.tool_calls?.length){const e=new Error('WORKSHOP_CONTRACT');e.workshopDetail='action.unexpected_tool_call';throw e}
   if(validate&&!message.tool_calls?.length)validate(message.content||'');
   retryable=false;
   await markRouteSuccess(env,route,usage,status,Date.now()-start);
   await finish('validated');decisions.push({provider:route.platform,model:route.model_id,decision:'completed',status});
   return {text:message.content||'',message,provider:route.platform,model:route.model_id,usage,latencyMs:Date.now()-start,purpose,decisions};
  }catch(e){
   if(!settled){await failRoute(env,route,lease,{status:599,errorText:String(e?.message||e)}).catch(()=>{});await markRouteFailureUsage(env,route,599,Date.now()-start).catch(()=>{});retryable=true}
   lastError=e;await finish(retryable?'retryable_failure':'uncertain_failure').catch(()=>{});decisions.push({provider:route.platform,model:route.model_id,decision:'failed',status,reason:String(e?.message||e).slice(0,140)});
   if(!retryable)throw e;
   if(status===200&&settled){if(workshop){await markWorkshopResponseUsage(env,route,usage,Date.now()-start).catch(()=>{});}else{await markRouteFailureUsage(env,route,422,Date.now()-start).catch(()=>{});await markSemanticFailure(env,route,String(e?.message||e)).catch(()=>{});}}
   // No artifact has been admitted yet. A lost provider response can have consumed quota;
   // the settled/failed lease accounts for it, and the next attempt is separately budgeted.
   if(env.__work){await markRejected(env);throw deferred('inference_retry: '+String(e?.message||e).slice(0,110),120)}
  }
 }
 if(env.__work)throw deferred('all_routes_quota_or_cooldown',1800);
 throw lastError||new Error('No eligible free inference route succeeded. '+JSON.stringify(decisions).slice(0,1000));
}
export async function providerStatus(env){return catalogStatus(env)}
