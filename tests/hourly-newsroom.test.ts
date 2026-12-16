import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker uses plain JS modules
import {newsroomPhase,NEWS_CRON,MAX_NEWS_PER_TICK} from '../worker/hourly-policy.js';
test('Nepal hour collects once and publishes at six bounded hourly news slots',()=>{
 const times=Array.from({length:60},(_,m)=>newsroomPhase(Date.UTC(2026,11,16,2,m)));
 assert.deepEqual(times.flatMap((v,i)=>v.collect?[i]:[]),[15]);
 assert.deepEqual(times.flatMap((v,i)=>v.publish?[i]:[]),[10,25,35,40,45,55]);
 assert.equal(NEWS_CRON,'10,15,25,35,40,45,55 * * * *');assert.equal(MAX_NEWS_PER_TICK,1);
});
// @ts-expect-error Worker plain JS
import {copiedEditorialProse} from '../worker/editorial.js';
test('editorial gate catches source headline and pasted long prose but allows paraphrases',()=>{
 const headline='लामो समयपछि अवधि तोकेर तातोपानी नाका खुल्दै';
 assert.equal(copiedEditorialProse(headline,[headline],{headline:true}),true);
 assert.equal(copiedEditorialProse('तातोपानी नाका सीमित समयका लागि सञ्चालन हुने जानकारी',['लामो समयपछि अवधि तोकेर तातोपानी नाका खुल्दै'],{headline:true}),false);
 const original='चीनसँगका प्रमुख व्यापारिक नाका अवरुद्ध हुँदा आयात प्रभावित बनेको अवस्थामा तातोपानी नाका आजदेखि खुल्ने भएको छ';
 assert.equal(copiedEditorialProse(original,[original]),true);
});
// @ts-expect-error Worker plain JS
import {semanticCooldownMs} from '../worker/control-plane.js';
test('repeated invalid editorial responses trigger bounded circuit breaker',()=>{
 assert.equal(semanticCooldownMs(2),0);assert.equal(semanticCooldownMs(3),600000);
 assert.equal(semanticCooldownMs(4),1200000);assert.equal(semanticCooldownMs(99),3600000);
});
// @ts-expect-error Worker plain JS
import {freshAdmissionSlots} from '../worker/hourly-policy.js';
test('delayed retries do not consume the reserved fresh-news admission slots',()=>{
 assert.equal(freshAdmissionSlots({total:3,fresh:0}),1);
 assert.equal(freshAdmissionSlots({total:2,fresh:1}),0);
 assert.equal(freshAdmissionSlots({total:4,fresh:0}),0);
 assert.equal(freshAdmissionSlots({total:0,fresh:0}),1);
});
