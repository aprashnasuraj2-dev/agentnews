import {dayNpt} from './durable-work.js';
import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';

export const MORNING_KEY='public:morning-thought:v1';
const string={type:'string'};
const schema={type:'object',properties:{title_ne:string,thought_ne:string,question_ne:string},required:['title_ne','thought_ne','question_ne'],additionalProperties:false};
const angles=[
 'विद्यालयमा भनिएको सही उत्तर र सोध्न नपाइएको राम्रो प्रश्न',
 'पसलमा उधारो र विश्वासको अदृश्य मूल्य',
 'घर फर्कने बाटोमा कसैको पर्खाइ र स्वतन्त्रताको अर्थ',
 'पानीको धारो, पालो र सबैलाई एउटै नियम लगाउँदाको भिन्न असर',
 'घरको पुरानो भाँडो मर्मत गर्नु र नयाँ किन्नुबीचको साँच्चिकै अप्ठ्यारो',
 'फोनमा राखिएको सम्झना र बिर्सने स्वतन्त्रता',
 'कामबाट फर्कने बसमा नदेखिएको श्रम',
 'घरको निर्णयमा नसुनिएको मानिसको मौनता',
 'पढ्दा आफू गलत भएको थाहा पाउनु र जितेको अनुभवबीचको उल्टो सम्बन्ध',
 'सार्वजनिक घडीमा बचाइएको मिनेट र कसैले त्यसका लागि बुझाएको समय',
 'गाउँको खाली कोठा र घरको अर्थ',
 'कुनै काम नगर्ने अधिकार र अरूका लागि गरिदिनुपर्ने कामबीचको सीमा',
 'भीडमा देखिएको सहमति र असहमतिको मूल्य',
 'आफूले देखेको दृश्य र अरूले त्यही दृश्यबाट निकालेको भिन्न निष्कर्ष'
];
const key=s=>s.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ]/gu,'').replace(/\s+/g,' ').trim();
const words=s=>s.split(/\s+/u).length;
const phrases=s=>{const a=key(s).split(' ');return new Set(a.slice(4).map((_,i)=>a.slice(i,i+5).join(' ')))};
export function validateMorning(input,recent=[]){
 const clean=(name,min,max)=>{
  const s=typeof input?.[name]==='string'?input[name].normalize('NFC').trim():'';
  if(s.length<min||s.length>max||!/[\u0904-\u0939]/u.test(s)||/[A-Za-z<>\p{Cc}\u200b\u202a-\u202e\u2066-\u2069—]/u.test(s))throw new Error('MORNING_INVALID_'+name);
  return s.replace(/ +/g,' ');
 };
 const title_ne=clean('title_ne',7,100),thought_ne=clean('thought_ne',110,780),question_ne=clean('question_ne',19,230);
 if(!/[।]$/u.test(thought_ne)||/^के तपाईंले कहिल्यै/u.test(question_ne)||words(thought_ne)<30||words(thought_ne)>100||/[?？]/u.test(thought_ne)||!/^([^?？]+)\?$/u.test(question_ne)||/(?:सकारात्मक सोच|आफ्नो सपना पछ्याउनुहोस्|जीवन एउटा यात्रा|प्रेरणादायी उद्धरण)/u.test(thought_ne))throw new Error('MORNING_DEPTH');
 const own=phrases(thought_ne);
 for(const r of recent){
  const prior=phrases(r.thought_ne);
  const overlap=[...own].filter(v=>prior.has(v)).length;
  if(key(r.title_ne)===key(title_ne)||key(r.question_ne)===key(question_ne)||overlap>=5&&overlap/Math.min(own.size,prior.size)>.3)throw new Error('MORNING_REPEAT');
 }
 return {title_ne,thought_ne,question_ne};
}
export function morningTick(ms){
 if(!Number.isFinite(ms))return null;
 const d=new Date(ms),minute=d.getUTCHours()*60+d.getUTCMinutes();
 const date=dayNpt(ms);
 if(minute===55||minute===70||minute===75||minute===85)return {type:'morning_thought',date};
 if(minute===95)return {type:'morning_release',date};
 return null;
}
export const morningReleaseTime=date=>Math.floor(Date.parse(date+'T07:00:00+05:45')/1000);
const sec=()=>Math.floor(Date.now()/1000);
const valid=(day,t)=>day===dayNpt(t*1000)&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&t>=morningReleaseTime(day)-1800&&t<morningReleaseTime(day)+7200;
export async function releaseMorning(env,{date},t=sec()){
 if(env.MORNING_THOUGHT_ENABLED==='false'||!valid(date,t)||t<morningReleaseTime(date))return false;
 await env.DB.prepare("UPDATE morning_thoughts SET state='published',published_at=?2 WHERE day=?1 AND state='ready'").bind(date,t).run();
 const row=await env.DB.prepare("SELECT state,snapshot_at FROM morning_thoughts WHERE day=?1").bind(date).first();
 if(row?.state!=='published'||row.snapshot_at!==null)return false;
 const {results:items}=await env.DB.prepare("SELECT day,title_ne,thought_ne,question_ne,provider,model,published_at,editorially_revised FROM morning_thoughts WHERE state='published' ORDER BY day DESC LIMIT 8").all();
 const publicItems=items.map(v=>({...v,editorially_revised:Boolean(v.editorially_revised),id:'morning_'+v.day.replaceAll('-','')}));
 const item=publicItems.find(v=>v.day===date);
 if(!item)throw new Error('MORNING_SNAPSHOT_ROW_MISSING');
 // The dated post survives the rolling homepage archive. No additional read on the homepage.
 await env.PUBLIC_CACHE.put('public:morning-thought:'+date,JSON.stringify({item}));
 await env.PUBLIC_CACHE.put(MORNING_KEY,JSON.stringify({ok:true,items:publicItems}));
 await env.DB.prepare("UPDATE morning_thoughts SET snapshot_at=?2 WHERE day=?1 AND snapshot_at IS NULL").bind(date,t).run();
 return true;
}
async function draftMorning(env,date,recent){
 const ordinal=Math.floor(Date.parse(date)/86400000);
 const prompt='बिहानको विचारका लागि स्वाभाविक नेपालीमा सानो मौलिक चिन्तन लेख्नुहोस्। दैनिकीको एउटा ठोस दृश्यबाटै सुरु गर्नुहोस्: काम, वस्तु वा बोलिएको शब्द। पाठकले स्वाभाविक ठानेको नियमलाई अर्को पात्रको आँखाबाट उल्ट्याउनुहोस्। दुई पक्षमध्ये सजिलो उत्तर नछान्नुहोस्। कुनै निरपेक्ष निष्कर्ष नभई कुन मान्यता बदलिएर के देखियो भन्ने खुलोस्। लेखिसकेपछि मनमै फेरि पढ्नुहोस्: अमूर्त संज्ञा, अनुवादको भाषा, अनावश्यक विशेषण र पाठकलाई के सोच्ने भनेर निर्देशन काट्नुहोस्। अनुच्छेद पूर्णविराम । मा टुङ्ग्याउनुहोस्। उपदेश, प्रेरक नारा, सामान्य सुविचार, ठूलो दाबी, तथ्याङ्क, उद्धरण, व्यक्तिका नाम, URL, Markdown र बनावटी वास्तविक घटना नलेख्नुहोस्। ४०–८० शब्दको एउटै चिन्तन अनुच्छेद thought_ne मा राख्नुहोस् र त्यहाँ प्रश्न चिह्न नराख्नुहोस्। question_ne मा त्यही दृश्यकै अप्ठ्यारो निर्णय सम्झाउने र हो वा होइन मात्रै भनेर टार्न नमिल्ने एउटा खुला, ठोस प्रश्न लेख्नुहोस् र ? मा टुङ्ग्याउनुहोस्। शीर्षक छोटो, स्पष्ट र दृश्यसँग जोडिएको होस्। सबै नेपाली देवनागरीमा। JSON मात्र: title_ne, thought_ne, question_ne।';
 const messages=[{role:'system',content:prompt},{role:'user',content:JSON.stringify({angle:angles[ordinal%angles.length],avoid:recent.slice(0,5).map(r=>r.title_ne)})}];
 const validate=raw=>validateMorning(parseJsonObject(raw),recent);
 const r=await runAgent({...env,MAX_ROUTE_ATTEMPTS:'1'},{messages,validate,jsonSchema:schema,tools:[],purpose:'morning_thought',temperature:.55,maxTokens:2200,limits:{maxModelCalls:1,maxTotalCalls:1,maxSteps:1,timeoutMs:100000}});
 if(!r.route?.provider||!r.route?.model)throw new Error('MORNING_NO_CREDIT');
 return {...validate(r.text),provider:r.route.provider,model:r.route.model};
}
export async function runMorning(env,{date},{startRun,finishRun},options={}){
 const t=options.now||sec, current=t();
 if(!valid(date,current)||env.MORNING_THOUGHT_ENABLED==='false')return;
 const ready=()=>releaseMorning(env,{date},t());
 const row=await env.DB.prepare("SELECT state FROM morning_thoughts WHERE day=?1").bind(date).first();
 if(row?.state==='ready'||row?.state==='published')return ready();
 // Atomic reservation: duplicate messages and interrupted executions cannot regenerate the day.
 const claim=await env.DB.prepare("INSERT INTO morning_thoughts(day,state) VALUES(?1,'writing') ON CONFLICT(day) DO UPDATE SET state='writing',attempts=attempts+1 WHERE state='failed' AND attempts<2").bind(date).run();
 if(!claim.meta.changes)return;
 const scoped={...env,__trace:[]};
 let id;
 try{
  id=await startRun(scoped,'morning_thought','queue',{date});
  const {results:recent}=await env.DB.prepare("SELECT title_ne,thought_ne,question_ne FROM morning_thoughts WHERE state='published' ORDER BY day DESC LIMIT 14").all();
  const result=await (options.draft||draftMorning)(scoped,date,recent);
  const thought=validateMorning(result,recent);
  await env.DB.prepare("UPDATE morning_thoughts SET state='ready',title_ne=?2,thought_ne=?3,question_ne=?4,provider=?5,model=?6 WHERE day=?1 AND state='writing'").bind(date,thought.title_ne,thought.thought_ne,thought.question_ne,result.provider,result.model).run();
  await finishRun(scoped,id,'succeeded',{provider:result.provider,model:result.model,requests:scoped.__trace.length||1});
 }catch(e){
  await env.DB.prepare("UPDATE morning_thoughts SET state='failed' WHERE day=?1 AND state='writing'").bind(date).run();
  if(id)await finishRun(scoped,id,'failed',{error:String(e?.message||e).slice(0,160),requests:scoped.__trace.length}).catch(()=>{});
  return;
 }
 return ready();
}
