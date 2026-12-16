'use client';
import {useCallback} from 'react';
import Link from 'next/link';
import {api} from '@/lib/api';
import {useEdition} from './preferences';
import {ResourceView,useResource} from './resource';
import {route} from '@/lib/i18n';
import {text as t} from '@/lib/types';

const notEmpty=()=>false;
export function FunSection({compact=false}:{compact?:boolean}){
 const {lang,t:tr}=useEdition();
 const load=useCallback((signal:AbortSignal)=>api.fun(signal),[]);
 const {state,retry}=useResource(load,notEmpty);
 return <section><p className="panel">{tr(t('प्रकाशित समाचारमा आधारित व्यङ्ग्य। यो विचार र हास्य हो, तथ्यात्मक समाचार होइन।','Satire based on published reporting. This is opinion and humor, not factual reporting.'))}</p>
 <ResourceView state={state} retry={retry}>{items=>!items.length?<p className="resource-state">{tr(t('नयाँ व्यङ्ग्य प्रकाशित हुन बाँकी छ।','No eligible satire has been published yet.'))}</p>:<div className="story-grid">{(compact?items.slice(0,3):items).map(item=><article className="gold-panel" key={item.id}>
 <p className="eyebrow">{tr(t('सम्पादकीय व्यङ्ग्य','Editorial satire'))}</p><h2 lang="ne">{item.title?.ne||tr(t('आलोचक व्यङ्ग्य','Aalochak satire'))}</h2>
 {item.takes.medium.ne.split(/\n\s*\n/).map((p,i)=><p key={i} lang="ne">{p}</p>)}
 {item.storyId&&<Link href={route(lang,'story/'+item.storyId)}>{tr(t('सम्बन्धित समाचार पढ्नुहोस्','Read the related reporting'))} →</Link>}
 </article>)}</div>}</ResourceView></section>;
}
