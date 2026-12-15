/* eslint-disable */
// Quota-first research enrichment for AalochakBot.
// Search is discovery-only; translation is display/context assistance only.
// No paid fallback, no arbitrary URL fetch, no external writes.

const KEENABLE_SEARCH='https://api.keenable.ai/v1/search/public';
const MYMEMORY='https://api.mymemory.translated.net/get';
const enc=new TextEncoder();
const NEPALI=/[\u0900-\u097f]/g;
const LATIN=/[A-Za-z]/g;

function nowSec(){return Math.floor(Date.now()/1000)}
function searchHour(ms=Date.now()){return new Date(ms).toISOString().slice(0,13)}
function utcDay(ms=Date.now()){return new Date(ms).toISOString().slice(0,10)}
function int(v,d,min,max){const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:d}
async function sha(value){const b=await crypto.subtle.digest('SHA-256',enc.encode(value));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}
function normalize(value,max=1200){return String(value||'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,max)}
function nepaliDominant(value){
  const s=String(value||''),d=(s.match(NEPALI)||[]).length,l=(s.match(LATIN)||[]).length;
  return d>=5&&d>=Math.max(5,Math.ceil(l*.65));
}
function clipBytes(value,max=470){
  let s=normalize(value,1400);while(s&&enc.encode(s).byteLength>max)s=s.slice(0,Math.max(1,Math.floor(s.length*.9)));return s.trim();
}
function safeUrl(raw){
  try{const u=new URL(String(raw));if(u.protocol!=='https:')return null;const h=u.hostname.toLowerCase();if(h==='localhost'||h.endsWith('.local')||h==='0.0.0.0'||h==='127.0.0.1'||h==='::1'||/^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(h))return null;u.hash='';return u.toString()}catch{return null}
}
async function reserve(env,kind,windowKey,units,maxUnits,maxRequests){
  const now=nowSec();await env.DB.prepare("INSERT OR IGNORE INTO external_quota_windows(kind,window_key,units,requests,updated_at) VALUES(?1,?2,0,0,?3)").bind(kind,windowKey,now).run();
  const r=await env.DB.prepare("UPDATE external_quota_windows SET units=units+?3,requests=requests+1,updated_at=?4 WHERE kind=?1 AND window_key=?2 AND units+?3<=?5 AND requests+1<=?6").bind(kind,windowKey,units,now,maxUnits,maxRequests).run();
  return (r.meta?.changes||0)>0;
}
async function serviceReady(env,service){
  const row=await env.DB.prepare("SELECT next_attempt_at FROM external_service_health WHERE service=?1").bind(service).first();
  return !row?.next_attempt_at||Number(row.next_attempt_at)<=nowSec();
}
async function serviceSuccess(env,service,status=200){
  await env.DB.prepare("INSERT INTO external_service_health(service,consecutive_failures,next_attempt_at,last_status,last_error,last_success_at) VALUES(?1,0,NULL,?2,NULL,?3) ON CONFLICT(service) DO UPDATE SET consecutive_failures=0,next_attempt_at=NULL,last_status=excluded.last_status,last_error=NULL,last_success_at=excluded.last_success_at").bind(service,status,nowSec()).run();
}
async function serviceFailure(env,service,status,error,retryAfterSec=null){
  const row=await env.DB.prepare("SELECT consecutive_failures FROM external_service_health WHERE service=?1").bind(service).first(),n=Math.min(20,(Number(row?.consecutive_failures)||0)+1),fallback=[300,900,3600,21600][Math.min(3,n-1)],delay=Math.max(30,Math.min(21600,Number(retryAfterSec)||fallback)),now=nowSec();
  await env.DB.prepare("INSERT INTO external_service_health(service,consecutive_failures,next_attempt_at,last_status,last_error,last_success_at) VALUES(?1,?2,?3,?4,?5,NULL) ON CONFLICT(service) DO UPDATE SET consecutive_failures=excluded.consecutive_failures,next_attempt_at=excluded.next_attempt_at,last_status=excluded.last_status,last_error=excluded.last_error").bind(service,n,now+delay,status||null,normalize(error,240)).run();
}
function retryAfter(res){const raw=res.headers.get('retry-after');if(!raw)return null;const n=Number(raw);return Number.isFinite(n)&&n>=0?Math.ceil(n):null}

export async function translateToNepali(env,value,{source='en'}={}){
  const text=normalize(value,1000);if(!text)return null;if(nepaliDominant(text))return text;
  const q=clipBytes(text,470);if(!q)return null;const key=await sha('tr:'+source+':ne:'+q),now=nowSec();
  const cached=await env.DB.prepare("SELECT payload_json FROM research_cache WHERE cache_key=?1 AND kind='translation' AND expires_at>?2").bind(key,now).first();
  if(cached){try{return JSON.parse(cached.payload_json)?.text_ne||null}catch{}}
  if(!(await serviceReady(env,'mymemory')))return null;
  const cap=int(env.TRANSLATION_DAILY_CHAR_CAP,4000,500,5000);
  if(!(await reserve(env,'translation:mymemory',utcDay(),q.length,cap,120)))return null;
  const u=new URL(MYMEMORY);u.searchParams.set('q',q);u.searchParams.set('langpair',source+'|ne');u.searchParams.set('mt','1');
  let res;try{res=await fetch(u.toString(),{headers:{accept:'application/json','user-agent':'AalochakBot/1.5'},signal:AbortSignal.timeout(8000),redirect:'manual'})}catch(e){await serviceFailure(env,'mymemory',0,e);return null}
  if(!res.ok){await serviceFailure(env,'mymemory',res.status,'translation '+res.status,retryAfter(res));return null}
  let body;try{body=await res.json()}catch{await serviceFailure(env,'mymemory',502,'invalid translation json');return null}
  const out=normalize(body?.responseData?.translatedText||'',1200);if(!nepaliDominant(out)){await serviceFailure(env,'mymemory',422,'non-Nepali translation response');return null}
  await serviceSuccess(env,'mymemory',res.status);
  await env.DB.prepare("INSERT OR REPLACE INTO research_cache(cache_key,kind,query,payload_json,provider,created_at,expires_at) VALUES(?1,'translation',?2,?3,'mymemory',?4,?5)").bind(key,'sha256:'+await sha(q),JSON.stringify({text_ne:out}),now,now+30*86400).run();
  return out;
}

function discoveryContext(rows){
  const chunks=[];for(let i=0;i<Math.min(3,rows.length);i++){const r=rows[i],piece=(i+1)+'. '+normalize(r.title,140)+' — '+normalize(r.snippet||r.description,220);if(piece.trim())chunks.push(piece)}
  return clipBytes(chunks.join('\n'),470);
}
export async function searchDiscovery(env,query,{maxResults=5}={}){
  const q=normalize(query,300);if(q.length<4)return {provider:'keenable',results:[],context_ne:null,verificationStatus:'discovery_only_not_evidence',cached:false};
  const key=await sha('search:keenable:'+q),now=nowSec(),cached=await env.DB.prepare("SELECT payload_json FROM research_cache WHERE cache_key=?1 AND kind='search' AND expires_at>?2").bind(key,now).first();
  if(cached){try{return {...JSON.parse(cached.payload_json),cached:true}}catch{}}
  if(!(await serviceReady(env,'keenable')))return {provider:'keenable',results:[],context_ne:null,verificationStatus:'discovery_only_not_evidence',cached:false,skipped:'cooldown'};
  const cap=int(env.SEARCH_HOURLY_CAP,60,1,200);
  if(!(await reserve(env,'search:keenable',searchHour(),1,cap,cap)))return {provider:'keenable',results:[],context_ne:null,verificationStatus:'discovery_only_not_evidence',cached:false,skipped:'quota'};
  let res;try{res=await fetch(KEENABLE_SEARCH,{method:'POST',headers:{'content-type':'application/json','x-keenable-title':'AalochakBot'},body:JSON.stringify({query:q,max_results:Math.max(1,Math.min(8,Number(maxResults)||5))}),signal:AbortSignal.timeout(10_000),redirect:'manual'})}catch(e){await serviceFailure(env,'keenable',0,e);return {provider:'keenable',results:[],context_ne:null,verificationStatus:'discovery_only_not_evidence',cached:false,error:'transport'}}
  if(!res.ok){await serviceFailure(env,'keenable',res.status,'search '+res.status,retryAfter(res));return {provider:'keenable',results:[],context_ne:null,verificationStatus:'discovery_only_not_evidence',cached:false,error:'http_'+res.status}}
  let body;try{body=await res.json()}catch{await serviceFailure(env,'keenable',502,'invalid search json');return {provider:'keenable',results:[],context_ne:null,verificationStatus:'discovery_only_not_evidence',cached:false,error:'json'}}
  const rows=(Array.isArray(body?.results)?body.results:[]).map((r,i)=>({url:safeUrl(r?.url),title:normalize(r?.title||r?.url,180),snippet:normalize(r?.snippet||r?.description,300),rank:i+1})).filter(r=>r.url).slice(0,8);
  const raw=discoveryContext(rows),context_ne=raw?await translateToNepali(env,raw,{source:'en'}):null,publicRows=rows.map(r=>({url:r.url,rank:r.rank}));
  const payload={provider:'keenable',results:publicRows,context_ne,verificationStatus:'discovery_only_not_evidence',cached:false,retrieved_at:new Date().toISOString()};
  await serviceSuccess(env,'keenable',res.status);
  await env.DB.prepare("INSERT OR REPLACE INTO research_cache(cache_key,kind,query,payload_json,provider,created_at,expires_at) VALUES(?1,'search',?2,?3,'keenable',?4,?5)").bind(key,'sha256:'+await sha(q),JSON.stringify(payload),now,now+1800).run();
  return payload;
}

export async function buildResearchBundle(env,article){
  const [related,history,sources]=await Promise.all([
    env.DB.prepare("SELECT r.id,r.source_id,r.title,r.snippet,r.url,r.author,r.published_at,s.name outlet FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.cluster_key=?1 ORDER BY r.published_at DESC LIMIT 6").bind(article.cluster_key).all(),
    env.DB.prepare("SELECT title,seen_at FROM headline_history WHERE article_id=?1 ORDER BY seen_at DESC LIMIT 6").bind(article.id).all(),
    env.DB.prepare("SELECT DISTINCT s.id,s.name,s.homepage_url,s.language,s.trust_level,s.last_fetched_at FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.cluster_key=?1 ORDER BY s.trust_level DESC LIMIT 6").bind(article.cluster_key).all()
  ]);
  const web=env.RESEARCH_ENRICHMENT_ENABLED==='true'?await searchDiscovery(env,article.title,{maxResults:5}):null;
  return {related_coverage:related.results,headline_history:history.results,source_context:sources.results,web_discovery:web};
}
export async function researchStatus(env){
  const [quota,health]=await Promise.all([env.DB.prepare("SELECT kind,window_key,units,requests,updated_at FROM external_quota_windows ORDER BY updated_at DESC LIMIT 12").all(),env.DB.prepare("SELECT service,consecutive_failures,next_attempt_at,last_status,last_error,last_success_at FROM external_service_health ORDER BY service").all()]);
  return {quota:quota.results,services:health.results};
}
