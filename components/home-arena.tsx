'use client';

import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import styles from './home-arena.module.css';

const Frame=lazy(()=>import('./agent-arena-frame').then(module=>({default:module.AgentArenaFrame})));

export function HomeArena(){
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
 </section>;
}
