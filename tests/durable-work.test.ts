import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Worker JS modules are intentionally plain JS.
import {workSpec,dayNpt,retryDelay,deferred} from '../worker/durable-work.js';
test('version-independent daily work identities and Nepal midnight windows',()=>{
 const t=Date.parse('2026-12-15T18:15:00Z')/1000;
 assert.equal(dayNpt(t*1000),'2026-12-16');
 const a=workSpec({type:'accountability',kind:'debate',day:'2026-12-16'},t);
 const b=workSpec({type:'accountability',kind:'debate',day:'2026-12-16'},t+60);
 assert.equal(a.id,b.id);assert.equal(a.expires,t+86400);
 assert.equal(workSpec({type:'poem',date:'2026-12-16'},t).expires,t+3*86400);
 assert.equal(workSpec({type:'analyze',articleId:'a'},t).expires,t+86400);
 const repair=workSpec({type:'analyze',articleId:'a',force:true,revision:'quality-v3'},t);assert.equal(repair.id,'analysis-repair:a:quality-v3');assert.equal(repair.priority,1);assert.equal(repair.payload.force,true);
 assert.equal(workSpec({type:'accountability',kind:'fake'},t),null);
});
test('quota recovery uses bounded backoff instead of tight loops',()=>{
 assert.equal(retryDelay(1,0),900);assert.equal(retryDelay(2,0),1800);
 assert.equal(retryDelay(16,0),21600);assert.equal(retryDelay(1,7200),7200);
 assert.equal(deferred('quota',1800).code,'NEWSROOM_DEFER');
});
