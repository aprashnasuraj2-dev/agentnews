'use client';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {useCallback,useState,useSyncExternalStore} from 'react';
import {useEdition} from './preferences';
import {ResourceView,useResource} from './resource';
import {abstractPath,emptyAbstract,emptyAbstractList,loadAbstract,loadAbstractList,type AbstractTeaser} from '@/lib/abstract-articles';
import {getAbstractShelf} from '@/lib/api';
import {kathmanduDay} from '@/lib/dates';
import {numeral} from '@/lib/i18n';
import {text as t} from '@/lib/types';
import styles from './abstract-articles.module.css';

const label=t('Abstract Articles · विचार प्रयोग','Abstract Articles');
const subscribe=()=>()=>{};
const currentDay=()=>kathmanduDay(new Date());
const groupDate=(date:string,lang:'ne'|'en')=>new Intl.DateTimeFormat(lang==='ne'?'ne-NP':'en-GB',{dateStyle:'long',timeZone:'Asia/Kathmandu',numberingSystem:'latn'}).format(new Date(date+'T12:00:00+05:45'));
function DateCredit({item,reader=false}:{item:AbstractTeaser;reader?:boolean}){
  const {lang,t:tr,pref}=useEdition();
  const stamp=new Date(item.published_at*1000);
  const formatter=new Intl.DateTimeFormat(lang==='ne'?'ne-NP':'en-GB',{dateStyle:'long',timeStyle:'short',timeZone:'Asia/Kathmandu',numberingSystem:'latn'});
  const model=item.editorial_credit;
  return <div className={styles.meta}>
    <time dateTime={stamp.toISOString()}>{numeral(formatter.format(stamp),pref.neDigits)} {tr(t('नेपाल समय','Nepal time'))}</time>
    {reader&&<><span lang="ne">{item.byline_ne||'NepaliAiAgent सम्पादकीय डेस्क'}</span><span>{model||tr(t('एआई-सहायित · ठ्याक्कै मोडेल उपलब्ध छैन','AI-assisted · exact model not available'))}</span></>}
  </div>;
}
export function AbstractShelf(){
  const {lang,t:tr}=useEdition();
  const {state}=useResource(getAbstractShelf,emptyAbstractList);
  const items=state.status==='success'||state.status==='offline'?state.data||[]:[];
  return <section className={styles.shelf} aria-labelledby="abstract-home-heading">
    <div className={styles.shelfHead}><h2 id="abstract-home-heading">{tr(label)}</h2><Link href={abstractPath(lang)}>{tr(t('निबन्धहरू पढ्नुहोस्','Read the essays'))} <span aria-hidden="true">→</span></Link></div>
    {items.length>0?<div className={styles.grid}>{items.slice(0,2).map(item=><TeaserCard key={item.id} item={item}/>)}</div>:<p>{tr(t('दैनिकीका परिचित कुरालाई फरक कोणबाट जाँच्ने मौलिक नेपाली निबन्ध।','Original Nepali essays that test familiar ideas from an unfamiliar angle.'))}</p>}
  </section>;
}
function TeaserCard({item}:{item:AbstractTeaser}){
  const {lang}=useEdition();
  return <article className={styles.card}>
    <p className={styles.theme} lang="ne">{item.theme_ne}</p>
    <h3><Link href={abstractPath(lang,item.id)} lang="ne">{item.title_ne}</Link></h3>
    <p className={styles.dek} lang="ne">{item.dek_ne}</p>
    <DateCredit item={item}/>
  </article>;
}
export function AbstractArchive(){
  const {lang,t:tr,pref}=useEdition();
  const today=useSyncExternalStore(subscribe,currentDay,()=>null);
  const {state,retry}=useResource(loadAbstractList,emptyAbstractList);
  return <div className={styles.archive}>
    <header className={styles.intro}><p className={styles.theme}>{tr(t('मौलिक निबन्ध · समाचार होइन','Original essays · not news reports'))}</p><h1>{tr(label)}</h1><p>{tr(t('एउटा ठोस उदाहरण, एउटा बलियो प्रतिवाद र आफैँलाई सोध्न मिल्ने प्रश्न। हरेक दिन नेपाल समयअनुसार दुई विचार प्रयोगको लक्ष्य।','A concrete example, a serious counterargument and a question worth testing. The aim is two thought experiments each Nepal day.'))}</p>{lang==='en'&&<p className={styles.notice}>These essays are written in Nepali.</p>}</header>
    <ResourceView state={state} retry={retry}>{items=>{
      const groups=new Map<string,AbstractTeaser[]>();
      for(const item of items){const group=groups.get(item.published_date)||[];group.push(item);groups.set(item.published_date,group)}
      return Array.from(groups,([day,group])=><section className={styles.day} key={day} aria-labelledby={'abstract-day-'+day}>
        <h2 id={'abstract-day-'+day}>{day===today?tr(t('आजका निबन्ध','Today’s essays')):numeral(groupDate(day,lang),pref.neDigits)}</h2>
        <div className={styles.grid}>{group.map(item=><TeaserCard key={item.id} item={item}/>)}</div>
      </section>);
    }}</ResourceView>
  </div>
}
export function AbstractReader(){
  const {lang,t:tr}=useEdition();const id=useSearchParams().get('id')||'';
  const [copy,setCopy]=useState('');
  const load=useCallback((signal:AbortSignal)=>loadAbstract(id,signal),[id]);const {state,retry}=useResource(load,emptyAbstract);
  return <div className={styles.archive}>
    <Link href={abstractPath(lang)} className={styles.back}>← {tr(label)}</Link>
    {state.status==='empty'?<p role="status" className="resource-state">{tr(t('यो निबन्ध भेटिएन।','This essay was not found.'))}</p>:<ResourceView state={state} retry={retry}>{item=>item&&<article className={styles.reader}>
      <header className={styles.intro}>
        <p className={styles.theme}>{tr(t('मौलिक निबन्ध · समाचार होइन','Original essay · not a news report'))} <span lang="ne"> · {item.theme_ne}</span></p>
        <h1 lang="ne">{item.title_ne}</h1>
        <p className={styles.readerDek} lang="ne">{item.dek_ne}</p>
        <DateCredit item={item} reader/>
      </header>
      {lang==='en'&&<p className={styles.notice}>This essay is in Nepali; an English translation isn’t available.</p>}
      <div className={styles.body} lang="ne">{item.paragraphs_ne.map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div>
      <section className={styles.question}><h2>{tr(t('सोच्नुपर्ने एउटा प्रश्न','One question to consider'))}</h2><p lang="ne">{item.question_ne}</p></section>
      <button className="outline" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(abstractPath(lang,item.id),location.origin).href);setCopy(tr(t('लिङ्क प्रतिलिपि भयो।','Link copied.')))}catch{setCopy(tr(t('ब्राउजरको ठेगाना प्रतिलिपि गर्नुहोस्।','Copy the URL from your browser.')))}}}>{tr(t('निबन्धको लिङ्क प्रतिलिपि','Copy essay link'))}</button>
      <p role="status" className={styles.copy}>{copy}</p>
    </article>}</ResourceView>}
  </div>;
}
