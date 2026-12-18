import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync,type SQLInputValue} from 'node:sqlite';
// @ts-expect-error Worker JavaScript modules have no declaration.
import {decidePilotPatch,EDITORIAL_PILOT,runNewsEditorialPilot} from '../worker/news-editorial-pilot.js';

const one={id:'article_1',outlet:'मूल स्रोत',title:'वडाले मस्यौदा छलफलमा ल्यायो',snippet:'आइतबार मस्यौदा छलफलमा सार्वजनिक गरिएको जनाइएको छ। छलफल बाँकी छ।',url:'https://example.org/report'};
const draft={headline_ne:'वडाले मस्यौदा छलफलमा ल्यायो',summary_ne:'वडाले मस्यौदा सार्वजनिक गरेको जनाएको छ।',analysis_ne:'यसले सदाको लागि सबै समस्या समाधान गर्छ।',missing_ne:'छलफल बाँकी छ।',impact_ne:'',simple_ne:'मस्यौदा सार्वजनिक भयो।'};
test('invalid review cannot admit analysis; verified fallback has no independent critic label',()=>{
 const blank=decidePilotPatch({draft,evidence:[one],result:{verdict:'hold'},fixture:{},primary:one});
 assert.equal(blank.state,'held');
 assert.equal(blank.patch,null);
 const fallback=decidePilotPatch({draft,evidence:[one],result:{verdict:'hold'},fixture:{desk:{headline_ne:draft.headline_ne,summary_ne:draft.summary_ne,claim_ne:draft.summary_ne,reason_ne:'स्रोतले मस्यौदा सार्वजनिक भएको जनाएको छ।'}},primary:one});
 assert.equal(fallback.patch.editorial_format,'brief');
 assert.equal(fallback.patch.analysis_ne,'');
 assert.equal(fallback.patch.editorial_handoff,null);
 assert.equal(fallback.claims[0].evidence_ids[0],one.id);
});
test('unsupported replacement number is held even if critic returned a rewrite',()=>{
 const result={verdict:'rewrite',story:{...draft,headline_ne:'वडाले ४२ मस्यौदा ल्यायो',analysis_ne:'पहिलो कारण।\n\nदोस्रो कारण।'},handoff:{change_ne:'शीर्षक फेरियो।',reason_ne:'दर्ता विवरण हेरियो।',uncertainty_ne:'छलफल बाँकी छ।',evidence_ids:[one.id]},route:{provider:'groq',model:'openai/test'}};
 assert.equal(decidePilotPatch({draft,evidence:[one],result,fixture:{},primary:one}).state,'held');
});
test('closed ritual-case pilot publishes once, keeps the same publication time, replaces claims and records a correction',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('worker/schema.sql','utf8'));
 const id='story_e5d115ca2b8e74dfbf88',run='run_pilot_test';
 db.exec("INSERT INTO sources(id,name,kind,feed_url,homepage_url,language) VALUES('source_test','खबरहब','rss','https://khabarhub.com/feed','https://khabarhub.com','ne');");
 db.exec("INSERT INTO raw_articles(id,source_id,url,canonical_url,title,fetched_at,snippet,content_hash,status) VALUES('article_test','source_test','https://khabarhub.com/example','https://khabarhub.com/example','शुक्रबार सन्तोषी माता र वैभवलक्ष्मीको पूजा',100,'हिन्दू धर्मावलम्बीले शुक्रबार सन्तोषी माता तथा वैभवलक्ष्मीको पूजाआराधना गर्दछन्।','hash1','analyzed');");
 db.prepare("INSERT INTO stories(id,slug,headline_ne,summary_ne,analysis_ne,missing_ne,impact_ne,simple_ne,category,status,confidence,framing_score,source_count,published_at,updated_at,agent_version,provider,model) VALUES(?,?,?,?,?,?,?,?,'national','published',90,1,1,100,100,'test','groq','openai/original')").run(id,'stable-title','पूजा सम्पन्न भयो','पूजा भयो।','प्रभाव बढ्यो।','थाहा भएन।','','पूजा भयो।');
 db.prepare("INSERT INTO story_sources(story_id,article_id,outlet_name,original_headline,url,content_hash) VALUES(?,'article_test','खबरहब','शुक्रबार पूजा','https://khabarhub.com/example','hash1')").run(id);
 db.prepare("INSERT INTO story_versions(story_id,version,payload_json,reason,created_at) VALUES(?,1,'{}','initial',100)").run(id);
 db.prepare("INSERT INTO claims(id,story_id,text_ne,status,explanation_ne,confidence) VALUES('old',?,'पूजा सम्पन्न भयो।','supported','पुष्टि नभएको।',95)").run(id);
 const build=(sql:string,args:SQLInputValue[])=>{
  const q=db.prepare(sql);q.setAllowBareNamedParameters(true);
  const numbered=Object.fromEntries(args.map((v,i)=>[String(i+1),v]));
  const named=sql.includes('?1');
  return {first:async()=>(named?q.get(numbered):q.get(...args))??null,all:async()=>({results:named?q.all(numbered):q.all(...args)}),run:async()=>({meta:named?q.run(numbered):q.run(...args)})};
 };
 const env={DB:{prepare:(sql:string)=>({...build(sql,[]),bind:(...args:SQLInputValue[])=>build(sql,args)}),batch:async(statements:Array<{run:()=>Promise<unknown>}>)=>{const out=[];db.exec('BEGIN');try{for(const s of statements)out.push(await s.run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}}};
 let snapshots=0;
 const services={
  startRun:async()=>{db.prepare("INSERT INTO agent_runs(id,job_type,source,state,started_at) VALUES(?,'news_editorial_pilot','test','running',100)").run(run);return run;},
  finishRun:async()=>{},event:async()=>{},publishStorySnapshot:async()=>{snapshots++;}
 };
 await runNewsEditorialPilot(env,{release:EDITORIAL_PILOT,slot:1},services);
 await runNewsEditorialPilot(env,{release:EDITORIAL_PILOT,slot:1},services);
 const story=db.prepare('SELECT * FROM stories WHERE id=?').get(id)!;
 assert.equal(story.published_at,100);
 assert.equal(story.status,'corrected');
 assert.equal(story.analysis_ne,'');
 assert.doesNotMatch(String(story.headline_ne),/सम्पन्न/);
 assert.equal(snapshots,1);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM corrections').get()!.n,1);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM claims WHERE id=\'old\'').get()!.n,0);
 const review=db.prepare('SELECT state,review_calls FROM news_editorial_pilot').get();
 assert.equal(review?.state,'brief');assert.equal(review?.review_calls,0);
});
