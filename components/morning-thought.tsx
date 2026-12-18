'use client';
import {useCallback} from 'react';
import {useEdition} from './preferences';
import {useResource} from './resource';
import {numeral} from '@/lib/i18n';
import {text as t} from '@/lib/types';
import styles from './morning-thought.module.css';

type Thought = {id:string;day:string;title_ne:string;thought_ne:string;question_ne:string;published_at:number;editorial_credit?:string};
const isEmpty=(items:Thought[])=>items.length===0;
function isThought(value:unknown):value is Thought{
  if(!value||typeof value!=='object')return false;
  const x=value as Partial<Thought>;
  return typeof x.id==='string'&&/^morning_\d{8}$/.test(x.id)&&typeof x.day==='string'&&typeof x.title_ne==='string'&&typeof x.thought_ne==='string'&&typeof x.question_ne==='string'&&typeof x.published_at==='number'&&Number.isFinite(x.published_at);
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
      <p lang="ne">{item.thought_ne}</p>
      <p className={styles.question} lang="ne">{item.question_ne}</p>
      <p className={styles.meta}><time dateTime={published.toISOString()}>{numeral(stamp.format(published),pref.neDigits)} {tr(t('नेपाल समय','Nepal time'))}</time>{typeof item.editorial_credit==='string'&&<span>{item.editorial_credit}</span>}</p>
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
