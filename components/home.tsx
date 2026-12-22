'use client';

import Image from 'next/image';
import Link from 'next/link';
import {Fragment,useCallback,useEffect,useReducer,type ReactNode} from 'react';
import {useEdition} from './preferences';
import {HOMEPAGE_LEAD_MAX_AGE_MS,newspaperFrontPage} from '@/lib/news-edition';
import {socialImagePath} from '@/lib/social-preview.js';
import {editorialFormatLabel} from '@/lib/editorial-handoff';
import {formatNepalPublication} from '@/lib/article-meta';
import {PoemHome} from './literature';
import {HomeArena} from './home-arena';
import {MorningThought} from './morning-thought';
import {AbstractShelf} from './abstract-articles';
import {Workshop} from './workshop';
import workshopStyles from './workshop.module.css';
import {ResourceView,useResource} from './resource';
import {api} from '@/lib/api';
import {text as t,type Category,type Story} from '@/lib/types';
import {labels,route,ui} from '@/lib/i18n';
import styles from './home.module.css';

const links=[
  ['debate-court',t('बहस कक्ष','Debate court'),t('प्रमाणमा आधारित बहस','Evidence-led debate')],
  ['predictions',t('पूर्वानुमानको समीक्षा','Prediction ledger'),t('पूर्वानुमान र तिनको नतिजा','Forecasts and their outcomes')],
  ['briefing',t('श्रव्य समाचार सार','Audio briefing'),t('समाचार सुन्नुहोस्','Listen to the news')],
  ['my-feed',t('मेरो समाचार','My feed'),t('आफूले रोजेका विषय','Topics you follow')],
  ['digest',ui.subscribe,t('दैनिक र साप्ताहिक समाचार सार','Daily and weekly news digests')],
] as const;

const scopeLabels={nepal:t('नेपाल','Nepal'),world:t('विश्व','World')};
const deskRoute=(c:Category)=>'category/'+c;

function StoryDate({story}:{story:Story}){
  const {lang,pref}=useEdition();
  return <time dateTime={story.date}>{formatNepalPublication(story.date,lang,pref.neDigits)}</time>;
}
function StoryHeadline({story}:{story:Story}){
  const {lang}=useEdition();
  return <Link href={route(lang,'story/'+story.id)}><span lang="ne">{story.headline.ne}</span></Link>;
}
function HeadlineList({items}:{items:Story[]}){
  const {t:tr}=useEdition();
  return <ul className={styles.headlines}>{items.map(story=><li key={story.id} data-story={story.id}><StoryHeadline story={story}/>{story.scope==='cross-border'&&<span className={styles.scopeTag}>{tr(t('नेपाल–विश्व','Nepal–world'))}</span>}</li>)}</ul>;
}
function Lead({story,first=false}:{story:Story;first?:boolean}){
  const {t:tr}=useEdition();
  const outlet=story.sources[0]?.outletName,format=editorialFormatLabel(story.editorialFormat);
  return <article data-story={story.id} className={styles.lead}>
    <p className={styles.leadKicker}>{tr(labels[story.category])}{format?' · '+tr(format):''}{story.scope==='cross-border'?' · '+tr(t('नेपाल–विश्व','Nepal–world')):''}</p>
    <h3><StoryHeadline story={story}/></h3>
    <p className={styles.leadSummary} lang="ne">{story.summary.ne}</p>
    <p className={styles.leadMeta}>{outlet&&<span>{outlet}</span>}{outlet&&<span aria-hidden="true">·</span>}<StoryDate story={story}/></p>
    <figure className={styles.leadArt}>
      <Image src={socialImagePath(story)} width={1200} height={630} alt="" sizes="(max-width: 690px) 30vw, 50vw" loading={first?'eager':'lazy'}/>
      <figcaption>{tr(t('सम्पादकीय चित्र','Editorial illustration'))}</figcaption>
    </figure>
  </article>;
}
function DeskShelf({category,stories,state,available}:{category:Category;stories:Story[];state:string;available:number}){
  const {lang,t:tr}=useEdition();
  const [lead,...others]=stories;
  return <section id={'desk-'+category} data-desk={category} className={styles.shelf} aria-labelledby={'desk-title-'+category}>
    <header className={styles.shelfHeader}><h3 id={'desk-title-'+category}>{tr(labels[category])}</h3><Link href={route(lang,deskRoute(category))} aria-label={tr(t(labels[category].ne+'का थप समाचार','More from '+labels[category].en))}>{tr(t('थप','More'))} <span aria-hidden="true">→</span></Link></header>
    {lead?<article data-story={lead.id} className={styles.shelfLead}><h4><StoryHeadline story={lead}/></h4><p lang="ne">{lead.summary.ne}</p><StoryDate story={lead}/></article>:<p className={styles.empty}>{tr(state==='loading'?t('प्रकाशित खबर खुल्दैछ…','Loading published stories…'):state==='error'?t('अहिले खबर खुल्न सकेन।','Stories couldn’t load right now.'):available>0?t('यस विषयका खबर माथि समेटिएका छन्। थपका लागि विषयको पृष्ठ खोल्नुहोस्।','Coverage from this desk is already shown above. Open the desk for more.'):t('यस संस्करणमा यस विषयको नयाँ खबर छैन।','There is no new story for this desk in this edition.'))}</p>}
    {others.length>0&&<HeadlineList items={others}/>}
  </section>;
}

