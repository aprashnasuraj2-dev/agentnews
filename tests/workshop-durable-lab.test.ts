import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,enterResearchProgram,enterDurableResearchProgram,selectWorkshopLane,saveWorkshopLane,applyDecision,validateDecision,resolveMeasurement,buildWorkQueue,qualifiesProjectEvidence,studyLimitation} from '../lib/workshop.js';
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


test('unmatched paired baseline is untestable, retained as measured diagnostic but not project evidence',()=>{
 const unmatched={protocol:'paired-relay-v3',weights:[[1,0,0,0],[0,1,0,0],[1,0,0,0],[1,0,0,0]],rivalWeights:[[1,0,0,0],[0,1,0,0],[0,0,0,0],[0,0,0,0]],bias:[0,0,0,0],steps:3,clamp:{node:0,value:0},controlNode:1,readouts:[2,3],test:{metric:'pairedRemoteContrast',op:'gte',threshold:.15}};
 const r=runNetworkExperiment(unmatched);
 assert.equal(r.paired?.baselineReadoutMatch,.5);
 assert.equal(r.paired?.remoteContrast,1/3);
 assert.equal(r.predictionTest?.met,null);
 assert.equal(r.predictionTest?.reason,'unmatched_baseline');
 assert.deepEqual(independentlyReplayNetwork(unmatched),r);
 assert.equal(resolveMeasurement(r,{kind:'measurement',experimentId:'unmatched',metric:'pairedRemoteContrast'}),null);
 assert.equal(resolveMeasurement(r,{kind:'measurement',experimentId:'unmatched',metric:'signedActivationDelta',arm:'primary',pulse:'target',time:1,lag:1,readout:2}),-.5);
 let s=enterDurableResearchProgram(enterResearchProgram(initialState()));
 let sel=selectWorkshopLane(s,'sankalak');
 const plan=validateDecision({action:'create',slug:'paired-project',goal:'Compare a paired relay to a matched no-relay rival.',mode:'research',memory:'Choose paired study.'},sel.state,'sankalak');
 s=saveWorkshopLane(applyDecision(sel.state,plan,{actor:'sankalak',at:1,credit:'test'}),sel.lane);
 sel=selectWorkshopLane(s,'sankalak');
 assert.equal(sel.state.taskFocus?.kind,'design');
 const d=validateDecision({action:'experiment',slug:'unmatched',hypothesis:'A relay carries remote influence unlike the rival.',prediction:'A nonzero paired contrast was predicted.',spec:unmatched,memory:'Register mismatched comparison.'},sel.state,'sankalak');
 s=saveWorkshopLane(applyDecision(sel.state,d,{actor:'sankalak',at:2,credit:'test'}),sel.lane);
 const review=selectWorkshopLane(s,'tathya');
 const rd=validateDecision({action:'review_experiment',target:'unmatched',verdict:'approve',memory:'Exact match of exploratory result, but baseline differs.'},review.state,'tathya');
 s=saveWorkshopLane(applyDecision(review.state,rd,{actor:'tathya',at:3,credit:'test'}),review.lane);
 assert.equal(s.experiments?.[0].status,'reviewed');
 assert.equal(selectWorkshopLane(s,'sankalak').state.taskFocus?.kind,'design');
 assert.ok(s.workQueue?.find(t=>t.id==='lane-1:paired-project')?.dependsOn.includes('project-reviewed-measurement'));
 sel=selectWorkshopLane(s,'sankalak');
 const valid=validateDecision({action:'experiment',slug:'matched-relay',hypothesis:'A matched relay carries remote influence unlike the rival.',prediction:'A matched contrast is expected to be nonzero.',spec:relay,memory:'Register matched comparison.'},sel.state,'sankalak');
 s=saveWorkshopLane(applyDecision(sel.state,valid,{actor:'sankalak',at:4,credit:'test'}),sel.lane);
 const reviewer=selectWorkshopLane(s,'tathya');
 s=saveWorkshopLane(applyDecision(reviewer.state,validateDecision({action:'review_experiment',target:'matched-relay',verdict:'approve',memory:'Verified matched baseline and contrast.'},reviewer.state,'tathya'),{actor:'tathya',at:5,credit:'test'}),reviewer.lane);
 assert.equal(selectWorkshopLane(s,'sankalak').state.taskFocus?.kind,'draft');
 assert.equal(s.workQueue?.find(t=>t.id==='lane-1:paired-project')?.dependsOn.length,0);
 const unrelated={...s.experiments![1],projectId:'another-project'};
 assert.equal(qualifiesProjectEvidence(unrelated,s.lanes![0]),false);
});


