'use client';
import Link from 'next/link';
import {useEdition} from './preferences';
import {outlets} from '@/lib/data/outlets';
import {stories} from '@/lib/data/stories';
import {BiasMeter,StoryCard,Demo} from './editorial';
import {route} from '@/lib/i18n';
import {text,type Outlet} from '@/lib/types';
const t=text;
function Scorecard({outlet}:{outlet:Outlet}){const {lang,t:tr}=useEdition();return <article className="panel"><Demo/><h3><Link href={route(lang,'outlets/'+outlet.id)}><span lang="ne">{outlet.name.ne}</span></Link></h3><p><span lang="ne">{outlet.description.ne}</span></p><BiasMeter label={t('पारदर्शिता','Transparency')} value={outlet.transparency}/><BiasMeter label={t('सुधार अभिलेख','Corrections')} value={outlet.corrections}/><BiasMeter label={t('स्रोत विवरण','Sourcing')} value={outlet.sourcing}/><BiasMeter label={t('सनसनीपूर्ण भाषा','Sensationalism')} value={outlet.sensationalism}/></article>}
export function Outlets({outlet}:{outlet?:Outlet}){const {t:tr}=useEdition();return <section className="page-title"><h1>{outlet?<span lang="ne">{outlet.name.ne}</span>:tr(t('नमुना स्रोत र मापदण्ड','Sample outlets and scorecards'))}</h1><p className="panel">{tr(t('यी स्रोत र सबै अङ्क काल्पनिक हुन्। वास्तविक सञ्चार संस्थाको विश्वसनीयता मूल्याङ्कन गरिएको छैन। अङ्कहरू फरक आयाममा राखिएका छन्; एउटै समग्र श्रेणी छैन।','Every outlet and score is fictional. No real publisher is rated. Dimensions are kept separate; there is no composite credibility rank.'))}</p>{outlet?<><Scorecard outlet={outlet}/><h2 style={{marginTop:24}}>{tr(t('सम्बन्धित नमुना समाचार','Associated fictional stories'))}</h2><div className="story-grid">{stories.filter(s=>s.sources.some(x=>x.outletId===outlet.id)).map(s=><StoryCard story={s} key={s.id}/>)}</div></>:<div className="story-grid">{outlets.map(o=><Scorecard outlet={o} key={o.id}/>)}</div>}</section>}
