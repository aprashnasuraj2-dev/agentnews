import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker uses plain JS modules
import {newsroomPhase,NEWS_CRON,MAX_NEWS_PER_TICK} from '../worker/hourly-policy.js';
test('Nepal hour collects once and publishes at four bounded ten-minute slots',()=>{
 const times=Array.from({length:60},(_,m)=>newsroomPhase(Date.UTC(2026,11,16,2,m)));
 assert.deepEqual(times.flatMap((v,i)=>v.collect?[i]:[]),[15]);
 assert.deepEqual(times.flatMap((v,i)=>v.publish?[i]:[]),[25,35,45,55]);
 assert.equal(NEWS_CRON,'15,25,35,45,55 * * * *');assert.equal(MAX_NEWS_PER_TICK,2);
});
