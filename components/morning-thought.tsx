'use client';
import {useCallback,useState} from 'react';
import {useEdition} from './preferences';
import {useResource} from './resource';
import {numeral} from '@/lib/i18n';
import {text as t} from '@/lib/types';
import styles from './morning-thought.module.css';

type Thought = {id:string;day:string;title_ne:string;thought_ne:string;question_ne:string;published_at:number;editorial_credit?:string;editorially_revised?:boolean};
const isEmpty=(items:Thought[])=>items.length===0;
function isThought(value:unknown):value is Thought{
  if(!value||typeof value!=='object')return false;
  const x=value as Partial<Thought>;
  return typeof x.id==='string'&&/^morning_\d{8}$/.test(x.id)&&typeof x.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)&&typeof x.title_ne==='string'&&typeof x.thought_ne==='string'&&typeof x.question_ne==='string'&&typeof x.published_at==='number'&&Number.isFinite(x.published_at);
}
function ShareThought({item}:{item:Thought}){
  const {t:tr}=useEdition();
  const [state,setState]=useState<'idle'|'copied'|'manual'>('idle');
  const href='/thought/'+item.day+'/';
  const url='https://nepaliaiagent.pages.dev'+href;
  const copy=async()=>{
    try{await navigator.clipboard.writeText(url);setState('copied')}catch{setState('manual')}
  };
  const share=async()=>{
    if(typeof navigator.share!=='function'){await copy();return;}
    try{await navigator.share({title:item.title_ne,text:item.question_ne,url});setState('idle')}
    catch(error){if(!(error instanceof DOMException&&error.name==='AbortError'))await copy()}
  };
  return <>
    <div className={styles.share}>
      <a href={href}>{tr(t('यो विचारको पृष्ठ','Open this reflection'))}</a>
      <button className="outline" type="button" onClick={share}>{tr(t('साझा गर्नुहोस्','Share'))}</button>
      <button className="outline" type="button" onClick={copy}>{tr(t('लिङ्क प्रतिलिपि','Copy link'))}</button>
    </div>
    {state==='copied'&&<p className={styles.meta} role="status">{tr(t('लिङ्क प्रतिलिपि भयो।','Link copied.'))}</p>}
    {state==='manual'&&<label className={styles.manual}>{tr(t('यो लिङ्क छानेर प्रतिलिपि गर्नुहोस्।','Select this link to copy it.'))}<input type="url" readOnly value={url} onFocus={e=>e.currentTarget.select()}/></label>}
  </>;
}
export function MorningThought(){
  const {lang,t:tr,pref}=useEdition();
  const load=useCallback(async(signal:AbortSignal)=>{
    const r=await fetch('/api/public/morning-thought',{signal});
    if(r.status===404)return [];
    if(!r.ok)throw new Error('Morning Thought is unavailable');
    const x=await r.json();
    if(!Array.isArray(x?.items))throw new Error('Unexpected Morning Thought response');
    return x.items.filter(isThought) as Thought[];
  },[]);
  const {state,retry}=useResource(load,isEmpty);
  const items=state.status==='success'||state.status==='offline'?state.data??[]:[];
  const stamp=new Intl.DateTimeFormat(lang==='ne'?'ne-NP':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kathmandu',numberingSystem:'latn'});
  const thought=(item:Thought,heading:boolean)=>{
    const published=new Date(item.published_at*1000);
    return <>
      {heading&&<h3 lang="ne">{item.title_ne}</h3>}
      {item.thought_ne.split(/\u2028+|\n\s*\n/u).filter(Boolean).map((p,i)=><p key={i} lang="ne">{p}</p>)}
      <p className={styles.question} lang="ne">{item.question_ne}</p>
      <p className={styles.meta}><time dateTime={published.toISOString()}>{numeral(stamp.format(published),pref.neDigits)} {tr(t('नेपाल समय','Nepal time'))}</time>{typeof item.editorial_credit==='string'&&<span>{item.editorial_credit}</span>}{item.editorially_revised&&<span>{tr(t('सम्पादकीय परिमार्जनसहित','Editorially revised'))}</span>}</p>
      <ShareThought key={item.id} item={item}/>
    </>;
  };
  return <section id="morning-thought" className={styles.shelf} aria-labelledby="morning-thought-heading">
    <header className={styles.header}>
      <h2 id="morning-thought-heading">{tr(t('बिहानको विचार','Morning Thought'))}</h2>
      <p>{tr(t('हरेक बिहान ७ बजे · नेपाल समय','Every morning at 7 a.m. Nepal time'))}</p>
    </header>
    {lang==='en'&&items.length>0&&<p className={styles.meta}>Reflections are written in Nepali.</p>}
    {items[0]?<article className={styles.current}>{thought(items[0],true)}</article>:
      state.status==='error'?<div><p role="status">{tr(t('अहिले विचार खुल्न सकेन।','The reflection couldn’t load.'))}</p><button className="outline" type="button" onClick={retry}>{tr(t('फेरि खोल्नुहोस्','Try again'))}</button></div>:
        <p>{state.status==='loading'?tr(t('बिहानको विचार खुल्दैछ…','Loading Morning Thought…')):tr(t('यहाँ प्रत्येक बिहान फरक कोणबाट सोच्न एउटा प्रश्न राखिनेछ।','A short reflection and one open question will appear here each morning.'))}</p>}
    {items.length>1&&<details className={styles.archive}><summary>{tr(t('अघिल्ला विचारहरू','Earlier reflections'))}</summary>
      {items.slice(1).map(item=><details key={item.id}><summary lang="ne">{item.title_ne}</summary>{thought(item,false)}</details>)}
    </details>}
  </section>;
}
