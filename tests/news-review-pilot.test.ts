import assert from 'node:assert/strict';
import {test} from 'node:test';
// @ts-expect-error Worker JS is not part of the TS source declarations.
import {reviewNewsPilot} from '../worker/news-review-pilot.js';

const snippet='The municipal transport board proposed an evening bus trial. The proposal has not yet been voted on. The plan would extend closing hours for one route. The board will review passenger counts before deciding whether to expand the trial.';
const evidence=[{id:'primary',outlet:'Transport board',title:'Board to vote on evening pilot',snippet,source_language:'en',url:'https://example.org/notice'}];
const mechanism_ne='साँझ फर्कने बस छुट्दा यात्रुले अर्को सवारी खोज्नुपर्छ, त्यसैले थप समयको सेवाले घर फर्कने विकल्प बदल्न सक्छ।';
const rival_ne='तर अहिले बस चढ्ने मानिसले आफ्नो यात्रा अलिकति पछि सार्ने मात्र हुन् भने नयाँ यात्रुको पहुँच बढेको भन्न मिल्दैन।';
const discriminator_ne='थपिएका सेवामा पहिले त्यो बस नचढेका यात्रु कति छन् भन्ने मूल यात्रु गणनासँग छुट्टै तुलना गर्नुपर्छ।';
const draft={
 headline_ne:'साँझको बस सेवाको परीक्षण प्रस्ताव बोर्डमा',
 summary_ne:'यातायात बोर्डले एउटा मार्गमा साँझसम्म बस चलाउने प्रस्ताव अघि सारेको छ। प्रस्तावमाथि अहिले निर्णय हुन बाँकी छ।',
 analysis_ne:[mechanism_ne,rival_ne,discriminator_ne].join('\n\n'),
 missing_ne:'कुन यात्रुले नयाँ सेवा अपनाउँछन् भन्ने थाहा छैन।',impact_ne:'',simple_ne:'साँझको बस सेवाको प्रस्ताव निर्णय हुन बाँकी छ।',category:'national',
 editorial_action:'publish',editorial_format:'analysis',confidence:80,
 claims:[{text_ne:'बोर्डले साँझको बस सेवाको परीक्षण प्रस्ताव गरेको छ।',explanation_ne:'निर्णय हुन बाँकी रहेको कुरा सूचना पत्रमा उल्लेख छ।',evidence_ids:['primary'],status:'supported',confidence:85}]
};
const proof='The municipal transport board proposed an evening bus trial.';
const base={
 verdict:'approve',facts_supported:true,reason_ne:'मतदान हुन बाँकी छ भन्ने कुरा मूल सूचनासँग जाँचियो।',
 uncertainty_ne:'परीक्षणबाट पहिल्यै सेवा नपाएका यात्रु समेटिन्छन् कि खुल्न बाँकी छ।',change_ne:'',
 defects:[],anchors:['headline','summary','claim:0'].map(field=>({field,evidence_id:'primary',exact_excerpt:proof})),
 mechanism_ne,rival_ne,discriminator_ne,replacement:null
};
function model(data:unknown){return {runAgent:async()=>({text:JSON.stringify(data),route:{provider:'groq',model:'test'},receipt:{modelCalls:1}})}}
test('approves only grounded analysis including actual rival and test in the draft',async()=>{
 let calls=0;
 const r=await reviewNewsPilot({}, {draft,evidence,runId:'r1'},{runAgent:async(env:Record<string,unknown>,cfg:{tools:unknown[];limits:{maxModelCalls:number}})=>{
  calls++;assert.equal(env.MAX_ROUTE_ATTEMPTS,'1');assert.equal(cfg.limits.maxModelCalls,1);assert.deepEqual(cfg.tools,[]);
  return model(base).runAgent();
 }});
 assert.equal(r.verdict,'approve');assert.deepEqual(r.handoff.evidence_ids,['primary']);assert.equal(calls,1);
 assert.equal((await reviewNewsPilot({}, {draft:{...draft,analysis_ne:mechanism_ne},evidence}, model(base))).verdict,'hold');
});
test('fail closed on unsupported evidence quote and provider outage',async()=>{
 const fake={...base,anchors:[{...base.anchors[0],exact_excerpt:'A fabricated claim that was not in the evidence.'},...base.anchors.slice(1)]};
 assert.equal((await reviewNewsPilot({}, {draft,evidence}, model(fake))).verdict,'hold');
 const r=await reviewNewsPilot({}, {draft,evidence}, {runAgent:async()=>{throw Error('unavailable')}});
 assert.equal(r.verdict,'hold');assert.notEqual(r.handoff.decision,'approve');
});
test('brief removes unverified interpretation; a factual defect cannot downgrade to an unchanged brief',async()=>{
 const r=await reviewNewsPilot({}, {draft,evidence},model({...base,verdict:'brief',defects:['rival']}));
 assert.equal(r.verdict,'brief');assert.equal(r.story.analysis_ne,'');assert.equal(r.story.impact_ne,'');
 assert.equal((await reviewNewsPilot({}, {draft,evidence},model({...base,verdict:'brief',defects:['status']}))).verdict,'hold');
});
test('one review response can rewrite an actor/status defect with explicit fresh claims',async()=>{
 const bad={...draft,headline_ne:'बोर्डले साँझको बस परीक्षण घोषणा गरिसक्यो'};
 const replacement={...draft,headline_ne:'साँझको बस चलाउने प्रस्तावमाथि निर्णय हुन बाँकी',impact_ne:undefined};
 const reply={...base,verdict:'rewrite',defects:['status'],replacement,change_ne:'परीक्षण भइसकेको दाबी हटाएर प्रस्ताव निर्णय हुन बाँकी रहेको लेखियो।'};
 const r=await reviewNewsPilot({}, {draft:bad,evidence},model(reply));
 assert.equal(r.verdict,'rewrite');assert.equal(r.story.headline_ne,replacement.headline_ne);
 assert.equal(r.story.claims[0].status,'supported');assert.match(r.handoff.change_ne,/प्रस्ताव/);
 assert.equal((await reviewNewsPilot({}, {draft:bad,evidence},model({...reply,replacement:{...replacement,headline_ne:'बोर्डले १८ नयाँ बस स्वीकृत गरेको छ'}}))).verdict,'hold');
});

