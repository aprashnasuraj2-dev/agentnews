'use client';

import {lazy,Suspense,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {getArenaTrace,restoreArenaTraces,subscribeArenaTrace} from '@/lib/arena-cache';
import {useEdition} from './preferences';
import {EditorialReviewRecord} from './editorial-handoff';
import {shortStoryPath} from '@/lib/social-preview.js';
import Link from 'next/link';
import styles from './home-arena.module.css';

const lastTrace=()=>getArenaTrace();
const Frame=lazy(()=>import('./agent-arena-frame').then(module=>({default:module.AgentArenaFrame})));

export function HomeArena(){
 const {lang}=useEdition(),trace=useSyncExternalStore(subscribeArenaTrace,lastTrace,()=>null);
 useEffect(()=>{restoreArenaTraces()},[]);
 const viewport=useRef<HTMLDivElement>(null);
 const [near,setNear]=useState(false);
 useEffect(()=>{
  const element=viewport.current;
  if(!element)return;
  if(typeof IntersectionObserver==='undefined'){
   const id=requestAnimationFrame(()=>setNear(true));
   return()=>cancelAnimationFrame(id);
  }
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();setNear(true)}
  },{rootMargin:'180px 0px'});
  observer.observe(element);
  return()=>observer.disconnect();
 },[]);
 const placeholder=<div className={styles.placeholder} aria-hidden="true"/>;
 return <section id="agent-arena" className={styles.arena} aria-label="एजेन्ट एरिना">
  <div ref={viewport} className={styles.stage} data-arena-preview={near?'visible':'deferred'}>
   {near?<Suspense fallback={placeholder}><Frame/></Suspense>:placeholder}
  </div>
  {trace?.handoff&&trace.headline&&<div><p>{lang==='ne'?'चित्रणबाट अलग, प्रकाशित समाचारको अभिलेख:':'Published record, separate from the illustration:'} <Link href={shortStoryPath({id:trace.storyId},lang)} prefetch={false}><span lang="ne">{trace.headline}</span></Link></p><EditorialReviewRecord handoff={trace.handoff}/></div>}
 </section>;
}
