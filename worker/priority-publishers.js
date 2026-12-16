import {canonicalizeUrl,parseFeed} from './rss.js';
import {publisherMetadata,samePublisher} from './source-diversity.js';

const sources={
 'ujyalo-ne':{root:'https://www.ujyaaloonline.com',list:'https://www.ujyaaloonline.com/latest-news',pattern:/^\/detail\/\d+\/?$/u,format:'html'},
 'ukeraa-ne':{root:'https://ukeraa.com',list:'https://ukeraa.com/feed/',pattern:/^\/news\/detail\/\d+\/?$/u,format:'rss'}
};
const site=(source)=>Object.hasOwn(sources,source?.id)&&samePublisher(source.homepage_url,sources[source.id].root)?sources[source.id]:null;
export const isPriorityPublisher=source=>Boolean(site(source));
function localLink(candidate,root){
 try{const u=new URL(candidate,root);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&samePublisher(u.href,root)?u:null}catch{return null}
}
export function priorityPublisherLinks(source,body){
 const config=site(source);if(!config)return [];
 const candidates=config.format==='rss'?parseFeed(body).map(x=>x.url):[...body.matchAll(/<a\b[^>]*\bhref\s*=\s*(['"])([^"']+)\1/giu)].map(m=>m[2]);
 return [...new Set(candidates.flatMap(raw=>{const u=localLink(raw,config.root);return u&&config.pattern.test(u.pathname)?[canonicalizeUrl(u.origin+u.pathname.replace(/\/+$/u,''))]:[]}))].slice(0,6);
}
async function boundedPublisherList(config){
 let at=config.list;
 for(let i=0;i<2;i++){
  const res=await fetch(at,{redirect:'manual',signal:AbortSignal.timeout(8000),headers:{accept:config.format==='rss'?'application/rss+xml,application/xml,text/xml':'text/html','user-agent':'NepaliAiAgent/2.5 (+https://nepaliaiagent.pages.dev/ne/methodology/)'}});
  if(res.status>=300&&res.status<400){
   if(!res.headers.get('location'))throw new Error('publisher redirect missing destination');
   const next=localLink(new URL(res.headers.get('location'),at).href,config.root);
   if(!next)throw new Error('publisher redirect outside allowed host');
   at=next.href;continue;
  }
  if(!res.ok||!res.body)throw new Error('publisher list returned '+res.status);
  const input=res.body.getReader(),decoder=new TextDecoder();let html='',count=0;
  try{while(count<392_000){const {done,value}=await input.read();if(done)break;const consumed=value.subarray(0,392_000-count);count+=consumed.byteLength;html+=decoder.decode(consumed,{stream:true})};html+=decoder.decode()}finally{await input.cancel().catch(()=>{})}
  return html;
 }
 throw new Error('publisher redirect limit');
}
export async function readPriorityPublisher(source,{fetchList=boundedPublisherList,readArticle=publisherMetadata,known=async()=>false,now=Math.floor(Date.now()/1000)}={}){
 const cfg=site(source);if(!cfg)return [];
 const links=priorityPublisherLinks(source,await fetchList(cfg)),results=[];
 let attempted=0;
 for(const href of links){
  if(await known(href)) continue;
  // Only dated, same-publisher articles can lead. Undated feed items are not re-dated.
  const item=await readArticle(source,href);attempted++;
  const canonical=item&&localLink(item.url,cfg.root);
  if(canonical&&cfg.pattern.test(canonical.pathname)&&Number.isFinite(item.publishedAt)&&item.publishedAt>=now-21600&&item.publishedAt<=now+300)results.push({...item,url:canonicalizeUrl(canonical.origin+canonical.pathname.replace(/\/+$/u,''))});
  if(attempted>=2)break;
 }
 return results;
}
