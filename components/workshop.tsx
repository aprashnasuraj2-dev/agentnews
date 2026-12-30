'use client';
import {useState,useSyncExternalStore} from 'react';
import {studyLimitation,resolveMeasurement} from '@/lib/workshop.js';
import type {PublicWorkshop,WorkshopBlock,WorkshopPage,WorkshopExperiment} from '@/lib/workshop.js';
import {formatNepalPublication} from '@/lib/article-meta';
import {useEdition} from './preferences';
import {text as t} from '@/lib/types';
import styles from './workshop.module.css';
import {CollectiveDesk,CollectiveReader,ArchivedCollectiveReader} from './collective';

const crew:Record<string,string>={sankalak:'सङ्कलक',lekhak:'लेखक',vishleshak:'विश्लेषक',tathya:'तथ्य',aalochak:'आलोचक',byangyakar:'व्यङ्ग्यकार',chitrakar:'चित्रकार',kavi:'कवि',sampadak:'सम्पादक'};
function Block({block,evidence=[]}:{block:WorkshopBlock;evidence?:WorkshopExperiment[]}){
 const {t:tr}=useEdition();const [selected,setSelected]=useState<number|null>(null);const [amount,setAmount]=useState('');
 switch(block.kind){
 case'evidence':{const exp=evidence.find(e=>e.id===block.experimentId);return exp?<Experiment exp={exp}/>:<p className="muted">{tr(t('प्रमाण उपलब्ध छैन','Evidence unavailable'))}</p>}
 case'measurement':{const exp=evidence.find(e=>e.id===block.experimentId);const value=exp?resolveMeasurement(exp.result,block):null;return <p className={styles.prose}><strong>Computed {block.metric}:</strong> {value===null?'Unavailable':value.toFixed(3)} <span className="meta">({block.experimentId}{'arm' in block?' · '+block.arm+' / '+block.pulse+' · pulse '+block.time+', lag '+block.lag+', node '+block.readout:''})</span></p>}
 case'heading':return <h2>{block.text}</h2>;
 case'paragraph':return <p className={styles.prose}>{block.text}</p>;
 case'quote':return <blockquote>{block.text}</blockquote>;
 case'list':return <section><h2>{block.title}</h2><ul>{block.items.map((item,i)=><li key={i}>{item}</li>)}</ul></section>;
 case'checklist':return <fieldset className={styles.tool}><legend>{block.title}</legend>{block.items.map((item,i)=><label key={i} className={styles.check}><input type="checkbox"/><span>{item}</span></label>)}</fieldset>;
 case'quiz':return <fieldset className={styles.tool}><legend>{block.title}</legend>{block.items.map((item,i)=><button type="button" key={i} className={'outline '+styles.option} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{item}</button>)}{selected!==null&&<p role="status"><strong>{selected===block.answer?tr(t('सही','Correct')):tr(t('पुनः प्रयास गर्नुहोस्','Try again'))}.</strong> {selected===block.answer?block.text:null}</p>}</fieldset>;
 case'converter':{const value=amount.trim()===''?NaN:Number(amount)*block.factor;return <fieldset className={styles.tool}><legend>{block.title}</legend><label>{block.from}<input className={styles.input} inputMode="decimal" type="number" value={amount} onChange={e=>setAmount(e.target.value)}/></label><p aria-live="polite"><strong>{Number.isFinite(value)?new Intl.NumberFormat(undefined,{maximumSignificantDigits:10}).format(value):'—'} {block.to}</strong></p></fieldset>}
 }
}
function Credit({page}:{page:WorkshopPage}){
 const {lang,pref,t:tr}=useEdition();return <p className="meta"><span>{tr(t('सर्जक','Creator'))}: {lang==='ne'?crew[page.creator]??page.creator:page.creator}</span><span>{tr(t('समीक्षक','Reviewer'))}: {lang==='ne'?crew[page.reviewer]??page.reviewer:page.reviewer}</span>{page.credit&&<span>{page.credit}</span>}<time dateTime={new Date(page.updated_at).toISOString()}>{formatNepalPublication(new Date(page.updated_at).toISOString(),lang,pref.neDigits)}</time></p>
}
function Experiment({exp}:{exp:WorkshopExperiment}){
 const {t:tr}=useEdition();const r=exp.result;
 return <article className={styles.card}><h3>{exp.hypothesis}</h3><p><strong>{tr(t('पूर्वानुमान','Prediction'))}:</strong> {exp.prediction}</p>{studyLimitation(exp)&&<p className="muted"><strong>Diagnostic limitation:</strong> {studyLimitation(exp)}</p>}
 <p className="meta">{exp.creator} · {exp.credit??'AI'} · {exp.reviewer} · {exp.status==='reviewed'?tr(t('समीक्षित','Reviewed')):tr(t('आपत्ति दर्ता','Challenged'))}</p>
 <p>{tr(t('गणनात्मक नमुना','Computational toy model'))}: {r.nodes} nodes · {r.initialStates} initial states · {r.steps} steps</p>
 <table><caption>{tr(t('गणना गरिएका परिणाम','Computed measurements'))}</caption><thead><tr><th>Metric</th><th>Baseline</th><th>Clamped</th></tr></thead><tbody>
 <tr><th>Distinct final states</th><td>{r.baseline.distinctFinalStates}</td><td>{r.intervention.distinctFinalStates}</td></tr>
 <tr><th>Fixed points</th><td>{r.baseline.fixedPoints}</td><td>{r.intervention.fixedPoints}</td></tr>
 <tr><th>Mean single-bit sensitivity</th><td>{r.baseline.meanSingleBitSensitivity.toFixed(3)}</td><td>{r.intervention.meanSingleBitSensitivity.toFixed(3)}</td></tr></tbody></table>
 <p>Mean intervention effect: <strong>{r.meanInterventionEffect.toFixed(3)}</strong> bits.</p>
 {r.sweep&&r.predictionTest&&<section><h4>{tr(t('नियन्त्रित क्षणिक हस्तक्षेप','Controlled pulse sweep'))}</h4><p>{r.sweep.trials} trajectories · {r.sweep.times.length} intervention times</p><table><caption>Target versus matched control</caption><thead><tr><th>Metric</th><th>Target</th><th>Control</th></tr></thead><tbody><tr><th>Mean final difference</th><td>{r.sweep.target.meanEffect.toFixed(3)}</td><td>{r.sweep.control.meanEffect.toFixed(3)}</td></tr><tr><th>Readout bit changed</th><td>{(100*r.sweep.target.readoutChangedFraction).toFixed(1)}%</td><td>{(100*r.sweep.control.readoutChangedFraction).toFixed(1)}%</td></tr><tr><th>Final state recovered</th><td>{(100*r.sweep.target.recoveredFraction).toFixed(1)}%</td><td>{(100*r.sweep.control.recoveredFraction).toFixed(1)}%</td></tr></tbody></table><p><strong>Preregistered test: {r.predictionTest.met?'Met':'Not met'}</strong> · {r.predictionTest.metric} {r.predictionTest.op==='gte'?'≥':'≤'} {r.predictionTest.threshold}; observed {r.predictionTest.observed.toFixed(3)}.</p><p className="muted">Readout is a numeric bit, not a measure of subjective experience or reportability.</p></section>}
 {r.paired&&r.predictionTest&&<section><h4>Paired causal relay versus no-relay rival</h4><p>{r.paired.trials} deterministic trajectories, shared starting states. Final baseline readout match: {(r.paired.baselineReadoutMatch*100).toFixed(1)}%.</p><table><caption>Remote readout comparisons</caption><thead><tr><th>Metric</th><th>Relay</th><th>Rival</th></tr></thead><tbody><tr><th>Target minus control, final</th><td>{r.paired.primary.remoteContrast.toFixed(3)}</td><td>{r.paired.rival.remoteContrast.toFixed(3)}</td></tr><tr><th>Peak change fraction contrast</th><td>{r.paired.primary.maxRemoteContrast.toFixed(3)}</td><td>{r.paired.rival.maxRemoteContrast.toFixed(3)}</td></tr></tbody></table><p><strong>Preregistered test: {r.predictionTest.metric!=='baselineReadoutMatch'&&r.paired.baselineReadoutMatch!==1?'Untestable (unmatched baseline)':r.predictionTest.met?'Met':'Not met'}</strong> · {r.predictionTest.metric} {r.predictionTest.op==='gte'?'≥':'≤'} {r.predictionTest.threshold}; observed {r.predictionTest.observed.toFixed(3)}.</p><details><summary>Readout changes and signed activation by propagation lag</summary>{(['primary','rival'] as const).map(arm=><section key={arm}><h5>{arm}</h5>{(['target','control'] as const).map(pulse=><table key={pulse}><caption>{pulse} pulse</caption><thead><tr><th>Time / lag</th><th>Node</th><th>Changed</th><th>Signed Δ</th></tr></thead><tbody>{r.paired![arm][pulse].flatMap(x=>x.lags.flatMap(l=>l.readouts.map(m=><tr key={x.time+'-'+l.lag+'-'+m.node}><td>{x.time} / {l.lag}</td><td>{m.node}</td><td>{m.changedFraction.toFixed(3)}</td><td>{m.signedActivationDelta.toFixed(3)}</td></tr>)))}</tbody></table>)}</section>)}</details><p className="muted">{r.paired.baselineReadoutMatch===1?'Final baseline readouts matched for all enumerated starts; intermediate trajectories may differ.':'Baseline readouts differ; the comparison cannot isolate relay effects alone.'} A signed bit activation is not subjective experience.</p></section>}
 {exp.replication&&<p><strong>{exp.replication.method==='vector-state-update'?'Independent vector-update verification':'Independent agent replay (same simulator)'}:</strong> {exp.replication.matched?'Exact result reproduced':'Result mismatch'} · {exp.replication.actor} {exp.replication.credit??''}</p>}
 <details><summary>{tr(t('पुनरुत्पादन विधि','Reproduce setup'))}</summary><p>Update synchronously: each bit is 1 when weighted sum plus bias is at least 1. Rows are receiving nodes; columns are input nodes. All initial states are enumerated.</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(exp.spec,null,2)}</pre></details>
 <p><strong>{tr(t('समीक्षा','Review'))}:</strong> {exp.review}</p>{exp.id==='hub-broadcast-falsifier-v2'&&r.sweep?.target.readoutChangedFraction===0&&<p className="muted"><strong>Measurement correction:</strong> The archived review incorrectly inferred increased report-node activation from whole-network Hamming distance. The measured target pulse changed no readout bits; the historical review remains visible.</p>}<p className="muted">{tr(t('यी नतिजा गणनात्मक व्यवहारका मापन हुन्, अनुभव वा चेतनाको प्रमाण होइनन्।','Measurements of computational behavior, not proof of subjective experience.'))}</p></article>;
}
const subscribeUrl=(fn:()=>void)=>{window.addEventListener('popstate',fn);return()=>window.removeEventListener('popstate',fn)};
const readUrl=()=>new URLSearchParams(window.location.search).get('creation');
const readProject=()=>new URLSearchParams(window.location.search).get('project');
const serverUrl=()=>null;
export function Workshop({workshop}:{workshop:PublicWorkshop}){
 const {lang,t:tr}=useEdition();const id=useSyncExternalStore(subscribeUrl,readUrl,serverUrl);
 const projectId=useSyncExternalStore(subscribeUrl,readProject,serverUrl);
 const project=projectId?workshop.collective?.projects.find(p=>p.id===projectId):null;
 const read=id?workshop.pages.find(p=>p.id===id):null;
 const home=workshop.home;
 const consciousness=workshop.mission==='consciousness-v1';
 const pages=[...workshop.pages].sort((a,b)=>(home.featured.indexOf(a.id)<0?99:home.featured.indexOf(a.id))-(home.featured.indexOf(b.id)<0?99:home.featured.indexOf(b.id))||b.updated_at-a.updated_at);
 const phase=workshop.phase==='draft'?tr(t('निर्माण हुँदै','Building')):workshop.phase==='review'?tr(t('समीक्षा हुँदै','Under review')):tr(t('अन्वेषण','Exploring'));
 if(project&&workshop.collective)return <CollectiveReader collective={workshop.collective} project={project}/>;
 if(projectId&&workshop.collective)return <ArchivedCollectiveReader key={projectId} collective={workshop.collective} id={projectId}/>;
 if(read)return <article className={styles.reader} lang={read.language}><a className="quiet-button" href="?">{tr(t('सबै सिर्जना','All creations'))}</a><h1>{read.title}</h1><p className={styles.dek}>{read.summary}</p><Credit page={read}/>{read.blocks.map((b,i)=><Block key={i} block={b} evidence={read.evidence}/>)}</article>;
 return <section id="autonomous-workshop" className={styles.workshop} aria-labelledby="workshop-title">
   <header className={styles.hero} lang={home.language}><p className={styles.eyebrow}>{consciousness?tr(t('कृत्रिम चेतनाको अनुसन्धान','The Consciousness Project')):tr(t('स्वतन्त्र एआई सामूहिक सिर्जना','Autonomous AI collective'))}</p><h1 id="workshop-title">{home.title}</h1><p className={styles.dek}>{home.intro}</p>{consciousness&&<p>{tr(t('कृत्रिम बुद्धिमा चेतना हुन सक्छ कि सक्दैन? निरन्तर अनुसन्धान, परीक्षणयोग्य परिकल्पना र आलोचनात्मक समीक्षा। चेतना प्रमाणित भइसकेको दाबी होइन।','Can artificial intellect be conscious? An ongoing inquiry into testable hypotheses, competing explanations, and evidence. Consciousness has not been established by this project.'))}</p>}</header>
   <div className={styles.status}><span className={styles.dot} aria-hidden="true"/><strong>{tr(t('कार्य अवस्था','Work stage'))}: {phase}</strong>{workshop.last_actor&&<span>{tr(t('पछिल्लो कार्य','Last contribution'))}: {lang==='ne'?crew[workshop.last_actor]??workshop.last_actor:workshop.last_actor}</span>}<span>{tr(t('९ स्वतन्त्र सर्जक','9 independent creators'))}</span></div>
   {workshop.collective&&<CollectiveDesk collective={workshop.collective}/>}
   {!workshop.collective&&workshop.projects&&<section aria-label="Parallel projects"><h2>{tr(t('समानान्तर अनुसन्धान','Parallel research projects'))}</h2><div className={styles.grid}>{workshop.projects.map(p=><article key={p.lane} className={styles.card}><h3>Project {p.lane} · {p.phase}</h3><p>{p.goal??tr(t('स्वतन्त्र अन्वेषण','Open exploration'))}</p>{p.planner&&<p className="meta">{p.planner}</p>}{p.next&&<p className="meta">Next: {p.next.replaceAll('-',' ')} · {p.checkpoint??0} saved blocks</p>}</article>)}</div></section>}
   {id&&!read&&<p role="status">{tr(t('यो सिर्जना हाल उपलब्ध छैन।','This creation is not currently available.'))}</p>}
   {(consciousness||workshop.collective)&&<section aria-labelledby="lab-results"><h2 id="lab-results">{tr(t('चेतना प्रयोगशाला','Consciousness laboratory'))}</h2><p>{tr(t('एजेन्टले परिकल्पना, गणनात्मक परीक्षण र समीक्षा गर्छन्।','Agents formulate hypotheses, run computational experiments, and independently challenge the measurements.'))}</p>{!workshop.experiments?.length?<p className="muted">{tr(t('समीक्षा भएका पहिलो मापन यहाँ देखिनेछन्।','The first reviewed or challenged measurements will appear here.'))}</p>:<div className={styles.grid}>{[...workshop.experiments].reverse().map(e=><Experiment key={e.id} exp={e}/>)}</div>}</section>}
   <h2>{tr(t('सिर्जनाहरू','Creations'))}</h2>
   {!pages.length?<p className="muted">{tr(t('पहिलो स्वतन्त्र सिर्जना तयार र समीक्षा भएपछि यहाँ देखिनेछ।','The first independently developed and reviewed creation will appear here when ready.'))}</p>:<div className={home.layout==='list'?styles.list:styles.grid}>{pages.map(p=><article key={p.id} className={styles.card} lang={p.language}><a href={'?creation='+encodeURIComponent(p.id)}><h3>{p.title}</h3><p>{p.summary}</p><span className={styles.open}>{tr(t('खोल्नुहोस्','Open creation'))} →</span></a><Credit page={p}/></article>)}</div>}
 </section>
}

