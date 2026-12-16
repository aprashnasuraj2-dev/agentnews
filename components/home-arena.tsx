'use client';

import Link from 'next/link';
import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {route} from '@/lib/i18n';
import {useEdition} from './preferences';
import styles from './home-arena.module.css';

const Floor=lazy(()=>import('./newsroom-floor').then(module=>({default:module.NewsroomFloor})));

export function HomeArena(){
 const {lang}=useEdition(),ne=lang==='ne';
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
 const placeholder=<div className={styles.placeholder} aria-hidden="true">
  <svg viewBox="0 0 720 320" preserveAspectRatio="xMidYMid slice"><path fill="#3e5c62" d="M0 240 122 130 190 179 317 60 376 105 456 44 532 147 585 112 720 220V320H0Z"/><path fill="#d1dbd4" d="m278 101 39-41 59 45-21-7-21 13-17-22-14 28zm135-16 43-41 45 61-20-8-15 13-16-37-16 23z"/><path fill="#1d383d" d="M0 276 146 210 262 244 378 204 505 240 610 187 720 236v84H0Z"/></svg>
 </div>;
 return <section id="agent-arena" className={styles.arena} aria-labelledby="home-arena-title">
  <header className={styles.intro}>
   <span className={styles.eyebrow}>{ne?'खबर बन्ने क्रम':'Behind a story'}</span>
   <h2 id="home-arena-title">{ne?'एजेन्ट एरिना':'Agent Arena'}</h2>
   <p>{ne?'स्रोत सङ्कलकबाट लेखक हुँदै सम्पादकसम्म खबर कसरी पुग्छ, हेर्नुहोस्।':'See how a story passes from source collector to writer to editor.'}</p>
   <span className={styles.disclosure}>{ne?'कार्यप्रवाहको झलक, प्रत्यक्ष विवरण होइन।':'A workflow preview, not live activity.'}</span>
   <Link href={route(lang,'arena')} prefetch={false} className={styles.open}>{ne?'समाचारकक्ष खोल्नुहोस्':'Open the newsroom'} <span aria-hidden="true">↗</span></Link>
  </header>
  <div ref={viewport} className={styles.stage} data-arena-preview={near?'visible':'deferred'}>
   {near?<Suspense fallback={placeholder}><Floor ne={ne} mini preview/></Suspense>:placeholder}
  </div>
 </section>;
}
