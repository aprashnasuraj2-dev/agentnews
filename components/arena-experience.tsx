'use client';
import {lazy,Suspense,useCallback,useEffect,useState,useSyncExternalStore} from 'react';
import Link from 'next/link';
import {api} from '@/lib/api';
import {getArenaTrace,restoreArenaTraces,subscribeArenaTrace,type ArenaTrace} from '@/lib/arena-cache';
import exemplar from '@/lib/arena-exemplar.json';
import {shortStoryPath} from '@/lib/social-preview.js';
import {useEdition} from './preferences';
import {EditorialReviewRecord} from './editorial-handoff';
import {NewsroomShare} from './story-share';
import styles from './arena-experience.module.css';

const Floor=lazy(()=>import('./newsroom-floor').then(m=>({default:m.NewsroomFloor})));
const labels:Record<string,[string,string]>={sankalak:['सङ्कलक','Collector'],lekhak:['लेखक','Writer'],vishleshak:['विश्लेषक','Analyst'],tathya:['तथ्य डेस्क','Fact desk'],aalochak:['आलोचक','Critic'],sampadak:['सम्पादक','Editor']};
const motionQuery='(prefers-reduced-motion: reduce)';
const subscribeMotion=(fn:()=>void)=>{const media=window.matchMedia(motionQuery);media.addEventListener('change',fn);return()=>media.removeEventListener('change',fn)};
const readMotion=()=>window.matchMedia(motionQuery).matches;
function published(trace:ArenaTrace|null){
 if(!trace?.headline||!/^story_[a-f0-9]{20}$/.test(trace.storyId))return null;
 const events=trace.events.filter(event=>!event.demo&&(trace.handoff||event.kind!=='critique')).sort((a,b)=>a.id-b.id);
 const end=events.findLastIndex(e=>e.stage==='publish');
 return end>=0?{...trace,events:events.slice(0,end+1)}:trace.handoff?{...trace,events:[]}:null;
}
function RecordedStory({trace}:{trace:ArenaTrace}){
 const {lang}=useEdition(),ne=lang==='ne',reduced=useSyncExternalStore(subscribeMotion,readMotion,()=>true);
 const [step,setStep]=useState(0),[playing,setPlaying]=useState(false),total=trace.events.length,active=trace.events[step];
 useEffect(()=>{if(!playing||reduced||step>=total-1)return;const t=window.setTimeout(()=>setStep(n=>n+1),2200);return()=>window.clearTimeout(t)},[playing,reduced,step,total]);
 const name=(key:string)=>labels[key]?.[ne?0:1]||key;
 const go=(n:number)=>{setPlaying(false);setStep(Math.min(total-1,Math.max(0,n)))};
 const npt=trace.recordedAt?new Intl.DateTimeFormat(ne?'ne-NP':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kathmandu'}).format(trace.recordedAt):null;
 return <section className={styles.record} aria-label={ne?'प्रकाशित कामको अभिलेख':'Published story record'}>
  <p className={styles.tag}>{ne?'वास्तविक प्रकाशित अभिलेख':'RECORDED PUBLICATION'}{npt&&' · '+npt+' NPT'}</p>
  <h2 lang="ne">{trace.headline}</h2>
  <p>{ne?'यी चरण प्रकाशित समाचारको सार्वजनिक अभिलेखबाट आएका हुन्। यो प्रत्यक्ष प्रसारण होइन।':'These steps come from the story’s public record. This is not a live feed.'}</p>
  <p><Link prefetch={false} href={shortStoryPath({id:trace.storyId},lang)}>{ne?'प्रकाशित समाचार पढ्नुहोस्':'Read the published article'} →</Link></p>
  <EditorialReviewRecord handoff={trace.handoff}/>
  {!!total&&<>
  <ol aria-label={ne?'अभिलेखित चरण':'Recorded steps'} className={styles.steps}>{trace.events.map((e,i)=><li key={e.id}><button type="button" aria-current={i===step?'step':undefined} onClick={()=>go(i)}>{i+1}. {name(e.agent)}</button></li>)}</ol>
  <div className={styles.active}><p>{step>0&&trace.events[step-1].agent!==active.agent?name(trace.events[step-1].agent)+' → ':''}<strong>{name(active.agent)}</strong> · {step+1}/{total}</p><p lang="ne">{active.message.ne}</p></div>
  <div className={styles.controls}>
   <button type="button" disabled={step===0} onClick={()=>go(step-1)}>{ne?'अघिल्लो':'Previous'}</button>
   {!reduced&&<button type="button" onClick={()=>{if(step===total-1)setStep(0);setPlaying(step===total-1||!playing)}}>{playing&&step<total-1?(ne?'रोक्नुहोस्':'Pause'):step===total-1?(ne?'फेरि चलाउनुहोस्':'Replay'):(ne?'चलाउनुहोस्':'Play')}</button>}
   <button type="button" disabled={step===total-1} onClick={()=>go(step+1)}>{ne?'अर्को':'Next'}</button>
  </div>
  <details open={reduced||undefined}><summary>{ne?'सम्पूर्ण अभिलेख पढ्नुहोस्':'Read the complete transcript'}</summary><ol>{trace.events.map(e=><li key={e.id}><strong>{name(e.agent)}</strong> · <span lang="ne">{e.message.ne}</span></li>)}</ol></details>
  </>}
 </section>;
}
export function ArenaExperience({storyId}:{storyId?:string}){
 const {lang}=useEdition(),ne=lang==='ne',read=useCallback(()=>getArenaTrace(storyId),[storyId]);
 const local=useSyncExternalStore(subscribeArenaTrace,read,()=>null);
 const [opened,setOpened]=useState(false),[request,setRequest]=useState<'idle'|'loading'|'done'>('idle');
 useEffect(()=>{restoreArenaTraces()},[]);
 const cached=published(local), trace=cached||(!storyId||storyId===exemplar.storyId?published(exemplar as ArenaTrace):null);
 return <div className={styles.experience}>
 {trace?<RecordedStory trace={trace} key={trace.storyId+':'+trace.events.length}/>:<section className={styles.record}><h2>{ne?'यो समाचारको कार्य अभिलेख भेटिएन':'No published trace for this article'}</h2><p>{ne?'अभिलेख नहुँदा चरणहरू अनुमान गरेर देखाइँदैनन्।':'No steps are invented when the exact record is unavailable.'}</p></section>}
 <div className={styles.controls}>
 {request!=='done'&&<button type="button" disabled={request==='loading'} onClick={()=>{setRequest('loading');void (storyId?api.story(storyId):api.stories({pageSize:1})).catch(()=>null).finally(()=>setRequest('done'))}}>{request==='loading'?(ne?'अभिलेख खोज्दै…':'Checking…'):(storyId?(ne?'यो समाचारको अभिलेख जाँच्नुहोस्':'Check this article’s record'):(ne?'नयाँ प्रकाशित अभिलेख हेर्नुहोस्':'Check for a newer published record'))}</button>}
 {request==='done'&&!cached&&<p role="status">{ne?'अर्को मिल्दो अभिलेख भेटिएन।':'No other matching record was found.'}</p>}
 </div>
 <section className={styles.scene}><h2>{ne?'समाचारकक्षको चित्रण':'Illustrated newsroom'}</h2>
 <p>{ne?'यो चरिकोटको प्रेरणामा बनाइएको सांकेतिक दृश्य हो। यसले माथिको वास्तविक अभिलेखलाई चलाउँदैन।':'This optional Charikot-inspired scene is an illustration, separate from the published record above.'}</p>
 <button type="button" aria-expanded={opened} onClick={()=>setOpened(v=>!v)}>{opened?(ne?'चित्रण रोक्नुहोस्':'Close and pause illustration'):(ne?'चित्रण खोल्नुहोस्':'Open the illustration')}</button>
 {opened&&<Suspense fallback={null}><Floor ne={ne} mini/></Suspense>}
 </section>
 <NewsroomShare/>
 <p><Link prefetch={false} href={'/'+lang+'/debate-court/'}>{ne?'आलोचक अदालत':'Debate Court'} →</Link></p>
 </div>;
}
