import test from 'node:test';
import assert from 'node:assert/strict';
import {runNetworkExperiment,validateNetworkSpec} from '../lib/workshop-lab.js';
const spec={weights:[[1,0],[0,1]],bias:[0,0],steps:1,clamp:{node:0,value:0}};
test('exhaustive deterministic measurements and exact clamped control',()=>{
 const r=runNetworkExperiment(spec);assert.deepEqual(r.baseline,{distinctFinalStates:4,fixedPoints:4,meanSingleBitSensitivity:1});assert.deepEqual(r.intervention,{distinctFinalStates:2,fixedPoints:2,meanSingleBitSensitivity:.5});assert.equal(r.meanInterventionEffect,.5);assert.deepEqual(runNetworkExperiment(spec),r);
});
test('bounded sandbox rejects unknown fields, malformed network and excessive steps',()=>{
 assert.throws(()=>validateNetworkSpec({...spec,steps:1000}));assert.throws(()=>validateNetworkSpec({...spec,weights:[[1,0],[0,3]]}));assert.throws(()=>validateNetworkSpec({...spec,weights:[[1],[0,1]]}));assert.throws(()=>validateNetworkSpec({...spec,clamp:{node:2,value:0}}));assert.throws(()=>validateNetworkSpec({...spec,code:'console.log(1)'}));
});