test('compact relay edges compile canonically and cannot evade the causal path guard',()=>{
 const toEdges=(w:number[][])=>w.flatMap((row,to)=>row.flatMap((weight,from)=>weight?[[from,to,weight]]:[]));
 const {weights,rivalWeights,...rest}=relay;
 const compact={...rest,nodeCount:5,edges:toEdges(weights),rivalEdges:toEdges(rivalWeights)};
 assert.deepEqual(validateNetworkSpec(compact),validateNetworkSpec(relay));
 assert.deepEqual(runNetworkExperiment(compact),runNetworkExperiment(relay));
 assert.throws(()=>validateNetworkSpec({...compact,rivalEdges:compact.edges}),/WORKSHOP_EXPERIMENT_CONTRACT/);
 assert.throws(()=>validateNetworkSpec({...compact,edges:[...compact.edges,compact.edges[0]]}),/WORKSHOP_EXPERIMENT_CONTRACT/);
 assert.throws(()=>validateNetworkSpec({...compact,weights}),/WORKSHOP_EXPERIMENT_CONTRACT/);
});
test('valid mathematical predictions and safe lengthy notes do not reject measured designs',()=>{
 const state=enterDurableResearchProgram(enterResearchProgram(initialState()));
 const sel=selectWorkshopLane(state,'sankalak');
 const action={action:'experiment',slug:'math-test',hypothesis:'A causal relay changes remote output.',prediction:'Contrast >= 0.15',spec:relay,memory:'A safe scientific note. '.repeat(12)};
 const accepted=validateDecision(action,sel.state,'sankalak');
 assert.ok(accepted.action==='experiment');
 assert.equal(accepted.prediction,'Contrast ≥ 0.15');
 assert.ok(accepted.memory.length<=220);
 assert.throws(()=>validateDecision({...action,memory:'A safe note. '.repeat(25)+'<script>alert(1)</script>'},sel.state,'sankalak'));
 assert.throws(()=>validateDecision({...action,prediction:'<img src=x>'},sel.state,'sankalak'));
});

test('approved hub clamp result with a tautological prediction cannot qualify as readout evidence',()=>{
 const spec={protocol:'pulse-sweep-v2',weights:[[0,1,0,0,0],[1,0,1,0,0],[0,1,0,1,0],[0,0,1,0,1],[0,0,0,1,0]],bias:[0,0,0,0,0],steps:6,clamp:{node:2,value:0},controlNode:0,readout:4,test:{metric:'clampEffect',op:'gte',threshold:0}};
 const result=runNetworkExperiment(spec);
 assert.equal(result.meanInterventionEffect,1.625);
 assert.equal(result.sweep?.target.readoutChangedFraction,0);
 assert.equal(result.sweep?.control.readoutChangedFraction,0);
 const exp={id:'hub',hypothesis:'Modular attractors propagate for report-like output.',prediction:'clampEffect gte 0',spec:validateNetworkSpec(spec),result,creator:'kavi',credit:null,at:1,status:'reviewed' as const,projectId:'project',replication:{actor:'tathya',at:2,matched:true,credit:null}};
 assert.match(studyLimitation(exp)??'',/guaranteed true/);
 assert.equal(qualifiesProjectEvidence(exp,{target:'project',goal:'Modular retention'}),false);
 const stronger={...exp,result:runNetworkExperiment({...spec,test:{metric:'clampEffect',op:'gte',threshold:.5}})};
 assert.match(studyLimitation(stronger)??'',/named readout/);
 assert.equal(resolveMeasurement(result,{kind:'measurement',experimentId:'hub',metric:'pulseTargetReadoutChange'}),0);
 assert.equal(resolveMeasurement(result,{kind:'measurement',experimentId:'hub',metric:'pulseReadoutContrast'}),0);
 const readout={...exp,result:runNetworkExperiment({...spec,test:{metric:'targetReadoutChange',op:'lte',threshold:0}})};
 assert.equal(studyLimitation(readout),null);
 assert.equal(qualifiesProjectEvidence(readout,{target:'project',goal:'Modular retention'}),true);
});
