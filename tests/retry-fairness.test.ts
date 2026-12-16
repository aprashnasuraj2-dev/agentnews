import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JavaScript is bundled separately.
import {pumpWork} from '../worker/durable-work.js';

const schema=readFileSync('worker/schema.sql','utf8');
const ms=()=>Math.floor(Date.now()/1000);
function harness(){
 const db=new DatabaseSync(':memory:');
 db.exec(schema);
 const calls:{id:string;type:string}[]=[];
 const env={DB:{
   prepare(sql:string){
     let args:(string|number|null)[]=[];
     const execute=()=>db.prepare(sql.replace(/\?\d+/g,'?')).all(...Array.from(sql.matchAll(/\?(\d+)/g),x=>args[Number(x[1])-1]));
     return {
       bind(...value:(string|number|null)[]){args=value;return this},
       async first(){return execute()[0]??null},
       async all(){return {results:execute()}},
       async run(){execute();return {meta:{changes:db.prepare('SELECT changes() AS n').get()?.n}}},
     };
   },
   async batch(items:{run:()=>Promise<unknown>}[]){return Promise.all(items.map(x=>x.run()))},
 },JOBS:{async send(payload:{id:string;type:string}){calls.push(payload)}}};
 return {db,calls,env};
}
function seed(db:DatabaseSync,tag:string,attempts:number,dueAt:number,rawAge=1800){
 const t=ms();
 db.prepare("INSERT OR IGNORE INTO sources(id,name,kind,feed_url,homepage_url,language,created_at) VALUES('test','Test','rss','https://example.org/rss','https://example.org/','ne',?)").run(t);
 db.prepare("INSERT INTO raw_articles(id,source_id,url,canonical_url,title,published_at,fetched_at,snippet,content_hash,status,cluster_key) VALUES(?,'test',?,?,?,?,?,?,?, 'queued',?)").run(tag,'https://example.org/'+tag,'https://example.org/'+tag,'घटना',t-rawAge,t-rawAge,'विवरण',tag,tag);
 db.prepare("INSERT INTO newsroom_work(id,type,payload_json,priority,state,created_at,due_at,expires_at,attempts,updated_at) VALUES(?,'analyze',?,0,'waiting',?,?,?,?,?)").run('analysis:'+tag,JSON.stringify({type:'analyze',articleId:tag}),t-1400,dueAt,t+3600,attempts,t);
}
test('only an eligible long-waiting retry beats fresh work on a bounded tick',async()=>{
 const {db,calls,env}=harness();
 const t=ms();
 seed(db,'fresh',0,t-20);
 seed(db,'cooler',1,t-240);
 seed(db,'aged',1,t-1300);
 seed(db,'exhausted',2,t-2000);
 seed(db,'too-old',1,t-2000,21601);
 assert.equal(await pumpWork(env,'analyze','analysis:%'),true);
 assert.equal(calls.length,1);
 assert.equal(calls[0].id,'analysis:aged');
 assert.equal(await pumpWork(env,'analyze','analysis:%'),false);
 assert.equal(calls.length,1);
});
test('a recent due retry waits behind fresh work without another dispatch',async()=>{
 const {db,calls,env}=harness();const t=ms();seed(db,'fresh',0,t-20);seed(db,'recent',1,t-240);
 assert.equal(await pumpWork(env,'analyze','analysis:%'),true);
 assert.equal(calls[0].id,'analysis:fresh');
 assert.equal(calls.length,1);
});
