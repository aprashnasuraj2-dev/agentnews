import {validateNetworkSpec,runNetworkExperiment} from './workshop-lab.js';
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
export function selectWorkshopLane(s,actor){
 if(!s.lanes)return {state:s,lane:null};
 // Review can cross groups; no contributor reviews their own complete draft.
 const independent=s.lanes.findIndex(a=>a?.phase==='review'&&!(a.authors??[a.writer]).includes(actor));
 const lane=independent>=0?independent:Math.max(0,CREW.indexOf(actor))%3;
 return {state:{...s,active:s.lanes[lane]},lane};
}
export function saveWorkshopLane(next,lane){
 if(lane===null)return next;
 const lanes=next.lanes.slice();lanes[lane]=next.active;
 return {...next,lanes,active:lanes.find(Boolean)??null};
}
const fail=(detail='action.contract')=>{const e=new Error('WORKSHOP_CONTRACT');e.workshopDetail=detail;throw e};
const field=(path,fn)=>{try{return fn()}catch(e){if(e?.message==='WORKSHOP_CONTRACT'&&(!e.workshopDetail||e.workshopDetail==='action.contract'))e.workshopDetail=path;throw e}};
const object=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))fail();return v};
const text=(v,min,max)=>{if(typeof v!=='string'||v.trim().length<min||v.length>max||/[<>]/u.test(v)||Array.from(v,c=>c.codePointAt(0)).some(n=>(n<32&&n!==10)||n===127||(n>=8234&&n<=8238)||(n>=8294&&n<=8297))||/https?:\/\/|javascript:|data:text|\b(?:api[_ -]?key|bearer token|password)\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(v))fail();return v.trim()};
const language=v=>{if(typeof v!=='string'||!(/^[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8}){0,2}$/).test(v))fail();return v};
const slug=v=>{if(typeof v!=='string'||!(/^[a-z][a-z0-9-]{2,47}$/).test(v))fail();return v};
const items=(v,min,max,len)=>{if(!Array.isArray(v)||v.length<min||v.length>max)fail();return v.map(x=>text(x,1,len))};
export function validateBlock(v){
 object(v,['kind','title','text','items','answer','factor','from','to','experimentId']);
 switch(v.kind){
 case'evidence':return {kind:v.kind,experimentId:slug(v.experimentId)};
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
function evidenceFor(candidate,s,mode,complete){
 const ids=candidate?.blocks?.filter(b=>b.kind==='evidence').map(b=>b.experimentId)??[];
 if(ids.length>3||new Set(ids).size!==ids.length)fail();
 const evidence=ids.map(id=>(s.experiments??[]).find(e=>e.id===id&&e.status==='reviewed'&&e.replication?.matched&&e.result.engine==='binary-network-v2'));
 if(evidence.some(x=>!x))fail('evidence.not_independently_reviewed');
 if(s.program===RESEARCH_PROGRAM&&mode!=='creative'&&complete&&(!evidence.length||candidate.blocks.filter(b=>b.kind==='paragraph').length<3))fail('evidence.requires_reviewed_result_and_three_paragraphs');
 if(s.program===RESEARCH_PROGRAM&&complete){
  const headings=candidate.blocks.filter(b=>b.kind==='heading'||b.kind==='list'||b.kind==='checklist').map(b=>(b.title??b.text).toLowerCase().trim());
  if(new Set(headings).size!==headings.length)fail('page.duplicate_headings');
 }
 return evidence;
}
export function validateDecision(v,s,actor){
 field('action.object_or_unknown_key',()=>object(v,['action','goal','target','slug','memory','page','home','verdict','complete','blocks','hypothesis','prediction','spec','mode']));
 const memory=field('memory.length_or_unsafe',()=>text(v.memory,3,220));
 if(v.action==='experiment'){
  const id=field('experiment.slug',()=>slug(v.slug)),experiments=s.experiments??[];if(experiments.some(e=>e.id===id))fail('experiment.duplicate_id');if(experiments.length>=24&&experiments.every(e=>e.status==='measured'))fail('experiment.queue_full');
  const spec=validateNetworkSpec(v.spec);if(s.program===RESEARCH_PROGRAM&&spec.protocol!=='pulse-sweep-v2')fail('experiment.protocol');
  return {action:v.action,id,hypothesis:field('experiment.hypothesis',()=>text(v.hypothesis,20,350)),prediction:field('experiment.prediction',()=>text(v.prediction,15,300)),spec,memory};
 }
 if(v.action==='review_experiment'){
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
 next.memory=[...next.memory,{actor,note:d.memory,at}].slice(-27);
 if(d.action==='reflect')return next;
 if(d.action==='experiment'){
  const result=runNetworkExperiment(d.spec);
  const prior=next.experiments??[];const retained=new Set([...(next.lanes??[]),next.active].flatMap(a=>a?.candidate?.blocks?.filter(b=>b.kind==='evidence').map(b=>b.experimentId)??[]));if(prior.length>=24){const i=prior.findIndex(e=>e.status!=='measured'&&!retained.has(e.id));if(i<0)fail();prior.splice(i,1)}
  next.experiments=[...prior,{id:d.id,hypothesis:d.hypothesis,prediction:d.prediction,spec:d.spec,result,creator:actor,credit,at,status:'measured'}];return next;
 }
 if(d.action==='review_experiment'){
  const e=(next.experiments??[]).find(x=>x.id===d.id);if(!e||e.creator===actor||e.status!=='measured')fail();const repeated=runNetworkExperiment(e.spec),matched=JSON.stringify(repeated)===JSON.stringify(e.result);e.replication={actor,at,matched,credit};e.status=d.verdict==='approve'&&matched?'reviewed':'challenged';e.reviewer=actor;e.review=d.memory;e.reviewedAt=at;return next;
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
 return {enabled,version:s.version,mission:s.mission===CONSCIOUSNESS_MISSION?CONSCIOUSNESS_MISSION:undefined,home:s.home,experiments:(s.experiments??[]).filter(e=>e.status==='reviewed'||e.status==='challenged'),phase:s.lanes?.some(a=>a?.phase==='review')?'review':s.active?s.active.phase:'explore',projects:s.lanes?.map((a,i)=>({lane:i+1,phase:a?.phase??'explore',goal:a?.goal??null,planner:a?.planner??null})),pages:s.pages.filter(p=>!p.retired).map(p=>({id:p.id,title:p.title,summary:p.summary,language:p.language,blocks:p.blocks,evidence:p.evidence,mode:p.mode,created_at:p.created_at,updated_at:p.updated_at,creator:p.creator,reviewer:p.reviewer,credit:p.credit})),last_actor:s.memory.at(-1)?.actor??null,last_at:s.memory.at(-1)?.at??null};
}
export const WORKSHOP_MINUTES=Object.freeze([0,10,15,20,25,35,40,45,55]);
export function actorFor(at){return CREW[WORKSHOP_MINUTES.indexOf(new Date(at).getUTCMinutes())]}
export function isWorkshopTick(at){return WORKSHOP_MINUTES.includes(new Date(at).getUTCMinutes())}
