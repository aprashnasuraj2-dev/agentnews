import {text,editorialText,type AgentId,type AgentEvent,type Story,type AgentState,type Text} from '@/lib/types';
export const duration=42000;
export const agents:ReadonlyArray<{id:AgentId;name:Text;color:string;x:number;y:number;icon:string}>=[
{id:'sankalak',name:text('सङ्कलक','Sankalak'),color:'#80b9ed',x:178,y:145,icon:'▤'},
{id:'vishleshak',name:text('विश्लेषक','Vishleshak'),color:'#edc579',x:330,y:90,icon:'◇'},
{id:'tathya',name:text('तथ्य','Tathya'),color:'#78d5b2',x:345,y:280,icon:'✓'},
{id:'aalochak',name:text('आलोचक','Aalochak'),color:'#ff7890',x:510,y:185,icon:'?'},
{id:'byangyakar',name:text('व्यङ्ग्यकार','Byangyakar'),color:'#e9bd65',x:670,y:85,icon:'✦'},
{id:'chitrakar',name:text('चित्रकार','Chitrakar'),color:'#d0b8e4',x:675,y:315,icon:'✎'},
{id:'sampadak',name:text('सम्पादक','Sampadak'),color:'#76d4d1',x:820,y:195,icon:'▣'}];
export const desks=[{x:48,y:95},{x:48,y:195},{x:48,y:295}];
export const publisher={x:945,y:195};
const kinds:AgentEvent['kind'][]=['collect','cluster','verify','critique','satire','draw','publish'];
export function makeTimeline(story:Story):AgentEvent[]{return [
 text('काल्पनिक स्रोतका शीर्षक सङ्कलन गरियो।','Collected fictional source headlines.'),
 text('एउटै विषयका नमुना समाचार समूहबद्ध गरियो।','Clustered fictional coverage of the same issue.'),
 editorialText('आवश्यक प्रमाण छुट्याइयो: '+story.missing.ne,'Evidence needed: '+story.missing.en),
 editorialText(story.analysis.ne,story.analysis.en),
 text('नीति र कार्यमा केन्द्रित व्यङ्ग्यको मस्यौदा तयार।','Drafted satire focused on policy and actions.'),
 text('सम्पादकीय चित्रको प्रतीक चयन गरियो।','Selected symbols for an editorial illustration.'),
 text('नमुना विश्लेषण प्रकाशित; वास्तविक तथ्य परीक्षण भएको छैन।','Published the simulation; no real-world verification.')
 ].map((message,i)=>({id:i,at:3000+i*5500,agent:agents[i].id,message,kind:kinds[i],demo:true}))}
export function stateAt(id:AgentId,time:number,events:readonly AgentEvent[]):AgentState{const event=events.find(e=>e.agent===id);if(!event)return'idle';const elapsed=time-event.at;return elapsed< -2400?'waiting':elapsed<1000?'working':elapsed<2400?'celebrating':'idle'}
export function stageAt(time:number,events:readonly AgentEvent[]):number{return events.filter(e=>e.at<=time).length}
export type Point={x:number;y:number};
export type Packet={id:number;position:Point;color:string};
export function bezier(a:Point,b:Point,p:number):Point{const q=Math.min(1,Math.max(0,p)),u=1-q;const c={x:(a.x+b.x)/2,y:Math.min(a.y,b.y)-42};return{x:u*u*a.x+2*u*q*c.x+q*q*b.x,y:u*u*a.y+2*u*q*c.y+q*q*b.y}}
const edges:ReadonlyArray<readonly [Point,Point,number,number]>=desks.map((desk,i)=>[desk,agents[0],i*260,3200] as const).concat([]);
export function packetScene(time:number):Packet[]{const routes:ReadonlyArray<readonly [Point,Point,number,number]>=[...edges,[agents[0],agents[1],3500,4000],[agents[1],agents[2],9000,3800],[agents[2],agents[3],14500,3800],[agents[3],agents[4],20000,3800],[agents[3],agents[5],24500,4500],[agents[4],agents[6],29000,4000],[agents[5],agents[6],30500,4500],[agents[6],publisher,36500,3800]];return routes.flatMap(([a,b,start,span],i)=>{const p=(time-start)/span;return p>=0&&p<=1?[{id:i,position:bezier(a,b,p),color:i%2?'#80b9ed':'#edc579'}]:[]})}
export function particlesAt(time:number){const elapsed=time-36500;if(elapsed<0||elapsed>4000)return [];return Array.from({length:72},(_,i)=>{const angle=i*2.399963,velocity=18+(i*37%96),s=elapsed/1000;return{x:publisher.x+Math.cos(angle)*velocity*s,y:publisher.y+Math.sin(angle)*velocity*s+15*s*s,alpha:Math.max(0,1-s/4),color:i%2?'#edc579':'#78d5b2'}})}
