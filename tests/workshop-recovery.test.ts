import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JS has no declaration.
import {infer} from '../worker/providers.js';
// @ts-expect-error Worker JS has no declaration.
import {validPartialWorkshopAction,workshopTaskProfile} from '../worker/workshop.js';
import {initialState,validateDecision,applyDecision} from '../lib/workshop.js';
import {validateNetworkSpec} from '../lib/workshop-lab.js';

function fixture(platform:string,model_id:string,allowed=true){
 const writes:{sql:string,args:unknown[]}[]=[],governorCalls:string[]=[],trace:unknown[]=[],diagnostics={admission:[]};
 const row={platform,model_id,enabled:1,free_eligible:1,verification_basis:'inference_verified',status:'passed',chat_ok:1,expires_at:Date.now()+3600000,context_window:32000,expires_at_ms:null};
 const db={prepare(sql:string){let args:unknown[]=[];const stmt={bind(...v:unknown[]){args=v;return stmt},async all(){return {results:[row]}},async run(){writes.push({sql,args});return {meta:{changes:1}}},async first(){return row}};return stmt},async batch(stmts:{run:()=>Promise<unknown>}[]){return Promise.all(stmts.map(s=>s.run()))}};
 const env={DB:db,nvidia:'fake-token',groq:'fake-token',google:'fake-token',GOOGLE_FREE_PROJECT_CONFIRMED:'true',NVIDIA_ACTIVE_MINUTES:'60',MAX_ROUTE_ATTEMPTS:'1',RATE_GOVERNOR:{idFromName:()=>1,get:()=>({fetch:async(url:string)=>{governorCalls.push(url);return Response.json(url.endsWith('/admit')?allowed?{allowed:true,lease:'test-lease'}:{allowed:false,reason:'provider-rpm',retryAfterMs:1000}: {ok:true})}})},__trace:trace,__workshopHistory:[],__workshopAt:Math.floor(Date.now()/1000),__workshopProfile:'0:new:plan:research',__workshopDiagnostics:diagnostics};
 return {env,writes,governorCalls,trace,diagnostics};
}
test('actual inference boundary records HTTP 200 and token usage for rejected actions without a global cooldown',async()=>{
 for(const [p,m] of [['nvidia','nvidia/nemotron-3.5-lightning-30b-a3b'],['groq','openai/gpt-oss-120b'],['kilo','kilo-auto/free'],['google','gemini-3.5-flash-lite']]){
  const f=fixture(p,m),old=globalThis.fetch;
  globalThis.fetch=async()=>Response.json({choices:[{message:{content:'{}'},finish_reason:'stop'}],usage:{prompt_tokens:123,completion_tokens:17,total_tokens:140}});
  try{await assert.rejects(infer(f.env,{messages:[{role:'user',content:'fixture'}],purpose:'autonomous_workshop',validate:()=>{throw Error('WORKSHOP_CONTRACT')}}),/WORKSHOP_CONTRACT/);
   assert.equal(f.trace.length,1);assert.equal((f.trace[0] as {httpStatus:number}).httpStatus,200);
   assert.equal(f.writes.some(x=>x.sql.includes('provider_cooldowns')),false);
   assert.equal(f.writes.some(x=>x.sql.includes('failure_count')),false);
   assert.ok(f.writes.some(x=>x.sql.includes('provider_usage')&&x.args.includes(123)&&x.args.includes(17)));
   assert.equal(f.governorCalls.filter(x=>x.endsWith('/settle')).length,1);
  }finally{globalThis.fetch=old}
 }
});
test('real quota denial prevents upstream contact and records why',async()=>{
 const f=fixture('nvidia','nvidia/nemotron-3.5-lightning-30b-a3b',false),old=globalThis.fetch;let calls=0;
 globalThis.fetch=async()=>{calls++;throw Error('unexpected')};
 try{await assert.rejects(infer(f.env,{messages:[{role:'user',content:'fixture'}],purpose:'autonomous_workshop'}));assert.equal(calls,0);assert.equal(f.trace.length,0);assert.match(JSON.stringify(f.diagnostics),/provider-rpm/)}finally{globalThis.fetch=old}
});
test('only strictly complete JSON for a valid nonfinal draft is recoverable',()=>{
 const d={action:'create',slug:'recover-draft',goal:'Build a controlled research project',memory:'Create a project',mode:'creative'};
 const s=applyDecision(initialState(),validateDecision(d,initialState(),'kavi'),{actor:'kavi',at:1,credit:'test'});
 const draft={action:'draft',page:{title:'Research draft',summary:'An original controlled draft.',language:'en',blocks:[{kind:'paragraph',text:'This is a proposed test.'}]},complete:false,memory:'Save one verified slice'};
 assert.equal(validPartialWorkshopAction(JSON.stringify(draft),s,'tathya'),true);
 assert.equal(validPartialWorkshopAction(JSON.stringify(draft).slice(0,-1),s,'tathya'),false);
 assert.equal(validPartialWorkshopAction(JSON.stringify({...draft,complete:true}),s,'tathya'),false);
 assert.equal(validPartialWorkshopAction(JSON.stringify({...draft,action:'experiment'}),s,'tathya'),false);
 assert.match(workshopTaskProfile(s,1),/recover-draft:draft/);
});
test('six-node experiment is rejected with a stable safe field detail',()=>{
 const six=Array.from({length:6},()=>Array(6).fill(0));
 assert.throws(()=>validateNetworkSpec({weights:six,bias:Array(6).fill(0),steps:3,clamp:{node:0,value:0}}),e=>e instanceof Error&&(e as Error&{workshopDetail?:string}).workshopDetail==='experiment.spec.node_count_or_bias');
});
