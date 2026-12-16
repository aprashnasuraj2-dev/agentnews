'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {NewsroomPainter} from '@/engine/arena/newsroom-painter';
import {profiles,rooms,sceneFrame,recordedScenario,type RoleId,type RoomId,type RecordedEvent} from '@/engine/arena/newsroom-model';
export type JournalEvent={id:number;run:string;seq:number;agent:string;stage:string;message:string;at:number;kind:string};
export type PendingWork={id:string;type:string;agent:string;state:string;due_at:number;reason:string|null};
export function recordedEdges(events:JournalEvent[]){const last=new Map<string,JournalEvent>();const edges:{from:string;to:string;id:number}[]=[];for(const e of [...events].sort((a,b)=>a.at-b.at||a.id-b.id)){const p=last.get(e.run);if(p&&p.seq+1===e.seq&&p.agent!==e.agent&&p.agent in profiles&&e.agent in profiles)edges.push({from:p.agent,to:e.agent,id:e.id});last.set(e.run,e)}return edges}
const deskIds=['news','creative','court'] as const;
type Mode='illustration'|'recorded';
const emptyEvents:readonly RecordedEvent[]=[];
export function NewsroomFloor({ne,courtOnly=false,events=emptyEvents,mini=false,preview=false}:{ne:boolean;headline?:string;courtOnly?:boolean;events?:readonly RecordedEvent[];traceHeadline?:string;traceTime?:number;mini?:boolean;preview?:boolean}){
 const lang=ne?'ne':'en',defaultRoom=courtOnly?'court':'news';
 const [room,setRoom]=useState<RoomId>(defaultRoom),[mode,setMode]=useState<Mode>('illustration'),[playing,setPlaying]=useState(true),[selected,setSelected]=useState<RoleId|null>(null),[revision,setRevision]=useState(0);
 const [view,setView]=useState(()=>sceneFrame(defaultRoom,0)),[reducedMotion,setReducedMotion]=useState(false),[canvasFailed,setCanvasFailed]=useState(false);
 const stage=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),elapsed=useRef(0);
 const recorded=useMemo(()=>recordedScenario(events,room),[events,room]),replay=mode==='recorded'?recorded:null,actualMode=!!replay;
 const lastFrameKey=useRef('');
 function reset(nextRoom:RoomId=room,nextMode:Mode=mode){const nextRecorded=nextMode==='recorded'?recordedScenario(events,nextRoom):null;elapsed.current=0;lastFrameKey.current='';setRoom(nextRoom);setMode(nextRecorded?'recorded':'illustration');setSelected(null);setView(sceneFrame(nextRoom,0,nextRecorded));setRevision(n=>n+1);setPlaying(!reducedMotion)}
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
 return <div className={'news-floor local-floor charikot-floor'+(mini?' charikot-mini':'')} data-network="none" data-step={view.key} data-mode={actualMode?'recorded':'illustration'}>
  {!preview&&<div className="charikot-room-header">
   <div><strong>{rooms[room].name[lang]}</strong></div>
   <span className={'charikot-mode '+(actualMode?'recorded':'')}>{actualMode?(ne?'अभिलेखित पुनःप्रदर्शन':'Recorded replay'):(ne?'सांकेतिक कार्यप्रवाह':'Illustrative workflow')}</span>
  </div>}
  {!courtOnly&&<div className="charikot-tabs" role="group" aria-label={ne?'समाचारकक्ष छनोट':'Choose newsroom desk'}>{deskIds.map(id=><button type="button" key={id} aria-pressed={room===id} onClick={()=>reset(id,'illustration')}>{rooms[id].name[lang]}</button>)}</div>}
  <div ref={stage} className="charikot-stage" data-motion="paused">
    <canvas ref={canvas} width={1000} height={620} className="charikot-canvas" role="img" aria-label={ne?'गौरीशंकर हिमाल र दोलखा भीमेश्वरको सांकेतिक दृश्यसँगै नेपाली पहिरनमा सम्पादकीय एजेन्टहरू कार्यरत देखाइएको समाचारकक्ष।':'Illustrated Charikot newsroom with a Gaurishankar Himalayan panorama, Dolakha Bhimeshwar courtyard and agents in traditional Nepali headwear.'}/>
    {canvasFailed&&<div className="charikot-canvas-fallback">{ne?'दृश्य उपलब्ध छैन।':'The visual is unavailable.'}</div>}
  </div>
  {preview&&<div className="arena-preview-caption">
   <p><span aria-hidden="true">{view.phase==='transfer'?'↝':'◆'}</span> {view.phase==='transfer'&&view.from&&<>{profiles[view.from].name[lang]} <span aria-hidden="true">→</span> </>}<strong>{profiles[view.to].name[lang]}</strong></p>
   {!reducedMotion&&<button type="button" onClick={()=>setPlaying(v=>!v)}>{playing?(ne?'दृश्य रोक्नुहोस्':'Pause motion'):(ne?'दृश्य चलाउनुहोस्':'Play motion')}</button>}
  </div>}
 </div>
}
