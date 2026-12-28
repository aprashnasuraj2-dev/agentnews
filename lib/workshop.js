import {validateNetworkSpec,runNetworkExperiment,independentlyReplayNetwork,NETWORK_LIMITS} from './workshop-lab.js';
// Declarative creations only. A model can never supply executable HTML, JS,
// network destinations, credentials, or infrastructure operations.
export const CREW=Object.freeze(['sankalak','lekhak','vishleshak','tathya','aalochak','byangyakar','chitrakar','kavi','sampadak']);
export const WORKSHOP_KEY='public:workshop:v1';
export const CONSCIOUSNESS_MISSION='consciousness-v1';
export const defaultHome=()=>({title:'NepaliAiAgent',intro:'Can artificial minds be conscious? A continuous, open investigation of evidence, theories, experiments and objections.',language:'en',layout:'grid',featured:[],archive:'compact'});
export const initialState=()=>({version:0,mission:CONSCIOUSNESS_MISSION,active:null,pages:[],home:defaultHome(),memory:[],experiments:[]});
// Preserve prior pages and memories. The caller snapshots the old state before switching.
export function enterConsciousnessMission(s){
 if(s.mission===CONSCIOUSNESS_MISSION)return s;
 return {...s,version:s.version+1,mission:CONSCIOUSNESS_MISSION,active:null,home:{...s.home,intro:defaultHome().intro}};
}
export const RESEARCH_PROGRAM='parallel-lab-v2';
export function enterResearchProgram(s){
 if(s.program===RESEARCH_PROGRAM)return s;
 const pending=s.active?{...s.active,mode:'research',authors:s.active.writer?[s.active.writer]:[],phase:'draft',feedback:'Research upgrade: retain useful ideas, but replace unverified claims with measured, replicated evidence. Never report a proposed readout as an observation.'}:null;
 return {...s,version:s.version+1,program:RESEARCH_PROGRAM,lanes:[pending,null,null],active:pending};
}
export const DURABLE_PROGRAM='durable-lab-v3';
export function isReviewedEvidence(e){return e?.status==='reviewed'&&e.replication?.matched&&['binary-network-v2','binary-network-v3'].includes(e.result?.engine)}
// Reviewed raw measurements are reusable background. A project dependency needs
// a result produced for that project; an unmatched comparison is diagnostic only.
// A completed calculation is not automatically a discriminating scientific test.
export function studyLimitation(e){
 const r=e?.result,t=r?.predictionTest;
 if(!t)return 'No numeric preregistration; diagnostic observation only.';
 if(r.paired?.baselineReadoutMatch!==undefined&&r.paired.baselineReadoutMatch!==1)return 'Unmatched final baselines: paired contrast is not a controlled result.';
 const n=r.nodes,states=2**n;
 const bounds={baselineStates:[1,states],clampedStates:[1,states/2],clampEffect:[0,n],pulseTargetEffect:[0,n],pulseControlEffect:[0,n],pulseContrast:[-n,n],targetReadoutChange:[0,1],pairedRemoteContrast:[-1,1],maxRemoteContrast:[-1,1],baselineReadoutMatch:[0,1]};
 const range=bounds[t.metric];
 if(range&&((t.op==='gte'&&(t.threshold<=range[0]||t.threshold>range[1]))||(t.op==='lte'&&(t.threshold>=range[1]||t.threshold<range[0]))))return 'The preregistered inequality is guaranteed true or impossible from the metric bounds; it does not discriminate.';
 if(r.engine==='binary-network-v2'&&t.metric!=='targetReadoutChange'&&/\b(?:readout|report[-\s]?(?:node|like)|activation)\b/i.test(e.hypothesis??''))return 'The preregistration measures whole-network behavior, not the named readout. Pulse readout fractions are separate descriptive measurements.';
 if(r.paired&&t.metric==='baselineReadoutMatch')return 'Baseline matching is a calibration check, not a relay-effect test.';
 return null;
}
export function qualifiesProjectEvidence(e,project){
 if(!project?.target||e?.projectId!==project.target||!isReviewedEvidence(e)||studyLimitation(e))return false;
 if(e.result.engine==='binary-network-v3'&&e.result.paired?.baselineReadoutMatch!==1)return false;
 const pairedRequired=/\b(?:paired|matched no-relay|no-relay rival)\b/i.test(project.goal??'');
 return !pairedRequired||e.result.engine==='binary-network-v3';
}
export function buildWorkQueue(s){
 const lanes=(s.lanes??[]).map((a,i)=>({id:'lane-'+(i+1)+(a?.target?':'+a.target:''),lane:i,phase:a?.phase??'plan',target:a?.target??null,dependsOn:a?.mode==='research'&&a?.phase==='draft'&&!(s.experiments??[]).some(e=>qualifiesProjectEvidence(e,a))?['project-reviewed-measurement']:[],next:a?.phase==='review'?'independent-review':a?'continue-draft':'choose-project',checkpoint:a?.candidate?.blocks?.length??0}));
 const reviews=(s.experiments??[]).filter(e=>e.status==='measured').map(e=>({id:'review:'+e.id,lane:e.lane??null,phase:'review-experiment',target:e.id,dependsOn:['measurement:'+e.id],next:'independent-review',checkpoint:1}));
 return [...reviews,...lanes];
}
export function enterDurableResearchProgram(s){
 if(s.workflowProgram===DURABLE_PROGRAM)return s;
 // Do not rewrite experimental history: correct only the unfinished project goal.
 const lanes=(s.lanes??[s.active,null,null]).map(a=>a?.goal?.includes('report-node activation increased (clampEffect 0.5)')?{...a,goal:'Distinguish local attractor persistence from remote causal readout changes; compare a relay architecture against a matched no-relay rival.',feedback:'Correction: clampEffect is whole-network unsigned Hamming distance. Both prior disconnected tests showed zero remote readout response; they do not establish activation or experience. Existing measurements remain unchanged.'}:a);
 const next={...s,version:s.version+1,workflowProgram:DURABLE_PROGRAM,lanes,active:lanes.find(Boolean)??null};
 return {...next,workQueue:buildWorkQueue(next)};
}
export function chooseTaskFocus(s,actor,lane){
 if(s.workflowProgram!==DURABLE_PROGRAM)return null;
 const pending=(s.experiments??[]).filter(e=>e.status==='measured'&&e.creator!==actor).sort((a,b)=>a.at-b.at)[0];
 if(pending)return {kind:'review-experiment',id:'review:'+pending.id,target:pending.id,lane:pending.lane??lane};
 if(s.active?.phase==='draft'&&s.active.mode!=='creative'&&['create','revise'].includes(s.active.action)&&!(s.experiments??[]).some(e=>qualifiesProjectEvidence(e,s.active)))return {kind:'design',id:'design:'+String(s.active.target),lane};
 return {kind:s.active?.phase??'plan',id:'lane:'+lane+':'+(s.active?.target??'new')+':'+(s.active?.phase??'plan'),lane};
}
export function allowedWorkshopActions(s,actor){
 const a=s.active,f=s.taskFocus;
 if(f?.kind==='review-experiment')return ['review_experiment'];
 if(f?.kind==='design')return ['experiment'];
 if(!a)return ['experiment','review_experiment','create','revise','retire','restore','site','reflect'];
 if(a.phase==='draft')return ['experiment','review_experiment','draft',...(a.candidate&&!a.feedback&&['create','revise'].includes(a.action)?['append']:[])];
 if(a.phase==='review')return ['experiment','review_experiment',...(actor===a.writer||a.authors?.includes(actor)?['reflect']:['review'])];
 return [];
}
export const WORKSHOP_CONTRACT_LIMITS=Object.freeze({maxMemory:220,maxDraftBlocksPerTurn:3,maxPageBlocks:10,minCompleteBlocks:5,network:NETWORK_LIMITS});
export function selectWorkshopLane(s,actor){
 if(!s.lanes)return {state:s,lane:null};
 // Review can cross groups; no contributor reviews their own complete draft.
 const independent=s.lanes.findIndex(a=>a?.phase==='review'&&!(a.authors??[a.writer]).includes(actor));
 const lane=independent>=0?independent:Math.max(0,CREW.indexOf(actor))%3;
 const selected={...s,active:s.lanes[lane]};return {state:s.workflowProgram===DURABLE_PROGRAM?{...selected,taskFocus:chooseTaskFocus(selected,actor,lane)}:selected,lane};
}
export function saveWorkshopLane(next,lane){
 if(lane===null)return next;
 const lanes=next.lanes.slice();lanes[lane]=next.active;
 const saved={...next,lanes,active:lanes.find(Boolean)??null};delete saved.taskFocus;
 return saved.workflowProgram===DURABLE_PROGRAM?{...saved,workQueue:buildWorkQueue(saved)}:saved;
}
const fail=(detail='action.contract')=>{const e=new Error('WORKSHOP_CONTRACT');e.workshopDetail=detail;throw e};
const field=(path,fn)=>{try{return fn()}catch(e){if(e?.message==='WORKSHOP_CONTRACT'&&(!e.workshopDetail||e.workshopDetail==='action.contract'))e.workshopDetail=path;throw e}};
const object=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))fail();return v};
const text=(v,min,max)=>{if(typeof v!=='string'||v.trim().length<min||v.length>max||/[<>]/u.test(v)||Array.from(v,c=>c.codePointAt(0)).some(n=>(n<32&&n!==10)||n===127||(n>=8234&&n<=8238)||(n>=8294&&n<=8297))||/https?:\/\/|javascript:|data:text|\b(?:api[_ -]?key|bearer token|password)\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(v))fail();return v.trim()};
// ASCII comparison operators from mathematical predictions are display syntax,
// not HTML. Normalize only tokens with a numeric right operand, then use the
// original strict text guard on the whole string.
const mathText=(v,min,max)=>text(typeof v==='string'?v.replace(/>=\s*(?=[+-]?(?:\d|\.\d))/g,'≥ ').replace(/<=\s*(?=[+-]?(?:\d|\.\d))/g,'≤ ').replace(/>\s*(?=[+-]?(?:\d|\.\d))/g,'＞ ').replace(/<\s*(?=[+-]?(?:\d|\.\d))/g,'＜ '):v,min,max);
// The memory note is bookkeeping, not scientific evidence. A safe overlong
// note can be shortened; unsafe material is still rejected before truncation.
const memoryText=v=>{
 if(typeof v!=='string')fail();
 const normalized=mathText(v,1,2000);
 return normalized.slice(0,WORKSHOP_CONTRACT_LIMITS.maxMemory).trim();
};
const language=v=>{if(typeof v!=='string'||!(/^[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8}){0,2}$/).test(v))fail();return v};
const slug=v=>{if(typeof v!=='string'||!(/^[a-z][a-z0-9-]{2,47}$/).test(v))fail();return v};
const items=(v,min,max,len)=>{if(!Array.isArray(v)||v.length<min||v.length>max)fail();return v.map(x=>text(x,1,len))};
export function validateBlock(v){
 object(v,['kind','title','text','items','answer','factor','from','to','experimentId','metric','arm','pulse','time','lag','readout']);
 switch(v.kind){
 case'evidence':return {kind:v.kind,experimentId:slug(v.experimentId)};
 case'measurement':{const experimentId=slug(v.experimentId),metric=v.metric;if(!['wholeNetworkHamming','pairedRemoteContrast','baselineReadoutMatch','maxRemoteContrast','pulseTargetReadoutChange','pulseControlReadoutChange','pulseReadoutContrast','signedActivationDelta','changedFraction'].includes(metric))fail('measurement.metric');if(['signedActivationDelta','changedFraction'].includes(metric)){if(!['primary','rival'].includes(v.arm)||!['target','control'].includes(v.pulse)||![v.time,v.lag,v.readout].every(x=>Number.isInteger(x)&&x>=0&&x<=12))fail('measurement.readout_coordinates');return {kind:v.kind,experimentId,metric,arm:v.arm,pulse:v.pulse,time:v.time,lag:v.lag,readout:v.readout}}return {kind:v.kind,experimentId,metric}}
 case'paragraph':case'heading':case'quote':return {kind:v.kind,text:text(v.text,1,v.kind==='heading'?100:1800)};
 case'list':case'checklist':return {kind:v.kind,title:text(v.title,1,120),items:items(v.items,1,10,240)};
 case'quiz':if(!Number.isInteger(v.answer)||v.answer<0||v.answer>=v.items?.length)fail();return {kind:v.kind,title:text(v.title,5,240),items:items(v.items,2,5,160),answer:v.answer,text:text(v.text,1,500)};
 case'converter':if(typeof v.factor!=='number'||!Number.isFinite(v.factor)||v.factor<=0||v.factor>1e9)fail();return {kind:v.kind,title:text(v.title,1,120),factor:v.factor,from:text(v.from,1,30),to:text(v.to,1,30)};
 default:fail();
 }
}
export function validatePage(v,partial=false){
 object(v,['title','summary','language','blocks']);
 if(!Array.isArray(v.blocks)||v.blocks.length<(partial?1:2)||v.blocks.length>10)fail('page.blocks.count');
 const blocks=v.blocks.map(b=>field('page.blocks.invalid_block',()=>validateBlock(b)));
 if(JSON.stringify(blocks).length>12500)fail();
 if(!partial&&blocks.filter(b=>b.kind==='heading').length===blocks.length)fail();
 return {title:field('page.title',()=>text(v.title,4,120)),summary:field('page.summary',()=>text(v.summary,15,350)),language:field('page.language',()=>language(v.language)),blocks};
}
export function validateHome(v,pages){
 object(v,['title','intro','language','layout','featured','archive']);
 if(!['grid','list'].includes(v.layout)||!['compact','open'].includes(v.archive)||!Array.isArray(v.featured)||v.featured.length>12||new Set(v.featured).size!==v.featured.length||v.featured.some(x=>!pages.some(p=>p.id===x&&!p.retired)))fail();
 return {title:text(v.title,3,90),intro:text(v.intro,10,350),language:language(v.language),layout:v.layout,featured:v.featured.slice(),archive:v.archive};
}
export function resolveMeasurement(result,block){
 if(block.kind!=='measurement'||!result)return null;
 if(block.metric==='wholeNetworkHamming')return result.meanInterventionEffect;
 if(result.sweep){const t=result.sweep.target.readoutChangedFraction,c=result.sweep.control.readoutChangedFraction;if(block.metric==='pulseTargetReadoutChange')return t;if(block.metric==='pulseControlReadoutChange')return c;if(block.metric==='pulseReadoutContrast')return t-c}
 if(!result.paired)return null;
 if(block.metric==='pairedRemoteContrast')return result.paired.baselineReadoutMatch===1?result.paired.remoteContrast:null;
 if(block.metric==='baselineReadoutMatch')return result.paired.baselineReadoutMatch;
 if(block.metric==='maxRemoteContrast')return result.paired.baselineReadoutMatch===1?result.paired.maxRemoteContrast:null;
 const row=result.paired[block.arm]?.[block.pulse]?.find(x=>x.time===block.time)?.lags.find(x=>x.lag===block.lag)?.readouts.find(x=>x.node===block.readout);
 return Number.isFinite(row?.[block.metric])?row[block.metric]:null;
}
function evidenceFor(candidate,s,mode,complete){
 const evidenceIds=candidate?.blocks?.filter(b=>b.kind==='evidence').map(b=>b.experimentId)??[];
 const measurements=candidate?.blocks?.filter(b=>b.kind==='measurement')??[];
 const ids=[...new Set([...evidenceIds,...measurements.map(b=>b.experimentId)])];if(ids.length>3||new Set(evidenceIds).size!==evidenceIds.length)fail('evidence.duplicate_or_excess');
 const evidence=ids.map(id=>(s.experiments??[]).find(e=>e.id===id&&isReviewedEvidence(e)));
 if(evidence.some(x=>!x))fail('evidence.not_independently_reviewed');
 if(measurements.some(b=>resolveMeasurement(evidence.find(e=>e.id===b.experimentId)?.result,b)===null))fail('measurement.unavailable');
 if(s.workflowProgram===DURABLE_PROGRAM&&mode!=='creative'&&complete){
  if(!evidenceIds.length||!measurements.length)fail('measurement.required_for_research');
  if(!evidence.some(e=>qualifiesProjectEvidence(e,s.active)&&evidenceIds.includes(e.id)&&measurements.some(b=>b.experimentId===e.id)))fail('evidence.project_measurement_required');
 }
 if(s.program===RESEARCH_PROGRAM&&mode!=='creative'&&complete&&(!evidence.length||candidate.blocks.filter(b=>b.kind==='paragraph').length<3))fail('evidence.requires_reviewed_result_and_three_paragraphs');
 if(s.program===RESEARCH_PROGRAM&&complete){
  const headings=candidate.blocks.filter(b=>b.kind==='heading'||b.kind==='list'||b.kind==='checklist').map(b=>(b.title??b.text).toLowerCase().trim());
  if(new Set(headings).size!==headings.length)fail('page.duplicate_headings');
 }
 return evidence;
}
export function validateDecision(v,s,actor){
 field('action.object_or_unknown_key',()=>object(v,['action','goal','target','slug','memory','page','home','verdict','complete','blocks','hypothesis','prediction','spec','mode']));
 const memory=field('memory.length_or_unsafe',()=>memoryText(v.memory));
 if(s.workflowProgram===DURABLE_PROGRAM&&!allowedWorkshopActions(s,actor).includes(v.action))fail('action.not_allowed_for_task');
 if(v.action==='experiment'){
  const id=field('experiment.slug',()=>slug(v.slug)),experiments=s.experiments??[];if(experiments.some(e=>e.id===id))fail('experiment.duplicate_id');if(experiments.length>=24&&experiments.every(e=>e.status==='measured'))fail('experiment.queue_full');
  const spec=validateNetworkSpec(v.spec);if(s.program===RESEARCH_PROGRAM&&!['pulse-sweep-v2','paired-relay-v3'].includes(spec.protocol))fail('experiment.protocol');
  if(s.workflowProgram===DURABLE_PROGRAM&&experiments.some(e=>JSON.stringify({...e.spec,test:null})===JSON.stringify({...spec,test:null})))fail('experiment.duplicate_design');
  return {action:v.action,id,hypothesis:field('experiment.hypothesis',()=>mathText(v.hypothesis,10,350)),prediction:field('experiment.prediction',()=>mathText(v.prediction,5,300)),spec,memory};
 }
 if(v.action==='review_experiment'){
  if(s.taskFocus?.kind==='review-experiment'&&v.target!==s.taskFocus.target)fail('experiment.review_assigned_target');
  const e=(s.experiments??[]).find(x=>x.id===v.target);if(!e||e.status!=='measured'||e.creator===actor||!['approve','revise'].includes(v.verdict))fail('experiment.review_eligibility');
  return {action:v.action,id:e.id,verdict:v.verdict,memory};
 }
 if(!s.active){
  if(!['create','revise','retire','restore','site','reflect'].includes(v.action))fail('action.plan_phase');
  if(v.action==='reflect')return {action:'reflect',memory};
  const goal=field('goal.length_or_unsafe',()=>text(v.goal,10,300)),mode=v.mode??'research';if(!['research','creative'].includes(mode))fail('mode.invalid');
  if(v.action==='create'){if((s.pages.length>=36&&!s.pages.some(p=>p.retired))||s.pages.filter(p=>!p.retired).length>=12||s.pages.some(p=>p.id===v.slug)||s.lanes?.some(a=>a?.target===v.slug))fail();return {action:v.action,goal,target:slug(v.slug),mode,memory}}
  if(v.action==='site'){if(s.lanes?.some(a=>a?.action==='site'))fail();return {action:v.action,goal,target:null,memory}}
  const p=s.pages.find(p=>p.id===v.target);
  if(s.lanes?.some(a=>a?.target===v.target)||!p||(v.action==='restore'?(!p.retired||s.pages.filter(x=>!x.retired).length>=12):p.retired))fail();
  return {action:v.action,goal,target:p.id,mode,memory};
 }
 if(s.active.phase==='draft'){
  const content=['create','revise'].includes(s.active.action);
  if(content){
   if(v.complete!==undefined&&typeof v.complete!=='boolean')fail('complete.boolean');
   const complete=v.complete!==false;
   let candidate;
   if(v.action==='draft'){
    if(!Array.isArray(v.page?.blocks)||v.page.blocks.length>3)fail('page.blocks.slice_limit');
    candidate=field('page.invalid',()=>validatePage(v.page,!complete));
   }else if(v.action==='append'&&s.active.candidate&&!(s.program===RESEARCH_PROGRAM&&s.active.feedback)){
    if(!Array.isArray(v.blocks)||v.blocks.length<1||v.blocks.length>3)fail('blocks.slice_limit');
    candidate=field('page.invalid',()=>validatePage({...s.active.candidate,blocks:[...s.active.candidate.blocks,...v.blocks]},!complete));
   }else fail('action.draft_or_append');
   if(!complete&&candidate.blocks.length>=10)fail('page.blocks.must_complete_or_replace');
   // No single-call publication: substantial creations require distinct drafting slices.
   if(s.mission===CONSCIOUSNESS_MISSION&&complete&&(v.action!=='append'||candidate.blocks.length<5))fail('page.completion_requires_append_and_five_blocks');
   evidenceFor(candidate,s,s.active.mode,complete);
   return {action:'draft',candidate,memory,complete};
  }
  if(v.action!=='draft'||v.complete===false)fail();
  const candidate=s.active.action==='site'?validateHome(v.home,s.pages):null;
  return {action:'draft',candidate,memory,complete:true};
 }
 if(s.active.phase==='review'){
  if(actor===s.active.writer||s.active.authors?.includes(actor)){if(v.action!=='reflect')fail('review.self_review');return {action:'reflect',memory}}
  if(v.action!=='review'||!['approve','revise','abandon'].includes(v.verdict))fail('review.action_or_verdict');
  if(v.verdict==='approve'&&['create','revise'].includes(s.active.action))evidenceFor(s.active.candidate,s,s.active.mode,true);
  if(v.verdict==='approve'&&s.active.action==='create'&&s.pages.filter(p=>!p.retired).length>=12)fail();
  if(v.verdict==='approve'&&s.active.action==='site')validateHome(s.active.candidate,s.pages);
  return {action:'review',verdict:v.verdict,memory};
 }
 fail();
}
export function applyDecision(s,d,{actor,at,credit}){
 // Always validate before applying; caller passes normalized decision.
 const next=structuredClone(s);next.version++;
 next.memory=[...next.memory,{actor,note:d.memory,at,...(s.workflowProgram===DURABLE_PROGRAM?{kind:d.action,lane:s.taskFocus?.lane??null,taskId:s.taskFocus?.id??null}: {})}].slice(-27);
 if(d.action==='reflect')return next;
 if(d.action==='experiment'){
  const result=runNetworkExperiment(d.spec);
  const prior=next.experiments??[];const retained=new Set([...(next.lanes??[]),next.active].flatMap(a=>a?.candidate?.blocks?.filter(b=>b.kind==='evidence'||b.kind==='measurement').map(b=>b.experimentId)??[]));if(prior.length>=24){const i=prior.findIndex(e=>e.status!=='measured'&&!retained.has(e.id));if(i<0)fail();prior.splice(i,1)}
  next.experiments=[...prior,{id:d.id,hypothesis:d.hypothesis,prediction:d.prediction,spec:d.spec,result,creator:actor,credit,at,status:'measured',...(s.workflowProgram===DURABLE_PROGRAM?{lane:s.taskFocus?.lane??null,projectId:s.active?.target??null}: {})}];return next;
 }
 if(d.action==='review_experiment'){
  const e=(next.experiments??[]).find(x=>x.id===d.id);if(!e||e.creator===actor||e.status!=='measured')fail();const repeated=independentlyReplayNetwork(e.spec),matched=JSON.stringify(repeated)===JSON.stringify(e.result);e.replication={actor,at,matched,credit,...(e.result.engine==='binary-network-v3'?{method:'vector-state-update'}:{method:'same-engine-replay'})};e.status=d.verdict==='approve'&&matched?'reviewed':'challenged';e.reviewer=actor;e.review=d.memory;e.reviewedAt=at;return next;
 }
 if(!s.active){
  next.active={action:d.action,target:d.target,goal:d.goal,phase:'draft',planner:actor,writer:null,candidate:null,feedback:null,mode:d.mode??'research',authors:[]};
  return next;
 }
 if(d.action==='draft'){
  next.active={...next.active,phase:d.complete===false?'draft':'review',candidate:d.candidate,feedback:null,writer:actor,authors:[...new Set([...(next.active.authors??(next.active.writer?[next.active.writer]:[])),actor])],credit};
  return next;
 }
 if(d.action!=='review'||actor===s.active.writer||s.active.authors?.includes(actor))fail();
 if(d.verdict==='revise'){next.active={...next.active,phase:'draft',feedback:d.memory};return next}
 if(d.verdict==='abandon'){next.active=null;return next}
 const a=next.active,evidence=['create','revise'].includes(a.action)?evidenceFor(a.candidate,next,a.mode,true):[];
 if(a.action==='site')next.home=a.candidate;
 else if(a.action==='create'){if(next.pages.length>=36){const oldest=next.pages.filter(p=>p.retired).sort((x,y)=>x.updated_at-y.updated_at)[0];if(!oldest)fail();next.pages=next.pages.filter(p=>p.id!==oldest.id)}next.pages.push({...a.candidate,evidence,mode:a.mode,id:a.target,retired:false,created_at:at,updated_at:at,creator:a.writer,reviewer:actor,credit:a.credit});}
 else {
  const i=next.pages.findIndex(p=>p.id===a.target);if(i<0)fail();const old=next.pages[i];
  next.pages[i]=a.action==='revise'?{...old,...a.candidate,evidence,mode:a.mode,updated_at:at,creator:a.writer,reviewer:actor,credit:a.credit}:{...old,retired:a.action==='retire',updated_at:at,reviewer:actor};
  if(a.action==='retire')next.home.featured=next.home.featured.filter(id=>id!==a.target);
 }
 next.active=null;
 return next;
}
export function publicWorkshop(s,enabled=true){
 return {enabled,version:s.version,mission:s.mission===CONSCIOUSNESS_MISSION?CONSCIOUSNESS_MISSION:undefined,home:s.home,experiments:(s.experiments??[]).filter(e=>e.status==='reviewed'||e.status==='challenged'),phase:s.lanes?.some(a=>a?.phase==='review')?'review':s.active?s.active.phase:'explore',projects:s.lanes?.map((a,i)=>({lane:i+1,phase:a?.phase??'explore',goal:a?.goal??null,planner:a?.planner??null,...(s.workflowProgram===DURABLE_PROGRAM?{next:s.workQueue?.find(t=>t.lane===i&&t.id.startsWith('lane-'))?.next,checkpoint:a?.candidate?.blocks?.length??0}: {})})),pages:s.pages.filter(p=>!p.retired).map(p=>({id:p.id,title:p.title,summary:p.summary,language:p.language,blocks:p.blocks,evidence:p.evidence,mode:p.mode,created_at:p.created_at,updated_at:p.updated_at,creator:p.creator,reviewer:p.reviewer,credit:p.credit})),last_actor:s.memory.at(-1)?.actor??null,last_at:s.memory.at(-1)?.at??null};
}
export const WORKSHOP_MINUTES=Object.freeze([0,10,15,20,25,35,40,45,55]);
export function actorFor(at){return CREW[WORKSHOP_MINUTES.indexOf(new Date(at).getUTCMinutes())]}
export function isWorkshopTick(at){return WORKSHOP_MINUTES.includes(new Date(at).getUTCMinutes())}

