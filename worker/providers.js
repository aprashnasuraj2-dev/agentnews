/* eslint-disable */
const PROVIDERS={
  nvidia:{base:'https://integrate.api.nvidia.com/v1',secret:'nvidia',limit:40,preferred:['meta/llama-3.3-70b-instruct','meta/llama-3.1-70b-instruct','nvidia/llama-3.1-nemotron-ultra-253b-v1']},
  groq:{base:'https://api.groq.com/openai/v1',secret:'groq',limit:25,preferred:['llama-3.3-70b-versatile','openai/gpt-oss-120b','qwen/qwen3-32b']},
  kilo:{base:'https://ai-gateway.kilo.ai/api/v1',secret:null,limit:3,preferred:[]}
};
let modelCache=new Map();
function minuteOfHour(){return new Date(Date.now()+20_700_000).getUTCMinutes()}
function freeModel(model){const id=String(model.id||'');const p=model.pricing||{};return id.endsWith(':free')||(String(p.prompt)==='0'&&String(p.completion)==='0')}
async function discover(provider,env){
  const cfg=PROVIDERS[provider],now=Date.now(),hit=modelCache.get(provider);
  if(hit&&hit.until>now)return hit.models;
  const headers={Accept:'application/json'};
  if(cfg.secret&&env[cfg.secret])headers.Authorization='Bearer '+env[cfg.secret];
  const res=await fetch(cfg.base+'/models',{headers,signal:AbortSignal.timeout(8000)});
  if(!res.ok)throw new Error(provider+' model discovery '+res.status);
  const body=await res.json(),all=Array.isArray(body.data)?body.data:[];
  const ids=(provider==='kilo'?all.filter(freeModel):all).map(x=>String(x.id)).filter(Boolean);
  modelCache.set(provider,{until:now+15*60_000,models:ids});return ids;
}
function pickModel(provider,ids){
  for(const p of PROVIDERS[provider].preferred)if(ids.includes(p))return p;
  if(provider==='kilo')return ids.find(x=>x.endsWith(':free'))||null;
  return ids[0]||null;
}
async function acquire(env,provider){
  if(!env.RATE_GOVERNOR)return true;
  const id=env.RATE_GOVERNOR.idFromName('global'),stub=env.RATE_GOVERNOR.get(id);
  const limit=provider==='nvidia'?Math.max(1,Math.min(40,Number(env.NVIDIA_RPM_CAP)||40)):PROVIDERS[provider].limit;
  const res=await stub.fetch('https://rate.local/acquire',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({provider,limit,windowMs:60_000})});
  return res.ok;
}
function order(env){
  const activeMinutes=Math.max(1,Math.min(60,Number(env.NVIDIA_ACTIVE_MINUTES)||40));
  const active=minuteOfHour()<activeMinutes;
  return active?['nvidia','groq','kilo']:['groq','kilo','nvidia'];
}
function extractContent(body){
  const c=body?.choices?.[0]?.message?.content;
  if(typeof c==='string')return c;
  if(Array.isArray(c))return c.map(x=>typeof x==='string'?x:x?.text||'').join('');
  throw new Error('provider returned no message content');
}
export function parseJsonObject(raw){
  const clean=String(raw).replace(/^\s*\`\`\`(?:json)?/i,'').replace(/\`\`\`\s*$/,'').trim();
  const a=clean.indexOf('{'),b=clean.lastIndexOf('}');
  if(a<0||b<=a)throw new Error('model output is not JSON');
  return JSON.parse(clean.slice(a,b+1));
}
async function record(env,p,status,latency,usage,failed){
  if(!env.DB)return;
  const start=Math.floor(Date.now()/3_600_000)*3_600;
  try{await env.DB.prepare(`INSERT INTO provider_usage(provider,window_start,requests,prompt_tokens,completion_tokens,failures,last_status,last_latency_ms)
    VALUES(?1,?2,1,?3,?4,?5,?6,?7)
    ON CONFLICT(provider,window_start) DO UPDATE SET requests=requests+1,prompt_tokens=prompt_tokens+excluded.prompt_tokens,completion_tokens=completion_tokens+excluded.completion_tokens,failures=failures+excluded.failures,last_status=excluded.last_status,last_latency_ms=excluded.last_latency_ms`)
    .bind(p,start,usage?.prompt_tokens||0,usage?.completion_tokens||0,failed?1:0,status,latency).run()}catch{}
}
export async function infer(env,{messages,temperature=.25,maxTokens=1600,purpose='editorial'}){
  const errors=[];
  for(const provider of order(env)){
    const cfg=PROVIDERS[provider];
    if(cfg.secret&&!env[cfg.secret]){errors.push(provider+': secret unavailable');continue}
    if(!(await acquire(env,provider))){errors.push(provider+': rate window full');continue}
    let model,start=Date.now(),status=0;
    try{
      const models=await discover(provider,env);model=pickModel(provider,models);
      if(!model){errors.push(provider+': no eligible model');continue}
      const headers={'content-type':'application/json','accept':'application/json'};
      if(cfg.secret)headers.Authorization='Bearer '+env[cfg.secret];
      const res=await fetch(cfg.base+'/chat/completions',{method:'POST',headers,body:JSON.stringify({model,messages,temperature,max_tokens:maxTokens,stream:false}),signal:AbortSignal.timeout(45_000)});
      status=res.status;const latency=Date.now()-start;
      if(!res.ok){const err=(await res.text()).slice(0,400);await record(env,provider,status,latency,null,true);errors.push(provider+': '+status+' '+err);continue}
      const body=await res.json();await record(env,provider,status,latency,body.usage,false);
      return {text:extractContent(body),provider,model,usage:body.usage||null,latencyMs:latency,purpose};
    }catch(e){await record(env,provider,status||599,Date.now()-start,null,true);errors.push(provider+': '+String(e?.message||e))}
  }
  throw new Error('No free inference route succeeded. '+errors.join(' | '));
}
export async function providerStatus(env){
  const result={};
  for(const p of Object.keys(PROVIDERS)){
    try{const ids=await discover(p,env);result[p]={ready:ids.length>0,models:ids.slice(0,5),freeOnly:p==='kilo'}}catch(e){result[p]={ready:false,error:String(e?.message||e)}}
  }
  return result;
}
