import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {morningTick,morningReleaseTime,runMorning,releaseMorning,validateMorning,MORNING_KEY} from '../worker/morning-thought.js';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {publicProjection} from '../worker/public-projection.js';

const date='2026-12-19', at=morningReleaseTime(date);
const thought={
 title_ne:"लालपुर्जाले को बस्थ्यो भन्दैन",
 thought_ne:"मानौँ, बाढीपछि एउटा वडाले घर छाड्न बाध्य परिवारलाई सात दिनको बसाइ खर्च दिने भयो। निवेदनमा घरको स्वामित्व देखाउने कागज मागियो। एउटै घरका मालिक र भाडामा बस्ने परिवार दुवैले निवेदन दिए। मालिकसँग लालपुर्जा छ, तर उनी अर्को ठाउँमा बस्छन्। भाडामा बस्ने परिवारसँग लालपुर्जा छैन, तर त्यो रात उनीहरूले नै सुत्ने ठाउँ गुमाए। फाराममा ‘प्रभावित’ लेखिएको छ। उसले चिनेको व्यक्ति भने मालिक हो।\u2028\u2028कागज माग्नुको कारण छ। एउटै घर देखाएर धेरै निवेदन आए भने सीमित रकम गलत ठाउँमा जान सक्छ। तर लालपुर्जाले एउटा भिन्न प्रश्नको जवाफ दिन्छ: घर कसको हो? बसाइ खर्चका लागि सोध्नुपर्ने प्रश्न हो: त्यहाँ को बस्थ्यो र आज राति कहाँ सुत्छ? यी दुई प्रश्नलाई एउटै बनाएपछि कार्यालयले प्रमाण त पाउँछ, तर आफ्नो निर्णयसँग नमिल्ने प्रमाण पाउँछ।\u2028\u2028अब कागजको सट्टा छिमेकीको बयान मात्रै लिऊँ। यसले भाडामा बस्ने धेरैलाई समेट्न सक्छ। तर टोलमा भर्खर आएका, घरधनीसँग विवाद परेका वा बोलिदिने चिनजान नभएका मानिस फेरि छुट्न सक्छन्। प्रमाणको नियम हटाउनेबित्तिकै शक्ति हराउँदैन। त्यो कागज जाँच्ने कर्मचारीबाट सिफारिस गर्न सक्ने छिमेकीतिर सर्छ।\u2028\u2028म भए दुई निर्णय छुट्याउँथेँ। बसाइ खर्चका लागि बाढीअघिको ठेगानासँग मिल्ने कुनै एउटा प्रमाण लिएर सानो रकम तुरुन्त दिन्थेँ, र त्यो पनि नभए कर्मचारीले बसोबास जाँच्ने बाटो राख्थेँ। घर मर्मतको ठूलो रकमका लागि स्वामित्व अलग्गै जाँच्थेँ। पहिलो निर्णयमा केही दोहोरो भुक्तानीको जोखिम लिनुपर्छ। सुरुबाटै दोस्रो निर्णयजति कडा जाँच राख्दा भने गल्तीको मूल्य कार्यालयले होइन, आज राति ओत खोज्ने परिवारले तिर्छ।\u2028\u2028परीक्षण पनि यसैअनुसार फरक हुनुपर्छ। कति आवेदन स्वीकृत भए भनेर मात्र गन्दा कर्मचारीले सजिलै प्रमाण जुटाउनेलाई रोज्दा पनि कार्यक्रम सफल देखिन्छ। पहिलो दुई रातमा साँच्चै घर छाडेका कति परिवारले ओत पाए, र पैसा नपाएकामध्ये कतिसँग बसोबासको कागज थिएन भनेर अलग्गै गन्नुपर्छ। त्यसपछि मात्र ठगी घटाउने नियमले राहत नै घटायो कि घटाएन थाहा हुन्छ।",
 question_ne:"भोलि फिर्ता लिन सकिने केही रकम गलत हातमा पर्नु र आज राति सही परिवारले ओत नपाउनु दुवै गल्ती हुन्। पहिलो भुक्तानीको नियम बनाउँदा तपाईं कुन गल्ती रोक्न बढी खर्च गर्नुहुन्छ, र किन?"
};
test('Nepal time conversion preserves the exact release minute and does not run hourly',()=>{
 assert.equal(new Date(at*1000).toISOString(),'2026-12-19T01:15:00.000Z');
 assert.equal(morningTick((at-300)*1000)?.type,'morning_thought');
 assert.equal(morningTick(at*1000)?.date,date);
 assert.equal(morningTick((at+1200)*1000)?.type,'morning_release');
 assert.equal(morningTick((at+3600)*1000),null);
});
test('editorial gate rejects repeated work, slogans and multiple questions',()=>{
 assert.deepEqual(validateMorning(thought),thought);
 assert.throws(()=>validateMorning(thought,[thought]),/MORNING_REPEAT/);
 assert.throws(()=>validateMorning({...thought,question_ne:'पहिलो कुरा के हो? अर्को प्रश्न के हो?'}),/MORNING_DEPTH/);
 assert.throws(()=>validateMorning({...thought,thought_ne:'जीवन एउटा यात्रा हो। '+thought.thought_ne}),/MORNING_DEPTH/);
});
test('one reserved draft remains private before 7 and is published once with its actual model',async()=>{
 const db=new DatabaseSync(':memory:');for(const name of ['0018_morning_thought.sql','0019_morning_thought_editorial_credit.sql'])db.exec(readFileSync('worker/migrations/'+name,'utf8'));
 const snapshots=new Map<string,unknown>();let writes=0,calls=0;
 const env={
  DB:{prepare:(sql:string)=>({bind:(...args:Array<string|number>)=>{
   const stmt=db.prepare(sql);const numbered=Object.fromEntries(args.map((v,i)=>[String(i+1),v]));stmt.setAllowBareNamedParameters(true);
   return {first:async()=>stmt.get(numbered)??null,run:async()=>({meta:stmt.run(numbered)})};
  },all:async()=>({results:db.prepare(sql).all()})})},
  PUBLIC_CACHE:{put:async(key:string,value:string)=>{writes++;snapshots.set(key,JSON.parse(value))}}
 };
 const tracking={startRun:async()=> 'run',finishRun:async()=>{}};
 const opts={now:()=>at-300,draft:async()=>{calls++;return {...thought,provider:'nvidia',model:'nvidia/example-model'}}};
 await Promise.all([runMorning(env,{date},tracking,opts),runMorning(env,{date},tracking,opts)]);
 assert.equal(calls,1);
 assert.equal(snapshots.has(MORNING_KEY),false);
 assert.equal(await releaseMorning(env,{date},at-1),false);
 assert.equal(await releaseMorning(env,{date},at),true);
 assert.equal(await releaseMorning(env,{date},at+600),false);
 assert.equal(writes,2);
 assert.ok(snapshots.has('public:morning-thought:'+date));
 const published=publicProjection(snapshots.get(MORNING_KEY)).items[0];
 assert.equal(published.editorial_credit,'NVIDIA / nvidia/example-model');
 assert.equal(published.published_at,at);
 assert.equal(published.provider,undefined);
 assert.deepEqual(validateMorning(published),thought);
});

test('dated permalink keeps today’s text and share metadata separate from the rolling feed',async()=>{
 // @ts-expect-error Pages Functions JavaScript modules have no .d.ts.
 const {onRequest}=await import('../functions/thought/[date].js');
 const item={day:date,id:'morning_20261219',...thought,title_ne:'पहिलो <विचार>',provider:'groq',model:'openai/gpt-oss-120b',published_at:at,editorially_revised:true};
 const env={PUBLIC_CACHE:{get:async(key:string)=>key==='public:morning-thought:'+date?JSON.stringify({item}):null}};
 const request=new Request('https://nepaliaiagent.pages.dev/thought/'+date+'/');
 const out=await onRequest({request,env,params:{date}});
 const html=await out.text();
 assert.equal(out.status,200);
 assert.match(html,/पहिलो &lt;विचार&gt;/);
 assert.doesNotMatch(html,/पहिलो <विचार>/);
 assert.match(html,/og:description/);
 assert.match(html,/facebook\.com\/sharer/);
 assert.match(html,/wa\.me/);
 assert.match(html,/सम्पादकीय परिमार्जनसहित/);
 assert.equal((await onRequest({request,env,params:{date:'2026-12-32'}})).status,404);
});
