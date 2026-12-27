// Deterministic bounded sandbox. No code execution, networking, or inference inside.
const bad=(detail='experiment.spec')=>{const e=Error('WORKSHOP_EXPERIMENT_CONTRACT');e.workshopDetail=detail;throw e};
const exact=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!keys.includes(k)))bad();return x};
const int=(x,min,max)=>{if(!Number.isInteger(x)||x<min||x>max)bad();return x};
export function validateNetworkSpec(v){
 exact(v,['weights','bias','steps','clamp','protocol','controlNode','readout','test']);
 const n=v.weights?.length;
 if(!Array.isArray(v.weights)||!Number.isInteger(n)||n<2||n>5||!Array.isArray(v.bias)||v.bias.length!==n)bad('experiment.spec.node_count_or_bias');
 const weights=v.weights.map(row=>{if(!Array.isArray(row)||row.length!==n)bad('experiment.spec.square_weights');return row.map(x=>int(x,-2,2))});
 const bias=v.bias.map(x=>int(x,-2,2));const steps=int(v.steps,1,12);
 exact(v.clamp,['node','value']);const clamp={node:int(v.clamp.node,0,n-1),value:int(v.clamp.value,0,1)};
 if(v.protocol===undefined){if(v.controlNode!==undefined||v.readout!==undefined||v.test!==undefined)bad();return {weights,bias,steps,clamp}}
 if(v.protocol!=='pulse-sweep-v2'||steps<3||n<3)bad('experiment.spec.protocol_or_steps');
 const controlNode=int(v.controlNode,0,n-1),readout=int(v.readout,0,n-1);
 if(controlNode===clamp.node||readout===clamp.node||readout===controlNode)bad('experiment.spec.distinct_nodes');
 exact(v.test,['metric','op','threshold']);
 const metric=v.test.metric,op=v.test.op,threshold=v.test.threshold;
 if(!['baselineStates','clampedStates','clampEffect','pulseTargetEffect','pulseControlEffect','pulseContrast','targetReadoutChange'].includes(metric)||!['gte','lte'].includes(op)||typeof threshold!=='number'||!Number.isFinite(threshold)||threshold< -5||threshold>32)bad('experiment.spec.prediction_test');
 return {weights,bias,steps,clamp,protocol:v.protocol,controlNode,readout,test:{metric,op,threshold}};
}
export function runNetworkExperiment(input){
 const spec=validateNetworkSpec(input),{weights,bias,steps,clamp}=spec;
 const n=weights.length,count=1<<n;
 const advance=(state,intervention)=>{
  let next=0;for(let i=0;i<n;i++){
   let sum=bias[i];for(let j=0;j<n;j++)sum+=weights[i][j]*((state>>j)&1);
   const bit=intervention&&i===clamp.node?clamp.value:Number(sum>=1);
   next|=bit<<i;
  }return next;
 };
 const distance=(a,b)=>{let x=a^b,s=0;while(x){s+=x&1;x>>=1}return s};
 const run=(intervention)=>{
  const final=[];let fixed=0;
  for(let start=0;start<count;start++){
   let s=start;if(advance(s,intervention)===s)fixed++;
   for(let t=0;t<steps;t++)s=advance(s,intervention);
   final.push(s);
  }
  let changed=0;for(let s=0;s<count;s++)for(let bit=0;bit<n;bit++)changed+=distance(final[s],final[s^(1<<bit)]);
  return {distinctFinalStates:new Set(final).size,fixedPoints:fixed,meanSingleBitSensitivity:changed/(count*n),final};
 };
 const baseline=run(false),intervened=run(true);
 const meanInterventionEffect=baseline.final.reduce((total,v,i)=>total+distance(v,intervened.final[i]),0)/count;
 const summary=x=>({distinctFinalStates:x.distinctFinalStates,fixedPoints:x.fixedPoints,meanSingleBitSensitivity:x.meanSingleBitSensitivity});
 const legacy={engine:'binary-network-v1',nodes:n,initialStates:count,steps,baseline:summary(baseline),intervention:summary(intervened),meanInterventionEffect};
 if(spec.protocol!=='pulse-sweep-v2')return legacy;
 // Cache all transition outputs: each paired trial then uses integer lookup.
 const transitions=Array.from({length:count},(_,state)=>advance(state,false));
 const force=(state,node)=>clamp.value?state|(1<<node):state&~(1<<node);
 const times=[...new Set([0,Math.floor(steps/2),steps-1])];
 const pulse=(node)=>{let effect=0,readoutChange=0,recovered=0;
  for(const time of times)for(let start=0;start<count;start++){
   let s=start;for(let t=0;t<steps;t++){s=transitions[s];if(t===time)s=force(s,node)}
   const b=baseline.final[start];effect+=distance(s,b);readoutChange+=((s^b)>>spec.readout)&1;recovered+=Number(s===b);
  }
  const trials=count*times.length;return {trials,meanEffect:effect/trials,readoutChangedFraction:readoutChange/trials,recoveredFraction:recovered/trials};
 };
 const target=pulse(clamp.node),control=pulse(spec.controlNode);
 const metrics={baselineStates:baseline.distinctFinalStates,clampedStates:intervened.distinctFinalStates,clampEffect:meanInterventionEffect,pulseTargetEffect:target.meanEffect,pulseControlEffect:control.meanEffect,pulseContrast:target.meanEffect-control.meanEffect,targetReadoutChange:target.readoutChangedFraction};
 const observed=metrics[spec.test.metric],met=spec.test.op==='gte'?observed>=spec.test.threshold:observed<=spec.test.threshold;
 return {...legacy,engine:'binary-network-v2',sweep:{times,target,control,trials:2*count+target.trials+control.trials},predictionTest:{...spec.test,observed,met}};
}