export function Home(){
  const {lang,t:tr}=useEdition();
  const load=useCallback((signal:AbortSignal)=>api.stories({page:1,pageSize:120,sort:'latest'},signal),[]);
  const {state,retry}=useResource(load,()=>false);
  const page=state.status==='success'||state.status==='offline'?state.data:undefined;
  const [,refreshLeadSelection]=useReducer((n:number)=>n+1,0);
  const edition=newspaperFrontPage(page?.items??[]);
  const nextLeadExpiry=Math.min(...edition.editions.flatMap(({lead})=>
    lead?[Date.parse(lead.date)+HOMEPAGE_LEAD_MAX_AGE_MS+1]:[]));
  useEffect(()=>{
    if(!Number.isFinite(nextLeadExpiry))return;
    const timer=window.setTimeout(refreshLeadSelection,Math.max(0,nextLeadExpiry-Date.now()));
    return ()=>window.clearTimeout(timer);
  },[nextLeadExpiry]);
  const counts=new Map<string,number>();for(const s of page?.items??[])counts.set(s.category,(counts.get(s.category)||0)+1);
  const design=page?.siteDesign;
  const blockOrder=(design?.order??['morning','arena','culture','abstract']).filter(id=>id!==design?.hidden);
  const blocks:Record<string,ReactNode>={morning:<MorningThought/>,arena:<HomeArena/>,culture:<section className={styles.culture} id="edition-culture" aria-label={tr(t('साहित्य र सिर्जना','Literature and creativity'))}>
      <div className={styles.poem}><PoemHome compact/></div>
      <aside className={styles.creative} aria-labelledby="creative-edition-heading">
        <h2 id="creative-edition-heading">{tr(t('सिर्जना','Creative desk'))}</h2>
        <Link href={route(lang,'fun')}><strong>{tr(ui.fun)}</strong><span>{tr(t('हास्य र आलोचना। समाचार होइन।','Humour and criticism, not news.'))}</span></Link>
        <Link href={route(lang,'cartoon')}><strong>{tr(ui.cartoon)}</strong><span>{tr(t('चित्रमा सम्पादकीय दृष्टिकोण','An editorial perspective in pictures'))}</span></Link>
      </aside>
    </section>,abstract:<AbstractShelf/>};
  const headingLang=design?.language=== 'ne'||design?.language==='en'?design.language:lang;
  const archive=<div className={styles.home}>
    <header className={styles.edition}>
      <div className={styles.issue}><span className={styles.kicker}>{tr(t('मुखपृष्ठ','Front page'))}</span><h1 lang={headingLang}>{design?.headline?.[headingLang]??(headingLang==='ne'?'समाचार र विश्लेषण':'News and analysis')}</h1></div>
      <p><span>{tr(t('एआई सम्पादकीय विश्लेषण','Editorial analysis'))}</span> <span aria-hidden="true">·</span> {tr(t('मूल स्रोतसहित','Original sources linked'))}</p>
    </header>
    {!page&&<ResourceView state={state} retry={retry}>{()=>null}</ResourceView>}
    {page&&!edition.hasStories&&<div className="resource-state" role="status">{tr(t('अहिले प्रकाशित समाचार उपलब्ध छैनन्।','No published stories are available yet.'))}</div>}
    {page&&state.status==='offline'&&<p className="offline-note" role="status">{tr(ui.offline)}</p>}
    <div className={styles.frontGrid}>
      {edition.editions.map(({scope,lead,latest})=><section key={scope} className={styles.editionColumn} aria-labelledby={'edition-'+scope} data-edition={scope}>
        <header><h2 id={'edition-'+scope}>{tr(scopeLabels[scope])}</h2><Link href={route(lang,'search')+'?edition='+scope} aria-label={tr(t(scopeLabels[scope].ne+'का थप खबर','More news from '+scopeLabels[scope].en))}>{tr(t('थप खबर','More news'))} <span aria-hidden="true">→</span></Link></header>
        {lead?<Lead story={lead} first={scope==='nepal'}/>:<p className={styles.empty}>{tr(state.status==='loading'?t('मुख्य खबर खुल्दैछ…','Loading the lead story…'):t('यस खण्डमा पछिल्ला दुई घण्टामा मुख्य खबरका लागि योग्य समाचार छैन।','No story from the past two hours qualifies to lead this edition.'))}</p>}
        {latest.length>0&&<div className={styles.wire}><h3 className={styles.latestLabel}>{tr(t('पछिल्ला खबर','Latest stories'))}</h3><HeadlineList items={latest}/></div>}
      </section>)}
    </div>
    {blockOrder.slice(0,2).map(id=><Fragment key={id}>{blocks[id]}</Fragment>)}
    {edition.other.length>0&&<section className={styles.other} aria-labelledby="edition-other"><h2 id="edition-other">{tr(t('थप खबर','Other headlines'))}</h2><HeadlineList items={edition.other}/></section>}
    {blockOrder.slice(2).map(id=><Fragment key={id}>{blocks[id]}</Fragment>)}
    <section className={styles.section} aria-labelledby="browse-edition-heading">
      <header className={styles.deskTitle}><p className={styles.kicker}>{tr(t('डेस्कबाट','From the desks'))}</p><h2 id="browse-edition-heading">{tr(t('समाचारका विषय','News desks'))}</h2></header>
      <ul className={styles.topics}>{edition.desks.map(({category})=><li key={category}><a href={'#desk-'+category}>{tr(labels[category])}</a></li>)}</ul>
      <div className={styles.shelfGrid}>{edition.desks.map(d=><DeskShelf key={d.category} {...d} state={state.status} available={counts.get(d.category)||0}/>)}</div>
    </section>
    <section className={styles.section} aria-labelledby="explore-edition-heading">
      <h2 id="explore-edition-heading">{tr(t('थप पढ्नुहोस्','Keep reading'))}</h2>
      <ul className={styles.desks}>{links.map(([path,label,description])=><li key={path}><Link href={route(lang,path)}><strong>{tr(label)}</strong><span>{tr(description)}</span></Link></li>)}</ul>
    </section>
  </div>;
  if(page?.workshop?.enabled)return <><Workshop workshop={page.workshop}/><details className={workshopStyles.archive} open={page.workshop.home.archive==='open'||undefined}><summary>{tr(t('पुरानो समाचार र साहित्य','News and literature archive'))}</summary>{archive}</details></>;
  return archive;
}
