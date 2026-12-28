// Deterministic bounded sandbox. No code execution, networking, or inference inside.
const bad=(detail='experiment.spec')=>{const e=Error('WORKSHOP_EXPERIMENT_CONTRACT');e.workshopDetail=detail;throw e};
const exact=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!keys.includes(k)))bad();return x};
export const NETWORK_LIMITS=Object.freeze({minNodes:3,maxNodes:5,minSteps:3,maxSteps:12,maxReadouts:2});
const int=(x,min,max)=>{if(!Number.isInteger(x)||x<min||x>max)bad();return x};
// Compact directed-edge input is only syntax sugar; all physical/causal checks
// still run against the canonical weight matrices, and duplicates compare canonically.
function edgeMatrix(edges,n){
 if(!Array.isArray(edges)||edges.length>n*n)bad('experiment.spec.edge_list');
 const w=Array.from({length:n},()=>Array(n).fill(0)),seen=new Set();
 for(const edge of edges){
  if(!Array.isArray(edge)||edge.length!==3)bad('experiment.spec.edge_tuple');
  const [from,to,weight]=edge;
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||from>=n||to<0||to>=n||!Number.isInteger(weight)||weight===0||weight< -2||weight>2)bad('experiment.spec.edge_value');
  const key=from+':'+to;if(seen.has(key))bad('experiment.spec.duplicate_edge');seen.add(key);w[to][from]=weight;
 }
 return w;
}
export function validateNetworkSpec(v){
 if(v?.protocol==='paired-relay-v3'&&('edges' in v||'rivalEdges' in v||'nodeCount' in v)){
  exact(v,['nodeCount','edges','rivalEdges','bias','steps','clamp','protocol','controlNode','test','readouts']);
  const n=v.nodeCount;if(!Number.isInteger(n)||n<4||n>NETWORK_LIMITS.maxNodes)bad('experiment.spec.node_count_or_bias');
  const {nodeCount,edges,rivalEdges,...rest}=v;
  v={...rest,weights:edgeMatrix(edges,nodeCount),rivalWeights:edgeMatrix(rivalEdges,nodeCount)};
 }
 exact(v,['weights','bias','steps','clamp','protocol','controlNode','readout','test','rivalWeights','readouts']);
 const n=v.weights?.length;
 if(!Array.isArray(v.weights)||!Number.isInteger(n)||n<2||n>NETWORK_LIMITS.maxNodes||!Array.isArray(v.bias)||v.bias.length!==n)bad('experiment.spec.node_count_or_bias');
 const weights=v.weights.map(row=>{if(!Array.isArray(row)||row.length!==n)bad('experiment.spec.square_weights');return row.map(x=>int(x,-2,2))});
 const bias=v.bias.map(x=>int(x,-2,2));const steps=int(v.steps,1,NETWORK_LIMITS.maxSteps);
 exact(v.clamp,['node','value']);const clamp={node:int(v.clamp.node,0,n-1),value:int(v.clamp.value,0,1)};
 if(v.protocol===undefined){if(v.controlNode!==undefined||v.readout!==undefined||v.test!==undefined||v.rivalWeights!==undefined||v.readouts!==undefined)bad();return {weights,bias,steps,clamp}}
 if(v.protocol==='paired-relay-v3'){
  if(n<4||steps<NETWORK_LIMITS.minSteps||v.readout!==undefined)bad('experiment.spec.protocol_or_steps');
  if(!Array.isArray(v.rivalWeights)||v.rivalWeights.length!==n)bad('experiment.spec.rival_weights');
  const rivalWeights=v.rivalWeights.map(row=>{if(!Array.isArray(row)||row.length!==n)bad('experiment.spec.rival_weights');return row.map(x=>int(x,-2,2))});
  const controlNode=int(v.controlNode,0,n-1);
  if(!Array.isArray(v.readouts)||v.readouts.length!==2)bad('experiment.spec.two_readouts');
  const readouts=v.readouts.map(x=>int(x,0,n-1));
  if(new Set([clamp.node,controlNode,...readouts]).size!==4)bad('experiment.spec.distinct_nodes');
  if(readouts.some(r=>!reachable(weights,clamp.node,r)||reachable(rivalWeights,clamp.node,r)||reachable(weights,controlNode,r)||reachable(rivalWeights,controlNode,r)))bad('experiment.spec.relay_contrast_paths');
  exact(v.test,['metric','op','threshold']);
  const {metric,op,threshold}=v.test;
  if(!['pairedRemoteContrast','maxRemoteContrast','baselineReadoutMatch'].includes(metric)||!['gte','lte'].includes(op)||typeof threshold!=='number'||!Number.isFinite(threshold)||threshold< -1||threshold>1)bad('experiment.spec.prediction_test');
  return {weights,bias,steps,clamp,protocol:v.protocol,controlNode,readouts,rivalWeights,test:{metric,op,threshold}};
 }
 if(v.rivalWeights!==undefined||v.readouts!==undefined)bad('experiment.spec.protocol_fields');
 if(v.protocol!=='pulse-sweep-v2'||steps<3||n<3)bad('experiment.spec.protocol_or_steps');
 const controlNode=int(v.controlNode,0,n-1),readout=int(v.readout,0,n-1);
 if(controlNode===clamp.node||readout===clamp.node||readout===controlNode)bad('experiment.spec.distinct_nodes');
 exact(v.test,['metric','op','threshold']);
 const metric=v.test.metric,op=v.test.op,threshold=v.test.threshold;
 if(!['baselineStates','clampedStates','clampEffect','pulseTargetEffect','pulseControlEffect','pulseContrast','targetReadoutChange'].includes(metric)||!['gte','lte'].includes(op)||typeof threshold!=='number'||!Number.isFinite(threshold)||threshold< -5||threshold>32)bad('experiment.spec.prediction_test');
 return {weights,bias,steps,clamp,protocol:v.protocol,controlNode,readout,test:{metric,op,threshold}};
}
function reachable(weights,start,end){const seen=new Set([start]),queue=[start];while(queue.length){const from=queue.shift();for(let to=0;to<weights.length;to++)if(to!==from&&weights[to][from]!==0&&!seen.has(to)){if(to===end)return true;seen.add(to);queue.push(to)}}return false}
export function runNetworkExperiment(input){
 const spec=validateNetworkSpec(input);if(spec.protocol==='paired-relay-v3')return pairedExperiment(spec,false);
 const {weights,bias,steps,clamp}=spec;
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

/** The paired protocol compares a causal relay with a rival lacking its remote paths.
 *  Baseline, target pulse, matched control pulse and per-lag signed readout change
 *  are measured on identical initial conditions; no semantic claims are inferred. */
function pairedExperiment(spec,vector){
 const {weights,rivalWeights,bias,steps,clamp,controlNode,readouts}=spec,n=weights.length,count=1<<n;
 const bit=(s,i)=>(s>>i)&1,force=(s,i)=>clamp.value?s|(1<<i):s&~(1<<i);
 const dist=(a,b)=>{let x=a^b,d=0;while(x){d+=x&1;x>>=1}return d};
 const advance=(w,s)=>{
  if(vector){const v=Array.from({length:n},(_,i)=>bit(s,i));return w.map((row,i)=>Number(row.reduce((a,x,j)=>a+x*v[j],bias[i])>=1)).reduce((a,x,i)=>a+x*2**i,0)}
  let out=0;for(let i=0;i<n;i++){let sum=bias[i];for(let j=0;j<n;j++)sum+=w[i][j]*bit(s,j);out|=Number(sum>=1)<<i}return out;
 };
 const times=[0,Math.floor(steps/2),steps-1],runArm=w=>{
  const trans=Array.from({length:count},(_,s)=>advance(w,s));
  const baseline=Array.from({length:count},(_,start)=>{let s=start;return Array.from({length:steps},()=>s=trans[s])});
  const final=baseline.map(x=>x.at(-1)),sustained=Array.from({length:count},(_,start)=>{let s=start;for(let t=0;t<steps;t++)s=force(trans[s],clamp.node);return s});
  const summary=(f,transition)=>{let changed=0;for(let s=0;s<count;s++)for(let i=0;i<n;i++)changed+=dist(f[s],f[s^(1<<i)]);return {distinctFinalStates:new Set(f).size,fixedPoints:Array.from({length:count},(_,s)=>s).filter(s=>transition(s)===s).length,meanSingleBitSensitivity:changed/(count*n)}};
  const pulse=node=>times.map(time=>{
   const lag=Array.from({length:steps-time},()=>readouts.map(()=>({changed:0,signed:0})));
   for(let start=0;start<count;start++){
    let s=baseline[start][time];s=force(s,node);
    for(let t=time;t<steps;t++){
     if(t>time)s=trans[s];
     for(let j=0;j<readouts.length;j++){const a=bit(s,readouts[j]),b=bit(baseline[start][t],readouts[j]);lag[t-time][j].changed+=Number(a!==b);lag[t-time][j].signed+=a-b}
    }
   }
   return {time,trials:count,lags:lag.map((values,lag)=>({lag,readouts:values.map((v,j)=>({node:readouts[j],changedFraction:v.changed/count,signedActivationDelta:v.signed/count}))}))};
  });
  const target=pulse(clamp.node),control=pulse(controlNode);
  const fraction=(records,all)=>{const v=records.flatMap(r=>all?r.lags:[r.lags.at(-1)]).flatMap(l=>l.readouts.map(x=>x.changedFraction));return all?Math.max(...v):v.reduce((a,b)=>a+b,0)/v.length};
  return {final,baseline:summary(final,s=>trans[s]),intervention:summary(sustained,s=>force(trans[s],clamp.node)),meanInterventionEffect:final.reduce((a,s,i)=>a+dist(s,sustained[i]),0)/count,target,control,remoteContrast:fraction(target,false)-fraction(control,false),maxRemoteContrast:fraction(target,true)-fraction(control,true)};
 };
 const a=runArm(weights),b=runArm(rivalWeights);
 const baselineReadoutMatch=a.final.filter((s,i)=>readouts.every(r=>bit(s,r)===bit(b.final[i],r))).length/count;
 const primary={...a},rival={...b};delete primary.final;delete rival.final;
 const metrics={pairedRemoteContrast:primary.remoteContrast-rival.remoteContrast,maxRemoteContrast:primary.maxRemoteContrast-rival.maxRemoteContrast,baselineReadoutMatch};
 const observed=metrics[spec.test.metric],testable=spec.test.metric==='baselineReadoutMatch'||baselineReadoutMatch===1;
 const met=testable?(spec.test.op==='gte'?observed>=spec.test.threshold:observed<=spec.test.threshold):null;
 return {engine:'binary-network-v3',nodes:n,initialStates:count,steps,baseline:primary.baseline,intervention:primary.intervention,meanInterventionEffect:primary.meanInterventionEffect,paired:{baselineReadoutMatch,readouts,primary,rival,remoteContrast:metrics.pairedRemoteContrast,maxRemoteContrast:metrics.maxRemoteContrast,trials:2*count*(2+2*times.length)},predictionTest:{...spec.test,observed,met,...(testable?{}:{reason:'unmatched_baseline'})}};
}
export function independentlyReplayNetwork(input){const spec=validateNetworkSpec(input);return spec.protocol==='paired-relay-v3'?pairedExperiment(spec,true):runNetworkExperiment(spec)}

