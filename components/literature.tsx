'use client';

import Link from 'next/link';
import {motion,useReducedMotion} from 'framer-motion';
import {useCallback,useEffect,useId,useRef,useState,useSyncExternalStore,type CSSProperties} from 'react';
import {useEdition} from './preferences';
import {ResourceView,useResource} from './resource';
import {SectionHead} from './editorial';
import {text as t,type Language,type Page} from '@/lib/types';
import {stories} from '@/lib/data/stories';
import {route,numeral,ui} from '@/lib/i18n';
import {themes,moods,themeNames,moodNames,kaviGuardrails,poems,createPoemApi,kathmanduPoemDate,getNextPoem,poemReleaseTime,type Poem,type PoemMood,type PoemTheme,type ArchiveQuery} from '@/lib/literature';
import styles from './literature.module.css';

const serverDay='2026-12-15';
const subscribeClock=(notify:()=>void)=>{const timer=setInterval(notify,1000);return()=>clearInterval(timer)};
const currentSecond=()=>Math.floor(Date.now()/1000)*1000;
const currentDay=()=>kathmanduPoemDate();
const emptyPoem=(p:Poem|null)=>p===null;
const emptyPage=(_p:Page<Poem>)=>false;
const readKey='aalochak-poem-collection-v1';
const storageEvent='aalochak-poem-collection';
const readSaved=()=>{try{return localStorage.getItem(readKey)??'[]'}catch{return '[]'}};
function subscribeSaved(notify:()=>void){window.addEventListener('storage',notify);window.addEventListener(storageEvent,notify);return()=>{window.removeEventListener('storage',notify);window.removeEventListener(storageEvent,notify)}}
function useCollection(){
  const snapshot=useSyncExternalStore(subscribeSaved,readSaved,()=>'[]');
  let ids:string[]=[];
  try{const parsed:unknown=JSON.parse(snapshot);if(Array.isArray(parsed))ids=parsed.filter((x):x is string=>typeof x==='string'&&poems.some(p=>p.id===x))}catch{}
  function toggle(id:string){try{const next=ids.includes(id)?ids.filter(x=>x!==id):[id,...ids];localStorage.setItem(readKey,JSON.stringify(next));window.dispatchEvent(new Event(storageEvent));return true}catch{return false}}
  return {ids,toggle};
}
function useDay(){return useSyncExternalStore(subscribeClock,currentDay,()=>serverDay)}
function dayClock(day:string){return ()=>Date.parse(day+'T12:00:00+05:45')}
function formatDate(day:string,lang:Language,digits:boolean){
  return numeral(new Intl.DateTimeFormat(lang==='ne'?'ne-NP':'en-GB',{dateStyle:'long',timeZone:'Asia/Kathmandu',numberingSystem:'latn'}).format(new Date(day+'T12:00:00+05:45')),digits);
}
function MountainRule(){return <svg className={styles.mountains} viewBox="0 0 480 48" aria-hidden="true"><path d="M0 43L46 30 77 37 122 7 156 30 185 19 223 40 282 3 322 31 360 22 402 39 447 25 480 43M122 7L130 23 140 19 156 30M282 3L288 22 301 17 322 31" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg>}
function Attribution({poem}:{poem:Poem}){
  const {lang,t:tr,pref}=useEdition();
  return <div className={styles.attribution}><span className={styles.demo}>DEMO DATA</span><span>{tr(t('एआईद्वारा रचित मौलिक कविता','AI-written original poem'))}</span><time dateTime={poem.date}>{formatDate(poem.date,lang,pref.neDigits)}</time></div>
}
export function KaviPolicy(){
  const {t:tr}=useEdition();
  return <section className={styles.policy}><h2>{tr(t('कवि एजेन्टको साहित्यिक आचारसंहिता','Kavi Agent literary guardrails'))}</h2><p>{tr(t('कवि एजेन्टले समाचारको तथ्य दोहोर्‍याउने होइन, त्यसका व्यापक मानवीय विषयबाट स्वतन्त्र कविता सिर्जना गर्ने उद्देश्य राख्छ। नमुनामा पहिल्यै रचिएका कविताको दैनिक प्रकाशन अनुकरण हुन्छ; प्रत्यक्ष एआई सिर्जना हुँदैन।','Kavi Agent is intended to create independent poetry inspired by broad human themes, not restate news facts. This demo schedules prewritten poems; no live inference takes place.'))}</p><ul>{kaviGuardrails.map(item=><li key={item.en}>{tr(item)}</li>)}</ul></section>
}
function Countdown(){
  const {t:tr,pref}=useEdition();
  const now=useSyncExternalStore(subscribeClock,currentSecond,()=>Date.parse(serverDay+'T12:00:00+05:45'));
  const next=getNextPoem(now);
  if(!next)return <p className={styles.countdown}>{tr(t('नमुना प्रकाशन तालिका सकिएको छ। सङ्ग्रहमा प्रकाशित कविता पढ्न सकिन्छ।','The demo publication schedule has ended. Published poems remain in the archive.'))}</p>;
  const seconds=Math.max(0,Math.ceil((poemReleaseTime(next)-now)/1000));
  const value=[Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
  return <p className={styles.countdown}>{tr(t('अर्को कविता प्रकाशन हुन','Next poem in'))} <strong className={styles.clock}>{numeral(value,pref.neDigits)}</strong> <span>NPT</span></p>
}
function LiteratureLinks(){
  const {lang,t:tr}=useEdition();
  return <nav className={styles.links} aria-label={tr(t('साहित्यका पृष्ठ','Literature navigation'))}><Link className="outline" href={route(lang,'literature')}>{tr(t('आजको कविता','Poem of the day'))}</Link><Link className="outline" href={route(lang,'literature/archive')}>{tr(t('कविता सङ्ग्रह','Archive'))}</Link><Link className="outline" href={route(lang,'literature/collection')}>{tr(t('मेरो कविता सङ्ग्रह','My collection'))}</Link></nav>
}
function Excerpt({poem}:{poem:Poem}){
  const {lang,t:tr}=useEdition();
  return <article className={styles.excerpt}><Attribution poem={poem}/><div className={styles.theme}>{tr(themeNames[poem.theme])} · {tr(moodNames[poem.mood])}</div><h3 lang="ne">{poem.titleNe}</h3>{lang==='en'&&<p lang="en" className={styles.translationTitle}>{poem.titleEn}</p>}<div className={styles.excerptLines} lang="ne">{poem.linesNe.filter(Boolean).slice(0,4).map((line,i)=><p key={i}>{line}</p>)}</div><Link className="primary" href={route(lang,'literature/'+poem.id)}>{tr(t('पूरा कविता पढ्नुहोस्','Read full poem'))} →</Link></article>
}
function NoDailyPoem(){
  const {lang,t:tr}=useEdition();
  return <div className="resource-state"><p>{tr(t('आजका लागि नयाँ नमुना कविता छैन।','No new demo poem is scheduled for today.'))}</p><Link className="outline" href={route(lang,'literature/archive')}>{tr(t('प्रकाशित कविता पढ्नुहोस्','Read published poems'))}</Link></div>
}
export function PoemHome(){
  const {t:tr}=useEdition();
  const day=useDay();
  const load=useCallback((signal:AbortSignal)=>createPoemApi(dayClock(day)).today(signal),[day]);
  const {state,retry}=useResource(load,emptyPoem);
  return <section><SectionHead title={t('साहित्य · आजको कविता','Literature · Poem of the day')} href="literature"/><div className={styles.homeCard}><MountainRule/>{state.status==='empty'?<NoDailyPoem/>:<ResourceView state={state} retry={retry}>{poem=>poem?<Excerpt poem={poem}/>:<NoDailyPoem/>}</ResourceView>}<Countdown/><p className={styles.kaviCredit}>{tr(t('कवि एजेन्ट · स्वतन्त्र साहित्यिक स्वर','Kavi Agent · an independent literary voice'))}</p></div></section>
}
type Display='ne'|'en'|'both';
function Verses({poem,display,size,reveal,animate=true}:{poem:Poem;display:Display;size:number;reveal:number;animate?:boolean}){
  const reduced=useReducedMotion();
  const editions:Language[]=display==='both'?['ne','en']:[display];
  return <div className={styles.verses} style={{'--verse-size':size+'px'} as CSSProperties}>{editions.map(language=>{
    const lines=language==='ne'?poem.linesNe:poem.linesEn;
    return <section className={styles.verseEdition} key={language} lang={language} aria-label={language==='ne'?'नेपाली कविता':'English translation'}>{display==='both'&&<h3 className={styles.translationTitle}>{language==='ne'?'मूल नेपाली कविता':'English translation'}</h3>}<div key={reveal}>{lines.map((line,i)=>line?<motion.p key={i} className={styles.line} initial={animate&&!reduced?{opacity:0,y:3}:false} animate={{opacity:1,y:0}} transition={{duration:reduced||!animate?0:.32,delay:reduced||!animate?0:i*.11}}>{line}</motion.p>:<div key={i} className={styles.stanzaBreak} aria-hidden="true"/>)}</div></section>
  })}</div>
}
type AudioStatus='idle'|'speaking'|'paused'|'finished'|'unavailable'|'error';
const voiceSubscribe=(fn:()=>void)=>{if(typeof speechSynthesis==='undefined')return()=>{};speechSynthesis.addEventListener('voiceschanged',fn);return()=>speechSynthesis.removeEventListener('voiceschanged',fn)};
const voiceSnapshot=()=>typeof speechSynthesis==='undefined'?'':speechSynthesis.getVoices().map(v=>v.voiceURI+'|'+v.lang).join(';');
function Listen({poem,language}:{poem:Poem;language:Language}){
  const {t:tr}=useEdition();
  const [status,setStatus]=useState<AudioStatus>('idle');
  const [rate,setRate]=useState(.85);
  const active=useRef<SpeechSynthesisUtterance|null>(null);
  useSyncExternalStore(voiceSubscribe,voiceSnapshot,()=>'');
  useEffect(()=>()=>{if(active.current&&typeof speechSynthesis!=='undefined'){active.current.onend=null;active.current.onerror=null;speechSynthesis.cancel();active.current=null}},[]);
  function stop(){if(active.current){active.current.onend=null;active.current.onerror=null;active.current=null}if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();setStatus('idle')}
  function play(){
    if(typeof speechSynthesis==='undefined'){setStatus('unavailable');return}
    const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().split('-')[0]===language);
    if(!voice){setStatus('unavailable');return}
    stop();
    const utterance=new SpeechSynthesisUtterance((language==='ne'?poem.linesNe:poem.linesEn).join('\n'));
    utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=rate;
    active.current=utterance;
    utterance.onend=()=>{if(active.current===utterance){active.current=null;setStatus('finished')}};
    utterance.onerror=()=>{if(active.current===utterance){active.current=null;setStatus('error')}};
    try{speechSynthesis.speak(utterance);setStatus('speaking')}catch{active.current=null;setStatus('error')}
  }
  function pause(){if(status==='speaking'){speechSynthesis.pause();setStatus('paused')}else if(status==='paused'){speechSynthesis.resume();setStatus('speaking')}}
  const busy=status==='speaking'||status==='paused';
  const messages:Record<AudioStatus,ReturnType<typeof t>>={idle:t('उपकरणको आवाज प्रयोग हुन्छ।','Uses your device’s speech voice.'),speaking:t('कविता सुनाइँदैछ।','Reading aloud.'),paused:t('पाठ रोकिएको छ।','Playback paused.'),finished:t('कविता पाठ सकियो।','Reading completed.'),unavailable:t('यस भाषाको आवाज उपलब्ध छैन। लिखित कविता माथि पढ्न सक्नुहुन्छ।','A voice for this language is unavailable. You can read the poem above.'),error:t('आवाज चलाउन सकिएन। फेरि प्रयास गर्नुहोस् वा कविता पढ्नुहोस्।','Audio failed. Try again or read the poem above.')};
  return <section className={styles.listen}><h2>{tr(t('कविता सुन्नुहोस्','Listen to the poem'))}</h2><div className="controls"><button className="primary" onClick={play} disabled={busy}>{tr(t('सुन्नुहोस्','Listen'))} · {language==='ne'?'नेपाली':'English'}</button><button className="outline" onClick={pause} disabled={!busy}>{status==='paused'?tr(t('जारी राख्नुहोस्','Resume')):tr(t('रोक्नुहोस्','Pause'))}</button><button className="outline" disabled={!busy} onClick={stop}>{tr(t('बन्द गर्नुहोस्','Stop'))}</button><label>{tr(t('गति','Speed'))} <select value={rate} disabled={busy} onChange={e=>setRate(Number(e.target.value))}>{[.7,.85,1,1.15].map(v=><option key={v} value={v}>{v}×</option>)}</select></label></div><p className="muted" role="status">{tr(messages[status])}</p></section>
}
async function makeShareCard(poem:Poem,language:Language):Promise<Blob>{
  await document.fonts.ready;
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas unavailable');
  const css=getComputedStyle(document.documentElement);
  const serif=css.getPropertyValue(language==='ne'?'--font-ne-serif':'--font-serif').trim()||'serif';
  const sans=css.getPropertyValue(language==='ne'?'--font-ne-sans':'--font-sans').trim()||'sans-serif';
  ctx.fillStyle='#f7f4ed';ctx.fillRect(0,0,1200,630);
  ctx.strokeStyle='#b51030';ctx.lineWidth=3;ctx.strokeRect(26,26,1148,578);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#76520b';ctx.font='22px '+sans;ctx.fillText(language==='ne'?'आलोचक साहित्य · कवि एजेन्ट':'AALOCHAK LITERATURE · KAVI AGENT',600,65);
  ctx.strokeStyle='#8b9992';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(110,118);for(const [x,y] of [[210,99],[300,116],[400,75],[475,112],[550,95],[650,118],[770,72],[860,110],[960,94],[1090,118]])ctx.lineTo(x,y);ctx.stroke();
  const title=language==='ne'?poem.titleNe:poem.titleEn;
  let titleSize=48;ctx.font='bold '+titleSize+'px '+serif;while(ctx.measureText(title).width>1000&&titleSize>20){titleSize-=2;ctx.font='bold '+titleSize+'px '+serif}
  ctx.fillStyle='#101d31';ctx.fillText(title,600,170);
  const source=(language==='ne'?poem.linesNe:poem.linesEn).filter(Boolean).slice(0,4);
  function wrap(line:string){const out:string[]=[];let current='';for(const word of line.split(/\s+/)){const candidate=current?current+' '+word:word;if(current&&ctx!.measureText(candidate).width>1000){out.push(current);current=word}else current=candidate}if(current)out.push(current);return out}
  let font=36;ctx.font=font+'px '+serif;let lines=source.flatMap(wrap);while(lines.length*font*1.6>280&&font>18){font-=2;ctx.font=font+'px '+serif;lines=source.flatMap(wrap)}
  const gap=font*1.6,first=355-(lines.length-1)*gap/2;
  lines.forEach((line,i)=>ctx.fillText(line,600,first+i*gap));
  ctx.fillStyle='#526071';ctx.font='19px '+sans;ctx.fillText('AI-written original poem · DEMO DATA · '+poem.date,600,565);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image export failed')),'image/png'));
}
function PoemActions({poem,language}:{poem:Poem;language:Language}){
  const {t:tr}=useEdition();
  const {ids,toggle}=useCollection();
  const [reaction,setReaction]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const reactions=[['moved',t('मन छोयो','Moved')],['thoughtful',t('सोच्न बाध्य बनायो','Thoughtful')],['hopeful',t('आशा जाग्यो','Hopeful')]] as const;
  const content=[language==='ne'?poem.titleNe:poem.titleEn,...(language==='ne'?poem.linesNe:poem.linesEn),'AI-written original poem · DEMO DATA · '+poem.date].join('\n');
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setNotice(tr(t('प्रतिलिपि भयो।','Copied.')))}catch{setNotice(tr(t('प्रतिलिपि गर्न सकिएन। कविता छानेर आफैँ प्रतिलिपि गर्न सक्नुहुन्छ।','Copy unavailable. Select the poem text to copy it manually.')))}}
  async function card(){
    setBusy(true);
    try{
      const blob=await makeShareCard(poem,language);
      const url=URL.createObjectURL(blob);
      const anchor=document.createElement('a');anchor.href=url;anchor.download=poem.id+'-'+language+'.png';
      document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setNotice(tr(t('साझा गर्न मिल्ने चित्र तयार भयो।','Share card downloaded.')));
    }catch{setNotice(tr(t('चित्र बनाउन सकिएन।','Unable to create the share card.')))}finally{setBusy(false)}
  }
  return <section className={styles.actions}><h2>{tr(t('यो कविताले तपाईंलाई कस्तो अनुभूति दियो?','How did this poem make you feel?'))}</h2><div className="controls">{reactions.map(([id,label])=><button className="outline" key={id} aria-pressed={reaction===id} onClick={()=>setReaction(old=>old===id?'':id)}>{tr(label)}{reaction===id?' ✓':''}</button>)}</div><div className="controls"><button className="outline" aria-pressed={ids.includes(poem.id)} onClick={()=>setNotice(toggle(poem.id)?tr(ids.includes(poem.id)?t('सङ्ग्रहबाट हटाइयो।','Removed from collection.'):t('मेरो सङ्ग्रहमा सुरक्षित भयो।','Saved to my collection.')):tr(t('सुरक्षित गर्न सकिएन।','Unable to save.')))}>{tr(t('मेरो सङ्ग्रहमा राख्नुहोस्','Save to my collection'))}{ids.includes(poem.id)?' ✓':''}</button><button className="outline" onClick={()=>void copy(content)}>{tr(t('कविता प्रतिलिपि','Copy poem'))}</button><button className="outline" onClick={()=>void copy(location.origin+'/ne/literature/'+poem.id)}>{tr(t('साझा लिङ्क','Copy share link'))}</button><button className="outline" onClick={()=>void card()} disabled={busy}>{busy?tr(t('चित्र बन्दैछ','Creating card')):tr(t('साझा चित्र डाउनलोड','Download share card'))}</button></div><p className="muted">{tr(t('साझा चित्र: पहिलो चार पङ्क्ति, शीर्षक, मिति र एआई परिचयसहित १२०० × ६३० PNG।','Share image: 1200 × 630 PNG with four opening lines, title, date and AI attribution.'))}</p><p role="status" className="muted">{notice}</p></section>
}
function Reader({poem,daily}:{poem:Poem;daily:boolean}){
  const {lang,t:tr,pref}=useEdition();
  const [display,setDisplay]=useState<Display>('ne');
  const [size,setSize]=useState(25);
  const [reveal,setReveal]=useState(0);
  const [reading,setReading]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const opener=useRef<HTMLButtonElement>(null);
  const slider=useId(),heading=useId();
  const language:Language=display==='en'?'en':'ne';
  function close(){dialog.current?.close();setReading(false);opener.current?.focus()}
  function open(){if(!dialog.current)return;try{dialog.current.showModal();setReading(true)}catch{setReading(false)}}
  const related=stories.filter(s=>poem.inspiredByStoryIds.includes(s.id));
  return <article className={styles.reader}><header className={styles.poemHeader}><MountainRule/><Attribution poem={poem}/><p className={styles.theme}>{tr(themeNames[poem.theme])} · {tr(moodNames[poem.mood])}</p><h1 id={heading} lang={language}>{language==='ne'?poem.titleNe:poem.titleEn}</h1>{display==='both'&&<p className={styles.translationTitle} lang="en">{poem.titleEn}</p>}<p className={styles.kaviCredit}>{tr(t('कवि एजेन्ट v1.0 · पूर्वरचित नमुना','Kavi Agent v1.0 · prewritten demo'))}</p>{daily&&<Countdown/>}</header><div className={styles.toolbar}><div className="controls" role="group" aria-label={tr(t('कविताको भाषा','Poem language'))}>{(['ne','en','both'] as const).map(value=><button className="outline" key={value} aria-pressed={display===value} onClick={()=>{setDisplay(value);setReveal(n=>n+1)}}>{value==='ne'?'नेपाली':value==='en'?'English':tr(t('दुवै','Both'))}</button>)}</div><label className={styles.fontControl} htmlFor={slider}>{tr(t('अक्षरको आकार','Font size'))} · {numeral(size,pref.neDigits)}px<input id={slider} type="range" min={18} max={36} value={size} onChange={e=>setSize(Number(e.target.value))}/></label><div className="controls"><button ref={opener} className="outline" onClick={open} aria-expanded={reading}>{tr(t('पठन मोड','Reading mode'))}</button><button className="outline" onClick={()=>setReveal(n=>n+1)}>{tr(t('पङ्क्ति पुनः देखाउनुहोस्','Replay line reveal'))}</button></div></div><Verses poem={poem} display={display} size={size} reveal={reveal}/><dialog ref={dialog} className={styles.readingDialog} aria-label={tr(t('शान्त पठन मोड','Distraction-free reading mode'))} onCancel={e=>{e.preventDefault();close()}} onClose={()=>{setReading(false);opener.current?.focus()}}><div className={styles.dialogInner}><button className="outline" onClick={close}>{tr(t('पठन मोडबाट बाहिरिनुहोस्','Exit reading mode'))} · Esc</button><MountainRule/><Attribution poem={poem}/><h2 className={styles.readingTitle} lang={language}>{language==='ne'?poem.titleNe:poem.titleEn}</h2>{reading&&<Verses poem={poem} display={display} size={size} reveal={0} animate={false}/>}</div></dialog><Listen key={poem.id+language} poem={poem} language={language}/><PoemActions poem={poem} language={language}/><section className={styles.note}><h2>{tr(t('यो कविता किन?','Why this poem?'))}</h2><p>{tr(poem.inspiration)}</p><p className="muted">{tr(t('प्रेरणाका काल्पनिक समाचार विषय','Related fictional news themes'))}</p><ul>{related.map(s=><li key={s.id}><Link href={route(lang,'story/'+s.id)}>{tr(s.headline)} →</Link></li>)}</ul></section><details className={styles.note}><summary>{tr(t('कविको टिप्पणी · बिम्ब र प्रतीक','Poet’s note · imagery and symbolism'))}</summary><p>{tr(poem.poetNote)}</p></details><KaviPolicy/></article>
}
function Calendar({day,selected,onSelect}:{day:string;selected:string;onSelect:(date:string)=>void}){
  const {lang,t:tr,pref}=useEdition();
  const [month,setMonth]=useState(()=>day.slice(0,7));
  const [year,monthNumber]=month.split('-').map(Number);
  const first=new Date(Date.UTC(year,monthNumber-1,1));
  const days=new Date(Date.UTC(year,monthNumber,0)).getUTCDate();
  const slots=Array.from({length:Math.ceil((first.getUTCDay()+days)/7)*7},(_,i)=>i-first.getUTCDay()+1);
  const available=new Set(poems.filter(p=>p.date<day).map(p=>p.date));
  const week=Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(lang==='ne'?'ne-NP':'en-GB',{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2026,11,6+i))));
  function shift(n:number){setMonth(new Date(Date.UTC(year,monthNumber-1+n,1)).toISOString().slice(0,7))}
  return <section className={styles.calendar}><div className={styles.calendarHead}><button className="outline" onClick={()=>shift(-1)} aria-label={tr(t('अघिल्लो महिना','Previous month'))}>‹</button><h3>{numeral(new Intl.DateTimeFormat(lang==='ne'?'ne-NP':'en-GB',{month:'long',year:'numeric',timeZone:'UTC',numberingSystem:'latn'}).format(first),pref.neDigits)}</h3><button className="outline" onClick={()=>shift(1)} aria-label={tr(t('अर्को महिना','Next month'))}>›</button></div><table><caption className="sr-only">{tr(t('प्रकाशित कविताका मिति','Published poem dates'))}</caption><thead><tr>{week.map((w,i)=><th key={i} scope="col">{w}</th>)}</tr></thead><tbody>{Array.from({length:slots.length/7},(_,row)=><tr key={row}>{slots.slice(row*7,row*7+7).map((n,col)=>{if(n<1||n>days)return <td key={col}/>;const date=month+'-'+String(n).padStart(2,'0');return <td key={col}>{available.has(date)?<button className={styles.calendarDay} aria-pressed={selected===date} aria-label={formatDate(date,lang,pref.neDigits)} onClick={()=>onSelect(selected===date?'':date)}>{numeral(n,pref.neDigits)}</button>:<span className={styles.unavailableDay}>{numeral(n,pref.neDigits)}</span>}</td>})}</tr>)}</tbody></table><p className="muted">{tr(t('चिन्ह लगाइएका मितिमा कविता प्रकाशित छन्।','Marked dates have published poems.'))}</p></section>
}
function Archive({collection}:{collection:boolean}){
  const {lang,t:tr,pref}=useEdition();
  const day=useDay();
  const {ids}=useCollection();
  const savedKey=collection?JSON.stringify(ids):'';
  const [query,setQuery]=useState<ArchiveQuery>({});
  const load=useCallback((signal:AbortSignal)=>createPoemApi(dayClock(day)).archive({...query,...(collection?{ids:JSON.parse(savedKey) as string[]}: {})},signal),[day,query,collection,savedKey]);
  const {state,retry}=useResource(load,emptyPage);
  const patch=(p:Partial<ArchiveQuery>)=>setQuery(old=>({...old,page:1,...p}));
  return <section className={styles.archive}><h1>{tr(collection?t('मेरो कविता सङ्ग्रह','My poetry collection'):t('कविता सङ्ग्रह','Poetry archive'))}</h1><LiteratureLinks/><div className={styles.filters}><label>{tr(t('विषय','Theme'))}<select value={query.theme??''} onChange={e=>patch({theme:e.target.value as PoemTheme||undefined})}><option value="">{tr(t('सबै','All'))}</option>{themes.map(value=><option key={value} value={value}>{tr(themeNames[value])}</option>)}</select></label><label>{tr(t('भाव','Mood'))}<select value={query.mood??''} onChange={e=>patch({mood:e.target.value as PoemMood||undefined})}><option value="">{tr(t('सबै','All'))}</option>{moods.map(value=><option key={value} value={value}>{tr(moodNames[value])}</option>)}</select></label><button className="outline" onClick={()=>setQuery({})}>{tr(t('फिल्टर हटाउनुहोस्','Clear filters'))}</button></div>{!collection&&<Calendar day={day} selected={query.date??''} onSelect={date=>patch({date:date||undefined})}/>}<ResourceView state={state} retry={retry}>{page=>page.total===0?<div className="resource-state"><p>{tr(collection?t('यस छनोटमा सुरक्षित कविता छैन।','No saved poems match this selection.'):ui.empty)}</p><button className="outline" onClick={()=>setQuery({})}>{tr(t('फिल्टर हटाउनुहोस्','Clear filters'))}</button>{collection&&<Link className="outline" href={route(lang,'literature')}>{tr(t('आजको कविता','Poem of the day'))}</Link>}</div>:<><p className="muted">{numeral(page.total,pref.neDigits)} {tr(t('कविता','poems'))}</p><div className={styles.archiveGrid}>{page.items.map(poem=><Excerpt key={poem.id} poem={poem}/>)}</div><div className="pagination"><button className="outline" disabled={page.page<=1} onClick={()=>patch({page:page.page-1})}>{tr(ui.previous)}</button><span>{numeral(page.page,pref.neDigits)} / {numeral(page.pages,pref.neDigits)}</span><button className="outline" disabled={page.page>=page.pages} onClick={()=>patch({page:page.page+1})}>{tr(ui.next)}</button></div></>}</ResourceView><KaviPolicy/></section>
}
function PoemPage({id}:{id?:string}){
  const {t:tr}=useEdition();
  const day=useDay();
  const load=useCallback((signal:AbortSignal)=>{const api=createPoemApi(dayClock(day));return id?api.byId(id,signal):api.today(signal)},[day,id]);
  const {state,retry}=useResource(load,emptyPoem);
  return <section className={styles.literature}><p className={styles.sectionLabel}>{tr(t('साहित्य · आजको कविता','Literature · Poem of the day'))}</p><LiteratureLinks/>{state.status==='empty'?<><NoDailyPoem/><Countdown/><KaviPolicy/></>:<ResourceView state={state} retry={retry}>{poem=>poem?<Reader key={poem.id} poem={poem} daily={!id}/>:<NoDailyPoem/>}</ResourceView>}</section>
}
export function Literature({section='today'}:{section?:string}){return section==='archive'||section==='collection'?<Archive key={section} collection={section==='collection'}/>:<PoemPage id={section==='today'?undefined:section}/>}
