'use client';

import Link from 'next/link';
import {useCallback,useMemo,useSyncExternalStore,type ReactNode} from 'react';
import {useEdition} from './preferences';
import {ResourceView,useResource} from './resource';
import {StoryCard} from './editorial';
import {api} from '@/lib/api';
import {formatNepalPublication} from '@/lib/article-meta';
import {categories,text as t,type Category,type Query,type Story} from '@/lib/types';
import {labels,numeral,route,ui} from '@/lib/i18n';
import {searchFromUrl,searchToUrl} from '@/lib/discovery';
import styles from './browse.module.css';

const filterEvent='aalochak-search-changed';
const subscribe=(fn:()=>void)=>{window.addEventListener('popstate',fn);window.addEventListener(filterEvent,fn);return ()=>{window.removeEventListener('popstate',fn);window.removeEventListener(filterEvent,fn)}};
const currentSearch=()=>window.location.search;
const defaultSearch=()=>'';
const neverEmpty=()=>false;

function DeskStory({story,lead=false}:{story:Story;lead?:boolean}){
 const {lang,t:tr,pref}=useEdition();
 const sources=story.sourceCount??story.sources.length;
 return <article data-desk-story={story.id} className={lead?styles.leadStory:styles.story}>
  <p className={styles.storyMeta}><time dateTime={story.date}>{formatNepalPublication(story.date,lang,pref.neDigits)}</time> · {tr(t('नेपाल समय','Nepal time'))}{sources>0&&<> · {numeral(sources,pref.neDigits)} {tr(ui.sources)}</>}</p>
  {lead?<h2><Link href={route(lang,'story/'+story.id)} lang="ne">{story.headline.ne}</Link></h2>:<h3><Link href={route(lang,'story/'+story.id)} lang="ne">{story.headline.ne}</Link></h3>}
  {story.summary.ne&&<p className={styles.summary} lang="ne">{story.summary.ne}</p>}
 </article>;
}

