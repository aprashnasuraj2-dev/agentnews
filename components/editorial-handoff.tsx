'use client';
import {text as t,type EditorialHandoff} from '@/lib/types';
import {useEdition} from './preferences';
import styles from './editorial-handoff.module.css';

const decisions={
 approve:t('विश्लेषण स्वीकृत','Analysis approved'),
 rewrite:t('परिमार्जनपछि स्वीकृत','Approved after revision'),
 brief:t('संक्षिप्त खबर मात्र','Published as a brief'),
 hold:t('प्रकाशन रोकियो','Publication held')
};
export function EditorialReviewRecord({handoff}:{handoff?:EditorialHandoff}){
 const {t:tr}=useEdition();
 const label=t('सम्पादकीय समीक्षाको अभिलेख','Editorial review record');
 if(!handoff)return <aside className={styles.record} aria-label={tr(label)}><p>{tr(t('यस समाचारमा छुट्टै सम्पादकीय समीक्षाको सार्वजनिक अभिलेख छैन।','No separate editorial review is recorded for this story.'))}</p></aside>;
 return <section className={styles.record} aria-label={tr(label)} data-review={handoff.decision}>
  <header><h3>{tr(label)}</h3><span className="status-pill">{tr(decisions[handoff.decision])}</span></header>
  <dl>
   {handoff.change&&<div><dt>{tr(t('समीक्षापछि के बदलियो','What changed after review'))}</dt><dd lang="ne">{handoff.change}</dd></div>}
   <div><dt>{tr(t('निर्णयको कारण','Why this decision was made'))}</dt><dd lang="ne">{handoff.reason}</dd></div>
   {handoff.uncertainty&&<div><dt>{tr(t('के अझै निश्चित छैन','What remains uncertain'))}</dt><dd lang="ne">{handoff.uncertainty}</dd></div>}
  </dl>
  {!!handoff.evidence.length&&<ul aria-label={tr(t('समीक्षामा प्रयोग भएका स्रोत','Sources used in this review'))}>{handoff.evidence.map(({label,url})=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer"><span lang="ne">{label}</span> ↗</a></li>)}</ul>}
 </section>;
}
