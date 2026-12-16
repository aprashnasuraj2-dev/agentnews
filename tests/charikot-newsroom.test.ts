import test from 'node:test';
import assert from 'node:assert/strict';
import {profiles,rooms,scenarios,sceneFrame,recordedScenario,nextNewsSlot,NEWS_MINUTES} from '../engine/arena/newsroom-model';
import {roomLayout,handoffPosition} from '../engine/arena/newsroom-painter';

test('news workflow hands off the draft, returns weak evidence for revision and can hold publication',()=>{
 const first=sceneFrame('news',0);
 assert.equal(first.to,'sankalak');assert.equal(first.phase,'work');
 const handoff=sceneFrame('news',first.end+.2);
 assert.equal(handoff.from,'sankalak');assert.equal(handoff.to,'lekhak');assert.equal(handoff.phase,'transfer');
 const writing=sceneFrame('news',handoff.end+.1);
 assert.equal(writing.phase,'work');assert.equal(writing.to,'lekhak');
 assert.ok(scenarios.news[1].steps.filter(s=>s.role==='lekhak').length>1);
 assert.match(scenarios.news[2].outcome.en,/held/);
});
test('creative work branches into distinct productions rather than claiming poetry is handed to satire',()=>{
 assert.deepEqual(scenarios.creative.map(sc=>sc.steps.map(x=>x.role)),[['sampadak','kavi','sampadak'],['sampadak','byangyakar','sampadak'],['sampadak','chitrakar','sampadak']]);
 assert.equal(rooms.court.roles[0],'nyayadhish');
});
test('recorded replay excludes demo events, preserves known order and completes without looping',()=>{
 const event=(id:number,agent:string,demo=false)=>({id,agent,at:id*1000,message:{ne:'अभिलेख '+id,en:'Record '+id},demo});
 const trace=recordedScenario([event(3,'sampadak'),event(1,'lekhak'),event(2,'tathya',true),event(4,'unknown')],'news');
 assert.ok(trace);assert.deepEqual(trace.steps.map(s=>s.eventId),[1,3]);
 assert.equal(sceneFrame('news',10000,trace).finished,true);
 assert.equal(sceneFrame('news',10000,trace).completed,2);
 assert.equal(recordedScenario([event(1,'kavi')],'news'),null);
});
test('illustrative schedule matches six Nepal-time dispatch slots, including rollover',()=>{
 assert.deepEqual([...NEWS_MINUTES],[10,20,25,30,40,55]);
 assert.equal(nextNewsSlot(Date.UTC(2026,11,16,2,15)),Date.UTC(2026,11,16,2,25));
 assert.equal(nextNewsSlot(Date.UTC(2026,11,16,3,10)),Date.UTC(2026,11,16,3,25));
});
test('local room layouts expose distinct headwear and bounded handoff coordinates',()=>{
 const headwear=new Set(Object.values(profiles).map(p=>p.headwear));
 for(const hat of ['dhaka','shyade','shyamung','chatri','paag','paga','bhadgaunle'] as const)assert.ok(headwear.has(hat));
 for(const compact of [true,false])for(const room of ['news','creative','court'] as const){const l=roomLayout(room,compact);
  for(const a of l.desks)for(const b of l.desks)if(a.id!==b.id){for(const p of [0,.1,.5,.9,1]){const v=handoffPosition(a,b,p);assert.ok(Number.isFinite(v.x)&&v.x>=0&&v.x<=l.width);assert.ok(Number.isFinite(v.y)&&v.y>=0&&v.y<=l.height)}}
 }
});
