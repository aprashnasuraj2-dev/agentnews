import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Cloudflare JavaScript modules are intentionally untyped.
import {onRequest} from '../functions/api/public/[[path]].js';
// @ts-expect-error Cloudflare JavaScript modules are intentionally untyped.
import {workSpec} from '../worker/durable-work.js';
// @ts-expect-error Cloudflare JavaScript modules are intentionally untyped.
import worker from '../worker/index.js';

test('retired Follow-up Desk cannot read the stored public snapshot or schedule new work',async()=>{
 const request=new Request('https://nepaliaiagent.pages.dev/api/public/accountability/forgotten');
 const response=await onRequest({request,params:{path:['accountability','forgotten']},env:{PUBLIC_CACHE:{get:()=>assert.fail('Retired public key must not be read')}}});
 assert.equal(response.status,404);
 assert.equal(workSpec({type:'forgotten_check',day:'2026-12-16'}),null);
});

test('previously enqueued Follow-up Desk messages are acknowledged without work',async()=>{
 let acked=false;
 await worker.queue({messages:[{body:{type:'forgotten_check',day:'2026-12-16'},ack:()=>{acked=true},retry:()=>assert.fail('Retired job must not retry')}]},{});
 assert.equal(acked,true);
});
