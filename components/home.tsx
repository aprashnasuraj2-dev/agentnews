'use client';

import Link from 'next/link';
import {useCallback} from 'react';
import {useEdition} from './preferences';
import {StoryCard} from './editorial';
import {LazyNewsroomArena} from './lazy-newsroom-arena';
import {frontPage} from '@/lib/discovery';
import {PoemHome} from './literature';
import {ResourceView,useResource} from './resource';
import {api} from '@/lib/api';
import {categories,text as t,type Story} from '@/lib/types';
import {labels,numeral,route,ui} from '@/lib/i18n';
import styles from './home.module.css';

const desks=[
  ['local',t('दोलखा सेवा सूचना','Dolakha service updates'),t('सडक, स्वास्थ्य र सार्वजनिक सेवा','Roads, health and public services')],
  ['literature',t('साहित्य','Literature'),t('कविता र साहित्यिक रचना','Poems and literary writing')],
  ['debate-court',t('आलोचक अदालत','Debate court'),t('प्रमाणमा आधारित बहस','Evidence-led debate')],
  ['forgotten',t('बिर्सिएका खबर','Forgotten stories'),t('घोषणापछिका प्रश्न','What happened after the headlines')],
  ['predictions',t('आलोचकको रिपोर्ट कार्ड','Prediction ledger'),t('पूर्वानुमान र तिनको समीक्षा','Forecasts and their outcomes')],
  ['cartoon',t('कार्टुन','Cartoon'),t('चित्रमा सम्पादकीय दृष्टिकोण','An editorial perspective in pictures')],
  ['fun',t('व्यङ्ग्य','Satire'),t('हास्य र आलोचना','Humour and criticism')],
  ['briefing',t('श्रव्य समाचार सार','Audio briefing'),t('समाचार सुन्नुहोस्','Listen to a news briefing')],
  ['my-feed',t('मेरो समाचार','My feed'),t('आफूले रोजेका विषय','Topics you follow')],
  ['digest',ui.subscribe,t('दैनिक र साप्ताहिक समाचार सार','Daily and weekly news digests')],
] as const;

function Headlines({items}:{items:Story[]}){
  const {lang,t:tr,pref}=useEdition();
  return <ol className={styles.headlines}>{items.map((story,index)=><li key={story.id}>
    <span className={styles.sequence} aria-hidden="true">{numeral(String(index+1).padStart(2,'0'),pref.neDigits)}</span>
    <div>
      <p className={styles.kicker}>{tr(labels[story.category])}{story.demo?' · '+tr(ui.demo):story.launch?' · '+tr(t('प्रारम्भिक सम्पादकीय','Launch editorial')):''}</p>
      <h3><Link href={route(lang,'story/'+story.id)}><span lang="ne">{story.headline.ne}</span></Link></h3>
    </div>
  </li>)}</ol>;
}

function Edition({items}:{items:Story[]}){
  const {t:tr}=useEdition();
  const selected=frontPage(items);
  if(!selected)return null;
  const {lead,latest,more}=selected;
  return <>
    <section className={styles.front} aria-labelledby="edition-heading">
      <header className={styles.edition}>
        <p className={styles.kicker}>{tr(t('नेपाल संस्करण','Nepal edition'))}</p>
        <h1 id="edition-heading">{tr(t('समाचार र विश्लेषण','News and analysis'))}</h1>
        <p>{tr(t('मुख्य खबर, मूल स्रोत र फरक दृष्टिकोण।','Top stories, original sources and different perspectives.'))}</p>
      </header>
      <div className={styles.frontGrid}>
        <div className={styles.lead}>
          <p className={styles.leadLabel}>{tr(t('सम्पादकीय प्राथमिकता','Editorial lead'))}</p>
          <StoryCard story={lead} variant="hero" showPreview={false}/>
          <p className={styles.leadNote}>{tr(t('समाचारको ताजापन, सार्वजनिक महत्त्व र उपलब्ध स्रोत हेरेर मुख्य खबर छानिन्छ।','Lead selection considers recency, public relevance and available sources.'))}</p>
        </div>
        {latest.length>0&&<aside className={styles.latest} aria-labelledby="latest-heading">
          <h2 id="latest-heading">{tr(t('पछिल्ला खबर','Latest stories'))}</h2>
          <Headlines items={latest}/>
        </aside>}
      </div>
    </section>
    {more.length>0&&<section className={styles.section} aria-labelledby="more-heading">
      <h2 id="more-heading">{tr(t('थप समाचार','More stories'))}</h2>
      <div className={styles.more}>{more.map(story=><StoryCard key={story.id} story={story}/>)}</div>
    </section>}
  </>;
}

export function Home(){
  const {lang,t:tr}=useEdition();
  const load=useCallback((signal:AbortSignal)=>api.stories({page:1,pageSize:18,sort:'latest'},signal),[]);
  const {state,retry}=useResource(load,()=>false);
  return <div className={styles.home}>
    <ResourceView state={state} retry={retry}>{page=>{
      const ids=new Set<string>();
      const items=page.items.filter(story=>{
        if(ids.has(story.id))return false;
        ids.add(story.id);
        return true;
      });
      return items.length?<Edition items={items}/>:<div className="resource-state" role="status">{tr(t('अहिले प्रकाशित समाचार उपलब्ध छैनन्।','No published stories are available yet.'))}</div>;
    }}</ResourceView>
    <section className={styles.section} aria-labelledby="browse-edition-heading">
      <h2 id="browse-edition-heading">{tr(t('विषयअनुसार पढ्नुहोस्','Browse by topic'))}</h2>
      <ul className={styles.topics}>{categories.map(category=><li key={category}><Link href={route(lang,category==='market'?'market':'category/'+category)}>{tr(labels[category])}</Link></li>)}</ul>
    </section>
    <section className={styles.section} aria-label={tr(ui.arena)}>
      <div className={styles.room}><LazyNewsroomArena mini/><Link className={styles.roomLink} href={route(lang,'arena')}>{tr(t('समाचारकक्ष खोल्नुहोस्','Open the newsroom'))} <span aria-hidden="true">→</span></Link></div>
    </section>
    <div className={styles.poem}><PoemHome/></div>
    <section className={styles.section} aria-labelledby="explore-edition-heading">
      <h2 id="explore-edition-heading">{tr(t('आलोचकमा थप पढ्नुहोस्','Explore Aalochak'))}</h2>
      <ul className={styles.desks}>{desks.map(([path,label,description])=><li key={path}><Link href={route(lang,path)}><strong>{tr(label)}</strong><span>{tr(description)}</span></Link></li>)}</ul>
    </section>
  </div>;
}
