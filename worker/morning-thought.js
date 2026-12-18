import {dayNpt} from './durable-work.js';
import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';

export const MORNING_KEY='public:morning-thought:v1';
const string={type:'string'};
const schema={type:'object',properties:{title_ne:string,thought_ne:string,question_ne:string},required:['title_ne','thought_ne','question_ne'],additionalProperties:false};
const angles=[
 "विद्यालयले अनुपस्थित विद्यार्थीलाई अर्को परीक्षा दिने छुट दिन्छ, तर बिरामी भएको कागज चाहिन्छ; उपचार गराउनै नसक्ने परिवारले के देखाउने?",
 "घरखर्चको डिजिटल खातामा सबैभन्दा धेरै कमाउने मान्छेको योगदान देखिन्छ, तर अरूलाई काम गर्न मिल्ने बनाउने हेरचाहको हिसाब त्यहाँ अटाउँदैन।",
 "सामुदायिक पुस्तकालयले पुस्तक फिर्ता नआउने डरले परिचयपत्र माग्छ; पढ्न सबैभन्दा धेरै चाहने नयाँ बसाइँ सरेको परिवारसँग स्थानीय कागज छैन।",
 "स्थानीय धारामा पालो बराबर छ, तर कोही त्यहीँ बस्छन् र कोही गाग्री बोकेर उकालो चढ्छन्; पालोको बराबरी र खर्च भएको समय फरक छन्।",
 "बस कम्पनीले ढिला हुने यात्रुका लागि एक मिनेट पनि पर्खँदैन; अर्को बस धेरै पछि मात्र आउँछ, तर भित्र बस्ने यात्रुलाई पनि समयमै पुग्नुपर्छ।",
 "बस्तीको पुरानो नक्सामा बाढी आउने खोला छ, नयाँ किनबेचको नक्सामा घरघडेरी मात्र; कुन कागज नयाँ खरिदकर्तालाई देखाउनुपर्छ?",
 "विद्यालयको समूहकार्यमा पूरा काम बुझाउने एक विद्यार्थीको नाम सम्झिइन्छ; समयमै अरूलाई गल्ती देखाउने विद्यार्थीको काम अन्तिम कापीमा छैन।",
 "फोनबाट अर्जी दिने सेवाले यात्रा बचायो, तर साक्षर छिमेकीमार्फत फाराम भर्दा निजी जानकारी उसैलाई भन्नुपर्छ।",
 "पुरानो पाटी मर्मत गर्ने बजेटले नयाँ पाटी बनाउन पुग्दैन; मर्मतमा खर्च गरेको उपलब्धि उद्घाटनको तस्बिरमा उही देखिन्छ।",
 "एक परिवारले खाली घर पाहुनालाई दिन्छ, अर्कोले राति फर्कने छोराछोरीका लागि राख्छ; एउटै खालीपन कसैका लागि नोक्सानी र कसैका लागि तयारी हो।",
 "कार्यालयले गुनासोको जवाफ दिने दिन गन्छ, तर जवाफ पाएपछि सेवा सुरु हुन अझै हप्ता लाग्न सक्छ।",
 "एकै अभ्यासमा दुई विद्यार्थीले उस्तै सही उत्तर दिए; एकले नियम कण्ठ गर्‍यो, अर्कोले नियम कहिले काम गर्दैन भनेर पनि देखायो।",
 "सिँचाइको पुरानो पालो जग्गाको क्षेत्रफलले तोक्छ; साना किसानको बाली पहिले सुक्छ तर नियम बीचमा बदल्दा पहिले नै योजना बनाएकालाई असर पर्छ।",
 "सार्वजनिक सूचनाबाट नाम हटाउँदा परिवारको गोपनीयता जोगिन्छ; नामसँगै गल्ती जाँच्ने प्रमाण हट्यो भने नागरिकले निर्णय कसरी प्रश्न गर्ने?"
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
 const prompt="बिहानको विचारका लागि १९० देखि २६५ शब्दमा मौलिक नेपाली लघुनिबन्ध लेख्नुहोस्। पाठकले बिहान अरूसँग बहस गर्न लायक एउटा निर्णय रोज्नुहोस्, सामान्य विषय वा सद्गुण होइन। पहिलो दुई वाक्यमा नाम नदिई कसले कुन निर्णय गर्नुपर्छ र कसलाई के पर्छ भन्ने देखाउनुहोस्। चलनचल्तीको उत्तर किन कसैका लागि उचित छ र त्यसले अर्को व्यक्तिलाई कस्तो छुट्टै मूल्य तिराउँछ भन्ने देखिने दृश्य लेख्नुहोस्। त्यसपछि पहिलो नियम हटाए पनि नसुल्झिने, वा अर्को समस्या आउन सक्ने एउटा अप्रत्याशित परिणाम देखाउनुहोस्। उदाहरण काल्पनिक भए मानौँ भनेर स्पष्ट गर्नुहोस्, तर प्रत्येक दिन उही सुरुवात नदोहोर्‍याउनुहोस्। निजी रूपमा फेरि पढ्नुहोस्: ठाउँ, वस्तु वा नियम फेर्दा पनि उस्तै मिल्ने वाक्य, पाठकलाई सिकाउने निष्कर्ष, नारा र अनुवादको गन्ध काट्नुहोस्। कुन नियम बदल्ने, कसको खर्च स्वीकार्ने वा कुन प्रमाणले निर्णय बदल्ने भन्ने रोज्न लगाउने एउटै अन्तिम प्रश्न question_ne मा राख्नुहोस्। एक पक्षलाई मूर्ख बनाएर सजिलो उत्तर नदिनुहोस्। ‘तपाईंलाई कस्तो लाग्छ’ जस्तो जुनसुकै लेखमा मिल्ने प्रश्न नलेख्नुहोस्। thought_ne लाई ३ वा ४ स्पष्ट अनुच्छेदमा बाँडेर JSON string भित्र अनुच्छेदबीच \\n\\n राख्नुहोस्। एउटा अनुच्छेदमा सामान्य नियमले समाधान गर्न खोजेको समस्या र अर्कोमा त्यो नियमबाट सर्ने खर्च देखाउनुहोस्। अन्तिम अनुच्छेदमा विकल्प, त्यसको कमजोरी र कुन नतिजाले तपाईंको विचार बदल्छ भन्नुहोस्। अन्तिम बहसको प्रश्न thought_ne मा नदोहोर्‍याउनुहोस् र अनुच्छेद पूर्णविराम । मा टुङ्ग्याउनुहोस्। question_ne को अन्त्य ? मा गर्नुहोस्। तथ्याङ्क वा वास्तविक व्यक्तिबारे अपुष्ट दाबी, उद्धरण, लिंक, लैटिन अक्षर र मार्कडाउन नदिनुहोस्। विषयको सङ्केत जस्ताको तस्तै नलेख्नुहोस्। JSON मात्र: title_ne, thought_ne, question_ne।";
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
