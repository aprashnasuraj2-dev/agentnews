'use client';
import {editorialFormatLabel,hasReaderAnalysis} from '@/lib/editorial-handoff';
import {EditorialReviewRecord} from './editorial-handoff';
import {formatNepalPublication} from '@/lib/article-meta';
import {api} from '@/lib/api';
import {labels,route,ui,numeral} from '@/lib/i18n';
import {articleEditionUrl,correctionReportUrl,editorialContactUrl,editorialEmail,readerStoryGroups,safeReaderSource} from '@/lib/reader-trust';
import {text,type CorrectionField,type Story} from '@/lib/types';
import {socialImagePath} from '@/lib/social-preview.js';
import {useCallback,useEffect,useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {useEdition} from './preferences';
import {Demo,ClaimChip,SourceList,CoverageCompare,StoryCard} from './editorial';
import {StoryShare} from './story-share';
import {ResourceView,useResource} from './resource';
import './story-reading.css';

const paragraphs=(value:string)=>value.split(/\n\s*\n/).filter(p=>p.trim());
const changeLabels:Record<CorrectionField,ReturnType<typeof text>>={
 headline:text('शीर्षक','Headline'),report:text('समाचार विवरण','Report'),analysis:text('आलोचनात्मक विश्लेषण','Critical analysis'),
 missing:text('छुटेको सन्दर्भ','Unresolved context'),simple:text('सरल विवरण','Plain-language version'),claim:text('दाबी','Claim'),
};
function ReaderCorrections({story}:{story:Story}){
  const {lang,t,pref}=useEdition();
  if(!story.corrected&&!story.corrections?.length)return null;
  return <details id="story-corrections" className="reader-corrections">
    <summary>{t(text('यस समाचारको सुधार अभिलेख','Corrections to this article'))}</summary>
    {story.corrections?.length?story.corrections.map(correction=><section key={correction.id} className="reader-correction-record">
      <h3>{t(text('सुधार गरिएको:','Corrected:'))} <time dateTime={correction.date}>{formatNepalPublication(correction.date,lang,pref.neDigits)}</time> {t(text('नेपाल समय','Nepal time'))}</h3>
      {correction.changes.length?correction.changes.map((change,i)=><div className="reader-correction-change" key={change.field+'-'+i}>
        <strong>{t(changeLabels[change.field])}</strong>
        {change.excerpt&&<small> · {t(text('परिवर्तित अंश','Excerpt around the change'))}</small>}
        <dl>
          <div><dt>{t(text('पहिले','Before'))}</dt><dd lang="ne">{change.before}</dd></div>
          <div><dt>{t(text('पछि','After'))}</dt><dd lang="ne">{change.after}</dd></div>
        </dl>
      </div>):<p className="muted">{t(text('सुधारको अघिल्लो पाठ सार्वजनिक अभिलेखमा उपलब्ध छैन।','The earlier wording is not available in the public record.'))}</p>}
    </section>):<p>{t(text('यस समाचारमा सुधार गरिएको छ। अघिल्लो पाठ उपलब्ध छैन।','This story has been corrected; the earlier wording is unavailable.'))}</p>}
  </details>;
}
function ReaderEvidence({story}:{story:Story}){
  const {t,pref}=useEdition();
  const available=story.sources.flatMap(source=>{const href=safeReaderSource(source);return href?[{source,href}]:[]});
  const origins=new Set(available.map(({source,href})=>source.outletName?.trim()||new URL(href).hostname));
  const count=story.sourceCount===1?1:origins.size;
  const government=available.some(({href})=>{const u=new URL(href);return u.protocol==='https:'&&/(?:^|\.)(?:gov\.np|gov\.uk|gov\.au|gov\.nz|gov|gouv\.fr)$/i.test(u.hostname)});
  return <aside className="reader-evidence" aria-label={t(text('समाचारको प्रमाण','Evidence at a glance'))}>
    <strong>{t(text('प्रमाणको आधार','Evidence'))}</strong>
    <span>{count===1?t(text('एक स्रोत · स्वतन्त्र पुष्टि बाँकी','Single source · not independently confirmed')):count>1?t(text('एकभन्दा बढी प्रकाशकका स्रोत','Sources from multiple publishers')):t(text('स्रोत लिङ्क उपलब्ध छैन','No source link available'))}</span>
    {available.length===1&&<span className="reader-source-name">{available[0].source.outletName||new URL(available[0].href).hostname}</span>}
    {government&&<span>{t(text('सरकारी स्रोत समावेश','Government source linked'))}</span>}
    {Number(story.corroboratedClaimCount)>0&&<span>{numeral(story.corroboratedClaimCount!,pref.neDigits)} {t(text('दाबीलाई स्वतन्त्र स्रोतहरूले समर्थन गरेका छन्','claim(s) supported by independent sources'))}</span>}
  </aside>;
}
function ReaderClaims({story}:{story:Story}){
  const {t}=useEdition();
  if(!story.claims.length)return null;
  return <section className="reader-section" aria-labelledby="story-facts" id="story-facts-section" tabIndex={-1}><h2 id="story-facts">{t(ui.fact)}</h2>
    <ul className="claims reader-claims">{story.claims.map(claim=>{
      const evidenceIds=new Set(claim.sourceIds);
      const links=story.sources.flatMap(source=>{const href=safeReaderSource(source);return href&&evidenceIds.has(source.id)?[{source,href}]:[]}).filter(({href},i,all)=>all.findIndex(x=>x.href===href)===i);
      return <li key={claim.id}><ClaimChip claim={claim}/><p lang="ne">{claim.text.ne}</p><p className="muted" lang="ne">{claim.explanation.ne}</p>
        {links.length?<ul className="reader-claim-links" aria-label={t(text('यो दाबीका प्रमाण','Evidence for this claim'))}>{links.map(({source,href})=><li key={source.id}><a href={href} target="_blank" rel="noopener noreferrer" title={source.headline.ne}>{source.outletName||new URL(href).hostname} ↗</a></li>)}</ul>:<small className="muted">{t(text('यस दाबीका लागि छुट्टै स्रोत लिङ्क अभिलेखमा छैन।','No source link is recorded for this claim.'))}</small>}
      </li>;
    })}</ul>
  </section>;
}
function Related({story}:{story:Story}){
  const {lang,t,pref}=useEdition();
  const load=useCallback((signal:AbortSignal)=>api.stories({category:story.category,pageSize:120},signal),[story.category]);
  const {state,retry}=useResource(load,()=>false);
  return <ResourceView state={state} retry={retry}>{page=>{
    const {timeline,related}=readerStoryGroups(story,page.items);
    return <>
      {!!timeline.length&&<section className="article story-reader" aria-labelledby="related-timeline">
        <h2 id="related-timeline">{t(text('सम्बन्धित घटनाक्रम','Related developments'))}</h2>
        <p className="muted">{t(text('उही स्रोत वा मिल्दोजुल्दो शीर्षक भएका खबरहरू प्रकाशनक्रममा।','Coverage sharing a source or closely matching headline, in publication order.'))}</p>
        <ol className="reader-timeline">{[story,...timeline].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).map(item=><li key={item.id}>
          <time dateTime={item.date}>{formatNepalPublication(item.date,lang,pref.neDigits)}</time>
          {item.id===story.id?<strong lang="ne" aria-current="page">{item.headline.ne}</strong>:<Link lang="ne" href={route(lang,'story/'+item.id)}>{item.headline.ne}</Link>}
        </li>)}</ol>
      </section>}
      {!!related.length&&<section aria-labelledby="related-analyses"><div className="section-head"><h2 id="related-analyses">{t(text('सम्बन्धित विश्लेषण','Related analyses'))}</h2></div><div className="story-grid">{related.map(s=><StoryCard key={s.id} story={s} variant="compact"/>)}</div></section>}
    </>;
  }}</ResourceView>;
}
function ReaderAnalysis({story}:{story:Story}){
  const {t}=useEdition();
  const body=paragraphs(story.analysis.ne);
  if(!hasReaderAnalysis(story))return null;
  return <section id="story-analysis" tabIndex={-1} aria-labelledby="story-analysis-heading" className="reader-section reader-analysis">
    <p className="reader-kicker">{t(text('सम्पादकीय दृष्टिकोण','Editorial perspective'))}</p>
    <h2 id="story-analysis-heading">{t(ui.analysis)}</h2>
    <p className="reader-analysis-note">{story.demo?t(text('काल्पनिक उदाहरण','Illustrative example')):t(text('एआई-सहायित विश्लेषण · स्रोतको रिपोर्ट होइन','AI-assisted analysis · separate from source reporting'))}</p>
    {story.sections?.length?<div className="reader-longform" lang="ne">{story.sections.map((section,i)=><section key={i}><h3>{section.heading}</h3><p>{section.body}</p></section>)}</div>:body.map((p,i)=><p className="reader-analysis-copy" key={i} lang="ne">{p}</p>)}
  </section>;
}
export function StoryDetail({story}:{story:Story}){
  const {lang,t,pref,record,toggleSave}=useEdition();
  const [panel,setPanel]=useState<'evidence'|'sources'|'details'|null>(null),[feedback,setFeedback]=useState('');
  useEffect(()=>{record(story.id)},[story.id,record]);
  const format=editorialFormatLabel(story.editorialFormat);
  const context=paragraphs(story.missing.ne).filter(p=>p!=='यस विषयमा अर्को स्वतन्त्र स्रोतबाट पुष्टि हुन बाँकी छ।');
  const hasSources=story.sources.some(source=>safeReaderSource(source));
  const hasEvidence=hasSources||!!story.claims.length;
  useEffect(()=>{
    const reveal=()=>{
      const key=window.location.hash;
      if(key==='#story-facts-section'||key==='#story-sources'||key==='#story-corrections'){
        setPanel(key==='#story-facts-section'?'evidence':key==='#story-sources'?'sources':'details');
        requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(key.slice(1))?.scrollIntoView({block:'start'})));
      }
    };
    reveal(); window.addEventListener('hashchange',reveal);
    return ()=>window.removeEventListener('hashchange',reveal);
  },[story.id]);
  const togglePanel=(key:typeof panel)=>setPanel(previous=>previous===key?null:key);
  return <>
    <article className="article story-reader">
      <header className="reader-header">
        <div className="eyebrow">{t(labels[story.category])} <Demo show={story.demo}/>
          {story.launch?<span className="status-pill">{t(text('प्रारम्भिक सम्पादकीय','Launch editorial'))}</span>:!story.demo&&<span className="status-pill">{t(format||text('प्रकाशित','Published'))}</span>}
          {(story.corrected||!!story.corrections?.length)&&<span className="status-pill">{t(text('सुधार गरिएको','Corrected'))}</span>}
        </div>
        <h1 lang="ne">{story.headline.ne}</h1>
        <div className="reader-byline">
          <div className="meta reader-meta"><span>{t(text('प्रकाशित:','Published:'))} <time dateTime={story.date}>{formatNepalPublication(story.date,lang,pref.neDigits)}</time> {t(text('नेपाल समय (UTC+५:४५)','Nepal time (UTC+5:45)'))}</span>
          </div>
          <button className="chip reader-save" aria-pressed={pref.saved.includes(story.id)} onClick={()=>toggleSave(story.id)}>{pref.saved.includes(story.id)?'✓ ':''}{t(text('पछि पढ्न राख्नुहोस्','Save for later'))}</button>
        </div>
        {lang==='en'&&<p className="reader-translation muted">{t(text('यो लेख नेपालीमा छ।','This article is in Nepali. English changes the navigation and labels, not the article text.'))} <Link href={articleEditionUrl('/en/story/read/','ne',story.id)} hrefLang="ne" lang="ne">नेपाली संस्करण</Link></p>}
      </header>
      <section className="reader-section reader-report" aria-labelledby="story-report"><h2 id="story-report">{t(text('समाचार विवरण','The report'))}</h2>
        {paragraphs(story.summary.ne).map((p,i)=><p key={i} lang="ne">{p}</p>)}
      </section>
      <figure className="story-hero"><Image src={socialImagePath(story)} width={1200} height={630} alt={t(text('विषयअनुसारको सम्पादकीय चित्र','Topic-specific editorial illustration'))} style={{width:'100%',height:'auto'}}/><figcaption>{t(text('सांकेतिक सम्पादकीय चित्र, घटनाको वास्तविक तस्बिर होइन।','Editorial illustration, not a photograph of the event.'))}</figcaption></figure>
      <ReaderAnalysis story={story}/>
      {story.editorialHandoff&&<EditorialReviewRecord handoff={story.editorialHandoff}/>}
      {!!context.length&&<section className="reader-section" aria-labelledby="story-missing"><h2 id="story-missing">{t(ui.missing)}</h2>{context.map((p,i)=><p key={i} lang="ne">{p}</p>)}</section>}
      {story.editorialFormat!=='brief'&&!!story.simple.ne.trim()&&story.simple.ne.trim()!==story.summary.ne.trim()&&<section className="reader-section" aria-labelledby="story-simple"><h2 id="story-simple">{t(text('सरल भाषामा','In plain language'))}</h2>{paragraphs(story.simple.ne).map((p,i)=><p key={i} lang="ne">{p}</p>)}</section>}
      {!!story.entities.length&&<section className="reader-section"><h2>{t(text('मुख्य विषय','Key entities and topics'))}</h2><div className="chips">{story.entities.map((x,i)=><span className="chip" key={i} lang="ne">{x.ne}</span>)}</div></section>}
      <div className="reader-section"><StoryShare story={story}/></div>
      <footer className="reader-footer">
        <p className="reader-model-credit">{t(text('एआई मोडेल','AI model'))}: <bdi dir="ltr">{story.editorialCredit||t(story.demo?text('काल्पनिक नमुना','Demo only'):text('अभिलेख उपलब्ध छैन','Not recorded'))}</bdi></p>
        <div className="reader-footer-row" role="group" aria-label={t(text('समाचारका प्रमाण र विवरण','Story sources and details'))}>
          {hasEvidence&&<button type="button" aria-expanded={panel==='evidence'} aria-controls="reader-evidence-panel" onClick={()=>togglePanel('evidence')}>{t(text('प्रमाण हेर्नुहोस्','See evidence'))}</button>}
          {hasSources&&<button type="button" aria-expanded={panel==='sources'} aria-controls="story-sources" onClick={()=>togglePanel('sources')}>{t(text('मूल स्रोत','Sources'))}</button>}
          <button type="button" aria-expanded={panel==='details'} aria-controls="reader-details-panel" onClick={()=>togglePanel('details')}>{t(text('थप विवरण','Details'))}</button>
        </div>
        {hasEvidence&&<div id="reader-evidence-panel" hidden={panel!=='evidence'}><ReaderEvidence story={story}/><ReaderClaims story={story}/></div>}
        {hasSources&&<section hidden={panel!=='sources'} className="reader-section reader-source-list" id="story-sources" tabIndex={-1} aria-labelledby="reader-sources-heading"><h2 id="reader-sources-heading">{t(text('मूल स्रोत','Original sources'))}</h2><SourceList story={story}/>{story.sources.length>1&&<CoverageCompare story={story}/>}</section>}
        <div id="reader-details-panel" hidden={panel!=='details'}>
          {!story.editorialHandoff&&!story.demo&&!story.launch&&<EditorialReviewRecord/>}
          <ReaderCorrections story={story}/>
          <Link className="outline" href={route(lang,'arena?story='+story.id)}>{t(text('विश्लेषण प्रक्रिया हेर्नुहोस्','View newsroom activity'))} →</Link>
          <section className="reader-section" aria-labelledby="reader-feedback"><h2 id="reader-feedback">{t(text('प्रतिक्रिया','Feedback'))}</h2>
            <div className="controls">
              <button className="outline" onClick={()=>{try{localStorage.setItem('feedback-'+story.id,'Helpful');setFeedback(t(text('प्रतिक्रिया यही उपकरणमा सुरक्षित भयो।','Feedback saved on this device only.')))}catch{setFeedback(t(text('प्रतिक्रिया सुरक्षित भएन।','Feedback could not be saved.')))}}}>{t(text('उपयोगी · यस उपकरणमा राख्नुहोस्','Helpful · save on this device'))}</button>
              {!story.demo&&<a className="outline" href={correctionReportUrl(story,lang)}>{t(text('त्रुटि रिपोर्ट गर्नुहोस् (इमेल)','Report an error by email'))}</a>}
            </div>
            {!story.demo&&<p className="muted">{t(text('इमेलको मस्यौदा खुल्छ, आफैँ पठाउनुपर्छ। सम्पर्क:','This opens an email draft; it isn’t sent automatically. Contact:'))} <a href={editorialContactUrl}>{editorialEmail}</a>.</p>}
            <p role="status" className="muted">{feedback}</p>
          </section>
        </div>
      </footer>
    </article>
    <Related story={story}/>
  </>;
}
