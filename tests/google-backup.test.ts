import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Worker modules are intentionally plain JS.
import {googleFreeModel,googleEnabled,quotaDay,nextGoogleReset,googleLimits,criticalPurpose,googleTokenEstimate,googleErrorQuota,googleRetryMs} from '../worker/google-policy.js';
// @ts-expect-error Worker modules are intentionally plain JS.
import {RateGovernor} from '../worker/control-plane.js';
test('only reviewed free text models and confirmed free project',()=>{
 assert.equal(googleFreeModel('models/gemini-3.5-flash-lite'),true);
 assert.equal(googleFreeModel('gemini-4-carbon'),false);
 assert.equal(googleFreeModel('gemini-3.8-flash-preview'),false);
 assert.equal(googleEnabled({google:'test-not-a-real-key'}),false);
 assert.equal(googleEnabled({google:'test-not-a-real-key',GOOGLE_FREE_PROJECT_CONFIRMED:'true'}),true);
});
test('Pacific quota midnight handles winter and DST',()=>{
 assert.equal(quotaDay('google',Date.parse('2026-12-15T07:59:59Z')),'2026-12-14');
 assert.equal(quotaDay('google',Date.parse('2026-12-15T08:00:00Z')),'2026-12-15');
 assert.equal(quotaDay('google',Date.parse('2026-07-15T06:59:59Z')),'2026-07-14');
 assert.equal(quotaDay('google',Date.parse('2026-07-15T07:00:00Z')),'2026-07-15');
 assert.ok(Math.abs(nextGoogleReset(Date.parse('2026-12-15T01:00:00Z'))-Date.parse('2026-12-15T08:00:00Z'))<1001);
});
test('conservative quotas and structured rate-limit errors',()=>{
 assert.equal(googleLimits({}, {rpd_limit:4}).rpd_limit,4);
 assert.equal(googleLimits({}, {rpd_limit:100}).rpd_limit,8);
 assert.equal(criticalPurpose('poem'),true);assert.equal(criticalPurpose('analysis'),false);
 assert.ok(googleTokenEstimate([{role:'user',content:'नेपाल'}],100)>100);
 const error=JSON.stringify({error:{details:[{violations:[{quotaId:'GenerateRequestsPerDayPerProjectPerModel-FreeTier',quotaValue:'10'}]},{'@type':'type.googleapis.com/google.rpc.RetryInfo',retryDelay:'2.5s'}]}});
 assert.deepEqual(googleErrorQuota(error),{kind:'rpd',limit:10});
 assert.equal(googleRetryMs(error),2500);
});
test('different Google models share daily reserve and hard project cap',async()=>{
 let state:unknown;
 const governor=new RateGovernor({storage:{get:async()=>structuredClone(state),put:async(_key:string,value:unknown)=>{state=structuredClone(value)}},blockConcurrencyWhile:async(fn:()=>Promise<Response>)=>fn()});
 const post=async(path:string,body:object)=>{const response=await governor.fetch(new Request('https://quota.local'+path,{method:'POST',body:JSON.stringify(body)}));return response.json()};
 const base={provider:'google',model:'gemini-3.5-flash-lite',providerRpd:3,providerTpd:10000,providerTpm:10000,reserveRequests:1,reserveTokens:100,providerRpm:50,rpm:50,rpd:10,tpm:10000,tpd:10000,maxConcurrent:1,estimatedTokens:100};
 let result=await post('/admit',base);assert.equal(result.allowed,true);
 assert.equal((await post('/admit',base)).reason,'concurrency');
 await post('/settle',{lease:result.lease,promptTokens:50,completionTokens:50});
 result=await post('/admit',{...base,model:'gemini-3.8-flash'});assert.equal(result.allowed,true);
 await post('/settle',{lease:result.lease,promptTokens:50,completionTokens:50});
 assert.equal((await post('/admit',base)).reason,'provider-rpd-reserve');
 result=await post('/admit',{...base,critical:true});assert.equal(result.allowed,true);
 await post('/settle',{lease:result.lease,promptTokens:50,completionTokens:50});
 assert.equal((await post('/admit',{...base,critical:true})).reason,'provider-rpd-reserve');
});