export function Browse({category,beforeResults}:{category?:Category;beforeResults?:ReactNode}){
 const {lang,t:tr,pref,toggleFollow}=useEdition();
 const raw=useSyncExternalStore(subscribe,currentSearch,defaultSearch);
 const query=useMemo(()=>searchFromUrl(raw,category),[raw,category]);
 const update=(nextQuery:Query)=>{const next=searchToUrl(window.location.href,nextQuery,category);window.history.replaceState(window.history.state,'',next);window.dispatchEvent(new Event(filterEvent));};
 const patch=(p:Partial<Query>)=>update({...query,page:1,...p});
 const reset=()=>update({category,pageSize:9});
 const load=useCallback((signal:AbortSignal)=>api.browse(query,signal),[query]);
 const {state,retry}=useResource(load,neverEmpty);
 const available=state.status==='success'||state.status==='offline'?state.data:undefined;
 const hasFilters=Boolean(query.search||query.edition||query.outlet||query.days||query.maxFraming||(!category&&query.category));
 const title=category?labels[category]:query.edition==='nepal'?t('नेपालका खबर','Nepal news'):query.edition==='world'?t('विश्वका खबर','World news'):ui.search;

 return <section className={styles.page}>
   <header className={styles.header}>
    <p className={styles.kicker}>{tr(category?t('समाचारका विषय','News desk'):t('प्रकाशित समाचारको खोजी','Published story archive'))}</p>
    <h1>{tr(title)}</h1>
    {category&&<p>{tr(t('यस विषयका प्रकाशित समाचार र विश्लेषण।','Published reporting and analysis from this desk.'))}</p>}
    {category&&<button type="button" className="outline" aria-pressed={pref.followed.includes(category)} onClick={()=>toggleFollow(category)}>{pref.followed.includes(category)?'✓ ':''}{tr(t('विषय पछ्याउनुहोस्','Follow topic'))}</button>}
   </header>
   {category&&<nav className={styles.desks} aria-label={tr(t('समाचारका विषयमा जानुहोस्','Browse news desks'))}>
    {categories.map(c=><Link key={c} href={route(lang,'category/'+c)} aria-current={c===category?'page':undefined}>{tr(labels[c])}</Link>)}
   </nav>}
   {beforeResults}
   <div className={styles.filterRow}>
    <label>{tr(ui.search)}<input type="search" maxLength={160} value={query.search??''} onChange={e=>patch({search:e.target.value})}/></label>
    <label>{tr(t('समयावधि','Edition range'))}<select value={query.days??''} onChange={e=>patch({days:Number(e.target.value)||undefined})}><option value="">{tr(t('सबै मिति','All dates'))}</option><option value="1">{tr(t('पछिल्लो दिन','Last day'))}</option><option value="3">{tr(t('पछिल्ला तीन दिन','Last 3 days'))}</option></select></label>
    <label>{tr(t('क्रम','Sort'))}<select value={query.sort??'latest'} onChange={e=>patch({sort:e.target.value as Query['sort']})}><option value="latest">{tr(t('नयाँ','Latest'))}</option><option value="coverage">{tr(t('धेरै स्रोत','Most covered'))}</option><option value="controversy">{tr(t('धेरै बहस','Most controversial'))}</option></select></label>
   </div>
   <details className={styles.advanced} open={query.edition||query.outlet||query.maxFraming||(!category&&query.category)?true:undefined}>
    <summary>{tr(t('थप छनोट','More filters'))}</summary>
    <div className={styles.filterRow}>
     <label>{tr(t('भौगोलिक खण्ड','Geographic edition'))}<select value={query.edition??''} onChange={e=>patch({edition:e.target.value==='nepal'||e.target.value==='world'?e.target.value:undefined})}><option value="">{tr(t('सबै खण्ड','All editions'))}</option><option value="nepal">{tr(t('नेपाल','Nepal'))}</option><option value="world">{tr(t('विश्व','World'))}</option></select></label>
     {!category&&<label>{tr(t('विषय','Category'))}<select value={query.category??''} onChange={e=>patch({category:e.target.value as Category||undefined})}><option value="">{tr(t('सबै','All'))}</option>{categories.map(c=><option key={c} value={c}>{tr(labels[c])}</option>)}</select></label>}
     <label>{tr(ui.sources)}<select value={query.outlet??''} onChange={e=>patch({outlet:e.target.value||undefined})}><option value="">{tr(t('सबै','All'))}</option>{query.outlet&&!available?.outlets.includes(query.outlet)&&<option value={query.outlet}>{query.outlet}</option>}{available?.outlets.map(o=><option key={o} value={o}>{o}</option>)}</select></label>
     <label>{tr(t('दृष्टिकोण','Framing'))}<select value={query.maxFraming??''} onChange={e=>patch({maxFraming:e.target.value?Number(e.target.value):undefined})}><option value="">{tr(t('सबै','All'))}</option><option value="50">{tr(t('मध्यमसम्म','Up to medium'))}</option></select></label>
    </div>
   </details>
   {hasFilters&&<button type="button" className="outline" onClick={reset}>{tr(t('फिल्टर हटाउनुहोस्','Clear filters'))}</button>}
   <ResourceView state={state} retry={retry}>{data=>{
    const p=data.page;
    if(!p.total)return <div className={styles.empty} role="status">
     <p><strong>{tr(category&&!data.deskCount?t('यो विषयमा प्रकाशित समाचार छैन।','No published stories in this desk.'):ui.empty)}</strong></p>
     {hasFilters&&data.deskCount>0&&<p>{tr(t('सबै उपलब्ध समाचार हेर्न फिल्टर हटाउनुहोस्।','Clear filters to see all available stories.'))}</p>}
     {category&&<Link href={route(lang,'search')}>{tr(t('सम्पूर्ण समाचार खोज्नुहोस्','Search all published news'))} →</Link>}
    </div>;
    const first=category&&p.page===1&&p.items.length>0?p.items[0]:undefined;
    return <>
     <p className={styles.count} role="status">{numeral(p.total,pref.neDigits)} {tr(t('प्रकाशित समाचार','published stories'))}{category&&!hasFilters&&data.deskLatest&&<> · {tr(t('पछिल्लो प्रकाशन','Latest published'))}: <time dateTime={data.deskLatest}>{formatNepalPublication(data.deskLatest,lang,pref.neDigits)}</time></>}</p>
     {category?<>{first&&<DeskStory story={first} lead/>}<div className={styles.storyGrid}>{(first?p.items.slice(1):p.items).map(s=><DeskStory key={s.id} story={s}/>)}</div></>:<div className="story-grid">{p.items.map(s=><StoryCard key={s.id} story={s}/>)}</div>}
     {p.pages>1&&<div className="pagination"><button type="button" className="outline" disabled={p.page<=1} onClick={()=>patch({page:p.page-1})}>{tr(ui.previous)}</button><span>{numeral(p.page,pref.neDigits)} / {numeral(p.pages,pref.neDigits)}</span><button type="button" className="outline" disabled={p.page>=p.pages} onClick={()=>patch({page:p.page+1})}>{tr(ui.next)}</button></div>}
    </>;
   }}</ResourceView>
 </section>;
}
