import assert from 'node:assert/strict';
import {test} from 'node:test';
import type {AgentEvent} from '../lib/types';
import {finalRecordedHandoff} from '../lib/recorded-handoff';
import {publicSnapshotCache} from '../lib/public-snapshot-cache';

const e=(id:number,agent:AgentEvent['agent'],stage:string,demo=false):AgentEvent=>({id,at:id*100,agent,stage,kind:'publish',demo,message:{ne:'अभिलेख',en:'Recorded'}});
test('handoff ends at a real publish, not at a demo, hold, or post-publication receipt',()=>{
 const collect=e(1,'sankalak','context'), fact=e(2,'tathya','verify'), publish=e(3,'sampadak','publish'), receipt=e(4,'sampadak','receipt');
 assert.equal(finalRecordedHandoff([collect,e(2,'sampadak','hold')]),null);
 assert.equal(finalRecordedHandoff([collect,e(2,'sampadak','publish',true)]),null);
 assert.deepEqual(finalRecordedHandoff([receipt,publish,fact,collect]),{from:fact,to:publish});
});
type Snapshot={items:string[];version:string;generated_at:number};
const valid=(data:unknown):data is Snapshot=>Array.isArray((data as Snapshot)?.items);
test('snapshot requests coalesce and no extra loader runs when served fresh',async()=>{
 let calls=0;
 const cached=publicSnapshotCache({key:'test-pending',valid,load:async()=>{calls++;return {items:['story'],version:'1',generated_at:1}}});
 assert.deepEqual(await Promise.all([cached(),cached()]),[{items:['story'],version:'1',generated_at:1},{items:['story'],version:'1',generated_at:1}]);
 await cached(); assert.equal(calls,1);
});
test('failure and synthetic empty edition retain last good rows',async()=>{
 let calls=0;
 const cached=publicSnapshotCache({key:'test-fallback',valid,freshMs:0,load:async()=>{calls++;if(calls===1)return {items:['story'],version:'1',generated_at:1};if(calls===2)return {items:[]};throw new Error('network unavailable')}});
 assert.deepEqual((await cached()).items,['story']);
 assert.deepEqual((await cached()).items,['story']);
 assert.deepEqual((await cached()).items,['story']);
});
