'use client';
import {useEffect,useState} from 'react';
import type {Activity} from './newsroom-activity';
export type JournalEvent={id:number;run:string;seq:number;agent:string;stage:string;message:string;at:number;kind:string};
export type PendingWork={id:string;type:string;agent:string;state:string;due_at:number;reason:string|null};
export const stations=[
 {id:'sankalak',ne:'सङ्कलक',en:'Collector',x:180,y:48,c:'#63d5e9',symbol:'inbox'},
 {id:'lekhak',ne:'लेखक',en:'Writer',x:61,y:132,c:'#f4c16e',symbol:'pen'},
 {id:'vishleshak',ne:'विश्लेषक',en:'Analyst',x:180,y:132,c:'#f4c16e',symbol:'chart'},
 {id:'tathya',ne:'तथ्य',en:'Fact desk',x:299,y:132,c:'#80dcc4',symbol:'check'},
 {id:'aalochak',ne:'आलोचक',en:'Critic',x:61,y:245,c:'#ef8f9e',symbol:'search'},
 {id:'sampadak',ne:'सम्पादक',en:'Editor',x:299,y:245,c:'#85dbc3',symbol:'check'},
 {id:'kavi',ne:'कवि',en:'Poet',x:61,y:357,c:'#c6adfa',symbol:'pen'},
 {id:'byangyakar',ne:'व्यङ्ग्यकार',en:'Satirist',x:180,y:357,c:'#f4c16e',symbol:'spark'},
 {id:'chitrakar',ne:'चित्रकार',en:'Illustrator',x:299,y:357,c:'#b9acf9',symbol:'image'}
] as const;
const station=(id:string)=>stations.find(s=>s.id===id);
const name=(id:string,ne:boolean)=>{const s=station(id);return s?(ne?s.ne:s.en):id==='adhivakta'?(ne?'अधिवक्ता':'Advocate'):id==='pratibadi'?(ne?'प्रतिवादी':'Opponent'):id==='nyayadhish'?(ne?'न्यायाधीश':'Judge'):id};
const time=(t:number)=>new Date(t*1000).toLocaleTimeString('en-GB',{timeZone:'Asia/Kathmandu',hour:'2-digit',minute:'2-digit'});
const stageLabel=(s:string,ne:boolean)=>({collect:ne?'स्रोत सङ्कलन':'Collecting sources',context:ne?'प्रमाण संयोजन':'Evidence assembled',write:ne?'लेखन सुरु':'Writing started',analyze:ne?'विश्लेषण तयार':'Analysis prepared',verify:ne?'स्रोत समीक्षा':'Evidence checked',critique:ne?'प्रतिवाद समीक्षा':'Critique prepared',publish:ne?'प्रकाशन':'Published',hold:ne?'समीक्षामा':'Held for review',receipt:ne?'अभिलेख सुरक्षित':'Receipt sealed',inspire:ne?'कविता सिर्जना':'Poem generation',error:ne?'स्रोतमा अवरोध':'Source unavailable'}[s]||s);
export function recordedEdges(events:JournalEvent[]){const last=new Map<string,JournalEvent>();const edges:{from:string;to:string;id:number}[]=[];for(const e of [...events].sort((a,b)=>a.at-b.at||a.id-b.id)){const prev=last.get(e.run);if(prev&&prev.seq+1===e.seq&&prev.agent!==e.agent&&station(prev.agent)&&station(e.agent))edges.push({from:prev.agent,to:e.agent,id:e.id});last.set(e.run,e)}return edges}
function pathBetween(a:{x:number;y:number},b:{x:number;y:number}){const mid=(a.y+b.y)/2;return 'M'+a.x+' '+a.y+' C'+a.x+' '+mid+' '+b.x+' '+mid+' '+b.x+' '+b.y}
const planned=[['sankalak','lekhak'],['sankalak','vishleshak'],['sankalak','tathya'],['lekhak','aalochak'],['vishleshak','aalochak'],['tathya','sampadak'],['aalochak','sampadak'],['sampadak','kavi'],['sampadak','byangyakar'],['sampadak','chitrakar']];
function Glyph({symbol}:{symbol:string}){const d:Record<string,string>={inbox:'M3 5h18v14H3z M3 12h5l2 3h4l2-3h5',pen:'M4 20l4-1L20 7l-4-4L4 15z M13 6l5 5',chart:'M3 20V4 M3 20h18 M7 16l4-5 4 2 5-7',check:'M4 4h16v16H4z M8 12l3 3 5-6',search:'M15 15l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',spark:'M12 2l2 7 7 3-7 2-2 8-2-8-7-2 7-3z',image:'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M15 8h1'};return <path d={d[symbol]} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"/>}
export function NewsroomFloor({activity,journal,pending,active,now,ne}:{activity:Activity[];journal:JournalEvent[];pending:PendingWork[];active:Activity[];now:number;ne:boolean}){
 const [cursor,setCursor]=useState(0);
 const recent=journal.filter(e=>e.at>=now-3600&&e.at<=now+30).sort((a,b)=>a.at-b.at||a.id-b.id);
 const focusEvents=recent.slice(-12),focus=focusEvents.length?focusEvents[cursor%focusEvents.length]:undefined;
 useEffect(()=>{if(!focusEvents.length)return;const timer=setInterval(()=>{if(!document.hidden)setCursor(x=>x+1)},5000);return()=>clearInterval(timer)},[focusEvents.length]);
 const latest=recent.at(-1),edges=recordedEdges(recent),edge=edges.find(e=>e.id===focus?.id),next=pending.find(p=>p.state==='leased')||pending[0];
 const history=activity.filter(a=>a.started_at>=now-3600&&a.started_at<=now+30),live=active.filter(a=>station(a.agent)),center=live[0],seen=new Set([...recent.map(e=>e.agent),...history.map(a=>a.agent)]);
 const start=now-3600;
 const counts=Array.from({length:12},(_,i)=>recent.filter(e=>e.at>=start+i*300&&e.at<start+(i+1)*300).length);
 const max=Math.max(1,...counts);
 return <div className="news-floor">
 <div className="floor-topline"><span className="floor-label"><i className={live.length?'on':''}/>{live.length?(ne?'अहिले कार्यरत':'WORKING NOW'):(ne?'पछिल्लो घण्टाको गतिविधि':'LAST HOUR · ACTIVITY')}</span><span>{recent.length} {ne?'अभिलेखित घटना':'recorded events'}</span></div>
 <svg className="floor-map" viewBox="0 0 360 407" role="img" aria-label={ne?'समाचारकक्षका एजेन्ट र अभिलेखित गतिविधिको नक्सा':'Newsroom agent and recorded activity map'}>
 <defs><pattern id="floor-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#7797b6" strokeOpacity=".12" strokeWidth=".6"/></pattern><radialGradient id="floor-halo"><stop stopColor="#1e5069" stopOpacity=".65"/><stop offset="1" stopColor="#101d31" stopOpacity="0"/></radialGradient></defs>
 <rect width="360" height="407" rx="10" fill="#0e1c2a"/><rect width="360" height="407" fill="url(#floor-grid)"/><ellipse cx="180" cy="240" rx="150" ry="180" fill="url(#floor-halo)"/>
 <g fill="none" stroke="#7895ae" strokeOpacity=".32" strokeDasharray="3 5">{planned.map(([a,b])=><path key={a+b} d={pathBetween(station(a)!,station(b)!)}/>)}</g>
 <g fill="none">{edges.slice(-12).map(e=><path key={e.id} d={pathBetween(station(e.from)!,station(e.to)!)} stroke="#d4b879" strokeWidth="1.5" strokeOpacity=".55"/>)}</g>
 {edge&&<g key={edge.id} className="floor-history-flow"><path d={pathBetween(station(edge.from)!,station(edge.to)!)} fill="none" stroke="#f5d58e" strokeWidth="2" strokeDasharray="5 5" className="floor-dash"/><circle r="3.5" fill="#f5d58e"><animateMotion dur="3s" repeatCount="1" fill="freeze" path={pathBetween(station(edge.from)!,station(edge.to)!)}/></circle></g>}
 <g transform="translate(180 241)"><circle r="43" fill="#11283c" stroke="#46667e"/><circle r="36" fill="none" stroke="#607d99" strokeDasharray="2 6"/><path d="M-10 -14H7L16 -5V15H-10Z M7 -14V-5H16 M-5 1H11 M-5 7H11" stroke="#b9d3e8" fill="none" strokeWidth="1.3"/><text y="29" fill="#c7dce9" textAnchor="middle" fontSize="9">{ne?'समाचार':'NEWS DESK'}</text></g>
 {stations.map(s=>{const running=live.some(a=>a.agent===s.id),historic=seen.has(s.id),focused=focus?.agent===s.id&&!running;return <g key={s.id} transform={'translate('+s.x+' '+s.y+')'} data-agent={s.id} data-state={running?'working':historic?'completed':'waiting'} className={'floor-station '+(running?'floor-active':focused?'floor-recent':'')} style={{color:s.c}}><title>{name(s.id,ne)+' · '+(running?(ne?'कार्यरत':'Working'):historic?(ne?'पछिल्लो घण्टामा अभिलेखित':'Recorded in last hour'):(ne?'प्रतीक्षा':'Waiting'))}</title>{running&&<circle r="29" stroke={s.c} fill="none" strokeWidth="2" className="agent-work-ring floor-ring"/>}{focused&&<circle r="29" stroke={s.c} strokeDasharray="3 4" fill="none" opacity=".8"/>}<circle r="23" fill={running?'#204b45':'#172c40'} stroke={s.c} strokeOpacity={running||historic?1:.38} strokeWidth={running?2:1}/><g transform="translate(-12 -12)" opacity={running||historic?1:.62}><Glyph symbol={s.symbol}/></g><circle cx="18" cy="-18" r="4" fill={running?'#86f2b8':historic?'#e6bd78':'#688096'} stroke="#101d31" strokeWidth="1.5"/><text y="36" fill="#edf2f6" textAnchor="middle" fontWeight="600" fontSize="12">{ne?s.ne:s.en}</text><text y="49" fill={running?'#a9edc6':historic?'#e2c58c':'#9fb5c8'} textAnchor="middle" fontSize="8.8">{running?(ne?'कार्यरत':'WORKING'):historic?(ne?'अभिलेखित':'RECORDED'):(ne?'प्रतीक्षा':'WAITING')}</text></g>})}
 </svg>
 <div className="floor-focus" aria-live="off"><span className={'floor-focus-tag '+(center?'on':'')}>{center?(ne?'अहिले चलिरहेको आह्वान':'ACTIVE CALL'):focus?(ne?'अभिलेखित गतिविधि':'RECORDED EVENT'):(ne?'प्रतीक्षा':'WAITING')}</span><strong>{center?name(center.agent,ne)+' · '+(center.provider|| (ne?'स्रोत सङ्कलन':'Feed collection')):focus?name(focus.agent,ne)+' · '+stageLabel(focus.stage,ne):ne?'अर्को योग्य कामको प्रतीक्षा':'Awaiting eligible work'}</strong><p lang={center?'en':focus?'ne':undefined}>{center?center.model|| (ne?'फिडबाट समाचार सङ्कलन':'Collecting news feeds'):focus?.message|| (ne?'नयाँ घटना भएपछि यहाँ देखिनेछ।':'New recorded events will appear here.')}</p>{focus&&!center&&<small>{time(focus.at)} NPT · {ne?'अभिलेखित समय':'recorded time'}</small>}{latest&&center&&<small>{ne?'पछिल्लो घटना':'Last event'} · {time(latest.at)} NPT</small>}</div>
 <div className="floor-hour"><span>{ne?'६० मिनेट अघि':'60m ago'}</span><div className="floor-bars" aria-label={ne?'पाँच मिनेटको घटना सङ्ख्या':'Recorded events per five minutes'}>{counts.map((n,i)=><i key={i} title={String(n)+' events'} style={{height:Math.max(3,Math.round(n/max*24))+'px'}} data-count={n}/>)}</div><span>{ne?'अहिले':'Now'}</span></div>
 {next&&<div className="floor-next"><span>↳</span><div><strong>{ne?'निर्धारित काम':'Scheduled work'} · {name(next.agent,ne)}</strong><small>{next.state==='leased'?(ne?'काम खटाइएको':'Assigned'):next.reason==='awaiting_evidence'?(ne?'प्रमाण पर्खँदै':'Awaiting evidence'):next.due_at<=now?(ne?'योग्य · अर्को चक्र':'Eligible · next cycle'):time(next.due_at)+' NPT'}{next.reason==='inference_retry'?' · '+(ne?'पुनः प्रयास':'Retry'):''}</small></div></div>}
 <p className="floor-legend"><span>● {ne?'हरियो: पुष्टि भएको कार्य':'Green: active work'}</span><span>◌ {ne?'सुनौलो: अभिलेखित गतिविधि':'Gold: recorded activity'}</span></p>
 </div>
}
