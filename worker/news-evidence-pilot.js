// A publisher excerpt can support an attributed brief. A primary document is
// the issuing authority's position, not independent proof of every claim in it.
import {selectIndependentCoverage} from './evidence-selection.js';
import {bilingualEventKey,canonicalizeUrl,cleanFeedExcerpt,decodeXml,titleSimilarity} from './rss.js';

const HOSTS=['ec.europa.eu','congress.gov','www.congress.gov','govinfo.gov','www.govinfo.gov','gov.uk','www.gov.uk','whitehouse.gov','www.whitehouse.gov','justice.gov','www.justice.gov','sec.gov','www.sec.gov','supremecourt.gov','www.supremecourt.gov','who.int','www.who.int','un.org','news.un.org','www.un.org'];
const MAX_BYTES=512*1024;
const FETCH_MS=5500;
const words=s=>String(s||'').normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[];
const clean=s=>cleanFeedExcerpt(decodeXml(String(s||'').replace(/&euro;/gi,'€').replace(/&pound;/gi,'£'))).trim();

function publicUrl(raw) {
 try{
  const u=new URL(raw),host=u.hostname;
  if(u.protocol!=='https:'||u.port||u.username||u.password||!/[a-z]$/i.test(host)||!host.includes('.')||!/^[a-z0-9.-]+$/i.test(host)||/\.(?:local|internal|localhost|invalid|test|onion|example|home|lan|arpa)$/i.test(host))return null;
  return new URL(canonicalizeUrl(u.href));
 }catch{return null;}
}
function row(value,{outlet,language}={}){
 const url=publicUrl(value?.url),title=clean(value?.title).slice(0,300),snippet=clean(value?.snippet).slice(0,2800);
 if(!url||!value?.id||!title||!snippet)return null;
 return {...value,id:String(value.id),url:url.href,outlet:clean(outlet||value.outlet).slice(0,120),
  title,snippet,source_language:language||value.source_language||'en'};
}
const substantial=s=>s.length>=550&&new Set(words(s)).size>=45;
const unverified=x=>x?.verified===false||/^(?:search(?:[-_ ]snippet)?|discovery(?:[-_ ]snippet)?)$/i.test(x?.evidence_origin||x?.provenance||'');
function sameEvent(a,b){
 const event=bilingualEventKey(a.title);
 if(a.published_at&&b.published_at&&Math.abs(a.published_at-b.published_at)>48*3600)return false;
 return (!!event&&event===bilingualEventKey(b.title))||titleSimilarity(a.title,b.title)>=.40;
}
function approvedRequest(item,primaryId,approvedHosts){
 if(!item||item.articleId!==primaryId||!item.outlet||!Array.isArray(item.relevanceTerms))return null;
 const terms=[...new Set(item.relevanceTerms.map(x=>String(x).normalize('NFKC').toLowerCase().trim()).filter(x=>x.length>=4&&x.length<=70))];
 if(terms.length<2||terms.length>8)return null;
 const citation=publicUrl(item.url);
 // The exact article-bound URL and any additional host names are set by trusted integration code, never by jobs or models.
 if(!citation||!approvedHosts.includes(citation.hostname))return null;
 if(citation.hostname==='ec.europa.eu'){
  const match=citation.pathname.match(/^\/commission\/presscorner\/detail\/(en|fr|de)\/([a-z]+)_(\d{2})_(\d{1,8})\/?$/i);
  if(!match||citation.search)return null;
  const ref=match[2].toUpperCase()+'/'+match[3]+'/'+match[4];
  const request=new URL('/commission/presscorner/api/documents',citation.origin);
  request.search=new URLSearchParams({reference:ref,language:match[1].toLowerCase()}).toString();
  return {citation,request,ref,terms};
 }
 return {citation,request:citation,ref:null,terms};
}
async function boundedText(response,signal){
 if(!response.body||Number(response.headers.get('content-length')||0)>MAX_BYTES)return null;
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8');
 let size=0,out='';
 try{
  while(!signal.aborted){
   const {done,value}=await reader.read();
   if(done)return out+decoder.decode();
   size+=value.byteLength;
   if(size>MAX_BYTES)return null;
   out+=decoder.decode(value,{stream:true});
  }
  return null;
 }finally{await reader.cancel().catch(()=>{});}
}
function publicationText(html){
 const withoutFurniture=String(html||'').replace(/<(aside|nav|header|footer|script|style|form|noscript|template)\b[^>]*>[\s\S]*?<\/\1>/giu,' ');
 return [...withoutFurniture.matchAll(/<(p|li|h[2-4])\b[^>]*>([\s\S]*?)<\/\1>/giu)]
  .map(m=>clean(m[2])).filter(x=>x.length>=25&&!/^(?:cookie settings|privacy policy|subscribe|sign in|skip to)/iu.test(x))
  .join('\n\n').slice(0,7800);
}
function realHtmlDocument(html){
 // Never count a metadata description or site navigation as a complete document.
 const blocks=[...html.matchAll(/<(article|main)\b[^>]*>([\s\S]*?)<\/\1>/giu)];
 const title=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/iu)?.[1]).slice(0,300);
 return blocks.length===1&&title?{title,body:publicationText(blocks[0][2])}:null;
}
async function readDocument(spec,fetcher,signal){
 const response=await fetcher(spec.request.href,{method:'GET',redirect:'error',signal,headers:{
  Accept:spec.ref?'application/json':'text/html, text/plain;q=0.8'
 }});
 if(!response.ok||response.redirected||(response.url&&new URL(response.url).origin!==spec.request.origin))return null;
 const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
 if(spec.ref&&type!=='application/json'||!spec.ref&&!['text/html','application/xhtml+xml','text/plain'].includes(type))return null;
 const raw=await boundedText(response,signal);
 if(!raw||signal.aborted)return null;
 if(spec.ref){
  const result=JSON.parse(raw),doc=result?.docuLanguageResource;
  if(result.refCd!==spec.ref||result.isEmbargo===true||!doc?.title||typeof doc.htmlContent!=='string')return null;
  return {title:clean(doc.title).slice(0,300),body:publicationText(doc.htmlContent)};
 }
 return type==='text/plain'?{title:clean(raw.split(/\r?\n/)[0]).slice(0,300),body:clean(raw).slice(0,7800)}:realHtmlDocument(raw);
}
async function documentRow(item,spec,fetcher){
 const controller=new AbortController();
 let timer;
 try {
  const timedOut=new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(null);},FETCH_MS);});
  const doc=await Promise.race([readDocument(spec,fetcher,controller.signal),timedOut]);
  if(!doc?.title||!substantial(doc.body))return null;
  const snippet=doc.body.slice(0,2700);
  const normalized=snippet.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ');
  if(!spec.terms.every(term=>normalized.includes(term)))return null;
  const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
  const [urlHash,content_hash]=await Promise.all([hash(spec.citation.href),hash(doc.body)]);
  return {id:'pilot_doc_'+urlHash.slice(0,24),source_id:'pilot_official_'+spec.citation.hostname.replace(/[^a-z0-9]/g,'_'),
   outlet:clean(item.outlet).slice(0,120),title:doc.title,snippet,source_language:item.source_language||'en',
   url:spec.citation.href,content_hash,evidence_origin:'official_document'};
 }catch{return null;}finally{clearTimeout(timer);}
}
// Call only from the fixed pilot. Related articles come from the registered-source
// pipeline, not search/social previews. Do not pass an approvedDocument from a job or model.
export async function collectNewsPilotEvidence(_env,{article,source,related=[],approvedDocument}={},deps={}){
 const primary=row(article,{outlet:source?.name,language:source?.language});
 if(!primary||unverified(primary))return {evidence:[],eligible:false,reason:'primary_unavailable'};
 const secondaries=related.filter(v=>v?.id!==primary.id&&!unverified(v)&&v?.source_id&&v.outlet)
  .map(v=>row(v)).filter(v=>v&&substantial(v.snippet)&&sameEvent(primary,v));
 const evidence=selectIndependentCoverage(primary,secondaries,4);
 if(evidence.length>1)return {evidence,eligible:true,reason:'independent_reporting'};
 const spec=approvedRequest(approvedDocument,primary.id,[...HOSTS,...(deps.approvedHosts||[])]);
 if(!spec)return {evidence,eligible:false,reason:'thin_evidence'};
 if(spec.citation.origin===new URL(primary.url).origin)return {evidence,eligible:false,reason:'primary_document_not_independent'};
 const official=await documentRow(approvedDocument,spec,deps.fetch||globalThis.fetch);
 if(!official)return {evidence,eligible:false,reason:'primary_document_unusable'};
 const qualified=selectIndependentCoverage(primary,[official],2);
 return qualified.length===2?{evidence:qualified,eligible:true,reason:'official_document'}:{evidence,eligible:false,reason:'primary_document_not_independent'};
}
