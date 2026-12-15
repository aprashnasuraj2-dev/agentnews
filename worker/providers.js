/* eslint-disable */
import {PROVIDERS,routeCandidates,admitRoute,settleRoute,failRoute,markRouteSuccess,markRouteFailureUsage,catalogStatus} from './control-plane.js';

import {deferred,markDispatch,markRejected} from './durable-work.js';
import {googleTokenEstimate} from './google-policy.js';

function estimateTokens(messages,maxTokens){const chars=JSON.stringify(messages).length;return Math.max(64,Math.ceil(chars/4)+(Number(maxTokens)||0))}
function secretFor(env,route){return route.secret?env[route.secret]:null}
function headers(env,route){const h={'content-type':'application/json','accept':'application/json',...(route.extraHeaders||{})};const key=secretFor(env,route);if(key)h.Authorization='Bearer '+key;return h}
function maxAttempts(env){const n=Number(env.MAX_ROUTE_ATTEMPTS);return Number.isInteger(n)&&n>=1&&n<=5?n:3}
function assistantMessage(body){
  const msg=body?.choices?.[0]?.message;if(!msg||typeof msg!=='object')throw new Error('provider returned no assistant message');
  const tool_calls=Array.isArray(msg.tool_calls)?msg.tool_calls.map(c=>({id:String(c?.id||''),type:'function',function:{name:String(c?.function?.name||''),arguments:String(c?.function?.arguments||'')}})):[];
  let content=typeof msg.content==='string'?msg.content:msg.content==null?null:Array.isArray(msg.content)?msg.content.map(x=>typeof x==='string'?x:x?.text||'').join(''):'';
  if(!tool_calls.length&&(content==null||content==='')){const reasoning=typeof msg.reasoning_content==='string'&&msg.reasoning_content?msg.reasoning_content:(typeof msg.reasoning==='string'&&msg.reasoning?msg.reasoning:null);if(reasoning)content=reasoning}
  if(typeof content==='string'){const m=content.match(/^\s*<think>([\s\S]*?)<\/think>\s*([\s\S]*)$/i);if(m){const visible=m[2].trim();content=visible||m[1].trim()}}
  return {role:'assistant',content,tool_calls:tool_calls.length?tool_calls:undefined};
}
export function parseJsonObject(raw){
  const clean=String(raw).replace(/^\s*\x60\x60\x60(?:json)?/i,'').replace(/\x60\x60\x60\s*$/,'').trim(),a=clean.indexOf('{'),b=clean.lastIndexOf('}');if(a<0||b<=a)throw new Error('model output is not JSON');return JSON.parse(clean.slice(a,b+1));
}
export async function infer(env,{messages,tools,temperature=.25,maxTokens=1200,purpose='editorial',signal}={}){
  const requiresTools=Array.isArray(tools)&&tools.length>0,candidates=await routeCandidates(env,{requiresTools,max:16}),decisions=[],attempts=Math.min(maxAttempts(env),candidates.length);
  if(!attempts){if(env.__work)throw deferred('no_qualified_route',3600);const e=new Error(requiresTools?'No tool-qualified free route is available.':'No qualified free route is available.');e.code='NO_QUALIFIED_ROUTE';throw e;}
  let dispatched=0;
  for(let i=0;i<candidates.length&&dispatched<attempts;i++){
    const route=candidates[i],est=route.platform==='google'?googleTokenEstimate(messages,maxTokens):estimateTokens(messages,maxTokens),admission=await admitRoute(env,route,{estimatedTokens:est,purpose});
    if(!admission.allowed){decisions.push({provider:route.platform,model:route.model_id,decision:'skipped',reason:admission.reason});continue}
    dispatched++;
    const lease=admission.lease,start=Date.now();let status=599;
    if(env.__work){try{await markDispatch(env)}catch(e){await settleRoute(env,lease,{}).catch(()=>{});throw e}}
    try{
      const payload={model:route.model_id,messages,temperature,max_tokens:maxTokens,stream:false,...(requiresTools?{tools,tool_choice:'auto',...(route.platform==='nvidia'?{parallel_tool_calls:false}:{})}:{}),...(route.platform==='nvidia'?{chat_template_kwargs:{enable_thinking:false}}:{}),...(route.platform==='google'?{reasoning_effort:'low'}:{})};
      const requestSignal=signal?AbortSignal.any([signal,AbortSignal.timeout(45_000)]):AbortSignal.timeout(45_000);
      const res=await fetch(route.base+'/chat/completions',{method:'POST',headers:headers(env,route),body:JSON.stringify(payload),signal:requestSignal});status=res.status;const latency=Date.now()-start;
      if(!res.ok){const text=(await res.text()).slice(0,route.platform==='google'?8192:700);const f=await failRoute(env,route,lease,{status,response:res,errorText:text});await markRouteFailureUsage(env,route,status,latency);decisions.push({provider:route.platform,model:route.model_id,decision:'failed',status,reason:f.reason,learned:f.learned});if(status===429&&env.__work){await markRejected(env);throw deferred('provider_rate_limited',Math.ceil(Math.max(900000,(f.cooldownUntil||0)-Date.now())/1000))}break}
      const body=await res.json(),message=assistantMessage(body),usage=body?.usage||{};
      await settleRoute(env,lease,{promptTokens:usage.prompt_tokens||0,completionTokens:Math.max(Number(usage.completion_tokens)||0,(Number(usage.total_tokens)||0)-(Number(usage.prompt_tokens)||0))});await markRouteSuccess(env,route,usage,status,latency);
      decisions.push({provider:route.platform,model:route.model_id,decision:'completed',status});
      return {text:message.content||'',message,provider:route.platform,model:route.model_id,usage,latencyMs:latency,purpose,decisions};
    }catch(e){
      if(e?.code==='NEWSROOM_DEFER')throw e;
      const latency=Date.now()-start;try{const f=await failRoute(env,route,lease,{status:signal?.aborted?499:599,errorText:String(e?.message||e)});decisions.push({provider:route.platform,model:route.model_id,decision:'failed',status:signal?.aborted?499:599,reason:f.reason})}catch{}try{await markRouteFailureUsage(env,route,status,latency)}catch{}
      throw e;
    }
  }
  if(!dispatched&&env.__work)throw deferred('all_routes_quota_or_cooldown',1800);
  throw new Error('No eligible free inference route succeeded. '+JSON.stringify(decisions).slice(0,1800));
}
export async function providerStatus(env){return catalogStatus(env)}
