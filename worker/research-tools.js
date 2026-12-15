/* eslint-disable */
// Discovery-first research router. Search snippets are context, never admitted as verified evidence.
// Only fixed search providers are called. No arbitrary URL fetches or paid fallback.

const ENDPOINTS=Object.freeze({
  keenable:'https://api.keenable.ai/v1/search/public',
  langsearch:'https://api.langsearch.com/v1/web-search',
  tavily:'https://api.tavily.com/search',
  mymemory:'https://api.mymemory.translated.net/get',
  ddgs:'https://html.duckduckgo.com/html/'
});
const enc=new TextEncoder(),NEPALI=/[\u0900-\u097f]/g,LATIN=/[A-Za-z]/g;
function nowSec(){return Math.floor(Date.now()/1000)}
function hourKey(ms=Date.now()){return new Date(ms).toISOString().slice(0,13)}
function dayKey(ms=Date.now()){return new Date(ms).toISOString().slice(0,10)}
function int(v,d,min,max){const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:d}
async function sha(value){const b=await crypto.subtle.digest('SHA-256',enc.encode(String(value)));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}
function clean(v,max=1200){return String(v||'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,max)}
function nepaliDominant(v){const s=String(v||''),d=(s.match(NEPALI)||[]).length,l=(s.match(LATIN)||[]).length;return d>=5&&d>=Math.max(5,Math.ceil(l*.65))}
function safeUrl(raw){
  try{const u=new URL(String(raw));if(u.protocol!=='https:')return null;const h=u.hostname.toLowerCase();if(h==='localhost'||h.endsWith('.local')||h==='0.0.0.0'||h==='127.0.0.1'||h==='::1'||/^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(h))return null;
    if(h.endsWith('duckduckgo.com')&&u.pathname.startsWith('/l/')){const target=u.searchParams.get('uddg');if(target)return safeUrl(decodeURIComponent(target))}
    u.hash='';return u.toString()}catch{return null}
}
function htmlText(s){return clean(String(s||'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>'),500)}
async function reserve(env,kind,windowKey,units,maxUnits,maxRequests){
  const now=nowSec();await env.DB.prepare("INSERT OR IGNORE INTO external_quota_windows(kind,window_key,units,requests,updated_at) VALUES(?1,?2,0,0,?3)").bind(kind,windowKey,now).run();
  const r=await env.DB.prepare("UPDATE external_quota_windows SET units=units+?3,requests=requests+1,updated_at=?4 WHERE kind=?1 AND window_key=?2 AND units+?3<=?5 AND requests+1<=?6").bind(kind,windowKey,units,now,maxUnits,maxRequests).run();return (r.meta?.changes||0)>0;
}
async function ready(env,service){const r=await env.DB.prepare('SELECT next_attempt_at FROM external_service_health WHERE service=?1').bind(service).first();return !r?.next_attempt_at||Number(r.next_attempt_at)<=nowSec()}
async function success(env,service,status=200){await env.DB.prepare("INSERT INTO external_service_health(service,consecutive_failures,next_attempt_at,last_status,last_error,last_success_at) VALUES(?1,0,NULL,?2,NULL,?3) ON CONFLICT(service) DO UPDATE SET consecutive_failures=0,next_attempt_at=NULL,last_status=excluded.last_status,last_error=NULL,last_success_at=excluded.last_success_at").bind(service,status,nowSec()).run()}
async function failure(env,service,status,error,retry=null){const r=await env.DB.prepare('SELECT consecutive_failures FROM external_service_health WHERE service=?1').bind(service).first(),n=Math.min(20,(Number(r?.consecutive_failures)||0)+1),fallback=[300,900,3600,21600][Math.min(3,n-1)],delay=Math.max(30,Math.min(21600,Number(retry)||fallback)),now=nowSec();await env.DB.prepare("INSERT INTO external_service_health(service,consecutive_failures,next_attempt_at,last_status,last_error,last_success_at) VALUES(?1,?2,?3,?4,?5,NULL) ON CONFLICT(service) DO UPDATE SET consecutive_failures=excluded.consecutive_failures,next_attempt_at=excluded.next_attempt_at,last_status=excluded.last_status,last_error=excluded.last_error").bind(service,n,now+delay,status||null,clean(error,240)).run()}
function retryAfter(res){const n=Number(res.headers.get('retry-after'));return Number.isFinite(n)&&n>=0?Math.ceil(n):null}
function rowsOf(value,provider){
  return (Array.isArray(value)?value:[]).map((r,i)=>({url:safeUrl(r.url),title:clean(r.title||r.name||r.url,180),snippet:clean(r.snippet||r.description||r.content||r.text,360),rank:i+1,provider})).filter(r=>r.url).slice(0,8);
}
async function callKeenable(env,q,n){
  const cap=int(env.SEARCH_KEENABLE_HOURLY_CAP,60,1,200);if(!(await reserve(env,'search:keenable',hourKey(),1,cap,cap)))return {provider:'keenable',rows:[],skipped:'quota'};
  const res=await fetch(ENDPOINTS.keenable,{method:'POST',headers:{'content-type':'application/json','x-keenable-title':'AalochakBot'},body:JSON.stringify({query:q,max_results:n}),signal:AbortSignal.timeout(9000),redirect:'manual'});if(!res.ok)throw Object.assign(new Error('HTTP '+res.status),{status:res.status,retry:retryAfter(res)});const body=await res.json();return {provider:'keenable',rows:rowsOf(body?.results,'keenable')};
}
async function callLangSearch(env,q,n){
  const key=env.LANGSEARCH_API_KEY||env.langsearch;if(!key)return {provider:'langsearch',rows:[],skipped:'secret'};
  const cap=int(env.LANGSEARCH_DAILY_CAP,25,1,500);if(!(await reserve(env,'search:langsearch',dayKey(),1,cap,cap)))return {provider:'langsearch',rows:[],skipped:'quota'};
  const res=await fetch(ENDPOINTS.langsearch,{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({query:q,count:n}),signal:AbortSignal.timeout(12_000),redirect:'manual'});if(!res.ok)throw Object.assign(new Error('HTTP '+res.status),{status:res.status,retry:retryAfter(res)});const body=await res.json();const rows=body?.data?.webPages?.value||[];return {provider:'langsearch',rows:rowsOf(rows,'langsearch')};
}
async function callTavily(env,q,n){
  const key=env.TAVILY_API_KEY||env.tavily;if(!key)return {provider:'tavily',rows:[],skipped:'secret'};
  const cap=int(env.TAVILY_DAILY_CAP,20,1,100);if(!(await reserve(env,'search:tavily',dayKey(),1,cap,cap)))return {provider:'tavily',rows:[],skipped:'quota'};
  const res=await fetch(ENDPOINTS.tavily,{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({query:q,topic:'news',search_depth:'basic',max_results:n,include_answer:false,include_raw_content:false,include_images:false}),signal:AbortSignal.timeout(12_000),redirect:'manual'});if(!res.ok)throw Object.assign(new Error('HTTP '+res.status),{status:res.status,retry:retryAfter(res)});const body=await res.json();return {provider:'tavily',rows:rowsOf(body?.results,'tavily')};
}
async function callSearxng(env,q,n,lang){
  const base=clean(env.SEARXNG_URL,500);if(!base)return {provider:'searxng',rows:[],skipped:'unconfigured'};
  let u;try{u=new URL('/search',base)}catch{return {provider:'searxng',rows:[],skipped:'invalid-config'}}if(u.protocol!=='https:')return {provider:'searxng',rows:[],skipped:'invalid-config'};
  const cap=int(env.SEARXNG_HOURLY_CAP,30,1,120);if(!(await reserve(env,'search:searxng',hourKey(),1,cap,cap)))return {provider:'searxng',rows:[],skipped:'quota'};
  u.searchParams.set('q',q);u.searchParams.set('format','json');u.searchParams.set('language',lang==='ne'?'ne':'en');u.searchParams.set('safesearch','1');u.searchParams.set('time_range','day');
  const res=await fetch(u.toString(),{headers:{accept:'application/json','user-agent':'AalochakBot/1.6'},signal:AbortSignal.timeout(10_000),redirect:'manual'});if(!res.ok)throw Object.assign(new Error('HTTP '+res.status),{status:res.status,retry:retryAfter(res)});const body=await res.json();return {provider:'searxng',rows:rowsOf(body?.results,'searxng').slice(0,n)};
}
async function callDdgs(env,q,n){
  if(env.DDGS_ENABLED!=='true')return {provider:'ddgs',rows:[],skipped:'disabled'};
  const cap=int(env.DDGS_HOURLY_CAP,10,1,30);if(!(await reserve(env,'search:ddgs',hourKey(),1,cap,cap)))return {provider:'ddgs',rows:[],skipped:'quota'};
  const form=new URLSearchParams({q:q.slice(0,480),kl:'wt-wt'});const res=await fetch(ENDPOINTS.ddgs,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','user-agent':'Mozilla/5.0 AalochakBot/1.6','referer':'https://html.duckduckgo.com/'},body:form,signal:AbortSignal.timeout(10_000),redirect:'manual'});if(!res.ok)throw Object.assign(new Error('HTTP '+res.status),{status:res.status,retry:retryAfter(res)});
  const html=await res.text(),matches=[...html.matchAll(/<a[^>]+class=["'][^"']*result__a[^"']*["'][^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>[\s\S]{0,1600}?<(?:a|div)[^>]+class=["'][^"']*result__snippet[^"']*["'][^>]*>([\s\S]*?)<\/(?:a|div)>/gi)].slice(0,n);
  const rows=matches.map((m,i)=>({url:safeUrl(m[1]),title:htmlText(m[2]),snippet:htmlText(m[3]),rank:i+1,provider:'ddgs'})).filter(x=>x.url);return {provider:'ddgs',rows};
}
const CALLS={keenable:callKeenable,langsearch:callLangSearch,tavily:callTavily,searxng:callSearxng,ddgs:callDdgs};

export async function translateToNepali(env,value,{sourceLanguage='en'}={}){
  const text=clean(value,1000);if(!text)return null;if(sourceLanguage==='ne'||nepaliDominant(text))return text;
  const q=text.slice(0,450),cacheKey=await sha('tr:'+sourceLanguage+':ne:'+q),now=nowSec(),cached=await env.DB.prepare("SELECT payload_json FROM research_cache WHERE cache_key=?1 AND kind='translation' AND expires_at>?2").bind(cacheKey,now).first();if(cached){try{return JSON.parse(cached.payload_json)?.text_ne||null}catch{}}
  if(!(await ready(env,'mymemory')))return null;const cap=int(env.TRANSLATION_DAILY_CHAR_CAP,4000,500,5000);if(!(await reserve(env,'translation:mymemory',dayKey(),q.length,cap,120)))return null;
  const u=new URL(ENDPOINTS.mymemory);u.searchParams.set('q',q);u.searchParams.set('langpair',sourceLanguage+'|ne');u.searchParams.set('mt','1');
  let res;try{res=await fetch(u.toString(),{headers:{accept:'application/json','user-agent':'AalochakBot/1.6'},signal:AbortSignal.timeout(8000),redirect:'manual'})}catch(e){await failure(env,'mymemory',0,e);return null}
  if(!res.ok){await failure(env,'mymemory',res.status,'translation '+res.status,retryAfter(res));return null}let body;try{body=await res.json()}catch{await failure(env,'mymemory',502,'invalid translation json');return null}
  const out=clean(body?.responseData?.translatedText,1200);if(!nepaliDominant(out)){await failure(env,'mymemory',422,'non-Nepali translation');return null}
  await success(env,'mymemory',res.status);await env.DB.prepare("INSERT OR REPLACE INTO research_cache(cache_key,kind,query,payload_json,provider,created_at,expires_at) VALUES(?1,'translation',?2,?3,'mymemory',?4,?5)").bind(cacheKey,'sha256:'+await sha(q),JSON.stringify({text_ne:out}),now,now+30*86400).run();return out;
}
function rawContext(rows){return rows.slice(0,3).map((r,i)=>(i+1)+'. '+clean(r.title,150)+' — '+clean(r.snippet,260)).join('\n').slice(0,1500)}
export async function searchDiscovery(env,query,{maxResults=5,sourceLanguage='en'}={}){
  const q=clean(query,300);if(q.length<4)return {provider:null,providers_tried:[],results:[],context_raw:null,context_ne:null,verificationStatus:'discovery_only_not_evidence',cached:false};
  const cacheKey=await sha('search:v3:'+String(env.SEARCH_ENGINE_ORDER||'default')+':'+sourceLanguage+':'+q),now=nowSec(),cached=await env.DB.prepare("SELECT payload_json FROM research_cache WHERE cache_key=?1 AND kind='search' AND expires_at>?2").bind(cacheKey,now).first();if(cached){try{return {...JSON.parse(cached.payload_json),cached:true}}catch{}}
  const order=clean(env.SEARCH_ENGINE_ORDER||'keenable,langsearch,tavily,searxng,ddgs',120).split(',').map(x=>x.trim()).filter(x=>CALLS[x]),attemptCap=int(env.SEARCH_MAX_ATTEMPTS,2,1,3),tried=[];let chosen=null;
  for(const engine of order){if(tried.length>=attemptCap)break;if(!(await ready(env,engine))){tried.push({provider:engine,status:'cooldown'});continue}try{const r=await CALLS[engine](env,q,Math.max(1,Math.min(6,Number(maxResults)||5)),sourceLanguage);tried.push({provider:engine,status:r.skipped||'ok',count:r.rows.length});if(r.rows.length){await success(env,engine,200);chosen=r;break}}catch(e){await failure(env,engine,Number(e?.status)||0,e?.message||e,e?.retry);tried.push({provider:engine,status:'error'})}}
  const rows=chosen?.rows||[],raw=rawContext(rows),contextNe=env.MYMEMORY_ENABLED==='true'&&raw&&sourceLanguage!=='ne'?await translateToNepali(env,raw,{sourceLanguage}):nepaliDominant(raw)?raw:null;
  const payload={provider:chosen?.provider||null,providers_tried:tried,results:rows.map(({url,rank,provider})=>({url,rank,provider})),context_raw:raw||null,context_ne:contextNe,verificationStatus:'discovery_only_not_evidence',cached:false,retrieved_at:new Date().toISOString()};
  await env.DB.prepare("INSERT OR REPLACE INTO research_cache(cache_key,kind,query,payload_json,provider,created_at,expires_at) VALUES(?1,'search',?2,?3,?4,?5,?6)").bind(cacheKey,'sha256:'+await sha(q),JSON.stringify(payload),chosen?.provider||'none',now,now+1800).run();return payload;
}
export async function buildResearchBundle(env,article,source){
  const [related,history,sources]=await Promise.all([
    env.DB.prepare("SELECT r.id,r.source_id,r.title,r.snippet,r.url,r.author,r.published_at,s.name outlet,s.language source_language FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.cluster_key=?1 ORDER BY r.published_at DESC LIMIT 6").bind(article.cluster_key).all(),
    env.DB.prepare("SELECT title,seen_at FROM headline_history WHERE article_id=?1 ORDER BY seen_at DESC LIMIT 6").bind(article.id).all(),
    env.DB.prepare("SELECT DISTINCT s.id,s.name,s.homepage_url,s.language,s.trust_level,s.last_fetched_at FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.cluster_key=?1 ORDER BY s.trust_level DESC LIMIT 6").bind(article.cluster_key).all()
  ]);
  const language=source?.language==='ne'?'ne':'en',web=env.RESEARCH_ENRICHMENT_ENABLED==='true'?await searchDiscovery(env,article.title,{maxResults:5,sourceLanguage:language}):null;
  return {source_language:language,related_coverage:related.results,headline_history:history.results,source_context:sources.results,web_discovery:web};
}
export async function researchStatus(env){const [quota,health]=await Promise.all([env.DB.prepare("SELECT kind,window_key,units,requests,updated_at FROM external_quota_windows ORDER BY updated_at DESC LIMIT 20").all(),env.DB.prepare("SELECT service,consecutive_failures,next_attempt_at,last_status,last_error,last_success_at FROM external_service_health ORDER BY service").all()]);return {quota:quota.results,services:health.results}}
