import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync,type SQLInputValue} from 'node:sqlite';
// @ts-expect-error Worker JavaScript modules intentionally have no declaration.
import {workshopTick,legacyJobPaused} from '../worker/workshop.js';
// @ts-expect-error Worker JavaScript modules intentionally have no declaration.
import {WORKSHOP_ROUTE_POLICY} from '../worker/workshop-policy.js';
class Statement {
 constructor(private database:DatabaseSync,private sql:string,private args:SQLInputValue[]=[]){}
 bind(...args:SQLInputValue[]){return new Statement(this.database,this.sql,args)}
 async first(){return this.database.prepare(this.sql).get(...this.args)}
 async all(){return {results:this.database.prepare(this.sql).all(...this.args)}}
 async run(){return {meta:{changes:Number(this.database.prepare(this.sql).run(...this.args).changes)}}}
}
function harness(seedCanary=false){
 const db=new DatabaseSync(':memory:'),kv=new Map<string,string>([['public:index:v1',JSON.stringify({ok:true,version:'legacy',items:[{id:'archived-story'}]})]]),locks=new Set<string>(),runs:{state:string;extra:Record<string,unknown>}[]=[];
 db.exec('CREATE TABLE provider_cooldowns (platform TEXT,model_id TEXT,expires_at_ms INTEGER,source TEXT,reason TEXT,hit_count INTEGER,set_at_ms INTEGER)');
 db.exec('CREATE TABLE agent_runs (job_type TEXT,state TEXT CHECK(state IN (\'queued\',\'running\',\'succeeded\',\'failed\',\'skipped\')),request_count INTEGER,provider TEXT,model TEXT,started_at INTEGER,error TEXT,metadata_json TEXT)');
 if(seedCanary)db.prepare("INSERT INTO agent_runs VALUES('autonomous_workshop','skipped',1,'mock','test',?1,NULL,?2)").run(Math.floor(Date.now()/1000),JSON.stringify({routePolicy:WORKSHOP_ROUTE_POLICY,receipt:{outcome:'canary-validated'}}));
 const env={AUTONOMOUS_WORKSHOP:'true',DB:{prepare:(sql:string)=>new Statement(db,sql),batch:async(statements:Statement[])=>{db.exec('BEGIN');try{const result=[];for(const s of statements)result.push(await s.run());db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}},PUBLIC_CACHE:{get:async(key:string,format?:string)=>{const value=kv.get(key);return value===undefined?null:format==='json'?JSON.parse(value):value},put:async(key:string,value:string)=>{kv.set(key,value)}}};
 const deps={lock:async(_env:unknown,key:string)=>{if(locks.has(key))return false;locks.add(key);return true},startRun:async()=>String(runs.length),finishRun:async(_env:unknown,_id:string,state:string,extra:Record<string,unknown>)=>{const receipt=extra.receipt as {receipt?:{outcome?:string}}|undefined;const stored=db.prepare('INSERT INTO agent_runs VALUES(?,?,?,?,?,?,?,?)').run('autonomous_workshop',state,Number(extra.requests??0),String(extra.provider??''),String(extra.model??''),Math.floor(Date.now()/1000),null,JSON.stringify({routePolicy:WORKSHOP_ROUTE_POLICY,...receipt}));if(receipt?.receipt?.outcome!=='canary-validated')db.prepare('DELETE FROM agent_runs WHERE rowid=?').run(stored.lastInsertRowid);runs.push({state,extra})}};
 const projection=()=>JSON.parse(kv.get('public:index:v1')!);
 return {db,env,deps,runs,projection};
}
test('scheduled model steps checkpoint across new invocations and publish only after review',async()=>{
 const h=harness(true),slot=Math.ceil(Date.now()/3600000)*3600000+10*60000;
 const outputs=[
  {action:'create',slug:'original-tool',mode:'creative',goal:'Build an independent learning tool',memory:'Idea selected'},
  {action:'draft',complete:false,memory:'Draft started',page:{title:'A measuring tool',summary:'A simple interactive conversion for length in metres.',language:'en',blocks:[{kind:'paragraph',text:'There are one hundred centimetres in one metre.'},{kind:'converter',title:'Convert',factor:100,from:'m',to:'cm'}]}},
  {action:'append',complete:true,blocks:[{kind:'paragraph',text:'Define a question.'},{kind:'paragraph',text:'Compare rival explanations.'},{kind:'paragraph',text:'A proposed test is not an observed result.'}],memory:'Completed draft'},
  {action:'review',verdict:'approve',memory:'Verified the argument'}
 ];
 type Scopes={MAX_ROUTE_ATTEMPTS:string;__trace:{provider:string;model:string}[]};
 type Options={tools:unknown[];messages:{role:string;content:string}[];validate:(raw:string)=>unknown};
 const fake=async(scope:Scopes,options:Options)=>{assert.equal(scope.MAX_ROUTE_ATTEMPTS,'1');assert.deepEqual(options.tools,[]);assert.match(options.messages[0].content,/shared mission is to seek credible evidence/);assert.match(options.messages[0].content,/never presume the answer/);scope.__trace.push({provider:'mock',model:'test'});const text=JSON.stringify(outputs.shift());options.validate(text);return {text,route:{provider:'mock',model:'test'}}};
 await workshopTick(h.env,slot,h.deps,fake);assert.equal(h.projection().workshop.phase,'draft');assert.equal(h.projection().workshop.pages.length,0);
 await workshopTick(h.env,slot,h.deps,fake);assert.equal(h.runs.length,1);
 await workshopTick(h.env,slot+900000,h.deps,fake);assert.equal(h.projection().workshop.phase,'draft');assert.equal(h.projection().workshop.pages.length,0);
 await workshopTick(h.env,slot+2100000,h.deps,fake);assert.equal(h.projection().workshop.phase,'review');assert.equal(h.projection().workshop.pages.length,0);
 await workshopTick(h.env,slot+2700000,h.deps,fake);assert.equal(h.projection().workshop.pages[0].id,'original-tool');assert.equal(h.projection().items[0].id,'archived-story');
 assert.equal(h.db.prepare('SELECT COUNT(*) n FROM autonomous_workshop_revisions').get()?.n,2);
 assert.equal(h.runs.filter(r=>r.state==='succeeded'&&r.extra.requests===1).length,4);
});
test('quota refusal is recorded as zero requests and leaves project state intact',async()=>{
 const h=harness(),slot=Math.ceil(Date.now()/3600000)*3600000+40*60000;
 await workshopTick(h.env,slot,h.deps,async()=>{throw Error('No eligible route')});
 assert.equal(h.runs[0].state,'skipped');assert.equal(h.runs[0].extra.requests,0);assert.equal(h.runs[0].extra.error,'WORKSHOP_NOT_ADMITTED');assert.equal(h.projection().workshop.phase,'explore');
});
test('old editorial dispatches are paused without disabling maintenance',()=>{
 for(const type of ['analyze','poem','morning_thought','abstract_article','durable_work','tick','satire','research_pilot_step'])assert.equal(legacyJobPaused({AUTONOMOUS_WORKSHOP:'true'},{type}),true);
 assert.equal(legacyJobPaused({AUTONOMOUS_WORKSHOP:'true'},{type:'catalog_refresh'}),false);
 assert.equal(legacyJobPaused({AUTONOMOUS_WORKSHOP:'false'},{type:'analyze'}),false);
});

test('failed provider is avoided next slot without extra dispatch and errors are sanitized',async()=>{
 const h=harness(),slot=Math.ceil(Date.now()/3600000)*3600000+40*60000;
 h.db.prepare("INSERT INTO agent_runs VALUES('autonomous_workshop','failed',1,'groq','example',?1,'WORKSHOP_PROVIDER_HTTP_400',NULL)").run(Math.floor(slot/1000)-600);
 await workshopTick(h.env,slot,h.deps,async(scope:{__workshopHistory:unknown[];__trace:{provider:string;model:string}[]})=>{
  assert.deepEqual(scope.__workshopHistory.map(x=>({...x as Record<string,unknown>})),[{provider:'groq',model:'example',state:'failed',error:'WORKSHOP_PROVIDER_HTTP_400',started_at:Math.floor(slot/1000)-600,route_policy:null,task_profile:null,validation_detail:null,outcome:null}]);
  scope.__trace.push({provider:'nvidia',model:'alternate'});
  throw Error('provider_http_429');
 });
 assert.equal(h.runs[0].extra.error,'WORKSHOP_PROVIDER_HTTP_429');assert.equal(h.runs[0].extra.requests,1);
});

test('experiment executes in a single scheduled call and publishes independently reviewed results without creating a page',async()=>{
 const h=harness(true),slot=Math.ceil(Date.now()/3600000)*3600000+10*60000;
 const outputs=[{action:'experiment',slug:'clamped-node',hypothesis:'Clamping a node reduces final-state diversity.',prediction:'There will be fewer distinct final states.',spec:{protocol:'pulse-sweep-v2',weights:[[1,0,0],[0,1,0],[0,0,1]],bias:[0,0,0],steps:3,clamp:{node:0,value:0},controlNode:1,readout:2,test:{metric:'clampedStates',op:'lte',threshold:4}},memory:'Pre-registered prediction'}, {action:'review_experiment',target:'clamped-node',verdict:'approve',memory:'Measured change is real for toy model, not evidence of experience'}];
 type Scopes={MAX_ROUTE_ATTEMPTS:string;__trace:{provider:string;model:string}[]};type Opts={messages:{role:string;content:string}[];tools:unknown[];validate:(raw:string)=>unknown};
 const fake=async(scope:Scopes,opts:Opts)=>{assert.equal(scope.MAX_ROUTE_ATTEMPTS,'1');assert.deepEqual(opts.tools,[]);assert.match(opts.messages[0].content,/computational experiment|assigned dependency is independent review/);scope.__trace.push({provider:'mock',model:'test'});const text=JSON.stringify(outputs.shift());opts.validate(text);return {text,route:{provider:'mock',model:'test'}}};
 await workshopTick(h.env,slot,h.deps,fake);assert.equal(h.projection().workshop.experiments.length,0);
 await workshopTick(h.env,slot+300000,h.deps,fake);assert.equal(h.projection().workshop.experiments[0].result.intervention.distinctFinalStates,4);assert.equal(h.projection().workshop.pages.length,0);assert.equal(h.runs.length,2);
});

test('recovery checkpoint snapshots state and removes only obsolete workshop heuristics',async()=>{
 const h=harness(),slot=Math.ceil(Date.now()/3600000)*3600000+40*60000;
 h.db.exec("INSERT INTO provider_cooldowns VALUES('nvidia','free',9999999999999,'heuristic','editorial:WORKSHOP_CONTRACT',8,1),('kilo','free',9999999999999,'authoritative','rate-limit',2,1),('groq','free',9999999999999,'heuristic','editorial:OTHER_CONTRACT',1,1)");
 await workshopTick(h.env,slot,h.deps,async()=>{throw Error('No eligible route')});
 const snap=h.db.prepare('SELECT version,payload,cooldowns FROM autonomous_recovery_snapshots').get();
 assert.ok(snap);assert.equal(snap.version,0);assert.equal(JSON.parse(String(snap.cooldowns)).length,1);
 assert.deepEqual(h.db.prepare('SELECT reason FROM provider_cooldowns ORDER BY reason').all().map(x=>x.reason),['editorial:OTHER_CONTRACT','rate-limit']);
 assert.equal(h.runs[0].state,'skipped');
});

test('new model passes a shadow canary without publishing or advancing work state',async()=>{
 const h=harness(),slot=Math.ceil(Date.now()/3600000)*3600000+10*60000;
 const d={action:'create',slug:'canary-only',goal:'A private shadow test for a prospective project',mode:'creative',memory:'Test action before real execution'};
 await workshopTick(h.env,slot,h.deps,async(scope:{__trace:unknown[]},opts:{validate:(t:string)=>unknown})=>{scope.__trace.push({provider:'mock',model:'new'});const text=JSON.stringify(d);opts.validate(text);return {text,route:{provider:'mock',model:'new'}}});
 assert.equal(h.runs[0].state,'skipped');assert.equal(h.runs[0].extra.requests,1);assert.equal(h.db.prepare("SELECT json_extract(metadata_json,'$.receipt.outcome') AS outcome FROM agent_runs WHERE state='skipped'").get()?.outcome,'canary-validated');assert.equal(h.projection().workshop.pages.length,0);assert.equal(h.projection().workshop.phase,'explore');
 const saved=JSON.parse(String(h.db.prepare("SELECT payload FROM autonomous_workshop_state WHERE id='main'").get()?.payload));
 assert.equal(saved.lanes.every((x:unknown)=>x===null),true);
 await workshopTick(h.env,slot+300000,h.deps,async(scope:{__trace:unknown[]},opts:{validate:(t:string)=>unknown})=>{scope.__trace.push({provider:'mock',model:'new'});const text=JSON.stringify(d);opts.validate(text);return {text,route:{provider:'mock',model:'new'}}});
 assert.equal(h.runs[1].state,'succeeded');assert.equal(h.projection().workshop.phase,'draft');
});

test('invalid persisted state version fails closed and quarantines new inference',async()=>{
 const h=harness(true),slot=Math.ceil(Date.now()/3600000)*3600000+10*60000;
 await workshopTick(h.env,slot,h.deps,async()=>{throw Error('No eligible route')});
 h.db.exec("UPDATE autonomous_workshop_state SET version=version+1 WHERE id='main'");
 let calls=0;await workshopTick(h.env,slot+900000,h.deps,async()=>{calls++;throw Error('should not dispatch')});
 assert.equal(calls,0);assert.equal(h.db.prepare('SELECT reason FROM autonomous_release_guard').get()?.reason,'WORKSHOP_STATE_VERSION_MISMATCH');
});
