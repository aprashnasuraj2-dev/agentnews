'use client';
import Link from 'next/link';
import {useEdition} from './preferences';
import {usePublishedStories} from './published-stories';
import {ResourceView} from './resource';
import {route} from '@/lib/i18n';
import {text as t} from '@/lib/types';
function sourceUrl(value?:string){try{const url=new URL(value||'');return url.protocol==='https:'||url.protocol==='http:'?url.href:undefined}catch{return undefined}}
export function Outlets(){
 const {lang,t:tr}=useEdition();
 const {state,retry}=usePublishedStories();
 return <section className="page-title"><h1>{tr(t('स्रोतको खुला अभिलेख','Open source directory'))}</h1><p>{tr(t('हालै प्रकाशित समाचारमा प्रयोग भएका स्रोत। हरेक स्रोतसँग सम्बन्धित समाचार पनि पढ्न सकिन्छ। हामी प्रकाशकलाई बनावटी विश्वसनीयता अङ्क दिँदैनौँ।','Sources cited in the latest published reporting, with links to the related stories. Publishers are not assigned invented credibility scores.'))}</p>
 <ResourceView state={state} retry={retry}>{stories=>{
  const indexed=new Map<string,Map<string,{headline:string;storyId:string}>>();
  for(const story of stories)for(const source of story.sources){const url=sourceUrl(source.url);if(!url)continue;const name=source.outletName||new URL(url).hostname;
   const list=indexed.get(name)||new Map();if(!list.has(url))list.set(url,{headline:source.headline.ne,storyId:story.id});indexed.set(name,list);}
  const groups=[...indexed].sort((a,b)=>b[1].size-a[1].size||a[0].localeCompare(b[0]));
  if(!groups.length)return <p className="resource-state">{tr(t('स्रोत उपलब्ध छैनन्।','No published sources available.'))}</p>;
  return <div className="story-grid">{groups.map(([name,records])=><article className="panel" key={name}><h2>{name}</h2><ul>{[...records].map(([url,x])=><li key={url}><a lang="ne" href={url} target="_blank" rel="noopener noreferrer">{x.headline} ↗</a><br/><Link className="muted" href={route(lang,'story/'+x.storyId)}>{tr(t('सम्बन्धित समाचार','Related coverage'))}</Link></li>)}</ul></article>)}</div>;
 }}</ResourceView></section>;
}
