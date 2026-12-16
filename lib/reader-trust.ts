import type {Language,Source,Story} from './types';

export function safeReaderSource(source:Source):string|null {
  try{const url=new URL(source.url||'');return (url.protocol==='https:'||url.protocol==='http:')&&!url.username&&!url.password?url.href:null}catch{return null}
}

export const editorialEmail='aprashna.suraj@gmail.com';
export const editorialContactUrl='mailto:'+editorialEmail;
export function correctionReportUrl(story:Story,lang:Language):string {
  if(!/^story_[a-z0-9_-]+$/.test(story.id))return editorialContactUrl;
  const id=story.id.slice(6);
  const short=/^[a-f0-9]{20}$/i.test(id);
  const article=new URL(short?(lang==='ne'?'/n/':'/e/')+id:'/'+lang+'/story/read/?id='+encodeURIComponent(story.id),'https://nepaliaiagent.pages.dev');
  const headline=Array.from(story.headline.ne.replace(/[\r\n]+/g,' ')).slice(0,160).join('');
  const subject=(lang==='ne'?'समाचार सुधार: ':'Article correction: ')+headline;
  const notes=lang==='ne'?['कुन अंश सच्याउनुपर्छ?','सही विवरण र त्यसको सार्वजनिक स्रोत:','व्यक्तिगत वा गोप्य जानकारी नराख्नुहोस्।']:['Which passage needs correction?','What should it say, and which public source supports the change?','Do not include personal or confidential information.'];
  const body=[article.href,'',notes[0],'','',notes[1],'','',notes[2]].join('\r\n');
  return editorialContactUrl+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
}

export function articleEditionUrl(path:string,other:Language,id?:string|null):string {
  const next=path.replace(/^\/(?:ne|en)(?=\/|$)/,'/'+other);
  return /^\/(?:ne|en)\/story\/read\/?$/.test(path)&&id&&/^story_[a-z0-9_-]+$/i.test(id)?next+'?id='+encodeURIComponent(id):next;
}

const generic=new Set(['अस्पताल','सडक','भएको','गर्ने','नयाँ','लागू','गरेको','गरी','गरे','कुरा','काम','यस','आज','नेपाल','जिल्ला','क्षेत्र','वर्ष','काम','सरकार','तथा','गरेका','समाचार','news','said','after','with','from','report','update','more','official']);
function eventTerms(s:string){
  return new Set(s.normalize('NFC').toLocaleLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u)
    .map(w=>w.replace(/(?:हरूले|हरूको|हरूमा|हरूका|हरू|को|का|की|ले|मा|लाई)$/u,''))
    .filter(w=>w.length>=3&&!generic.has(w)));
}
function normalizedSource(source:Source){
  const href=safeReaderSource(source);if(!href)return '';
  const url=new URL(href);for(const key of [...url.searchParams.keys()])if(/^(?:utm_|fbclid$|gclid$)/i.test(key))url.searchParams.delete(key);url.searchParams.sort();return url.hostname.toLowerCase()+url.pathname.replace(/\/+$/,'')+url.search;
}
export function sameReportEvent(a:Story,b:Story):boolean {
  // A source URL is exact evidence. Headlines only qualify with multiple shared, non-generic
  // terms in the same desk and close to each other; this is a related grouping, not a claim of duplication.
  const urls=new Set(a.sources.map(normalizedSource).filter(Boolean));
  if(b.sources.some(s=>urls.has(normalizedSource(s))))return true;
  if(a.category!==b.category||Math.abs(Date.parse(a.date)-Date.parse(b.date))>72*3600e3)return false;
  const left=eventTerms(a.headline.ne),right=eventTerms(b.headline.ne);
  const overlap=[...left].filter(w=>right.has(w)).length;
  return overlap>=3&&overlap/Math.max(1,Math.min(left.size,right.size))>=0.58;
}
export function readerStoryGroups(current:Story,items:Story[]){
  const seen=new Set([current.id]);const timeline:Story[]=[],related:Story[]=[];
  for(const item of items){
    if(seen.has(item.id)||item.demo)continue;
    seen.add(item.id);
    if(sameReportEvent(current,item))timeline.push(item);
    else if(related.length<3&&!related.some(chosen=>sameReportEvent(chosen,item)))related.push(item);
  }
  return {timeline:timeline.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).slice(-8),related};
}
