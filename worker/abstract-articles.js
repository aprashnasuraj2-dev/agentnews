import {dayNpt,deferred,saveCheckpoint,isResumable} from './durable-work.js';
import {hasQualifiedRoute} from './control-plane.js';
import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';
import {compileTaskPlan} from './task-plan.js';
import {claimInvocation,completeInvocation,markInvocationUnknown,sealExecutionReceipt} from './receipts.js';

const VERSION='nepaliaiagent-abstract/1.1.0',FIRST_AUTOMATED_DATE='2026-12-17',NPT_MS=20_700_000;
const PUBLIC_LIST='public:abstract-articles:v1';
const PROVIDERS=new Set(['nvidia','groq','google','openrouter','gemini','cerebras','cloudflare','kilo','openai','anthropic']);
export const ABSTRACT_ID=/^abstract_\d{8}_[12]$/u;
export const abstractId=(day,slot)=>'abstract_'+day.replaceAll('-','')+'_'+slot;
const validDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/u.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
const validSlot=slot=>slot===1||slot===2;
const now=()=>Math.floor(Date.now()/1000);
const roles={agent:'NepaliAiAgent लेखन एजेन्ट',editorial:'NepaliAiAgent सम्पादकीय डेस्क'};

// Same existing Cron :40 UTC (= :25 NPT). Do not run on every visitor or every Cron tick.
// Two scheduled starts and a bounded number of catch-up opportunities on the same calendar day.
const laneHours=new Set([7,8,10,14,18,19,21,23]);
const catchupHours=new Set([7,8,18,19,20,21,22,23]);
export function abstractSlotsForTick(ms){
 if(!Number.isFinite(ms))return [];
 const local=new Date(ms+NPT_MS),hour=local.getUTCHours();
 const minute=local.getUTCMinutes();
 if(!((minute===25&&laneHours.has(hour))||(minute===55&&catchupHours.has(hour))))return [];
 const date=local.toISOString().slice(0,10);
 if(date<FIRST_AUTOMATED_DATE)return [];
 return (hour>=18?[1,2]:[1]).map(slot=>({type:'abstract_article',date,slot}));
}
const lanes=[
 ['सार्वजनिक सेवा र प्रतीक्षाको मूल्य','नागरिकले आफ्नो समय दिनुपर्छ भन्ने मान्यतालाई फेरि जाँच्नुहोस्।'],
 ['प्रमाण र विश्वसनीयता एउटै हुन् कि होइनन्','गल्ती इमानदारीपूर्वक स्वीकार्ने प्रणाली कसरी सफल देखिने प्रणालीभन्दा बलियो हुन सक्छ?'],
 ['सहरमा साझा ठाउँ र प्रयोगको अधिकार','शहर कसले बनाउँछ र को त्यसमा बस्न पाउँछ भन्ने छुट्याउनुहोस्।'],
 ['सुविधा र अदृश्य लागत','एउटाको काम सजिलो हुँदा कसको काम अरू जटिल हुन सक्छ?'],
 ['पूर्वाधार र मर्मतको प्रतिष्ठा','उद्घाटनभन्दा टिकाउपनको राजनीति किन फरक हुन्छ?'],
 ['कामको सीप र देखिने नतिजा','प्रमाण, प्रतिवेदन र दक्षता कसरी एकअर्कालाई सहयोग वा अवरोध गर्छन्?'],
 ['समुदायको स्मृति र सार्वजनिक अभिलेख','के बचाउने भन्ने निर्णयले भविष्यमा कसको अनुभव देखिने बनाउँछ?'],
 ['सानो संस्थामा असहमतिको उपयोग','निर्णय गरिसकेपछि पनि प्रश्न सोध्ने सुरक्षित बाटो कस्तो हुन्छ?'],
 ['नयाँ प्रविधि र मानवीय विवेक','काम सुम्पनु र निर्णय सुम्पनु किन एउटै होइन?'],
 ['भाषा, अनुवाद र निर्णय','सुगम भाषामा लेख्दा गहिराइ घट्नैपर्छ भन्ने दाबी जाँच्नुहोस्।'],
 ['शिक्षा र राम्रो प्रश्नको मूल्य','जवाफ छिटो भेटिने संसारमा हामी कुन अभ्यास सिकाउन चाहन्छौँ?'],
 ['निजी रोजाइ र सामूहिक नियम','व्यक्तिगत सुविधा र सामूहिक विश्वास सुध्रिने नियमको सीमाना कहाँ पर्छ?'],
 ['गोपनीयता र उपयोगी सम्झना','अभिलेख बनाउनु मात्र होइन, कहिले बिर्सनु पनि उपयोगी हुन्छ?'],
 ['स्वचालित सिफारिस र स्वतन्त्र जिज्ञासा','मन पर्ने कुरा मात्र देखाउँदा विचारका लागि के लाभ र के क्षति हुन्छ?']
];
const paragraphCount=[7,12];
const wordCount=s=>s.trim().split(/\s+/u).filter(w=>/\p{L}/u.test(w)).length;
function cleanText(value,min,max,field){
 if(typeof value!=='string')throw new Error('ABSTRACT_'+field+'_TYPE');
 const s=value.normalize('NFC').trim();
 if(s.length<min||s.length>max||!/[\u0904-\u0939\u0958-\u0961]/u.test(s)||/[<>\u0000-\u001f\u007f]|https?:\/\/|www\./iu.test(s))throw new Error('ABSTRACT_'+field+'_FORMAT');
 return s.replace(/[\t ]+/gu,' ');
}
export function validateAbstract(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('ABSTRACT_OBJECT');
 if(!Array.isArray(input.paragraphs_ne)||input.paragraphs_ne.length<paragraphCount[0]||input.paragraphs_ne.length>paragraphCount[1])throw new Error('ABSTRACT_PARAGRAPH_COUNT');
 const paragraphs=input.paragraphs_ne.map(p=>cleanText(p,72,1450,'PARAGRAPH'));
 const words=paragraphs.reduce((n,p)=>n+wordCount(p),0);
 if(words<350||words>1000||new Set(paragraphs).size!==paragraphs.length||paragraphs.some(p=>wordCount(p)<15))throw new Error('ABSTRACT_PARAGRAPH_DEPTH');
 const question_ne=cleanText(input.question_ne,18,550,'QUESTION');
 if(!/[?？]/u.test(question_ne))throw new Error('ABSTRACT_QUESTION_MARK');
 return {title_ne:cleanText(input.title_ne,12,150,'TITLE'),dek_ne:cleanText(input.dek_ne,35,350,'DEK'),theme_ne:cleanText(input.theme_ne,4,90,'THEME'),paragraphs_ne:paragraphs,question_ne};
}
const text={type:'string'};
const contract={type:'object',properties:{title_ne:text,dek_ne:text,theme_ne:text,paragraphs_ne:{type:'array',items:text},question_ne:text},required:['title_ne','dek_ne','theme_ne','paragraphs_ne','question_ne'],additionalProperties:false};
const PLAN=compileTaskPlan([
 {id:'theme_selection',agent:'sankalak',execution:'deterministic',dependsOn:[]},
 {id:'abstract_essay',agent:'lekhak',execution:'model',dependsOn:['theme_selection']},
 {id:'essay_admission',agent:'sampadak',execution:'deterministic',dependsOn:['abstract_essay']}
]);
export function abstractTheme(day,slot){
 const dayNumber=Math.floor(Date.parse(day)/86_400_000),index=((dayNumber%7)+7)%7+(slot===2?7:0);
 return {theme_ne:lanes[index][0],angle_ne:lanes[index][1]};
}
function comparisonKey(v){return v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()}
function phrases(paragraphs){
 const words=comparisonKey(paragraphs.join(' ')).split(' '),out=new Set();
 for(let i=0;i+4<=words.length;i++)out.add(words.slice(i,i+4).join(' '));
 return out;
}
export function repeatedAbstract(essay,earlier){
 const own=phrases(essay.paragraphs_ne);
 return earlier.some(row=>{
  if(comparisonKey(row.title_ne)===comparisonKey(essay.title_ne))return true;
  let prior;try{prior=phrases(JSON.parse(row.paragraphs_json));}catch{return false;}
  let common=0;for(const phrase of own){if(prior.has(phrase))common++;}
  return common>=30&&common/Math.min(own.size,prior.size)>.38;
 });
}
// Keep decisions and editorial feedback in D1, not in a growing conversation.
export function abstractMemory(recent,reason){
 const review=String(reason||'');
 const revise=/ABSTRACT_(PARAGRAPH_COUNT|PARAGRAPH_DEPTH|REPETITIVE|EXAMPLE_LABEL|RECENT_ESSAY_DUPLICATE)/.test(review)
  ?'अघिल्लो मस्यौदा स्वीकृत भएन। दृश्य, कारण, प्रतितर्क र परीक्षणले अलग काम गरून्; एउटै विचार अर्को शब्दमा नदोहोर्‍याउनुहोस्।'
  :/JSON|truncated_model_output|OUTPUT_LIMIT/i.test(review)
   ?'अघिल्लो उत्तर अधुरो वा पढ्न नमिल्ने थियो। अनुच्छेद पूरा गरेर एक मात्र वैध JSON object बन्द गर्नुहोस्।'
   :null;
 const recent_essays=[],encoder=new TextEncoder();
 // Leave room in the 18 KB prompt for the shared Nepali policy and fixed task brief.
 for(const row of recent.slice(0,8)){
  const entry={title_ne:String(row.title_ne||'').slice(0,150),theme_ne:String(row.theme_ne||'').slice(0,90),argument_ne:String(row.dek_ne||'').slice(0,220)};
  if(encoder.encode(JSON.stringify([...recent_essays,entry])).byteLength>6000)break;
  recent_essays.push(entry);
 }
 return {recent_essays,revision_note_ne:revise};
}
export function validateAgentAbstract(essay){
 // Reject unlabeled opening vignettes and internal line recycling, not just exact duplicates.
 if(!/^(?:मानौँ|मानौं|कल्पना गरौँ|कल्पना गरौं|कल्पना गर्नुहोस्)(?:[ ,।:]|$)/u.test(essay.paragraphs_ne[0]))throw new Error('ABSTRACT_EXAMPLE_LABEL');
 const sets=essay.paragraphs_ne.map(p=>phrases([p]));
 for(let i=0;i<sets.length;i++)for(let j=0;j<i;j++){
  let common=0;for(const phrase of sets[i])if(sets[j].has(phrase))common++;
  if(common>=8&&common/Math.min(sets[i].size,sets[j].size)>.32)throw new Error('ABSTRACT_REPETITIVE');
 }
 const final=essay.paragraphs_ne.at(-1),question=essay.question_ne;
 if(final.endsWith(question)){
  const remainder=final.slice(0,-question.length).trim();
  if(wordCount(remainder)<15)throw new Error('ABSTRACT_PARAGRAPH_DEPTH');
  return {...essay,paragraphs_ne:[...essay.paragraphs_ne.slice(0,-1),remainder]};
 }
 return essay;
}
async function draftEssay(env,date,slot){
 const theme=abstractTheme(date,slot),perspective=slot===1?'सार्वजनिक अभ्यासको अनुसन्धानकर्ता: कसले निर्णय गर्छ र कसले लागत बेहोर्छ, छुट्याउनुहोस्।':'अनुमानलाई चुनौती दिने आलोचक: परिचित समाधान कसरी उल्टो नतिजा दिन सक्छ, परीक्षण गर्नुहोस्।';
 const [history,work]=await Promise.all([
  env.DB.prepare("SELECT title_ne,theme_ne,dek_ne,paragraphs_json FROM abstract_articles WHERE published_date<=?1 ORDER BY published_date DESC,slot DESC LIMIT 8").bind(date).all(),
  env.DB.prepare("SELECT reason FROM newsroom_work WHERE id=?1").bind(env.__work.id).first()
 ]);
 const recent=history.results,memory=abstractMemory(recent,work?.reason);
 const messages=[{role:'system',content:`तपाईं NepaliAiAgent का विचार–लेखक हुनुहुन्छ। ‘विचार–प्रयोग’ समाचार होइन: परिचित नेपाली जीवनबाट एउटा साँघुरो, अनपेक्षित प्रश्न छान्नुहोस् र आफ्नो मौलिक तर्क जाँच्नुहोस्। कुनै वास्तविक पछिल्लो घटना, व्यक्ति, संस्था, तथ्याङ्क, अनुसन्धान नतिजा, उद्धरण वा स्रोत नघड्नुहोस्। काल्पनिक उदाहरणलाई ‘मानौँ’ वा ‘कल्पना गरौँ’ भनेर स्पष्ट छुट्याउनुहोस्। अप्रमाणित तथ्यको सट्टा सम्भावित व्याख्या र परीक्षणयोग्य अनुमान दिनुहोस्। गरेका दाबी, आफ्नो अनुमान र विकल्प छुट्टाछुट्टै चिनिने गरी लेख्नुहोस्।
पहिलो अनुच्छेद ‘मानौँ’ वा ‘कल्पना गरौँ’ बाट सुरु गर्नुहोस्। अभिलेखमा देखाइएको शीर्षक मात्र होइन, त्यसको तर्क र उदाहरण पनि नदोहोर्‍याउनुहोस्। प्रश्न उही भए नयाँ कोण छान्नुहोस्।
स्पष्ट सम्पादकीय संरचना: (१) एउटा ठोस दृश्य र त्यसबाट निस्केको प्रश्न, (२–४) मूल मान्यता र कम्तीमा दुई फरक व्याख्या, (५–६) बलियो प्रतितर्क र त्यसले आफ्नो विचार परिवर्तन गर्ने सर्त, (७–१०) पाठक वा संस्थाले गर्न सक्ने सानो, उल्ट्याउन मिल्ने परीक्षण र त्यसको कस्तो परिणामले कुन पक्षलाई बल दिन्छ। हरेक अनुच्छेदले अघिल्लोमा नभएको काम गर्नुपर्छ। प्रतितर्कले साँच्चै मूल दाबीलाई चुनौती देओस्। परीक्षणमा कसले के नाप्छ, केसँग तुलना गर्छ र कुन नतिजाले निष्कर्ष बदल्छ भन्नुहोस्। सारांश दोहोर्‍याएर आवश्यक लम्बाइ नपुर्‍याउनुहोस्। स्वाभाविक, शिष्ट नेपाली, सक्रिय वाक्य, फरक लय; पाठकलाई नैतिक उपदेश नदिनुहोस्। दिनका दुवै लेखको स्वर र विषय भिन्न हुनुपर्छ। शीर्षक एउटा पूरा विचार होस्; आशय अस्पष्ट वा क्लिकबेट नहोस्। ४००–५५० नेपाली शब्द, सातदेखि नौ पूर्ण अनुच्छेद। हरेक अनुच्छेद अलग string; markdown, URL र उपशीर्षक नलेख्नुहोस्। अन्तिम प्रश्न question_ne मा मात्र राख्नुहोस्, अनुच्छेदमा दोहोर्‍याउनु हुँदैन। छाप्नुअघि वाक्य ठूलो स्वरमा पढेजस्तो गरी जाँच्नुहोस्: अनुवादको गन्ध, अपूरो क्रिया र बनावटी संवाद काट्नुहोस्। JSON मात्र: title_ne, dek_ne, theme_ne, paragraphs_ne, question_ne।`},{role:'user',content:JSON.stringify({date,slot,theme,perspective,editorial_memory:memory})}];
 const validate=raw=>{const essay=validateAgentAbstract(validateAbstract(parseJsonObject(raw)));if(repeatedAbstract(essay,recent))throw new Error('ABSTRACT_RECENT_ESSAY_DUPLICATE');return essay};
 const r=await runAgent({...env,MAX_ROUTE_ATTEMPTS:'1'},{messages,tools:[],temperature:.48,maxTokens:6300,purpose:'abstract_article',jsonSchema:contract,validate,limits:{maxModelCalls:1,maxToolCalls:1,maxTotalCalls:1,maxSteps:1,maxContextBytes:18_000,maxOutputChars:16_000,timeoutMs:180_000}});
 return {essay:validate(r.text),route:{provider:r.route.provider,model:r.route.model},execution:r.receipt};
}
function approvedRoute(route){
 const provider=route?.provider,model=route?.model;
 return PROVIDERS.has(provider)&&typeof model==='string'&&/^[a-z0-9][a-z0-9._:/-]{0,149}$/iu.test(model)?{provider,model}:{provider:null,model:null};
}
function byline(v,provenance){
 return typeof v==='string'&&v.length>=4&&v.length<=95&&!/[<>\u0000-\u001f\u007f]|https?:\/\/|www\./iu.test(v)?v.normalize('NFC').trim()||roles[provenance]:roles[provenance];
}
function project(row,includeBody=false){
 const {id,published_date,slot,title_ne,dek_ne,theme_ne,published_at,provider,model,agent_version,byline_ne,provenance}=row;
 const item={id,published_date,slot,title_ne,dek_ne,theme_ne,published_at,provider,model,agent_version,byline_ne,provenance,content_language:'ne'};
 if(includeBody){item.paragraphs_ne=JSON.parse(row.paragraphs_json);item.question_ne=row.question_ne;}
 return item;
}
const indexColumns='id,published_date,slot,title_ne,dek_ne,theme_ne,published_at,provider,model,agent_version,byline_ne,provenance';
const kvPut=(kv,key,value)=>kv.put(key,JSON.stringify(value),{metadata:{version:value.version}});
export async function publishAbstractSnapshots(env,id){
 if(!env.PUBLIC_CACHE)throw new Error('ABSTRACT_SNAPSHOT_UNAVAILABLE');
 const row=await env.DB.prepare("SELECT * FROM abstract_articles WHERE id=?1").bind(id).first();
 if(!row)throw new Error('ABSTRACT_NOT_FOUND');
 const rows=(await env.DB.prepare("SELECT "+indexColumns+" FROM abstract_articles ORDER BY published_date DESC,slot DESC LIMIT 30").all()).results;
 const ts=now(),version=String(row.published_at);
 await kvPut(env.PUBLIC_CACHE,'abstract-article:'+id,{ok:true,schema:'nepaliaiagent-abstract-article/v1',version,content_language:'ne',article:project(row,true)});
 await kvPut(env.PUBLIC_CACHE,PUBLIC_LIST,{ok:true,schema:'nepaliaiagent-abstract-index/v1',version:String(rows.reduce((max,r)=>Math.max(max,r.published_at),0)||ts),generated_at:ts,content_language:'ne',items:rows.map(r=>project(r))});
 return row;
}
async function writeArticle(env,date,slot,essay,provenance,opts={}){
 const id=abstractId(date,slot),route=approvedRoute(opts.route),ts=now();
 await env.DB.prepare("INSERT OR IGNORE INTO abstract_articles(id,published_date,slot,title_ne,dek_ne,theme_ne,paragraphs_json,question_ne,byline_ne,provenance,published_at,provider,model,agent_version) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)").bind(id,date,slot,essay.title_ne,essay.dek_ne,essay.theme_ne,JSON.stringify(essay.paragraphs_ne),essay.question_ne,byline(opts.byline_ne,provenance),provenance,ts,route.provider,route.model,provenance==='agent'?VERSION:null).run();
 return (await env.DB.prepare('SELECT * FROM abstract_articles WHERE id=?1').bind(id).first());
}
// Authenticated Workers Queue only. This never invokes a model or overwrites a published slot.
export async function publishEditorAbstract(env,job){
 const {date,slot}=job;
 if(!validDay(date)||date!==dayNpt()||!validSlot(slot))throw new Error('ABSTRACT_PUBLICATION_SLOT');
 const essay=validateAbstract(job.article);
 const id=abstractId(date,slot),row=await writeArticle(env,date,slot,essay,'editorial',{byline_ne:job.article.byline_ne,route:job.route});
 if(row.provenance!=='editorial'||row.title_ne!==essay.title_ne||row.paragraphs_json!==JSON.stringify(essay.paragraphs_ne))throw new Error('ABSTRACT_SLOT_ALREADY_PUBLISHED');
 await publishAbstractSnapshots(env,id);
 return {id,slot,date};
}
export async function runAbstractSlot(env,job,{startRun,finishRun}){
 const {date,slot}=job;
 if(!validDay(date)||date!==dayNpt()||!validSlot(slot)||!env.__work)return;
 const id=abstractId(date,slot);
 let runId=null,operationKey=null;
 try{
  const existing=await env.DB.prepare("SELECT id,provenance,provider,model FROM abstract_articles WHERE id=?1").bind(id).first();
  let checkpoint=env.__work.checkpoint;
  if(existing&&!checkpoint)return;
  if(checkpoint){
   if(checkpoint.date!==date||checkpoint.slot!==slot||checkpoint.operationKey!=='abstract:'+date+':'+slot)throw new Error('ABSTRACT_CHECKPOINT_MISMATCH');
   runId=checkpoint.runId;operationKey=checkpoint.operationKey;
  }else{
   if(!await hasQualifiedRoute(env))throw deferred('abstract_no_qualified_free_route',3600);
   runId=await startRun(env,'abstract_article','queue',{date,slot});operationKey='abstract:'+date+':'+slot;
   if(!await claimInvocation(env,{operationKey,runId,version:VERSION})){await finishRun(env,runId,'skipped',{error:'duplicate or uncertain abstract invocation'});return;}
   const result=await draftEssay(env,date,slot);
   checkpoint={...result,date,slot,runId,operationKey};
   await saveCheckpoint(env,checkpoint);
  }
  const row=existing||await writeArticle(env,date,slot,validateAbstract(checkpoint.essay),'agent',{route:checkpoint.route});
  if(row.provenance!=='agent'){await finishRun(env,runId,'skipped',{error:'slot filled by editorial publication'});await completeInvocation(env,operationKey);return;}
  await publishAbstractSnapshots(env,id);
  await sealExecutionReceipt(env,{runId,operationKey,version:VERSION,plan:PLAN,subjectId:date+':'+slot,artifactId:id,status:'published',route:checkpoint.route,execution:checkpoint.execution});
  await completeInvocation(env,operationKey);
  await finishRun(env,runId,'succeeded',{...checkpoint.route,requests:checkpoint.execution?.modelCalls||1});
 }catch(e){
  if(operationKey&&!await isResumable(env))await markInvocationUnknown(env,operationKey).catch(()=>{});
  if(runId)await finishRun(env,runId,'failed',{error:String(e?.message||e).slice(0,220),provider:env.__trace?.at(-1)?.provider,model:env.__trace?.at(-1)?.model,requests:env.__work.checkpoint?0:env.__trace?.length||0}).catch(()=>{});
  throw e;
 }
}
