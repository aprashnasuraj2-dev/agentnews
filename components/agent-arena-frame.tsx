'use client';

import {useEffect,useRef} from 'react';
import {agentArenaDocument} from './agent-arena-document';
import styles from './home-arena.module.css';

/** The complete arena runs in a network-disabled opaque-origin srcdoc.
 *  No API calls, asset fetches, polling or direct parent DOM access.
 */
export function AgentArenaFrame(){
 const ref=useRef<HTMLIFrameElement>(null);
 const shown=useRef(false);
 const publishVisibility=()=>{
  ref.current?.contentWindow?.postMessage({type:'nepali-arena-visibility',visible:shown.current&&!document.hidden},'*');
 };
 useEffect(()=>{
  const iframe=ref.current;
  if(!iframe)return;
  const receive=(event:MessageEvent)=>{
   if(event.source!==iframe.contentWindow||event.data?.type!=='nepali-arena-height')return;
   const height=event.data.height;
   if(typeof height==='number'&&Number.isFinite(height)&&height>=200&&height<=2400)
    iframe.style.height=Math.ceil(height)+'px';
  };
  const send=()=>iframe.contentWindow?.postMessage({type:'nepali-arena-visibility',visible:shown.current&&!document.hidden},'*');
  window.addEventListener('message',receive);
  document.addEventListener('visibilitychange',send);
  let observer:IntersectionObserver|undefined;
  if(typeof IntersectionObserver==='undefined'){shown.current=true;send()}
  else{
   observer=new IntersectionObserver(entries=>{shown.current=entries[0]?.isIntersecting??false;send()});
   observer.observe(iframe);
  }
  return()=>{observer?.disconnect();window.removeEventListener('message',receive);document.removeEventListener('visibilitychange',send)};
 },[]);
 return <iframe ref={ref} className={styles.frame} title="एजेन्ट एरिना" data-arena-frame="local" sandbox="allow-scripts" srcDoc={agentArenaDocument} onLoad={publishVisibility}/>;
}
