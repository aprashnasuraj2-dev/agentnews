// Public publisher metadata only. Search snippets are leads, not source evidence.
import {hasPublisherByline,sourceBylineTimestamp} from './publisher-dates.js';
import {searchDiscovery,reserveSourceDiscovery} from './research-tools.js';
import {decodeXml,canonicalizeUrl,titleSimilarity,cleanFeedExcerpt} from './rss.js';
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
const publicNewsType=o=>[o?.['@type']].flat().some(x=>/^(?:Article|NewsArticle|ReportageNewsArticle|AnalysisNewsArticle)$/i.test(String(x)));
const readableWords=s=>String(s||'').normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[];
function matchesPublisherTitle(a,b){
 const normalized=s=>readableWords(s).join(' ');
 return Boolean(a&&b&&(normalized(a)===normalized(b)||titleSimilarity(a,b)>=.60));
}
function excerptMatches(lead,excerpt){
 const a=new Set(readableWords(lead)),b=new Set(readableWords(excerpt).slice(0,75));
 if(a.size<9||b.size<9)return false;
 const shared=[...a].filter(w=>b.has(w)).length;
 return shared>=8&&shared/Math.min(a.size,b.size)>=.72;
}
// Use more evidenced text from the already-fetched publisher response, not search snippets.
export function publisherArticleEvidence(html,title,description,{wordpressMain=false}={}){
 const fallback=cleanFeedExcerpt(description||'').slice(0,600);
 for(const script of String(html).matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/giu)){
  if(script[1].length>180_000)continue;
  try{
   const raw=JSON.parse(script[1]);
   const entries=[raw].flat().flatMap(o=>[o,...(Array.isArray(o?.['@graph'])?o['@graph']:[])]);
   for(const o of entries)if(publicNewsType(o)&&typeof o.articleBody==='string'&&titleSimilarity(title,String(o.headline||''))>=.60){
    const body=cleanFeedExcerpt(decodeXml(o.articleBody)).slice(0,2600);
    if(body.length>Math.max(240,fallback.length))return body;
   }
  }catch{}
 }
 const page=String(html),articles=[...page.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/giu)];
 if(!fallback)return fallback;
 let content=null;
 if(articles.length===1){
  const [,attrs,body]=articles[0],h1=body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/iu);
  if((h1&&matchesPublisherTitle(title,decodeXml(h1[1])))||(!h1&&/\btype-post\b/i.test(attrs)))content=body;
 }
 // Some WordPress publishers use <main> for the story and <article> for unrelated cards.
 if(content===null&&wordpressMain){
  const mains=[...page.matchAll(/<main\b[^>]*>([\s\S]*?)<\/main>/giu)];
  const main=mains.length===1?mains[0][1]:'',h1=main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/iu);
  if(h1&&matchesPublisherTitle(title,decodeXml(h1[1])))content=main.replace(/<article\b[^>]*>[\s\S]*?<\/article>/giu,' ');
 }
 if(content===null)return fallback;
 const withoutFurniture=content.replace(/<(aside|nav|footer|script|style|form|figure|template)\b[^>]*>[\s\S]*?<\/\1>/giu,' ');
 const ps=[...withoutFurniture.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/giu)]
  .filter(m=>!wordpressMain||/\bwp-block-paragraph\b/iu.test(m[1]))
  .map(m=>cleanFeedExcerpt(decodeXml(m[2]))).filter(p=>p.length>=45&&!/^(?:read more|related stories|subscribe|get the newsletter|add .+ on google)/iu.test(p));
 const start=ps.slice(0,5).findIndex(p=>excerptMatches(fallback,p));
 // Anchor to the publisher's head description; a sidebar or unrelated liveblog is not evidence.
 if(start<0||ps.length-start<2)return fallback;
 const body=ps.slice(start,start+6).join('\n\n').slice(0,2600);
 return body.length>Math.max(240,fallback.length+50)?body:fallback;
}
// Only one extra publisher GET for a thin, already-admitted lead; no discovery or inferred URLs.
export async function enrichThinPublisherLead(source,article,fetcher=fetch){
 const snippet=cleanFeedExcerpt(article.snippet||'');
 const url=article.canonical_url||article.url;
 if(source.enabled!==1||snippet.length>=650||!validUrl(url,source)||host(url)!==host(source.homepage_url))return null;
 const target=new URL(url);
 if(target.pathname==='/'||!article.title)return null;
 const limit=512*1024;
 try{
  const response=await fetcher(target.href,{redirect:'error',signal:AbortSignal.timeout(4500),headers:{accept:'text/html, application/xhtml+xml','user-agent':'NepaliAiAgent/2.5 (+https://nepaliaiagent.pages.dev/ne/methodology/)'}});
  if(!response.ok||response.redirected||(response.url&&canonicalizeUrl(response.url)!==canonicalizeUrl(target.href))||!response.body||!/^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length'))>limit)return null;
  const reader=response.body.getReader(),decoder=new TextDecoder();let html='',count=0;
  try{
   while(count<limit){
    const {done,value}=await reader.read();if(done)break;
    const chunk=value.subarray(0,limit-count);count+=chunk.byteLength;html+=decoder.decode(chunk,{stream:true});
   }
   html+=decoder.decode();
  }finally{await reader.cancel().catch(()=>{});}
  const meta=metadata(html);
  const visibleTitle=decodeXml(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/iu)?.[1]||'');
  if(meta.title&&!matchesPublisherTitle(article.title,meta.title)&&!matchesPublisherTitle(article.title,visibleTitle))return null;
  if(article.published_at&&Number.isFinite(meta.publishedAt)&&Math.abs(article.published_at-meta.publishedAt)>24*3600)return null;
  const body=publisherArticleEvidence(html,article.title,snippet||meta.snippet,{wordpressMain:host(url)==='9to5mac.com'});
  return body.length>=500&&body.length>=snippet.length+200&&new Set(readableWords(body)).size>=45?body:null;
 }catch{return null;}
}
export async function publisherMetadata(source,url){
 if(!validUrl(url,source))return null;
 try{
  let current=url,res;for(let i=0;i<2;i++){res=await fetch(current,{redirect:'manual',signal:AbortSignal.timeout(8000),headers:{accept:'text/html,application/xhtml+xml','user-agent':'AalochakBot/2.0 (public news metadata; https://nepaliaiagent.pages.dev/ne/methodology/)'}});
   if(res.status>=300&&res.status<400){const location=res.headers.get('location');if(!location)return null;const next=new URL(location,current).href;if(!validUrl(next,source))return null;current=next;continue}break;}
  if(!res?.ok||!res.headers.get('content-type')?.includes('html')||!res.body)return null;
  const reader=res.body.getReader(),decoder=new TextDecoder();let html='',bytes=0;
  try{while(bytes<524288){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;html+=decoder.decode(value.subarray(0,Math.max(0,524288-(bytes-value.byteLength))),{stream:true});if(!hasPublisherByline(source)&&/<\/article>/i.test(html))break}}finally{await reader.cancel().catch(()=>{})}
  const item=metadata(html),now=Date.now()/1000;
  if(!Number.isFinite(item.publishedAt))item.publishedAt=sourceBylineTimestamp(source,html);
  if(!item.title||!item.snippet||!Number.isFinite(item.publishedAt)||item.publishedAt<now-3*86400||item.publishedAt>now+3600)return null;
  return {...item,snippet:publisherArticleEvidence(html,item.title,item.snippet),url:canonicalizeUrl(current)};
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
