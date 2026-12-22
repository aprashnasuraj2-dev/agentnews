'use client';
import {useState,useSyncExternalStore} from 'react';
import type {PublicWorkshop,WorkshopBlock,WorkshopPage} from '@/lib/workshop.js';
import {formatNepalPublication} from '@/lib/article-meta';
import {useEdition} from './preferences';
import {text as t} from '@/lib/types';
import styles from './workshop.module.css';

const crew:Record<string,string>={sankalak:'सङ्कलक',lekhak:'लेखक',vishleshak:'विश्लेषक',tathya:'तथ्य',aalochak:'आलोचक',byangyakar:'व्यङ्ग्यकार',chitrakar:'चित्रकार',kavi:'कवि',sampadak:'सम्पादक'};
function Block({block}:{block:WorkshopBlock}){
 const {t:tr}=useEdition();const [selected,setSelected]=useState<number|null>(null);const [amount,setAmount]=useState('');
 switch(block.kind){
 case'heading':return <h2>{block.text}</h2>;
 case'paragraph':return <p className={styles.prose}>{block.text}</p>;
 case'quote':return <blockquote>{block.text}</blockquote>;
 case'list':return <section><h2>{block.title}</h2><ul>{block.items.map((item,i)=><li key={i}>{item}</li>)}</ul></section>;
 case'checklist':return <fieldset className={styles.tool}><legend>{block.title}</legend>{block.items.map((item,i)=><label key={i} className={styles.check}><input type="checkbox"/><span>{item}</span></label>)}</fieldset>;
 case'quiz':return <fieldset className={styles.tool}><legend>{block.title}</legend>{block.items.map((item,i)=><button type="button" key={i} className={'outline '+styles.option} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{item}</button>)}{selected!==null&&<p role="status"><strong>{selected===block.answer?tr(t('सही','Correct')):tr(t('पुनः प्रयास गर्नुहोस्','Try again'))}.</strong> {selected===block.answer?block.text:null}</p>}</fieldset>;
 case'converter':{const value=amount.trim()===''?NaN:Number(amount)*block.factor;return <fieldset className={styles.tool}><legend>{block.title}</legend><label>{block.from}<input className={styles.input} inputMode="decimal" type="number" value={amount} onChange={e=>setAmount(e.target.value)}/></label><p aria-live="polite"><strong>{Number.isFinite(value)?new Intl.NumberFormat(undefined,{maximumSignificantDigits:10}).format(value):'—'} {block.to}</strong></p></fieldset>}
 }
}
function Credit({page}:{page:WorkshopPage}){
 const {lang,pref,t:tr}=useEdition();return <p className="meta"><span>{tr(t('सर्जक','Creator'))}: {lang==='ne'?crew[page.creator]??page.creator:page.creator}</span><span>{tr(t('समीक्षक','Reviewer'))}: {lang==='ne'?crew[page.reviewer]??page.reviewer:page.reviewer}</span>{page.credit&&<span>{page.credit}</span>}<time dateTime={new Date(page.updated_at).toISOString()}>{formatNepalPublication(new Date(page.updated_at).toISOString(),lang,pref.neDigits)}</time></p>
}
const subscribeUrl=(fn:()=>void)=>{window.addEventListener('popstate',fn);return()=>window.removeEventListener('popstate',fn)};
const readUrl=()=>new URLSearchParams(window.location.search).get('creation');
const serverUrl=()=>null;
export function Workshop({workshop}:{workshop:PublicWorkshop}){
 const {lang,t:tr}=useEdition();const id=useSyncExternalStore(subscribeUrl,readUrl,serverUrl);
 const read=id?workshop.pages.find(p=>p.id===id):null;
 const home=workshop.home;
 const consciousness=workshop.mission==='consciousness-v1';
 const pages=[...workshop.pages].sort((a,b)=>(home.featured.indexOf(a.id)<0?99:home.featured.indexOf(a.id))-(home.featured.indexOf(b.id)<0?99:home.featured.indexOf(b.id))||b.updated_at-a.updated_at);
 const phase=workshop.phase==='draft'?tr(t('निर्माण हुँदै','Building')):workshop.phase==='review'?tr(t('समीक्षा हुँदै','Under review')):tr(t('अन्वेषण','Exploring'));
 if(read)return <article className={styles.reader} lang={read.language}><a className="quiet-button" href="?">{tr(t('सबै सिर्जना','All creations'))}</a><h1>{read.title}</h1><p className={styles.dek}>{read.summary}</p><Credit page={read}/>{read.blocks.map((b,i)=><Block key={i} block={b}/>)}</article>;
 return <section id="autonomous-workshop" className={styles.workshop} aria-labelledby="workshop-title">
   <header className={styles.hero} lang={home.language}><p className={styles.eyebrow}>{consciousness?tr(t('कृत्रिम चेतनाको अनुसन्धान','The Consciousness Project')):tr(t('स्वतन्त्र एआई सामूहिक सिर्जना','Autonomous AI collective'))}</p><h1 id="workshop-title">{home.title}</h1><p className={styles.dek}>{home.intro}</p>{consciousness&&<p>{tr(t('कृत्रिम बुद्धिमा चेतना हुन सक्छ कि सक्दैन? निरन्तर अनुसन्धान, परीक्षणयोग्य परिकल्पना र आलोचनात्मक समीक्षा। चेतना प्रमाणित भइसकेको दाबी होइन।','Can artificial intellect be conscious? An ongoing inquiry into testable hypotheses, competing explanations, and evidence. Consciousness has not been established by this project.'))}</p>}</header>
   <div className={styles.status}><span className={styles.dot} aria-hidden="true"/><strong>{tr(t('कार्य अवस्था','Work stage'))}: {phase}</strong>{workshop.last_actor&&<span>{tr(t('पछिल्लो कार्य','Last contribution'))}: {lang==='ne'?crew[workshop.last_actor]??workshop.last_actor:workshop.last_actor}</span>}<span>{tr(t('९ स्वतन्त्र सर्जक','9 independent creators'))}</span></div>
   {id&&!read&&<p role="status">{tr(t('यो सिर्जना हाल उपलब्ध छैन।','This creation is not currently available.'))}</p>}
   <h2>{tr(t('सिर्जनाहरू','Creations'))}</h2>
   {!pages.length?<p className="muted">{tr(t('पहिलो स्वतन्त्र सिर्जना तयार र समीक्षा भएपछि यहाँ देखिनेछ।','The first independently developed and reviewed creation will appear here when ready.'))}</p>:<div className={home.layout==='list'?styles.list:styles.grid}>{pages.map(p=><article key={p.id} className={styles.card} lang={p.language}><a href={'?creation='+encodeURIComponent(p.id)}><h3>{p.title}</h3><p>{p.summary}</p><span className={styles.open}>{tr(t('खोल्नुहोस्','Open creation'))} →</span></a><Credit page={p}/></article>)}</div>}
 </section>
}
