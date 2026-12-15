/* eslint-disable */
// Exact-route qualification. Two calls maximum, no retry and no fallback.
// Derived from the bounded qualification pattern used in SUTRA VideoJ.

import {exactRoute,admitRoute,settleRoute,failRoute,markRouteFailureUsage} from './control-plane.js';

const TOOL_PROMPT='For this capability test, call the supplied check tool exactly once with value ready. Do not answer in prose.';
const CHAT_PROMPT='Reply with OK only.';
const TOOL={type:'function',function:{name:'check',description:'Synthetic no-side-effect capability check.',parameters:{type:'object',properties:{value:{type:'string',enum:['ready']}},required:['value'],additionalProperties:false}}};

function headers(env,route){const h={'content-type':'application/json','accept':'application/json',...(route.extraHeaders||{})};if(route.secret&&env[route.secret])h.Authorization='Bearer '+env[route.secret];return h}
function message(body){return body?.choices?.[0]?.message||null}
function usage(body){return body?.usage||{}}
async function one(env,route,{tool=false}={}){
  const estimatedTokens=tool?160:64,admit=await admitRoute(env,route,{estimatedTokens});
  if(!admit.allowed)return {ok:false,code:'ADMISSION_'+String(admit.reason||'REFUSED').toUpperCase().replaceAll('-','_'),calls:0};
  const lease=admit.lease,start=Date.now();let status=599;
  try{
    const body={model:route.model_id,messages:[{role:'user',content:tool?TOOL_PROMPT:CHAT_PROMPT}],stream:false,max_tokens:tool?64:16,temperature:0,...(route.platform==='nvidia'?{chat_template_kwargs:{enable_thinking:false}}:{}),...(tool?{tools:[TOOL],tool_choice:{type:'function',function:{name:'check'}},...(route.platform==='nvidia'?{parallel_tool_calls:false}:{})}:{})};
    const res=await fetch(route.base+'/chat/completions',{method:'POST',headers:headers(env,route),body:JSON.stringify(body),signal:AbortSignal.timeout(30_000)});status=res.status;const latency=Date.now()-start;
    if(!res.ok){const text=(await res.text()).slice(0,500);const f=await failRoute(env,route,lease,{status,response:res,errorText:text});await markRouteFailureUsage(env,route,status,latency);return {ok:false,code:'HTTP_'+status,reason:f.reason,calls:1}}
    const data=await res.json(),m=message(data);if(!m)throw new Error('NO_MESSAGE');
    if(tool){
      const calls=Array.isArray(m.tool_calls)?m.tool_calls:[];if(calls.length!==1||calls[0]?.function?.name!=='check'||String(m.content||'').trim())throw new Error('TOOL_SHAPE');
      let args;try{args=JSON.parse(String(calls[0].function.arguments||''))}catch{throw new Error('TOOL_ARGS')}
      if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).length!==1||args.value!=='ready')throw new Error('TOOL_ARGS');
    }else if(!String(m.content||'').trim())throw new Error('CHAT_EMPTY');
    const u=usage(data);await settleRoute(env,lease,{promptTokens:u.prompt_tokens||0,completionTokens:u.completion_tokens||0});
    return {ok:true,calls:1,usage:{prompt_tokens:u.prompt_tokens||0,completion_tokens:u.completion_tokens||0}};
  }catch(e){
    const latency=Date.now()-start;try{await failRoute(env,route,lease,{status:599,errorText:String(e?.message||e)});await markRouteFailureUsage(env,route,599,latency)}catch{}
    return {ok:false,code:String(e?.message||e).slice(0,80),calls:1};
  }
}
export async function qualifyExactRoute(env,{platform,model,checkTools=true}={}){
  const p=String(platform||''),m=String(model||''),existing=await env.DB.prepare("SELECT status,chat_ok,tools_ok,calls,qualified_at,expires_at,error_code FROM provider_qualifications WHERE platform=?1 AND model_id=?2 AND status='passed' AND chat_ok=1 AND expires_at>?3").bind(p,m,Date.now()).first();
  if(existing&&(!checkTools||existing.tools_ok===1))return {status:'passed',provider:p,model:m,calls:0,chatVerified:true,toolCallVerified:existing.tools_ok===1,cached:true,qualifiedAt:existing.qualified_at,expiresAt:existing.expires_at};
  const route=await exactRoute(env,String(platform||''),String(model||''));if(!route)return {status:'refused',code:'ROUTE_NOT_ELIGIBLE',calls:0};
  const started=Date.now(),chat=await one(env,route,{tool:false});let probe=null,calls=chat.calls||0;
  if(chat.ok&&checkTools===true&&route.supports_tools===1){probe=await one(env,route,{tool:true});calls+=probe.calls||0}
  const toolRequired=checkTools===true&&route.supports_tools===1,passed=chat.ok&&(!toolRequired||probe?.ok===true),toolsOk=toolRequired&&probe?.ok===true?1:0,now=Date.now(),expires=now+7*24*60*60*1000;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO provider_qualifications(platform,model_id,status,chat_ok,tools_ok,calls,qualified_at,expires_at,error_code) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT(platform,model_id) DO UPDATE SET status=excluded.status,chat_ok=excluded.chat_ok,tools_ok=excluded.tools_ok,calls=excluded.calls,qualified_at=excluded.qualified_at,expires_at=excluded.expires_at,error_code=excluded.error_code").bind(route.platform,route.model_id,passed?'passed':'refused',chat.ok?1:0,toolsOk,calls,now,expires,passed?null:(probe?.code||chat.code||'QUALIFICATION_REFUSED')),
    env.DB.prepare("UPDATE provider_models SET tools_qualified=?3 WHERE platform=?1 AND model_id=?2").bind(route.platform,route.model_id,toolsOk)
  ]);
  return {status:passed?'passed':'refused',provider:route.platform,model:route.model_id,calls,chatVerified:chat.ok,toolCallVerified:toolsOk===1,elapsedMs:Date.now()-started,code:passed?null:(probe?.code||chat.code||'QUALIFICATION_REFUSED')};
}
