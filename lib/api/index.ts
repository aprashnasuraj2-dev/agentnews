import {stories} from '../data/stories';
import {outlets} from '../data/outlets';
import {funItems} from '../data/fun';
import {cartoons} from '../data/cartoons';
import {sessions} from '../data/market';
import {makeTimeline} from '../../engine/arena/timeline';
import {text,type Page,type Query,type Story,type Outlet,type FunItem,type Cartoon,type AgentEvent,type Text} from '../types';
export const endpoints={stories:'/api/stories',story:'/api/stories/:id',ticker:'/api/ticker',agents:'/api/agents/stream',fun:'/api/fun',cartoon:'/api/cartoon/today',archive:'/api/cartoon/archive',outlets:'/api/outlets'} as const;
export type Ticker={market:{close:number;change:number};gold:number;silver:number;usd:number;fuel:number;weather:Text;headlines:Text[];demo:true};
export interface NewsApi {stories(query?:Query,signal?:AbortSignal):Promise<Page<Story>>;story(id:string,signal?:AbortSignal):Promise<Story|null>;outlets(signal?:AbortSignal):Promise<Outlet[]>;ticker(signal?:AbortSignal):Promise<Ticker>;agentsStream(storyId:string,listener:(event:AgentEvent)=>void,signal?:AbortSignal):()=>void;fun(signal?:AbortSignal):Promise<FunItem[]>;cartoonToday(signal?:AbortSignal):Promise<Cartoon>;cartoonArchive(signal?:AbortSignal):Promise<Cartoon[]>}
export function queryStories(q:Query={}):Page<Story>{
 const pageSize=Number.isFinite(q.pageSize)?Math.max(1,Math.min(100,Math.floor(q.pageSize!))):9;
 const term=q.search?.normalize('NFC').trim().toLocaleLowerCase();
 const list=stories.filter(s=>(!q.category||s.category===q.category)&&(!q.outlet||s.sources.some(x=>x.outletId===q.outlet))&&(q.maxFraming===undefined||s.framing<=q.maxFraming)&&(!q.days||Date.parse(s.date)>=Date.parse(stories[0].date)-q.days*86400000)&&(!term||[s.headline,s.summary,s.analysis,...s.entities].some(x=>Object.values(x).some(v=>v.normalize('NFC').toLocaleLowerCase().includes(term)))));
 list.sort((a,b)=>q.sort==='coverage'?b.sources.length-a.sources.length:q.sort==='controversy'?b.controversy-a.controversy:Date.parse(b.date)-Date.parse(a.date));
 const pages=Math.max(1,Math.ceil(list.length/pageSize)),page=Math.min(pages,Number.isFinite(q.page)?Math.max(1,Math.floor(q.page!)):1);
 return {items:list.slice((page-1)*pageSize,page*pageSize),total:list.length,page,pageSize,pages};
}
function delay(signal?:AbortSignal):Promise<void>{return new Promise((resolve,reject)=>{if(signal?.aborted){reject(new DOMException('Aborted','AbortError'));return}const abort=()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'))};const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve()},120);signal?.addEventListener('abort',abort,{once:true})})}
export const api:NewsApi={
 async stories(q,signal){await delay(signal);return queryStories(q)},
 async story(id,signal){await delay(signal);return stories.find(s=>s.id===id)??null},
 async outlets(signal){await delay(signal);return outlets.slice()},
 async ticker(signal){await delay(signal);const last=sessions.at(-1)!,previous=sessions.at(-2)!;return {market:{close:last.close,change:(last.close/previous.close-1)*100},gold:200000,silver:2500,usd:140,fuel:160,weather:text('काठमाडौं १८°C','Kathmandu 18°C'),headlines:stories.slice(0,4).map(s=>s.headline),demo:true}},
 agentsStream(storyId,listener,signal){const story=stories.find(s=>s.id===storyId);if(!story||signal?.aborted)return()=>{};const timers=makeTimeline(story).map(e=>setTimeout(()=>{if(!signal?.aborted)listener(e)},e.at));const stop=()=>{timers.forEach(clearTimeout);signal?.removeEventListener('abort',stop)};signal?.addEventListener('abort',stop,{once:true});return stop},
 async fun(signal){await delay(signal);return funItems.slice()},
 async cartoonToday(signal){await delay(signal);return cartoons[0]},
 async cartoonArchive(signal){await delay(signal);return cartoons.slice(1)}
};
