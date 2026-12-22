import type {PublicWorkshop} from '../workshop.js';
import {isAbstractTeaser,type AbstractTeaser} from '../abstract-articles';
import {searchAlternatives,matchesSearch} from '../discovery';
import {classifyStoryDesk,geographicLane} from '../news-edition';
import {editorialFormat,readEditorialHandoff} from '../editorial-handoff';
import {rememberArenaTrace} from '../arena-cache';
import {publicSnapshotCache} from '../public-snapshot-cache';
import {editorialText,type Page,type SiteDesign,type Query,type Story,type FunItem,type AgentEvent,type AgentId,type ClaimStatus,type CorrectionField,type PublicCorrection} from '../types';

export const endpoints={stories:'/api/stories',story:'/api/stories/:id',ticker:'/api/ticker',agents:'/api/agents/events',agentProfiles:'/api/agents/profiles',fun:'/api/fun',cartoon:'/api/cartoon/today',archive:'/api/cartoon/archive',outlets:'/api/outlets'} as const;
type LiveSource={article_id?:string;outlet_name?:string;headline_ne?:string;url?:string;published_at?:number;content_hash?:string};
type LiveClaim={id?:string;text_ne?:string;status?:string;explanation_ne?:string;confidence?:number;evidence?:Array<{article_id?:string;url?:string}>};
type LiveStory={geographic_scope?:string;editorial_format?:'brief'|'article'|'analysis';editorial_handoff?:unknown;corroborated_claim_count?:number;status?:string;updated_at?:number;corrections?:{id?:number;created_at?:number;changes?:{field?:string;before?:string;after?:string;excerpt?:boolean}[]}[];is_demo?:number;editorial_credit?:string;sections?:{heading:string;body:string}[];id:string;slug?:string;headline_ne:string;summary_ne:string;analysis_ne:string;missing_ne:string;impact_ne:string;simple_ne?:string;entities_json?:string;category:string;confidence?:number;framing_score?:number;source_count?:number;published_at?:number;agent_version?:string;provider?:string;model?:string;sources?:LiveSource[];claims?:LiveClaim[]};
type LiveEvent={id:number;agent_id?:string;stage?:string;message_ne:string;created_at?:number;provider?:string;model?:string};
const knownAgents=new Set<string>(['sankalak','lekhak','vishleshak','tathya','aalochak','byangyakar','chitrakar','kavi','sampadak']);
function iso(sec?:number){return sec?new Date(sec*1000).toISOString():new Date().toISOString()}
function status(value?:string):ClaimStatus{return value==='supported'?'verified':value==='disputed'?'disputed':value==='opinion'?'opinion':'unverified'}
function parseEntities(raw?:string){try{const x=JSON.parse(raw||'[]');return Array.isArray(x)?x.filter(v=>typeof v==='string').slice(0,8):[]}catch{return []}}
const correctionFields=new Set<string>(['headline','report','analysis','missing','simple','claim']);
function mapCorrections(rows:LiveStory['corrections']):PublicCorrection[]{
 return Array.isArray(rows)?rows.slice(0,5).flatMap(row=>{
  const time=Number(row?.created_at),id=Number(row?.id);
  if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(time)||time<1||time>=8640000000000)return [];
  return [{id,date:iso(time),changes:Array.isArray(row.changes)?row.changes.slice(0,8).flatMap(change=>typeof change?.field==='string'&&correctionFields.has(change.field)&&typeof change.before==='string'&&typeof change.after==='string'?[{field:change.field as CorrectionField,before:change.before,after:change.after,excerpt:change.excerpt===true}]:[]):[]}];
 }):[];
}
export function mapLiveStory(s:LiveStory):Story{
 const sources=s.sources?.length?s.sources.map((x,i)=>({id:x.article_id||s.id+'-source-'+i,outletId:'live-'+i,outletName:x.outlet_name||'स्रोत',headline:editorialText(x.headline_ne||s.headline_ne),frame:editorialText('मूल स्रोतको प्रकाशित शीर्षक'),publishedAt:x.published_at?iso(x.published_at):'',url:x.url,demo:false})):[];
 const claims=(s.claims||[]).map((c,i)=>({id:c.id||s.id+'-claim-'+i,text:editorialText(c.text_ne||''),status:status(c.status),explanation:editorialText(c.explanation_ne||'प्रमाणको सीमा खुलाइएको छ।'),sourceIds:(c.evidence||[]).map(e=>e.article_id||'').filter(Boolean)}));
 const entities=parseEntities(s.entities_json).map(v=>editorialText(v));
 const length=(s.summary_ne?.length||0)+(s.analysis_ne?.length||0)+(s.impact_ne?.length||0)+(s.sections||[]).reduce((n,v)=>n+v.body.length,0);
 return {updatedAt:s.updated_at?iso(s.updated_at):undefined,corrected:s.status==='corrected',corrections:mapCorrections(s.corrections),editorialFormat:editorialFormat(s.editorial_format),editorialHandoff:readEditorialHandoff(s.editorial_handoff),sourceCount:Number.isSafeInteger(s.source_count)?s.source_count:undefined,corroboratedClaimCount:Number.isSafeInteger(s.corroborated_claim_count)?s.corroborated_claim_count:undefined,editorialCredit:s.editorial_credit,sections:s.sections,id:s.id,slug:s.slug,...classifyStoryDesk(s.category,s.headline_ne,s.geographic_scope,s.summary_ne),headline:editorialText(s.headline_ne),summary:editorialText(s.summary_ne),analysis:editorialText(s.analysis_ne),missing:editorialText(s.missing_ne),impact:editorialText(s.impact_ne),simple:editorialText(s.simple_ne||s.summary_ne),date:iso(s.published_at),readMinutes:Math.max(2,Math.min(30,Math.ceil(length/900))),framing:Number(s.framing_score)||0,confidence:Number(s.confidence)||0,sourcing:s.agent_version?.startsWith('launch-editorial')?0:Math.min(100,sources.length*28),controversy:Math.min(100,Math.round((Number(s.framing_score)||0)*.8+(claims.filter(c=>c.status==='disputed').length*12))),claims,sources,entities,demo:false,launch:s.agent_version?.startsWith('launch-editorial')||false,agentVersion:s.agent_version,provider:s.provider,model:s.model};
}
async function json<T>(url:string,signal?:AbortSignal):Promise<T>{signal?.throwIfAborted();const r=await fetch(url,{headers:{accept:'application/json'},signal});if(!r.ok)throw new Error(r.status===404?'Not found':'Backend request failed ('+r.status+')');return r.json() as Promise<T>}
export interface NewsApi {browse(query?:Query,signal?:AbortSignal):Promise<PublicBrowse>;stories(query?:Query,signal?:AbortSignal):Promise<Page<Story>>;story(id:string,signal?:AbortSignal):Promise<Story|null>;agentEvents(storyId:string,signal?:AbortSignal):Promise<AgentEvent[]>;agentsStream(storyId:string,listener:(event:AgentEvent)=>void,signal?:AbortSignal):()=>void;fun(signal?:AbortSignal):Promise<FunItem[]>}
function eventKind(stage=''):AgentEvent['kind']{if(/collect|context/.test(stage))return'collect';if(/write/.test(stage))return'write';if(/verify|fact/.test(stage))return'verify';if(/crit/.test(stage))return'critique';if(/satire/.test(stage))return'satire';if(/draw|art/.test(stage))return'draw';if(/poem/.test(stage))return'poem';if(/publish|receipt|hold/.test(stage))return'publish';return'cluster'}
const legacyAnalysisLabel='कारण, संयन्त्र, छुटेको सन्दर्भ र नेपालका लागि अर्थ संरचित गरियो।';
function mapEvents(rows:LiveEvent[]):AgentEvent[]{return rows.map((e,i)=>({id:e.id,at:2500+i*4500,agent:(knownAgents.has(e.agent_id||'')?e.agent_id:'sampadak') as AgentId,message:editorialText(e.message_ne===legacyAnalysisLabel?'दाबी, त्यसको आधार र छुटेको सन्दर्भ केलाइयो।':e.message_ne),kind:eventKind(e.stage),demo:false,stage:e.stage,provider:e.provider,model:e.model}))}
function rememberTrace(storyId:string,rows:LiveEvent[]|undefined,headline?:string,rawHandoff?:unknown,reviewKnown=false){
 if(typeof storyId!=='string'||!storyId)return;
 const handoff=readEditorialHandoff(rawHandoff);
 if((!Array.isArray(rows)||!rows.length)&&!handoff&&!reviewKnown)return;
 const known=(rows||[]).filter(e=>e&&typeof e.message_ne==='string'&&knownAgents.has(e.agent_id||''));
 const dates=known.map(e=>Number(e.created_at)*1000).filter(t=>Number.isFinite(t)&&t>0);
 rememberArenaTrace({storyId,headline,recordedAt:dates.length?Math.max(...dates):undefined,events:mapEvents(known),handoff,reviewKnown});
}
type PublicIndex={workshop?:PublicWorkshop|null;ok?:boolean;site_design?:SiteDesign|null;site_design_expires?:number|null;items:LiveStory[];abstract_articles?:AbstractTeaser[];generated_at?:number;version?:string;latest_trace?:{story_id:string;events:LiveEvent[]}|null};
const readPublicIndex=publicSnapshotCache<PublicIndex>({
 key:'aalochak:public-edition:v1',
 load:()=>json<PublicIndex>('/api/public/index',AbortSignal.timeout(5000)),
 valid:(value):value is PublicIndex=>!!value&&typeof value==='object'&&(value as PublicIndex).ok!==false&&Array.isArray((value as PublicIndex).items)&&(value as PublicIndex).items.every(s=>s&&typeof s.id==='string'&&typeof s.headline_ne==='string'),
 onRead:value=>{const trace=value.latest_trace;if(trace)rememberTrace(trace.story_id,trace.events,value.items.find(s=>s.id===trace.story_id)?.headline_ne,value.items.find(s=>s.id===trace.story_id)?.editorial_handoff)}
});
async function publicIndex(signal?:AbortSignal):Promise<PublicIndex>{
 try{return await readPublicIndex(signal)}
 catch(error){if(signal?.aborted)throw error;return {items:[],latest_trace:null}}
}
export async function getAbstractShelf(signal?:AbortSignal):Promise<AbstractTeaser[]>{
 const index=await publicIndex(signal);
 return Array.isArray(index.abstract_articles)?index.abstract_articles.filter(isAbstractTeaser).slice(0,2):[];
}
function pageStories(items:Story[],q:Query={}):Page<Story>{const term=searchAlternatives(q.search||''),pageSize=Math.max(1,Math.min(120,Number(q.pageSize)||9));const rows=items.filter(s=>(!q.category||s.category===q.category)&&(!q.edition||geographicLane(s)===q.edition)&&(!q.outlet||s.sources.some(x=>x.outletId===q.outlet||x.outletName===q.outlet))&&(q.maxFraming===undefined||s.launch||s.framing<=q.maxFraming)&&(!q.days||Date.parse(s.date)>=Date.now()-q.days*86400000)&&(matchesSearch([s.headline,s.summary,s.analysis,...s.entities,...s.sources.map(source=>source.headline),...(s.sections||[]).map(v=>editorialText(v.heading+' '+v.body))].flatMap(x=>[x.ne,x.en]),term)));rows.sort((a,b)=>Number(!!a.launch)-Number(!!b.launch)||(q.sort==='coverage'?b.sources.length-a.sources.length:q.sort==='controversy'?b.controversy-a.controversy:Date.parse(b.date)-Date.parse(a.date)));const total=rows.length,pages=Math.max(1,Math.ceil(total/pageSize)),page=Math.max(1,Math.min(pages,Number(q.page)||1));return {items:rows.slice((page-1)*pageSize,page*pageSize),total,page,pageSize,pages}}
export type PublicBrowse={page:Page<Story>;outlets:string[];deskCount:number;deskLatest:string|null};
function publishedRows(index:PublicIndex):Story[]{
 const rows=new Map<string,LiveStory>();
 for(const s of index.items){
  if(s.is_demo||s.id.startsWith('launch-')||s.id.startsWith('story-')||s.agent_version?.startsWith('launch-editorial')||(s.status!==undefined&&s.status!=='published'&&s.status!=='corrected'))continue;
  const old=rows.get(s.id);
  if(!old||Number(s.updated_at||s.published_at||0)>=Number(old.updated_at||old.published_at||0))rows.set(s.id,s);
 }
 return [...rows.values()].map(mapLiveStory);
}
export const api:NewsApi={
 async browse(q={},signal){
  // The regular index cache still handles a previously read edition on a network failure,
  // but a failed first read must not appear to be a successfully empty desk.
  const rows=publishedRows(await readPublicIndex(signal));
  const desk=q.category?rows.filter(s=>s.category===q.category):rows;
  const outlets=[...new Set(desk.flatMap(s=>s.sources.flatMap(x=>x.outletName?[x.outletName]:[])))].sort();
  const deskLatest=desk.reduce<string|null>((latest,s)=>!latest||s.date>latest?s.date:latest,null);
  return {page:pageStories(rows,q),outlets,deskCount:desk.length,deskLatest};
 },
 async stories(q={},signal){const index=await publicIndex(signal);return {...pageStories(publishedRows(index),q),workshop:index.workshop??null,siteDesign:(index.site_design_expires??0)>Date.now()?index.site_design:null}},
 async story(id,signal){if(id.startsWith('launch-')||id.startsWith('story-'))return null;try{const data=await json<{story:LiveStory;events?:LiveEvent[]}>('/api/public/story/'+encodeURIComponent(id),signal);if(data.story.is_demo||data.story.agent_version?.startsWith('launch-editorial'))return null;if(data.story.id!==id&&data.story.slug!==id)throw new Error('Article identity mismatch');rememberTrace(data.story.id,data.events,data.story.headline_ne,data.story.editorial_handoff,true);return mapLiveStory(data.story)}catch(e){if(e instanceof Error&&e.message==='Not found')return null;throw e}},
 async agentEvents(storyId,signal){if(storyId.startsWith('launch-')||storyId.startsWith('story-'))return [];try{const data=await json<{events:LiveEvent[]}>('/api/public/story/'+encodeURIComponent(storyId),signal);return mapEvents(data.events||[])}catch{return []}},
 agentsStream(storyId,listener,signal){const seen=new Set<number>();let stopped=false,timer:ReturnType<typeof setTimeout>|undefined;const run=async()=>{if(stopped||signal?.aborted)return;try{for(const e of await api.agentEvents(storyId,signal))if(!seen.has(e.id)){seen.add(e.id);listener(e)}}catch{}/* replay recorded events once; no polling */};void run();const stop=()=>{stopped=true;if(timer)clearTimeout(timer)};signal?.addEventListener('abort',stop,{once:true});return stop},
 async fun(signal){try{const data=await json<{items:Array<{id:string;story_id:string;title_ne:string;body_ne:string;kind:string;is_demo?:number}>}>('/api/public/fun',signal);return data.items.filter(x=>x.kind==='satire'&&!x.is_demo&&/^story_[a-z0-9_-]+$/.test(x.story_id||'')).map(x=>({id:x.id,title:editorialText(x.title_ne),storyId:x.story_id,format:'roast' as const,takes:{mild:editorialText(x.body_ne),medium:editorialText(x.body_ne),spicy:editorialText(x.body_ne)},demo:false}))}catch{return []}},
};

