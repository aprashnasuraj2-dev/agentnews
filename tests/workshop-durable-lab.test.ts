import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,enterResearchProgram,enterDurableResearchProgram,selectWorkshopLane,saveWorkshopLane,applyDecision,validateDecision,resolveMeasurement,buildWorkQueue} from '../lib/workshop.js';
import {runNetworkExperiment,independentlyReplayNetwork,validateNetworkSpec} from '../lib/workshop-lab.js';

const relay={
 protocol:'paired-relay-v3',weights:[[1,0,0,0,0],[1,0,0,0,0],[0,1,0,0,0],[0,1,0,0,0],[0,0,0,0,1]],
 rivalWeights:[[1,0,0,0,0],[1,0,0,0,0],[1,0,0,0,0],[1,0,0,0,0],[0,0,0,0,1]],
 bias:[0,0,0,0,0],steps:3,clamp:{node:1,value:0},controlNode:4,readouts:[2,3],test:{metric:'pairedRemoteContrast',op:'gte',threshold:.15}
};
test('paired relay calibration: matching baselines, remote contrast and signed change, independent vector update',()=>{
 const r=runNetworkExperiment(relay);
 assert.equal(r.engine,'binary-network-v3');assert.equal(r.paired?.baselineReadoutMatch,1);assert.equal(r.paired?.trials,512);
 assert.equal(r.paired?.remoteContrast,1/6);assert.equal(r.paired?.maxRemoteContrast,.5);
 assert.equal(r.paired?.primary.target[1].lags.at(-1)?.readouts[0].signedActivationDelta,-.5);
 assert.equal(r.paired?.rival.remoteContrast,0);assert.equal(r.predictionTest?.met,true);assert.deepEqual(independentlyReplayNetwork(relay),r);
 assert.equal(resolveMeasurement(r,{kind:'measurement',experimentId:'fixture',metric:'signedActivationDelta',arm:'primary',pulse:'target',time:1,lag:1,readout:2}),-.5);
 assert.equal(resolveMeasurement(r,{kind:'measurement',experimentId:'fixture',metric:'signedActivationDelta',arm:'primary',pulse:'target',time:1,lag:5,readout:2}),null);
});
test('reject disconnected relay and confounded control before running computation',()=>{
 const diagonal=Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>i===j?1:0));
 assert.throws(()=>validateNetworkSpec({...relay,weights:diagonal}),/WORKSHOP_EXPERIMENT_CONTRACT/);
 assert.throws(()=>validateNetworkSpec({...relay,rivalWeights:relay.weights}),/WORKSHOP_EXPERIMENT_CONTRACT/);
});
test('durable queue preserves jobs and isolates independent review from self-review',()=>{
 let s=enterDurableResearchProgram(enterResearchProgram(initialState()));
 assert.equal(buildWorkQueue(s).length,3);
 const sel=selectWorkshopLane(s,'kavi');
 const d=validateDecision({action:'experiment',slug:'relay-calibration',hypothesis:'A relay carries remote influence unlike the no-relay rival.',prediction:'The matched relay has a nonzero remote contrast.',spec:relay,memory:'Pre-register the remote contrast.'},sel.state,'kavi');
 s=saveWorkshopLane(applyDecision(sel.state,d,{actor:'kavi',at:1,credit:'offline fixture'}),sel.lane);
 assert.equal(s.workQueue?.[0].id,'review:relay-calibration');
 const reviewer=selectWorkshopLane(s,'tathya');
 assert.equal(reviewer.state.taskFocus?.kind,'review-experiment');
 assert.throws(()=>validateDecision({action:'reflect',memory:'Ignore pending review'},reviewer.state,'tathya'));
 assert.notEqual(selectWorkshopLane(s,'kavi').state.taskFocus?.kind,'review-experiment');
 const r=validateDecision({action:'review_experiment',target:'relay-calibration',verdict:'approve',memory:'Verified numerical match; not consciousness.'},reviewer.state,'tathya');
 s=saveWorkshopLane(applyDecision(reviewer.state,r,{actor:'tathya',at:2,credit:'offline fixture'}),reviewer.lane);
 assert.equal(s.experiments?.[0].replication?.method,'vector-state-update');assert.equal(s.experiments?.[0].status,'reviewed');
 assert.equal(s.workQueue?.some(t=>t.id==='review:relay-calibration'),false);
 assert.throws(()=>validateDecision({action:'experiment',slug:'duplicate-relay',hypothesis:'A relay carries remote influence unlike the rival.',prediction:'The matched relay has a nonzero remote contrast.',spec:relay,memory:'Repeat without change'},selectWorkshopLane(s,'kavi').state,'kavi'));
});
test('migration corrects unfinished goal without changing archived measurements',()=>{
 let s=enterResearchProgram(initialState());
 const selected=selectWorkshopLane(s,'sankalak');
 const d=validateDecision({action:'create',slug:'test-old',goal:'Old report-node activation increased (clampEffect 0.5) assertion',memory:'Historical note'},selected.state,'sankalak');
 s=saveWorkshopLane(applyDecision(selected.state,d,{actor:'sankalak',at:1,credit:'test'}),selected.lane);
 const next=enterDurableResearchProgram(s);
 assert.equal(next.version,s.version+1);assert.notEqual(next.lanes?.[0]?.goal,s.lanes?.[0]?.goal);assert.equal(next.experiments,s.experiments);assert.equal(next.memory,s.memory);
 assert.equal(enterDurableResearchProgram(next),next);
});
