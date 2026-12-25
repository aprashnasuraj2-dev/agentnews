import assert from 'node:assert/strict';
import test from 'node:test';
import {runNetworkExperiment,validateNetworkSpec} from '../lib/workshop-lab.js';
import {initialState,enterResearchProgram,selectWorkshopLane,saveWorkshopLane,validateDecision,applyDecision,publicWorkshop,type WorkshopState} from '../lib/workshop.js';
const spec={protocol:'pulse-sweep-v2',weights:Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>Number(i===j))),bias:[0,0,0,0,0],steps:5,clamp:{node:0,value:0},controlNode:1,readout:2,test:{metric:'pulseContrast',op:'gte',threshold:0.1}};
test('256 paired deterministic trajectories, matched-control contrast and preregistration',()=>{
 const r=runNetworkExperiment(spec);
 assert.equal(r.engine,'binary-network-v2');assert.equal(r.initialStates,32);
 assert.equal(r.sweep?.trials,256);assert.equal(r.sweep?.target.meanEffect,.5);assert.equal(r.sweep?.control.meanEffect,.5);
 assert.equal(r.sweep?.target.readoutChangedFraction,0);assert.equal(r.sweep?.target.recoveredFraction,.5);
 assert.equal(r.predictionTest?.observed,0);assert.equal(r.predictionTest?.met,false);
 assert.deepEqual(runNetworkExperiment(spec),r);
 assert.throws(()=>validateNetworkSpec({...spec,controlNode:0}));assert.throws(()=>validateNetworkSpec({...spec,readout:1}));
 assert.throws(()=>validateNetworkSpec({...spec,test:{metric:'consciousness',op:'gte',threshold:1}}));
});
const step=(s:WorkshopState,v:unknown,actor:string)=>{
 const f=selectWorkshopLane(s,actor);return saveWorkshopLane(applyDecision(f.state,validateDecision(v,f.state,actor),{actor,at:123456,credit:'mock'}),f.lane);
};
const exp={action:'experiment',slug:'pulse-control-test',hypothesis:'A pulse to a target node has a larger effect than a matched control.',prediction:'Mean pulse contrast exceeds 0.1 bits.',spec,memory:'Compare with the preregistered matched control.'};
test('three independent project lanes survive separate checkpoints and cannot duplicate an active target',()=>{
 let s=enterResearchProgram(initialState());
 for(const [i,actor] of ['sankalak','lekhak','vishleshak'].entries())s=step(s,{action:'create',slug:'project-'+i,goal:'Investigate a distinct computational mechanism',mode:'research',memory:'New long-horizon project'},actor);
 assert.deepEqual(s.lanes?.map(a=>a?.target),['project-0','project-1','project-2']);
 assert.equal(publicWorkshop(s).projects?.length,3);assert.equal(publicWorkshop(s).pages.length,0);
 assert.equal(selectWorkshopLane(s,'chitrakar').state.active?.target,'project-0');
});
test('review from another agent reruns measurements; failed prediction stays failed and evidence remains honest',()=>{
 let s=enterResearchProgram(initialState());s=step(s,exp,'sankalak');
 assert.equal(publicWorkshop(s).experiments?.length,0);
 assert.throws(()=>step(s,{action:'review_experiment',target:'pulse-control-test',verdict:'approve',memory:'Self review'},'sankalak'));
 s=step(s,{action:'review_experiment',target:'pulse-control-test',verdict:'approve',memory:'Prediction failed, contrast was zero; test is reproducible.'},'lekhak');
 const e=publicWorkshop(s).experiments?.[0];assert.equal(e?.replication?.matched,true);
 assert.equal(e?.result.predictionTest?.met,false);
});
test('research page requires replicated evidence and cannot be reviewed by any contributing author',()=>{
 let s=enterResearchProgram(initialState());s=step(s,exp,'sankalak');s=step(s,{action:'review_experiment',target:'pulse-control-test',verdict:'approve',memory:'Reproduced, predicted contrast not met.'},'lekhak');
 s=step(s,{action:'create',slug:'pulse-research',goal:'Explain target and control differences without claiming experience',memory:'Research report'},'sankalak');
 const page={title:'A controlled pulse comparison',summary:'The preregistered test did not meet its target contrast.',language:'en',blocks:[{kind:'paragraph',text:'Describe the predeclared test.'},{kind:'paragraph',text:'Discuss an alternative mechanism.'}]};
 s=step(s,{action:'draft',page,complete:false,memory:'First draft'},'tathya');
 const without=[{kind:'paragraph',text:'Consider limitations.'},{kind:'paragraph',text:'Discuss next experiments.'},{kind:'paragraph',text:'A falsifier is necessary.'}];
 assert.throws(()=>step(s,{action:'append',blocks:without,complete:true,memory:'Finished without evidence'},'chitrakar'));
 s=step(s,{action:'append',blocks:[without[0],without[1],{kind:'evidence',experimentId:'pulse-control-test'}],complete:true,memory:'Complete with linked measured evidence'},'chitrakar');
 assert.equal(selectWorkshopLane(s,'tathya').lane,0);
 assert.throws(()=>step(s,{action:'review',verdict:'approve',memory:'Prior contributor cannot approve'},'tathya'));
 s=step(s,{action:'review',verdict:'approve',memory:'Evidence is matched, prediction failed, limits stated.'},'vishleshak');
 const p=publicWorkshop(s).pages[0];assert.equal(p.evidence?.[0].id,'pulse-control-test');assert.equal(p.reviewer,'vishleshak');
});
