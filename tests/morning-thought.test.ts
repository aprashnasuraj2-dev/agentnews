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
 title_ne:'दुई मिनेटको पालो',
 thought_ne:'धारामा भाँडो भर्न दुई मिनेट लाग्छ भनेर पालो छोट्याइयो। गाग्री बोकेर उकालोबाट आएकी मानिसलाई भने त्यो धारासम्म पुग्न लागेको समय कसैले गनेन। पालो बराबर हुन सक्छ, तर त्यहाँ पुग्न सबैले तिरेको समय बराबर हुँदैन।',
 question_ne:'सबैलाई एउटै समय दिने नियमले कसको समय लुकाइरहेको छ?'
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
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../worker/migrations/0018_morning_thought.sql',import.meta.url),'utf8'));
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
 assert.equal(writes,1);
 const published=publicProjection(snapshots.get(MORNING_KEY)).items[0];
 assert.equal(published.editorial_credit,'NVIDIA / nvidia/example-model');
 assert.equal(published.published_at,at);
 assert.equal(published.provider,undefined);
 assert.deepEqual(validateMorning(published),thought);
});
