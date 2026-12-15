import {text,editorialText,type AgentId,type AgentEvent,type Story,type AgentState,type Text} from '@/lib/types';
export const duration=50000;
export const agents:ReadonlyArray<{id:AgentId;name:Text;color:string;x:number;y:number;icon:string}>=[
{id:'sankalak',name:text('सङ्कलक','Collector'),color:'#80b9ed',x:150,y:135,icon:'▤'},
{id:'lekhak',name:text('लेखक','Writer'),color:'#f1a66b',x:300,y:80,icon:'✍'},
{id:'vishleshak',name:text('विश्लेषक','Analyst'),color:'#edc579',x:310,y:265,icon:'◇'},
{id:'tathya',name:text('तथ्य','Fact desk'),color:'#78d5b2',x:475,y:85,icon:'✓'},
{id:'aalochak',name:text('आलोचक','Critic'),color:'#ff7890',x:490,y:275,icon:'?'},
{id:'byangyakar',name:text('व्यङ्ग्यकार','Satirist'),color:'#e9bd65',x:650,y:70,icon:'✦'},
{id:'chitrakar',name:text('चित्रकार','Illustrator'),color:'#d0b8e4',x:655,y:290,icon:'✎'},
{id:'kavi',name:text('कवि','Poet'),color:'#b5a2ff',x:790,y:75,icon:'❖'},
{id:'sampadak',name:text('सम्पादक','Editor'),color:'#76d4d1',x:815,y:235,icon:'▣'}];
export const desks=[{x:40,y:95},{x:40,y:195},{x:40,y:295}];export const publisher={x:955,y:195};
const kinds:AgentEvent['kind'][]=['collect','write','cluster','verify','critique','satire','draw','poem','publish'];
export function makeTimeline(story:Story):AgentEvent[]{return [
 text('स्रोत metadata र उत्पत्ति अभिलेख गरियो।','Collected source metadata and provenance.'),
 editorialText('नेपाली लेखन संरचना तयार गरियो।'),
 editorialText('मुख्य संयन्त्र र छुटेको सन्दर्भ छुट्याइयो: '+story.missing.ne),
 editorialText('दाबी र प्रमाणको सीमा जाँच गरियो।'),
 editorialText(story.analysis.ne),
 editorialText('नीति र संस्थागत विरोधाभासमा केन्द्रित व्यङ्ग्यको छुट्टै अवधारणा।'),
 editorialText('समाचार फोटो होइन, सांकेतिक सम्पादकीय चित्रको अवधारणा।'),
 editorialText('कवि डेस्क समाचारको गद्य सारबाट अलग रहन्छ।'),
 editorialText(story.demo?'नमुना सम्पादकीय प्रक्रिया पूरा भयो।':'प्रकाशन gate र execution receipt पूरा भयो।')
 ].map((message,i)=>({id:i,at:2500+i*5000,agent:agents[i].id,message,kind:kinds[i],demo:story.demo}))}
export function stateAt(id:AgentId,time:number,events:readonly AgentEvent[]):AgentState{const event=events.find(e=>e.agent===id);if(!event)return'idle';const elapsed=time-event.at;return elapsed< -2400?'waiting':elapsed<1000?'working':elapsed<2400?'celebrating':'idle'}
export function stageAt(time:number,events:readonly AgentEvent[]):number{return events.filter(e=>e.at<=time).length}
export type Point={x:number;y:number};export type Packet={id:number;position:Point;color:string};
export function bezier(a:Point,b:Point,p:number):Point{const q=Math.min(1,Math.max(0,p)),u=1-q,c={x:(a.x+b.x)/2,y:Math.min(a.y,b.y)-42};return{x:u*u*a.x+2*u*q*c.x+q*q*b.x,y:u*u*a.y+2*u*q*c.y+q*q*b.y}}
const edges:ReadonlyArray<readonly [Point,Point,number,number]>=desks.map((desk,i)=>[desk,agents[0],i*220,2800] as const).concat([]);
export function packetScene(time:number):Packet[]{const routes:ReadonlyArray<readonly [Point,Point,number,number]>=[...edges,[agents[0],agents[1],3000,3300],[agents[1],agents[2],7500,3300],[agents[2],agents[3],12000,3300],[agents[3],agents[4],16500,3300],[agents[4],agents[5],21000,3300],[agents[4],agents[6],23500,3500],[agents[4],agents[7],26000,3500],[agents[5],agents[8],31500,3500],[agents[6],agents[8],33000,3500],[agents[7],agents[8],34500,3500],[agents[8],publisher,40500,3600]];return routes.flatMap(([a,b,start,span],i)=>{const p=(time-start)/span;return p>=0&&p<=1?[{id:i,position:bezier(a,b,p),color:i%2?'#80b9ed':'#edc579'}]:[]})}
export function particlesAt(time:number){const elapsed=time-40500;if(elapsed<0||elapsed>4000)return [];return Array.from({length:72},(_,i)=>{const angle=i*2.399963,velocity=18+(i*37%96),s=elapsed/1000;return{x:publisher.x+Math.cos(angle)*velocity*s,y:publisher.y+Math.sin(angle)*velocity*s+15*s*s,alpha:Math.max(0,1-s/4),color:i%2?'#edc579':'#78d5b2'}})}
