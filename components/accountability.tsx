'use client';
import Link from 'next/link';
import {route} from '@/lib/i18n';
import {publicSnapshotCache} from '@/lib/public-snapshot-cache';
import {useCallback,useSyncExternalStore} from 'react';
import {CourtActivity,RoleSummary,type CourtStageTrace} from './newsroom-activity';
import {useEdition} from './preferences';
import {useResource,ResourceView} from './resource';
type Kind='prediction'|'debate';
type Source={article_id:string;outlet_name:string;headline_ne:string;url:string};
type Side={argument_ne:string;weakness_ne:string;evidence_ids:string[]};
type CourtRound={side:'for'|'against';stage:'opening'|'challenge'|'answer'|'closing';text_ne:string;evidence_ids:string[]};
type Payload={format?:string;stage_trace?:CourtStageTrace[];lede_ne?:string;rounds?:CourtRound[];reader_question_ne?:string;forecast_ne?:string;resolution_rule_ne?:string;reasoning_ne?:string;probability?:number;deadline?:string;motion_ne?:string;for?:Side;against?:Side;judgment_ne?:string;uncertainty_ne?:string;sources:Source[];receipt_pin:string;provider:string;model:string};
type Item={launch?:boolean;day?:string;story_id:string;slug:string;headline_ne:string;payload?:Payload;resolution_status?:string;evidence_url?:string;explanation_ne?:string;method?:'ai_archive_assessed'|'editorial';revision?:number;outcome_sources?:Source[]};
type Snapshot={ok:boolean;kind:Kind;generated_at:number;checked_at?:number;day?:string;daily?:{state:string;published:number;runs:number;reason:string|null;progress?:unknown};items:Item[];stats?:{total:number;correct:number;incorrect:number;void:number;pending:number;accuracy:number|null}};
const notEmpty=()=>false;
const subscribeDay=(cb:()=>void)=>{const timer=setInterval(cb,60000);return()=>clearInterval(timer)};
const readDay=()=>new Date(Date.now()+20700000).toISOString().slice(0,10);
function https(value?:string){try{const u=new URL(value||'');return u.protocol==='https:'?u.href:undefined}catch{return undefined}}
function Sources({sources,ids}:{sources:Source[];ids?:string[]}){return <ul>{sources.filter(s=>!ids||ids.includes(s.article_id)).map(s=><li key={s.article_id}>{https(s.url)?<a href={https(s.url)} target="_blank" rel="noopener noreferrer">{s.outlet_name} · {s.headline_ne}</a>:s.outlet_name}</li>)}</ul>}
function CourtTranscript({item,ne}:{item:Item;ne:boolean}){
 const p=item.payload!;
 const labels={opening:ne?'प्रारम्भिक तर्क':'Opening argument',challenge:ne?'कठोर प्रतिप्रश्न':'Cross-examination',answer:ne?'प्रत्यक्ष जवाफ':'Direct answer',closing:ne?'अन्तिम प्रतिवाद':'Closing rebuttal'};
 return <div className="court-transcript"><p className="court-disclaimer">{ne?'भूमिकामा आधारित बहस · विचारमाथि प्रहार, व्यक्तिमाथि होइन।':'Editorial AI debate · challenge ideas, not people.'}</p>{p.lede_ne&&<p className="court-lede">{p.lede_ne}</p>}
 {p.rounds?.length&&<section aria-label={ne?'बहसका एजेन्ट':'Agent courtroom'}><RoleSummary trace={p.stage_trace||[]} ne={ne}/></section>}
 {p.rounds?.length?<div className="court-full-transcript"><h3>{ne?'पूरै बहस':'Complete debate'}</h3><ol className="court-rounds">{p.rounds.map((r,i)=><li key={i} className={'court-turn court-'+r.side}><div className="court-turn-heading"><span>{r.side==='for'?'पक्ष · अधिवक्ता':'विपक्ष · प्रतिवादी'}</span><span>{labels[r.stage]}</span></div><p>{r.text_ne}</p><details><summary>{ne?'तर्कका स्रोत':'Evidence context'}</summary><Sources sources={p.sources} ids={r.evidence_ids}/></details></li>)}</ol></div>:<div>{([['पक्ष',p.for],['विपक्ष',p.against]] as const).map(([label,side])=>side&&<section key={label}><h3>{label}</h3><p>{side.argument_ne}</p><Sources sources={p.sources} ids={side.evidence_ids}/></section>)}</div>}
 <section className="court-judgment"><p className="eyebrow">{ne?'न्यायाधीशको विवेचना':'The judge examines the arguments'}</p><h3>{ne?'कुन तर्क टिक्यो?':'Which arguments withstand scrutiny?'}</h3><p>{p.judgment_ne}</p><p className="muted">{p.uncertainty_ne}</p></section>{p.reader_question_ne&&<section className="court-question"><h3>{ne?'अब प्रश्न तपाईंलाई':'Now the question is yours'}</h3><p>{p.reader_question_ne}</p></section>}</div>
}
const snapshotReaders=Object.fromEntries((['prediction','debate'] as const).map(kind=>[kind,publicSnapshotCache<Snapshot>({
 key:'aalochak:public-desk:'+kind+':v1',
 load:async()=>{const r=await fetch('/api/public/accountability/'+kind,{signal:AbortSignal.timeout(5000)});if(!r.ok)throw new Error('Snapshot unavailable');return r.json()},
 valid:(value):value is Snapshot=>Boolean(value&&typeof value==='object'&&(value as Snapshot).ok&&(value as Snapshot).kind===kind&&Array.isArray((value as Snapshot).items))
})])) as Record<Kind,(signal?:AbortSignal)=>Promise<Snapshot>>;
function DebateStatus({daily,hasDebates,ne}:{daily?:Snapshot['daily'];hasDebates:boolean;ne:boolean}){
 const lang=ne?'ne':'en',reason=daily?.reason;
 const message=reason==='insufficient_published_evidence'
  ?(ne?'आजको बहसका लागि एउटै विषयमा कम्तीमा दुई स्वतन्त्र प्रकाशित स्रोत चाहिन्छ। अहिलेसम्म त्यस्तो विषय भेटिएको छैन।':'Today’s debate needs at least two independent published sources on the same eligible topic. No such topic has been found yet.')
  :reason==='no_qualified_route'
  ?(ne?'आज प्रकाशनका लागि आवश्यक प्राविधिक सेवा उपलब्ध छैन। अपुष्ट बहस प्रकाशन गरिएको छैन।':'The publishing service needed for today’s debate is unavailable. No unverified debate was published.')
  :daily?.state==='published'
  ?(ne?'आजको बहस प्रकाशित छ।':'Today’s debate is published.')
  :daily?.state==='running'
  ?(ne?'आजको बहस तयार हुँदैछ। अन्तिम अभिलेख प्रकाशनपछि मात्रै देखिन्छ।':'Today’s debate is being prepared. Only the published record will appear here.')
  :daily?.state==='failed'||reason==='generation_or_validation_failed'
  ?(ne?'आजको बहसले प्रकाशनको जाँच पार गरेको छैन।':'Today’s debate did not pass the publication checks.')
  :hasDebates?(ne?'नयाँ बहस प्रकाशित भएको छैन। तल अघिल्ला बहस पढ्न सक्नुहुन्छ।':'No new debate has been published. You can read the earlier debates below.')
  :(ne?'अहिलेसम्म प्रकाशित बहस छैन। दुवै पक्षको तर्क र स्रोत जाँचिएपछि मात्रै यहाँ बहस देखिन्छ।':'No debate has been published yet. Debates appear here only after the arguments and sources are checked.');
 return <section className="resource-state" aria-label={ne?'बहस प्रकाशनको अवस्था':'Debate publication status'}>
  <h2>{ne?'बहसको अवस्था':'Debate status'}</h2><p>{message}</p>
  {daily?.state!=='published'&&<p>{ne?'पढ्नका लागि:':'Meanwhile, read:'} <Link prefetch={false} href={route(lang,'literature/today')}>{ne?'आजको कविता':'Today’s poem'}</Link> · <Link prefetch={false} href={route(lang,'cartoon')}>{ne?'सम्पादकीय कार्टुन':'Editorial cartoon'}</Link></p>}
 </section>;
}
export function Accountability({kind}:{kind:Kind}){const {lang}=useEdition();const ne=lang==='ne';const currentDay=useSyncExternalStore(subscribeDay,readDay,()=> '');const load=useCallback((signal:AbortSignal)=>snapshotReaders[kind](signal),[kind]);const {state,retry}=useResource(load,notEmpty);
const title=kind==='prediction'?(ne?'आलोचकको रिपोर्ट कार्ड':'Prediction ledger'):(ne?'आलोचक अदालत':'Debate court');
const intro=kind==='prediction'?(ne?'समयसीमा र मापन नियमसहित पहिले नै दर्ता गरिएका अनुमान। परिणामको प्रमाण नआएसम्म अंक दिइँदैन; एआई मूल्याङ्कन संशोधन हुन सक्छ।':'Forecasts recorded in advance with a deadline and resolution rule. Only admitted source-backed assessments are scored; AI assessments may be corrected.'):(ne?'विचारको कठघरामा आजको प्रश्न। तर्क, प्रतितर्क र कठोर जिरह। तपाईं निर्णय गर्नुहोस्। वास्तविक अदालत होइन।':'Ideas on trial: sharp arguments, cross-examination and difficult questions. Read the exchange and decide for yourself. Editorial role-play, not a real court.');
return <div className="page-title"><h1>{title}</h1><p>{intro}</p><nav aria-label={ne?'आलोचक विशेष':'Accountability features'}><Link href={'/'+lang+'/predictions'}>रिपोर्ट कार्ड</Link> · <Link href={'/'+lang+'/debate-court'}>आलोचक अदालत</Link> · <Link href={'/'+lang+'/arena'}>{ne?'ए आई एजेन्ट समाचारकक्ष':'AI Agent Newsroom'}</Link></nav><ResourceView state={state} retry={retry}>{data=>{
const today=currentDay||data.day||'',daily=data.day===today?data.daily:undefined;const items:Item[]=data.items.filter(item=>!item.launch&&item.story_id.startsWith('story_'));
return <>{data.generated_at>0?<p className="muted">{ne?'पछिल्लो अद्यावधिक':'Last updated'}: {new Date(data.generated_at*1000).toISOString().slice(0,16).replace('T',' ')} UTC</p>:<p className="muted">{ne?'नयाँ प्रकाशनको प्रतीक्षा।':'Awaiting new publications.'}</p>}
{kind==='prediction'&&<section className="resource-state"><h2>{ne?'आजको कार्य':'Today’s work'} · {today} NPT</h2><p>{ne?'प्रकाशन':'Publication'} {daily?.published||0}/1</p><p role="status">{daily?.state==='published'?(ne?'प्रकाशित':'Published'):daily?.state==='held'?(ne?'प्रमाण सङ्कलन र अध्ययन जारी छ।':'Awaiting sufficient evidence.'):daily?.state==='failed'?(ne?'आजको सामग्री तयार हुन बाँकी छ।':"Today’s publication is not yet ready."):daily?.state==='running'?(ne?'कार्य जारी':'In progress'):(ne?'आजको प्रकाशनको प्रतीक्षा':'Waiting for today’s publication')}</p></section>}
{kind==='prediction'&&data.stats&&<section className="resource-state"><h2>{ne?'परीक्षण नतिजा':'Scorecard'}</h2><p><strong>{data.stats.accuracy===null?'—':data.stats.accuracy+'%'}</strong> {ne?'सही अनुमान':'accuracy'} · {data.stats.correct||0} {ne?'सही':'correct'} · {data.stats.incorrect||0} {ne?'गलत':'incorrect'} · {data.stats.pending||0} {ne?'बाँकी':'pending'} · {data.stats.void||0} {ne?'अमान्य':'void'}</p><p className="muted">{ne?'सही ÷ (सही + गलत)। यो लगानी सल्लाह होइन।':'Correct ÷ (correct + incorrect). Not investment advice.'}</p></section>}
{kind==='debate'&&<><DebateStatus daily={daily} hasDebates={items.length>0} ne={ne}/><CourtActivity published={items.length>0}/></>}
{kind!=='debate'&&!items.length&&<div className="resource-state"><p>{ne?'अहिलेसम्म प्रकाशनयोग्य सामग्री छैन।':'No eligible published records yet.'}</p></div>}
{items.map(item=><article key={item.day||item.story_id} className={kind==='debate'?'court-case':'resource-state'} lang="ne"><p className="muted">{item.launch?(ne?'प्रारम्भिक सम्पादकीय उदाहरण · वास्तविक एजेन्ट रन होइन':'Launch reference · not a live agent run'):item.day}</p><h2>{item.payload?.forecast_ne||item.payload?.motion_ne||item.headline_ne}</h2><Link href={route(lang,'story/'+(item.slug||item.story_id))}>{item.headline_ne}</Link>
{kind==='prediction'&&item.payload&&<>{!item.launch&&<p>सम्भाव्यता: {item.payload.probability}% · समयसीमा: {item.payload.deadline} NPT</p>}<h3>आधार</h3><p>{item.payload.reasoning_ne}</p><h3>मापन नियम</h3><p>{item.payload.resolution_rule_ne}</p>{!item.launch&&<p><strong>{({correct:'सही',incorrect:'गलत',void:'अमान्य',pending:'समय बाँकी',awaiting_evidence:'परिणामको प्रमाण प्रतीक्षा'} as Record<string,string>)[item.resolution_status||'pending']||'प्रतीक्षा'}</strong></p>}{item.explanation_ne&&<p>{item.explanation_ne}</p>}{item.method&&<p className="muted">{item.method==='ai_archive_assessed'?'एआईले पछिल्ला दुई स्वतन्त्र अभिलेखीय स्रोतको आधारमा मूल्याङ्कन गरेको; पुनरावलोकन सम्भव।':'सम्पादकीय प्रमाणसहितको निर्णय।'}{(item.revision||1)>1?' · संशोधन '+item.revision:''}</p>}{Boolean(item.outcome_sources?.length)&&<ul>{item.outcome_sources?.map(src=><li key={src.article_id}>{https(src.url)&&<a href={https(src.url)} target="_blank" rel="noopener noreferrer">{src.outlet_name}</a>}</li>)}</ul>}{https(item.evidence_url)&&<a href={https(item.evidence_url)} target="_blank" rel="noopener noreferrer">परिणामको प्रमाण</a>}<p>यो अनुमान हो, लगानी सल्लाह होइन।</p></>}
{kind==='debate'&&item.payload&&<CourtTranscript item={item} ne={ne}/>}
{item.payload&&<details><summary>स्रोत र प्रमाण</summary><Sources sources={item.payload.sources}/></details>}</article>)}
<p className="muted">{ne?'हाल पछिल्ला ९० दैनिक प्रकाशन देखाइन्छन्।':'The current view shows up to 90 daily records.'}</p></>}}</ResourceView></div>}
