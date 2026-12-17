import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync,type SQLInputValue} from 'node:sqlite';
import test from 'node:test';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {abstractSlotsForTick,abstractTheme,abstractMemory,publishEditorAbstract,repeatedAbstract,validateAbstract,validateAgentAbstract} from '../worker/abstract-articles.js';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {workSpec,dayNpt} from '../worker/durable-work.js';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {publicProjection} from '../worker/public-projection.js';
// @ts-expect-error Pages adapter intentionally shares JavaScript.
import {onRequest} from '../functions/api/public/[[path]].js';

// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {purposeRouteAllowed} from '../worker/providers.js';

test('abstract scheduling shares existing Cron and uses two stable same-day slots',()=>{
 const start=Date.parse('2026-12-17T01:40:00Z'),later=Date.parse('2026-12-17T12:40:00Z');
 assert.deepEqual(abstractSlotsForTick(start),[{type:'abstract_article',date:'2026-12-17',slot:1}]);
 assert.deepEqual(abstractSlotsForTick(later).map((x:{slot:number})=>x.slot),[1,2]);
 assert.deepEqual(abstractSlotsForTick(later+60_000),[]);
 assert.deepEqual(abstractSlotsForTick(Date.parse('2026-12-17T15:10:00Z')).map((x:{slot:number})=>x.slot),[1,2]);
 assert.deepEqual(abstractSlotsForTick(Date.parse('2026-12-17T16:10:00Z')).map((x:{slot:number})=>x.slot),[1,2]);
 assert.deepEqual(abstractSlotsForTick(start-86_400_000),[]);
 const first=workSpec({type:'abstract_article',date:'2026-12-17',slot:1},start/1000);
 const last=workSpec({type:'abstract_article',date:'2026-12-17',slot:2},later/1000);
 assert.equal(first.id,'abstract:2026-12-17:1');
 assert.equal(last.id,'abstract:2026-12-17:2');
 assert.equal(first.expires,Date.parse('2026-12-17T18:15:00Z')/1000);
 assert.notEqual(abstractTheme('2026-12-17',1).theme_ne,abstractTheme('2026-12-17',2).theme_ne);
 assert.equal(workSpec({type:'abstract_article',date:'2026-12-17',slot:3},start/1000),null);
});
const segments=['अवलोकन','प्रश्न','मान्यता','व्याख्या','प्रतितर्क','सीमा','परीक्षण','विकल्प'];
const words='मानौँ हामीले पहिले अनुभव गरेका अभ्यास र नियमलाई संयोग मात्र मानेर छाडेनौँ। यस्तो सोच्दा परिचित उदाहरणले निर्णय कस्तो हुनुपर्छ भन्ने होइन, त्यसको परिणाम कसरी छुट्याउने भन्ने नयाँ प्रश्न अघि सार्छ। हामीले एउटा सजिलो र अर्को कठिन अवस्थामा फरक प्रमाण हेर्न सक्छौँ, अनि नतिजाले कुन मान्यता बदल्न बाध्य पार्छ लेखेर राख्न सक्छौँ।';
const article={title_ne:'पर्खाइलाई कसरी बुझ्ने भन्ने प्रश्न',dek_ne:'एउटा सरल प्रश्नले समय र सार्वजनिक सेवाबीचको सन्तुलनलाई फेरि जाँच्न लगाउँछ।',theme_ne:'सेवा र समय',paragraphs_ne:segments.map(s=>s+'। '+words),question_ne:'कुन नतिजाले हामीलाई आफ्नो निष्कर्ष बदल्न बाध्य पार्छ?'};
test('abstract quality gate rejects short, recycled or markup-shaped articles',()=>{
 assert.equal(validateAbstract(article).paragraphs_ne.length,8);
 assert.throws(()=>validateAbstract({...article,paragraphs_ne:article.paragraphs_ne.slice(0,3)}),/PARAGRAPH_COUNT/);
 assert.throws(()=>validateAbstract({...article,paragraphs_ne:Array(8).fill(article.paragraphs_ne[0])}),/DEPTH/);
 assert.throws(()=>validateAbstract({...article,title_ne:'<b>नेपाली परीक्षण शीर्षक</b>'}),/TITLE/);
 assert.ok(repeatedAbstract({...article,title_ne:'एउटै लेखको अर्को शीर्षक'},[{title_ne:article.title_ne,paragraphs_json:JSON.stringify(article.paragraphs_ne)}]));
 assert.equal(repeatedAbstract(article,[]),false);
});
test('bounded editorial memory reuses durable arguments and maps errors without exposing raw responses',()=>{
 const memory=abstractMemory(Array.from({length:10},(_,i)=>({title_ne:'शीर्षक '+i,theme_ne:'सेवा',dek_ne:'तर्क '.repeat(200),paragraphs_json:'private body'})),"inference_retry: Expected JSON at position 3");
 assert.equal(memory.recent_essays[0].title_ne,'शीर्षक 0');
 assert.ok(memory.recent_essays.length<=8);
 const bulky={title_ne:'अ'.repeat(150),theme_ne:'भ'.repeat(90),dek_ne:'ग'.repeat(220)};
 const capped=abstractMemory(Array(8).fill(bulky),null);
 assert.ok(capped.recent_essays.length>0&&capped.recent_essays.length<8);
 assert.ok(Buffer.byteLength(JSON.stringify(capped.recent_essays))<=6000);
 assert.ok(memory.recent_essays.every((x:{argument_ne:string})=>x.argument_ne.length<=220));
 assert.match(memory.revision_note_ne,/JSON/);
 assert.doesNotMatch(JSON.stringify(memory),/private body|Expected JSON/);
 assert.equal(abstractMemory([], 'provider_http_503').revision_note_ne,null);
});
test('agent rejects unlabeled vignettes and paraphrase-like copies; route block is exact',()=>{
 assert.throws(()=>validateAgentAbstract(validateAbstract(article)),/EXAMPLE_LABEL/);
 const labeled={...article,paragraphs_ne:['मानौँ, '+article.paragraphs_ne[0],...article.paragraphs_ne.slice(1)]};
 assert.throws(()=>validateAgentAbstract(validateAbstract(labeled)),/REPETITIVE/);
 const solar={platform:'kilo',model_id:'upstage/solar-mini-4-5-free'};
 assert.equal(purposeRouteAllowed('abstract_article',solar),false);
 assert.equal(purposeRouteAllowed('poem',solar),true);
 assert.equal(purposeRouteAllowed('abstract_article',{...solar,model_id:'another-free-model'}),true);
});
test('manual publication does not call inference, caps slots, masks provenance and snapshots are consistent',async()=>{
 const db=new DatabaseSync(':memory:'),kv=new Map<string,string>();
 const migration=readFileSync('worker/migrations/0015_abstract_articles.sql','utf8');db.exec(migration);db.exec(migration);
 const env={DB:{prepare(sql:string){
  const order:number[]=[];const parsed=sql.replace(/\?(\d+)/g,(_all,n)=>{order.push(Number(n)-1);return '?'});
  return {bind(...args:SQLInputValue[]){const stmt=db.prepare(parsed),p=order.length?order.map(i=>args[i]):args;return {first:async()=>stmt.get(...p),run:async()=>stmt.run(...p)}},all:async()=>({results:db.prepare(parsed).all()})}
 }},PUBLIC_CACHE:{put:async(key:string,value:string)=>{kv.set(key,value)},get:async(key:string)=>kv.get(key)||null}};
 const date=dayNpt(),pick={type:'publish_abstract',date,slot:1,article};
 try{
  const result=await publishEditorAbstract(env,pick);assert.equal(result.id,'abstract_'+date.replaceAll('-','')+'_1');
  await publishEditorAbstract(env,pick);
  await assert.rejects(publishEditorAbstract(env,{...pick,article:{...article,title_ne:'अनधिकृत प्रतिस्थापन गरिएको शीर्षक'}}),/ALREADY_PUBLISHED/);
  await assert.rejects(publishEditorAbstract(env,{...pick,slot:3}),/PUBLICATION_SLOT/);
  const second=await publishEditorAbstract(env,{...pick,slot:2,article:{...article,title_ne:'अर्को वैध परीक्षण शीर्षक'},route:{provider:'openai',model:'gpt-oss-120b'}});
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM abstract_articles').get()?.n,2);
  const list=publicProjection(JSON.parse(kv.get('public:abstract-articles:v1')||'{}')).items;
  assert.equal(list.length,2);assert.equal(list[0].id,second.id);assert.equal(list[0].editorial_credit,'OpenAI / gpt-oss-120b');assert.equal(list[0].provider,undefined);
  assert.ok(list.every((a:{paragraphs_ne?:string[]})=>!a.paragraphs_ne));assert.equal(list[1].editorial_credit,undefined);
  const detail=publicProjection(JSON.parse(kv.get('abstract-article:'+result.id)||'{}')).article;
  assert.equal(detail.provenance,'editorial');assert.equal(detail.byline_ne,'NepaliAiAgent सम्पादकीय डेस्क');assert.equal(detail.paragraphs_ne.length,8);
  const path='/api/public/abstract-article/'+result.id;
  const h=await onRequest({request:new Request('https://example.test'+path,{method:'HEAD'}),params:{path:['abstract-article',result.id]},env});
  assert.equal(h.status,200);
  const z=await onRequest({request:new Request('https://example.test'+path,{method:'HEAD'}),params:{path:['abstract-article','story_123']},env});
  assert.equal(z.status,404);
 }finally{db.close();}
});
