import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JavaScript modules intentionally have no declaration.
import {workshopRouteHistory,workshopQualityHistory,prioritizeCanaries,workshopRoutes,workshopTokenBudget,workshopHttpCategory,WORKSHOP_ROUTE_POLICY} from '../worker/workshop-policy.js';
// @ts-expect-error Worker JavaScript modules intentionally have no declaration.
import {workshopPrompt} from '../worker/workshop-prompt.js';
import {initialState,validateDecision,applyDecision,publicWorkshop} from '../lib/workshop.js';
const now=100000;
const route=(platform:string,model_id:string)=>({platform,model_id});
const groq=route('groq','gpt'),nv=route('nvidia','nemotron'),kilo=route('kilo','free'),google=route('google','flash');
const row=(r:ReturnType<typeof route>,started_at:number,error:string|null='WORKSHOP_TRUNCATED')=>({provider:r.platform,model:r.model_id,started_at,state:error?'failed':'succeeded',error,route_policy:WORKSHOP_ROUTE_POLICY,task_profile:'lane-a:draft'});
test('repeated failures temporarily exclude actual pairs, successful recovery clears cooldown',()=>{
 const rows=[row(groq,now-100,'WORKSHOP_PROVIDER_HTTP_400_JSON'),row(groq,now-300,'WORKSHOP_PROVIDER_HTTP_400'),row(nv,now-60),row(google,now-110,null)];
 assert.deepEqual(workshopRoutes([groq,nv,kilo,google],rows,now,false,'lane-a:draft'),[google,kilo]);
 assert.equal(workshopRouteHistory(rows,now).get('groq\ngpt').retryAt,now-100+3600);
 assert.deepEqual(workshopRoutes([groq,nv],rows,now,false,'lane-a:draft'),[]);
 assert.deepEqual(workshopRoutes([groq,nv,kilo,google],[...rows,row(groq,now-1,null)],now,false,'lane-a:draft'),[groq,google,kilo]);
});
test('due recovery probe is eligible but never bypasses cooldown and ranks oldest failed pair first',()=>{
 const rows=[row(groq,now-4000,'WORKSHOP_PROVIDER_HTTP_400'),row(nv,now-1000),row(kilo,now-60),row(google,now-110,null)];
 assert.deepEqual(workshopRoutes([groq,nv,kilo,google],rows,now,false,'lane-a:draft'),[google,groq,nv]);
 assert.deepEqual(workshopRoutes([nv,groq,google,kilo],rows,now,true,'lane-a:draft'),[groq,google,nv]);
});
test('adaptive output allowance is only for truncation and bounded by original drafting ceiling',()=>{
 assert.equal(workshopTokenBudget(nv,650,[row(nv,now-800)],now),1000);
 assert.equal(workshopTokenBudget(nv,650,[row(nv,now-800),row(nv,now-1600)],now),1400);
 assert.equal(workshopTokenBudget(nv,1400,[row(nv,now-800)],now),1400);
 assert.equal(workshopTokenBudget(groq,650,[row(groq,now-4000,'WORKSHOP_PROVIDER_HTTP_400')],now),650);
 assert.equal(workshopTokenBudget(nv,650,[row(nv,now-800),row(nv,now-1,null)],now),1000);
 assert.equal(workshopTokenBudget(nv,650,[row(nv,now-22000)],now),650);
 assert.equal(workshopHttpCategory('Failed to generate JSON. private payload'), 'JSON');
 assert.equal(workshopHttpCategory('some credential or raw message'),null);
});
const net={weights:[[1,0],[0,1]],bias:[0,0],steps:1,clamp:{node:0,value:0}};
const add=(s:ReturnType<typeof initialState>,i:number,actor:string)=>applyDecision(s,validateDecision({action:'experiment',slug:'experiment-'+i,hypothesis:'Clamping reduces distinct final states.',prediction:'A reduction in distinct final states.',spec:net,memory:'Record the test and proceed to independent review'},s,actor),{actor,at:now+i,credit:'mock'});
test('oldest eligible experiment stays in context beyond recent window; no self-review',()=>{
 let s=initialState();for(let i=0;i<8;i++)s=add(s,i,i===0?'kavi':'lekhak');
 const messages=workshopPrompt(s,'kavi'),body=JSON.parse(messages[1].content);
 assert.equal(body.focusExperiment.id,'experiment-1');assert.equal(body.focusExperiment.result.baseline.distinctFinalStates,4);
 assert.equal(body.pendingReviews,7);assert.equal(body.recentExperiments.length,6);
 assert.equal(publicWorkshop(s).experiments?.length,0);
 assert.equal(JSON.parse(workshopPrompt(s,'tathya')[1].content).focusExperiment.id,'experiment-0');
 assert.match(messages[0].content,/Independent review priority/);
 assert.doesNotMatch(messages[0].content,/Page \{title/);
});
test('full lab queue never evicts unreviewed measurements',()=>{
 let s=initialState();for(let i=0;i<24;i++)s=add(s,i,'kavi');
 assert.throws(()=>add(s,24,'tathya'));
 const d=validateDecision({action:'review_experiment',target:'experiment-1',verdict:'approve',memory:'Verified against measurements; result not evidence of experience'},s,'tathya');
 s=applyDecision(s,d,{actor:'tathya',at:now+100,credit:'mock'});
 s=add(s,24,'lekhak');
 assert.equal(s.experiments?.length,24);assert.equal(s.experiments?.[0].id,'experiment-0');
 assert.equal(s.experiments?.some(e=>e.id==='experiment-1'),false);
});

test('changed request profile gets a bounded recovery probe instead of inheriting old failure streak',()=>{
 const rows=Array.from({length:20},(_,i)=>({...row(groq,now-1900-i*60,'WORKSHOP_PROVIDER_HTTP_400'),route_policy:null}));
 assert.equal(workshopRouteHistory(rows,now).get('groq\ngpt').failures,1);
 assert.deepEqual(workshopRoutes([groq],rows,now,true),[groq]);
 const fresh=[row(groq,now-1,'WORKSHOP_PROVIDER_HTTP_400'),row(groq,now-60,'WORKSHOP_PROVIDER_HTTP_400'),...rows];
 assert.equal(workshopRouteHistory(fresh,now).get('groq\ngpt').failures,2);
 assert.deepEqual(workshopRoutes([groq],fresh,now,true),[]);
});

test('local contract failures never disable unrelated research or inherit global route penalties',()=>{
 const rows=Array.from({length:16},(_,i)=>row(nv,now-60-i*60,'WORKSHOP_VALIDATION_CONTRACT'));
 assert.equal(workshopRouteHistory(rows,now).has('nvidia\nnemotron'),false);
 assert.equal(workshopQualityHistory(rows,now,'lane-a:draft').get('nvidia\nnemotron').failures,16);
 const decisions:unknown[]=[];
 assert.deepEqual(workshopRoutes([nv,kilo],rows,now,false,'lane-a:draft',decisions),[kilo]);
 assert.equal(decisions.length,1);
 assert.deepEqual(workshopRoutes([nv],rows,now,false,'lane-b:plan'),[nv]);
 assert.deepEqual(workshopRoutes([nv],rows,now+1801,false,'lane-a:draft'),[nv]);
 assert.deepEqual(workshopRoutes([nv],rows.map(r=>({...r,route_policy:'research-lab-v3'})),now,false,'lane-a:draft'),[nv]);
});

test('probe slots fairly rotate qualified pairs that have not passed shadow canaries',()=>{
 const rows=[row(groq,now-1,null),row(nv,now-300),row(kilo,now-100)];
 assert.deepEqual(prioritizeCanaries([groq,nv,kilo,google],rows,['groq|gpt'],true),[google,nv,kilo,groq]);
 assert.deepEqual(prioritizeCanaries([groq,kilo],rows,['groq|gpt'],true),[kilo,groq]);
 assert.deepEqual(prioritizeCanaries([groq,nv,kilo],rows,['groq|gpt'],false),[groq,nv,kilo]);
});
