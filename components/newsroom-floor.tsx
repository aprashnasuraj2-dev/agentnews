'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {NewsroomPainter} from '@/engine/arena/newsroom-painter';
import {profiles,rooms,headwearNames,sceneFrame,recordedScenario,nextNewsSlot,type RoleId,type RoomId,type SceneFrame,type RecordedEvent} from '@/engine/arena/newsroom-model';
export type JournalEvent={id:number;run:string;seq:number;agent:string;stage:string;message:string;at:number;kind:string};
export type PendingWork={id:string;type:string;agent:string;state:string;due_at:number;reason:string|null};
export function recordedEdges(events:JournalEvent[]){const last=new Map<string,JournalEvent>();const edges:{from:string;to:string;id:number}[]=[];for(const e of [...events].sort((a,b)=>a.at-b.at||a.id-b.id)){const p=last.get(e.run);if(p&&p.seq+1===e.seq&&p.agent!==e.agent&&p.agent in profiles&&e.agent in profiles)edges.push({from:p.agent,to:e.agent,id:e.id});last.set(e.run,e)}return edges}
const deskIds=['news','creative','court'] as const;
type Mode='illustration'|'recorded';
const emptyEvents:readonly RecordedEvent[]=[];
function roleState(frame:SceneFrame,id:RoleId,ne:boolean){if(frame.phase==='transfer'&&frame.from===id)return ne?'हस्तान्तरण':'Handing off';if(frame.phase==='transfer'&&frame.to===id)return ne?'प्राप्ति':'Receiving';if(frame.phase==='work'&&frame.to===id)return ne?'कार्य चरण':'Current step';return ne?'प्रतीक्षा':'Standby'}
function roleLabel(id:RoleId,ne:boolean){return profiles[id].name[ne?'ne':'en']}
function nptTime(ms:number){return new Date(ms+20700000).toISOString().slice(11,16)}
export function NewsroomFloor({ne,headline,courtOnly=false,events=emptyEvents,traceHeadline,traceTime,mini=false}:{ne:boolean;headline?:string;courtOnly?:boolean;events?:readonly RecordedEvent[];traceHeadline?:string;traceTime?:number;mini?:boolean}){
 const lang=ne?'ne':'en',defaultRoom=courtOnly?'court':'news';
 const [room,setRoom]=useState<RoomId>(defaultRoom),[mode,setMode]=useState<Mode>('illustration'),[playing,setPlaying]=useState(true),[selected,setSelected]=useState<RoleId|null>(null),[revision,setRevision]=useState(0);
 const [view,setView]=useState(()=>sceneFrame(defaultRoom,0)),[schedule,setSchedule]=useState(''),[reducedMotion,setReducedMotion]=useState(false),[canvasFailed,setCanvasFailed]=useState(false);
 const stage=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),elapsed=useRef(0);
 const recorded=useMemo(()=>recordedScenario(events,room),[events,room]),replay=mode==='recorded'?recorded:null,actualMode=!!replay;
 const lastFrameKey=useRef('');
 function reset(nextRoom:RoomId=room,nextMode:Mode=mode){const nextRecorded=nextMode==='recorded'?recordedScenario(events,nextRoom):null;elapsed.current=0;lastFrameKey.current='';setRoom(nextRoom);setMode(nextRecorded?'recorded':'illustration');setSelected(null);setView(sceneFrame(nextRoom,0,nextRecorded));setRevision(n=>n+1);setPlaying(!reducedMotion)}
 function advance(){const f=sceneFrame(room,elapsed.current,replay);elapsed.current=f.finished?0:f.end+.025;setView(sceneFrame(room,elapsed.current,replay));setPlaying(false);setRevision(n=>n+1)}
 useEffect(()=>{
  const element=canvas.current,container=stage.current;if(!element||!container)return;
  let painter:NewsroomPainter;try{painter=new NewsroomPainter(element,room,lang,container.clientWidth<610)}catch{const id=requestAnimationFrame(()=>setCanvasFailed(true));return()=>cancelAnimationFrame(id)}
  let disposed=false,visible=false,raf=0,last=0,lastDraw=0,slowFrames=0,downgraded=false,lastWidth=0;
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const draw=(force=false)=>{if(disposed)return;const f=sceneFrame(room,elapsed.current,replay);painter.draw(f,elapsed.current,selected,media.matches);if(force||f.key!==lastFrameKey.current){lastFrameKey.current=f.key;setView(f)}};
  const loop=(time:number)=>{raf=0;if(disposed||!visible||document.hidden||media.matches||!playing){last=0;return}if(!last)last=time;const frameDelta=time-last;const interval=container.clientWidth<610?1000/24:1000/30;
   if(time-lastDraw>=interval-.6){elapsed.current+=Math.min(.15,Math.max(0,frameDelta/1000));last=time;lastDraw=time;const start=performance.now();draw();const cost=performance.now()-start;if(cost>18)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);
    if(slowFrames>20&&!downgraded){downgraded=true;painter.resize(container.clientWidth,container.clientWidth<610,.9);draw(true)}
    if(replay&&sceneFrame(room,elapsed.current,replay).finished){setPlaying(false);return}
   }
   raf=requestAnimationFrame(loop)
  };
  const reconcile=()=>{if(disposed)return;if(visible&&!document.hidden&&playing&&!media.matches){if(!raf){last=0;lastDraw=0;raf=requestAnimationFrame(loop)}}else{if(raf)cancelAnimationFrame(raf);raf=0;last=0}container.dataset.motion=visible&&!document.hidden&&playing&&!media.matches?'moving':'paused'};
  const resize=()=>{if(disposed)return;const width=container.clientWidth;if(width<=0||Math.abs(width-lastWidth)<1)return;lastWidth=width;container.dataset.layout=width<610?'compact':'wide';painter.resize(width,width<610,downgraded ? .9 : Math.min(window.devicePixelRatio||1,1.5));draw(true)};
  const onMedia=()=>{setReducedMotion(media.matches);if(media.matches)setPlaying(false);draw(true);reconcile()};
  const onVisibility=()=>{reconcile()};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible)draw(true);reconcile()},{threshold:.03});
  const ro=new ResizeObserver(resize);observer.observe(container);ro.observe(container);
  media.addEventListener('change',onMedia);document.addEventListener('visibilitychange',onVisibility);
  // Initial and resize draws are allowed when paused; no animation callback runs offscreen.
  const initial=requestAnimationFrame(()=>{if(disposed)return;resize();onMedia();if(document.fonts)void document.fonts.ready.then(()=>{if(!disposed)draw(true)})});
  return()=>{disposed=true;cancelAnimationFrame(initial);if(raf)cancelAnimationFrame(raf);observer.disconnect();ro.disconnect();media.removeEventListener('change',onMedia);document.removeEventListener('visibilitychange',onVisibility)}
 },[room,lang,playing,revision,replay,selected]);
 useEffect(()=>{let visible=false,timer=0;const tick=()=>{if(document.hidden||!visible)return;const now=Date.now(),next=nextNewsSlot(now);const delta=Math.max(0,Math.ceil((next-now)/1000));setSchedule(nptTime(next)+' NPT · '+String(Math.floor(delta/60)).padStart(2,'0')+':'+String(delta%60).padStart(2,'0'))};const reconcile=()=>{if(visible&&!document.hidden){tick();if(!timer)timer=window.setInterval(tick,1000)}else if(timer){clearInterval(timer);timer=0}};const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);reconcile()},{threshold:.01});if(stage.current)io.observe(stage.current);document.addEventListener('visibilitychange',reconcile);return()=>{io.disconnect();clearInterval(timer);document.removeEventListener('visibilitychange',reconcile)}},[]);
 const focusId=selected||view.to,focus=profiles[focusId],status=view.phase==='rest'?view.outcome[lang]:view.step.action[lang];
 const currentHeadline=actualMode?traceHeadline:headline;
 return <div className={'news-floor local-floor charikot-floor'+(mini?' charikot-mini':'')} data-network="none" data-step={view.key} data-mode={actualMode?'recorded':'illustration'}>
  <div className="charikot-room-header">
   <div><span className="charikot-kicker">{ne?'चरिकोट · दोलखा':'CHARIKOT · DOLAKHA'}</span><strong>{rooms[room].name[lang]}</strong></div>
   <span className={'charikot-mode '+(actualMode?'recorded':'')}>{actualMode?(ne?'अभिलेखित पुनःप्रदर्शन':'Recorded replay'):(ne?'सांकेतिक कार्यप्रवाह':'Illustrative workflow')}</span>
  </div>
  {!courtOnly&&<div className="charikot-tabs" role="group" aria-label={ne?'समाचारकक्ष छनोट':'Choose newsroom desk'}>{deskIds.map(id=><button type="button" key={id} aria-pressed={room===id} onClick={()=>reset(id,'illustration')}>{rooms[id].name[lang]}</button>)}</div>}
  <div ref={stage} className="charikot-stage" data-motion="paused">
    <canvas ref={canvas} width={1000} height={620} className="charikot-canvas" role="img" aria-label={ne?'गौरीशंकर हिमाल र दोलखा भीमेश्वरको सांकेतिक दृश्यसँगै नेपाली पहिरनमा सम्पादकीय एजेन्टहरू कार्यरत देखाइएको समाचारकक्ष।':'Illustrated Charikot newsroom with a Gaurishankar Himalayan panorama, Dolakha Bhimeshwar courtyard and agents in traditional Nepali headwear.'}/>
    {canvasFailed&&<div className="charikot-canvas-fallback">{ne?'दृश्य उपलब्ध छैन। तलको कार्यप्रवाह हेर्नुहोस्।':'The visual is unavailable. Follow the workflow below.'}</div>}
  </div>
  <div className="charikot-landmarks"><span>{ne?'गौरीशंकर हिमाल':'Gaurishankar Himal'}</span><span>{ne?'दोलखा भीमेश्वर':'Dolakha Bhimeshwar'}</span></div>
  <div className="charikot-task">
   <div className="charikot-task-top"><span>{view.scenario[lang]}</span><span>{view.completed}/{view.total} {ne?'चरण':'steps'}</span></div>
   <div className="charikot-progress" aria-hidden="true">{Array.from({length:view.total},(_,i)=><i key={i} data-complete={i<view.completed} data-active={i===view.completed&&view.phase!=='rest'}/>)}</div>
   <div className="charikot-action">
    {view.phase==='transfer'&&view.from?<><span className="charikot-handoff" data-packet="handoff"><span>{roleLabel(view.from,ne)}</span><span aria-hidden="true">→</span><span>{roleLabel(view.to,ne)}</span></span><span className="charikot-doc">{view.step.document[lang]}</span></>:<strong>{view.phase==='rest'?(ne?'समीक्षा चक्र सम्पन्न':'Review sequence complete'):roleLabel(view.to,ne)}</strong>}
   </div>
   <p lang={actualMode?'ne':lang}>{status}</p>
   {currentHeadline&&<p className="charikot-story" lang="ne">{currentHeadline}</p>}
  </div>
  <div className="charikot-controls" role="group" aria-label={ne?'कार्यप्रवाह नियन्त्रण':'Workflow controls'}>
    <button type="button" onClick={()=>{if(reducedMotion){advance();return}if(view.finished){reset(room,mode);return}setPlaying(v=>!v)}}>{reducedMotion?(ne?'अर्को चरण':'Step'):playing?(ne?'रोक्नुहोस्':'Pause'):(ne?'चलाउनुहोस्':'Play')}</button>
    {!reducedMotion&&<button type="button" onClick={advance}>{ne?'अर्को चरण':'Next step'}</button>}
    <button type="button" onClick={()=>reset()}>{ne?'फेरि सुरु':'Restart'}</button>
    {recorded&&<button type="button" aria-pressed={actualMode} onClick={()=>reset(room,actualMode?'illustration':'recorded')}>{actualMode?(ne?'उदाहरण हेर्नुहोस्':'Show illustration'):(ne?'अभिलेख हेर्नुहोस्':'Replay recorded work')}</button>}
  </div>
  {actualMode&&traceTime&&Number.isFinite(traceTime)&&<p className="charikot-note">{ne?'अभिलेख समय':'Recorded at'}: {new Intl.DateTimeFormat(ne?'ne-NP':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kathmandu'}).format(traceTime)} · NPT</p>}
  <div className="charikot-roster" aria-label={ne?'एजेन्टहरूको भूमिका':'Agent roles'}>{rooms[room].roles.map(id=>{const p=profiles[id],active=view.phase!=='rest'&&(view.to===id||view.phase==='transfer'&&view.from===id);return <button type="button" key={id} data-agent={id} data-active={active} aria-pressed={selected===id} onClick={()=>setSelected(v=>v===id?null:id)}><i className="charikot-dot" style={{backgroundColor:active?p.color:'#9eaaa9'}}/><span><strong>{p.name[lang]}</strong><small>{roleState(view,id,ne)}</small></span></button>})}</div>
  {selected&&<div className="charikot-inspect"><strong>{focus.name[lang]}</strong><p>{focus.description[lang]}</p><small>{ne?'पहिरनको सांकेतिक प्रस्तुति':'Illustrated headwear'}: {headwearNames[focus.headwear][lang]}</small></div>}
  {room==='news'&&schedule&&<div className="charikot-schedule"><span>{ne?'अर्को निर्धारित समाचार अवसर':'Next scheduled news opportunity'}</span><strong>{schedule}</strong></div>}
  <p className="floor-legend">{actualMode?(ne?'पहिले अभिलेखित घटनाहरूको क्रम मात्र; गति छोट्याइएको छ। प्रत्यक्ष एजेन्ट स्थिति होइन।':'A timed replay of previously recorded events, not current agent status.'):ne?'समाचार तयार हुने प्रक्रियाको उदाहरणात्मक प्रस्तुति।':'Illustrative editorial workflow, not a live execution.'}</p>
 </div>
}
