import {dayNpt} from './durable-work.js';
import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';

export const MORNING_KEY='public:morning-thought:v1';
const string={type:'string'};
const schema={type:'object',properties:{title_ne:string,thought_ne:string,question_ne:string},required:['title_ne','thought_ne','question_ne'],additionalProperties:false};
const angles=[
 "अडान र हठको भेद: नतिजा आउनुअघि आफ्नो विचार बदल्ने सर्त लेख्न मिल्छ कि मिल्दैन?",
 "रोजाइ धेरै हुँदैमा स्वतन्त्रता बढ्छ कि आफ्ना रोजाइको कारण बुझ्ने क्षमता घट्न पनि सक्छ?",
 "कसैलाई बुझ्नु र उसलाई सही मान्नु अलग कुरा हुन् भने, सहानुभूतिको सीमा कहाँबाट देखिन्छ?",
 "आफ्नो समय बचाउनु र त्यो समय वास्तवमै कसरी खर्च गर्ने निर्णय आफ्नो हुनु एउटै होइन।",
 "क्षमा गर्नु, हिसाब बिर्सनु र फेरि उस्तै विश्वास गर्नुबीच फरक के हो?",
 "थप जानकारीले निर्णय राम्रो बनाउने बिन्दु र निर्णयबाट भाग्न बहाना दिने बिन्दु एउटै हुन सक्छन् कि?",
 "बराबर व्यवहारको अर्थ एउटै नियम मान्नु हो कि एउटै बोझ नपर्ने गरी नियम बनाउनु हो?",
 "आफूले रोजेको लक्ष्य र अरूलाई देखाउन मिल्ने उपलब्धिबीचको दूरी कसरी चिनिन्छ?",
 "राम्रो नतिजाले पहिलेको निर्णय सही थियो भनेर स्वतः देखाउँदैन; निर्णयको गुण र भाग्य कसरी छुट्याउने?",
 "आफैँलाई सम्झन बनाएको अभिलेखले भोलि आफूलाई बदलिने स्वतन्त्रता खोस्न सक्छ कि?",
 "निश्चित नहुनु कमजोरी हो कि निर्णय गर्न पर्याप्त तर सीमित कुरा बुझेको चिन्ह?",
 "मौनता सहमति वा असहमति हुनैपर्छ भन्ने अपेक्षाले अनिश्चित रहने स्वतन्त्रतालाई के गर्छ?",
 "विगतप्रतिको निष्ठा र विगतको गल्ती दोहोर्‍याउने बाध्यता कहाँ छुट्टिन्छन्?",
 "कुन कुरामा बढी प्रयास गरियो भन्ने कुराले त्यो कति मूल्यवान् थियो भनेर किन प्रमाणित गर्दैन?",
 "आफूले केही त्याग्न सक्नु स्वतन्त्रता हो; त्यो त्याग नगरी बाँच्ने विकल्प नहुनु के हो?"
];
const key=s=>s.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ]/gu,'').replace(/\s+/g,' ').trim();
const words=s=>s.split(/\s+/u).length;
const phrases=s=>{const a=key(s).split(' ');return new Set(a.slice(4).map((_,i)=>a.slice(i,i+5).join(' ')))};
export function validateMorning(input,recent=[]){
 const clean=(name,min,max)=>{
  const s=typeof input?.[name]==='string'?(name==='thought_ne'?input[name].replace(/\r?\n\s*/gu,'\u2028').replace(/\u2028+/gu,'\u2028\u2028'):input[name]).normalize('NFC').trim():'';
  if(s.length<min||s.length>max||!/[\u0904-\u0939]/u.test(s)||/[A-Za-z<>\p{Cc}\u200b\u202a-\u202e\u2066-\u2069—]/u.test(s))throw new Error('MORNING_INVALID_'+name);
  return s.replace(/ +/g,' ');
 };
 const title_ne=clean('title_ne',7,100),thought_ne=clean('thought_ne',650,1980),question_ne=clean('question_ne',19,230);
 if(!/[।]$/u.test(thought_ne)||/(?:के तपाईंले कहिल्यै|तपाईंलाई कस्तो लाग्छ|यसबाट के सिक्न सकिन्छ|हामीले के सिक्न सक्छौँ)/u.test(question_ne)||words(thought_ne)<165||words(thought_ne)>320||thought_ne.split(/\u2028{2}/u).length<3||(thought_ne.match(/[?？]/gu)||[]).length>2||!/^([^?？]+)\?$/u.test(question_ne)||/(?:सकारात्मक सोच|आफ्नो सपना पछ्याउनुहोस्|जीवन एउटा यात्रा|प्रेरणादायी उद्धरण)/u.test(thought_ne))throw new Error('MORNING_DEPTH');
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
 const prompt="बिहानको विचारका लागि १९० देखि २६५ शब्दमा मौलिक, स्वाभाविक नेपाली चिन्तनात्मक लघुनिबन्ध लेख्नुहोस्। कुनै खास ठाउँ, समुदाय, पेशा, क्षेत्र, समाचार, घटना, पात्र, व्यक्ति वा केसमा लेख केन्द्रित नगर्नुहोस्। वास्तविक अथवा काल्पनिक घटना बनाएर कथा पनि नखोल्नुहोस्। विषयको सङ्केतबाट एउटा साँघुरो, मौलिक प्रश्न छान्नुहोस् र परिचित ठानिएका दुई विचार कहाँ छुट्टिन्छन् भन्ने भेदबाट सुरु गर्नुहोस्। एउटा बलियो तर्क बनाउनुहोस्, त्यसका विरुद्ध बुद्धिमान् असहमतिले राख्ने सबैभन्दा कडा कारणलाई न्याय दिनुहोस्, र त्यसले पहिलो विचार कहाँ बदल्छ भन्ने देखाउनुहोस्। अन्त्यतिर पाठकले आफ्नो मान्यता जाँच्ने तरिका, निर्णयको सर्त वा देखिने परिणाम दिनुहोस्। विचार आफैँले लेख बोक्नुपर्छ: सामान्य जीवनज्ञान, सारांश दोहोर्‍याइ, अमूर्त शब्दको थुप्रो, प्रेरक नारा, नैतिक उपदेश, ‘हामी सबैले’ भन्ने निर्देशन र सजिलो निष्कर्ष हटाउनुहोस्। thought_ne मा ३ वा ४ छोटा अनुच्छेद राख्नुहोस्; JSON string भित्र अनुच्छेदबीच \\\\n\\\\n राख्नुहोस् र अन्तिम अनुच्छेद पूर्णविराम । मा टुङ्ग्याउनुहोस्। question_ne मा पाठकलाई वास्तवमै कुनै भेद गर्न, आफ्नो सर्त लेख्न वा दुई पक्षबीच निर्णय गर्न लगाउने एउटा प्रश्न राख्नुहोस्, अन्त्य ? मा। ‘तपाईंलाई कस्तो लाग्छ’ जस्तो जुनसुकै लेखमा मिल्ने प्रश्न नदिनुहोस्। अघिल्ला शीर्षक नदोहोर्‍याउनुहोस्। सबै नेपाली देवनागरीमा। JSON मात्र: title_ne, thought_ne, question_ne।";
 const messages=[{role:'system',content:prompt},{role:'user',content:JSON.stringify({angle:angles[ordinal%angles.length],avoid:recent.slice(0,5).map(r=>r.title_ne)})}];
 const validate=raw=>validateMorning(parseJsonObject(raw),recent);
 const r=await runAgent({...env,MAX_ROUTE_ATTEMPTS:'1'},{messages,validate,jsonSchema:schema,tools:[],purpose:'morning_thought',temperature:.55,maxTokens:4000,limits:{maxModelCalls:1,maxTotalCalls:1,maxSteps:1,timeoutMs:100000}});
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
