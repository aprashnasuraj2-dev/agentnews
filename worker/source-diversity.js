// Public publisher metadata only. Search snippets are leads, not source evidence.
import {searchDiscovery,reserveSourceDiscovery} from './research-tools.js';
import {decodeXml,canonicalizeUrl,titleSimilarity} from './rss.js';
const host=u=>{try{return new URL(u).hostname.toLowerCase().replace(/^www\./,'')}catch{return ''}};
export function samePublisher(url,home){const a=host(url),b=host(home);return !!a&&!!b&&(a===b||a.endsWith('.'+b))}
function validUrl(url,source){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&samePublisher(url,source.homepage_url)}catch{return false}}
function metadata(html){
 const m=new Map();for(const tag of html.matchAll(/<meta\b[^>]*>/gi)){
  const attrs={};for(const a of tag[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[a[1].toLowerCase()]=a[2]??a[3]??a[4]??'';
  const key=(attrs.property||attrs.name||attrs.itemprop||'').toLowerCase();if(key&&attrs.content&&!m.has(key))m.set(key,decodeXml(attrs.content));
 }
 const title=m.get('og:title')||m.get('twitter:title')||'';
 const snippet=m.get('og:description')||m.get('description')||m.get('twitter:description')||'';
 const published=m.get('article:published_time')||m.get('datepublished')||m.get('date')||html.match(/"datePublished"\s*:\s*"([^"]+)"/i)?.[1]||'';
 const author=m.get('author')||m.get('article:author')||'';
 return {title:title.trim().slice(0,240),snippet:snippet.trim().slice(0,600),publishedAt:Date.parse(published)/1000,author:author.slice(0,120)};
}
export async function publisherMetadata(source,url){
 if(!validUrl(url,source))return null;
 try{
  let current=url,res;for(let i=0;i<2;i++){res=await fetch(current,{redirect:'manual',signal:AbortSignal.timeout(8000),headers:{accept:'text/html,application/xhtml+xml','user-agent':'AalochakBot/2.0 (public news metadata; https://nepaliaiagent.pages.dev/ne/methodology/)'}});
   if(res.status>=300&&res.status<400){const location=res.headers.get('location');if(!location)return null;const next=new URL(location,current).href;if(!validUrl(next,source))return null;current=next;continue}break;}
  if(!res?.ok||!res.headers.get('content-type')?.includes('html')||!res.body)return null;
  const reader=res.body.getReader(),decoder=new TextDecoder();let html='',bytes=0;
  try{while(bytes<524288){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;html+=decoder.decode(value.subarray(0,Math.max(0,524288-(bytes-value.byteLength))),{stream:true});if(/<\/head>/i.test(html))break}}finally{await reader.cancel().catch(()=>{})}
  const item=metadata(html),now=Date.now()/1000;
  if(!item.title||!item.snippet||!Number.isFinite(item.publishedAt)||item.publishedAt<now-3*86400||item.publishedAt>now+3600)return null;
  return {...item,url:canonicalizeUrl(current)};
 }catch{return null}
}
export async function searchPublisher(env,source){
 if(!await reserveSourceDiscovery(env))return [];
 const domain=host(source.homepage_url),q='site:'+domain+' '+(source.language==='ne'?'नेपाल ताजा समाचार':'latest news '+(source.id.startsWith('global-tech-')?'AI technology':'world'));
 const discovered=await searchDiscovery(env,q,{sourceLanguage:source.language,maxResults:5,targetHost:domain,minDomains:1});
 for(const row of discovered.results.slice(0,2)){const item=await publisherMetadata(source,row.url);if(item)return [item]}
 return [];
}
export async function corroboratePublisher(env,article,primary){
 if(env.RESEARCH_ENRICHMENT_ENABLED!=='true')return null;
 const result=await searchDiscovery(env,article.title,{maxResults:6,sourceLanguage:primary.language,excludeHost:host(primary.homepage_url),minDomains:2});
 const registry=(await env.DB.prepare("SELECT id,name,homepage_url,language,trust_level FROM sources WHERE enabled=1 AND language=?1").bind(primary.language).all()).results;
 for(const lead of result.results.slice(0,5)){
  const source=registry.find(s=>s.id!==primary.id&&samePublisher(lead.url,s.homepage_url)&&!samePublisher(lead.url,primary.homepage_url));
  if(!source||titleSimilarity(article.title,lead.title)<.4)continue;
  const item=await publisherMetadata(source,lead.url);
  if(!item||titleSimilarity(article.title,item.title)<.46) return null;
  if(article.published_at&&Math.abs(article.published_at-item.publishedAt)>48*3600)return null;
  return {source,item};
 }
 return null;
}
