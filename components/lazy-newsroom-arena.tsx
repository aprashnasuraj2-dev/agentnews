'use client';
import {lazy,Suspense,useEffect,useRef,useState,type ComponentProps} from 'react';
import type {Arena} from './arena';

const LazyArena=lazy(()=>import('./arena').then(module=>({default:module.Arena})));
export function LazyNewsroomArena(props:ComponentProps<typeof Arena>){
 const anchor=useRef<HTMLDivElement>(null);
 const [near,setNear]=useState(false);
 useEffect(()=>{
  const target=anchor.current;
  if(!target)return;
  if(typeof IntersectionObserver==='undefined'){
   const id=requestAnimationFrame(()=>setNear(true));
   return()=>cancelAnimationFrame(id);
  }
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){
    observer.disconnect();
    setNear(true);
   }
  },{rootMargin:'160px 0px'});
  observer.observe(target);
  return()=>observer.disconnect();
 },[]);
 // Reserve space without downloading the painter, starting animation, or issuing an API request.
 const fallback=<div aria-hidden="true" style={{minHeight:'clamp(260px, 50vw, 540px)'}}/>;
 return <div ref={anchor} data-arena-lazy={near?'visible':'deferred'}>{near?<Suspense fallback={fallback}><LazyArena {...props}/></Suspense>:fallback}</div>;
}
