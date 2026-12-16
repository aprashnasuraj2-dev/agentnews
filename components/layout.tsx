'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useCallback,useSyncExternalStore} from 'react';
import {useEdition} from './preferences';
import {useResource} from './resource';
import {api} from '@/lib/api';
import {categories,text} from '@/lib/types';
import {labels,route,ui} from '@/lib/i18n';
import {dates} from '@/lib/dates';
import {LanguageSwitcher} from './article-edition-switch';
import {BRAND_NAME} from '@/lib/brand.js';
import {InstallAppLink} from './install-app';
import masthead from './masthead.module.css';
const t=text;
function Wordmark(){return <span className={masthead.identity}><svg viewBox="0 0 100 100" className={masthead.mark} aria-hidden="true"><rect width="100" height="100" rx="20" fill="#101d31"/><path d="M18 57l21-26 13 15 13-22 17 33" fill="none" stroke="#f7f4ed" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M23 71h54m-54 11h32" stroke="#ff7890" strokeWidth="6" strokeLinecap="round"/></svg><span className={masthead.name}>{BRAND_NAME}</span></span>}
const subscribeClock=(cb:()=>void)=>{const timer=setInterval(cb,60000);return()=>clearInterval(timer)};const clock=()=>Math.floor(Date.now()/60000)*60000;
function UtilityBar(){
 const {lang,pref,t:tr}=useEdition();
 const now=useSyncExternalStore(subscribeClock,clock,()=>Date.UTC(2026,11,16));
 const d=dates(new Date(now),lang,pref.neDigits);
 return <div className={'utility '+masthead.dateline}><div className="shell utility-inner"><span>{d.bs} {tr(t('वि.सं.','BS'))} <span aria-hidden="true">·</span> {d.ad}</span><div className={masthead.utilityActions}><Link href={route(lang,'methodology')}>{tr(t('सम्पादकीय विधि','Editorial standards'))}</Link><InstallAppLink/></div></div></div>;
}
function LiveTicker(){const {lang,t:tr}=useEdition();const load=useCallback((signal:AbortSignal)=>api.stories({pageSize:4},signal),[]);const {state}=useResource(load,()=>false);const rows=state.status==='success'&&state.data.items.length?state.data.items:[];return <div className="ticker shell"><b>{rows.length?tr(t('ताजा विश्लेषण','Latest analyses')):tr(t('समाचारकक्ष','Newsroom'))}</b>{rows.length?rows.map(s=><Link key={s.id} href={route(lang,'story/'+s.id)}><span lang="ne">{s.headline.ne}</span></Link>):<span className="muted">{tr(t('प्रकाशित प्रत्यक्ष विश्लेषणको प्रतीक्षा।','Waiting for live published analyses.'))}</span>}</div>}
export function Masthead(){
 const {lang,t:tr,pref,update}=useEdition();const path=usePathname();
 const home=/^\/(?:ne|en)\/?$/.test(path);
 const arena=/^\/(?:ne|en)\/arena\/?$/.test(path);
 const links=[{path:'',label:ui.home},...categories.map(c=>({path:'category/'+c,label:labels[c]})),
 {path:'market',label:t('बजार तथ्याङ्क','Market data')},{path:'fun',label:ui.fun},{path:'cartoon',label:ui.cartoon},
 {path:'literature',label:t('साहित्य · आजको कविता','Literature')},{path:'abstract',label:t('विचार प्रयोग','Abstract Articles')},
 {path:'arena',label:ui.arena},
 {path:'predictions',label:t('पूर्वानुमानको समीक्षा','Prediction ledger')},{path:'debate-court',label:t('बहस कक्ष','Debate court')}];
 const primaryPaths=new Set(['','category/national','category/international','category/economy','literature','abstract']);
 const selected=(url:string,section:string)=>path.replace(/\/$/,'')===url.replace(/\/$/,'')||
  (['literature','abstract'].includes(section)&&path.startsWith(url+'/'));
 const navLink=(x:typeof links[number],close=false)=>{const url=route(lang,x.path);return <Link key={x.path} href={url} aria-current={selected(url,x.path)?'page':undefined} onClick={close?e=>{const details=e.currentTarget.closest('details');if(details)details.open=false}:undefined}>{tr(x.label)}</Link>};
 return <>
   <a className="skip" href="#main">{tr(t('मुख्य सामग्रीमा जानुहोस्','Skip to content'))}</a>
   <UtilityBar/>
   <header className={'masthead shell '+masthead.compact}>
    <Link href={route(lang)} className="brand"><Wordmark/><span className="tagline">{tr(t('खबर, दोस्रो दृष्टिकोणसहित।','News, with a second opinion.'))}</span></Link>
    <div className={'headtools '+masthead.findTools}><Link className="quiet-button" href={route(lang,'search')}>{tr(ui.search)} ↗</Link><Link className="quiet-button" href={route(lang,'saved')}>{tr(ui.saved)}</Link></div>
    <div className={'headtools right-tools '+masthead.controls}>
     <LanguageSwitcher path={path}/><button className="quiet-button" onClick={()=>update({theme:pref.theme==='dark'?'light':'dark'})} aria-label={tr(t('रङ योजना बदल्नुहोस्','Toggle color theme'))} aria-pressed={pref.theme==='dark'}>{pref.theme==='dark'?'☀':'☾'}</button>
     <button className="quiet-button" aria-pressed={pref.neDigits} aria-label={(pref.neDigits?'१२३':'123')+' · '+tr(t('अङ्कको शैली बदल्नुहोस्','Toggle numeral style'))} onClick={()=>update({neDigits:!pref.neDigits})}>{pref.neDigits?'१२३':'123'}</button>
     <Link href={route(lang,'digest')} className="primary">{tr(ui.subscribe)}</Link>
    </div>
   </header>
   <div className={'dhaka-rule '+masthead.weave} aria-hidden="true"/>
   <nav className="navigation" aria-label={tr(t('समाचारका विषय','News categories'))}><div className={'shell '+masthead.navigation}>
    <div className={'nav-track '+masthead.primary}>{links.filter(x=>primaryPaths.has(x.path)).map(x=>navLink(x))}</div>
    <details className={masthead.more} onKeyDown={e=>{if(e.key==='Escape'&&e.currentTarget.open){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus()}}}>
     <summary>{tr(t('सबै विषय','All topics'))}</summary><div className={masthead.menu}>{links.filter(x=>!primaryPaths.has(x.path)).map(x=>navLink(x,true))}<Link href={route(lang,'saved')} onClick={e=>{const details=e.currentTarget.closest('details');if(details)details.open=false}}>{tr(ui.saved)}</Link></div>
    </details>
   </div></nav>
   {/^\/(?:ne|en)\/story\//.test(path)&&<LiveTicker/>}
   {!home&&<div className={'shell demo-banner '+masthead.disclosure} role="note"><span>{tr(t('सम्पादकीय विश्लेषण','Editorial analysis'))}</span> {arena?tr(t('प्रकाशित कामको अभिलेख र सांकेतिक दृश्य अलग छन्।','Recorded publications and the illustrated scene are separate.')):tr(t('समाचारको मूल स्रोत खोल्नुहोस्; एआई विश्लेषणलाई स्रोतभन्दा अलग रूपमा पढ्नुहोस्।','Open the original sources; read AI analysis separately from source reporting.'))}</div>}
 </>;
}
export function Footer(){const {lang,t:tr}=useEdition();const links=[['about',t('हाम्रो बारेमा','About')],['methodology',ui.methodology],['literature',t('साहित्य','Literature')],['outlets',ui.outlets],['fact-check',ui.fact],['corrections',ui.corrections],['privacy',t('गोपनीयता','Privacy')],['contact',t('सम्पर्क','Contact')],['digest',ui.subscribe]] as const;return <footer><div className="shell footer-grid"><div><Wordmark/><p>{tr(t('तथ्य, सन्दर्भ र फरक दृष्टिकोण।','Evidence, context and independent perspectives.'))}</p><p className="muted">{tr(t('एआई-सहायित सम्पादकीय विश्लेषण · मूल रिपोर्टका लागि स्रोत लिंक खोल्नुहोस्।','AI-assisted editorial analysis · open source links for original reporting.'))}</p></div><nav aria-label={tr(t('थप जानकारी','More information'))}>{links.map(([path,label])=><Link key={path} href={route(lang,path)}>{tr(label)}</Link>)}</nav><p className="muted">© {BRAND_NAME} · {tr(t('नेपाली समाचार, विचार र साहित्य','Nepali news, perspectives and literature'))}</p></div></footer>}
