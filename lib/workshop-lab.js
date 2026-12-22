// Deterministic bounded sandbox. No code execution, networking, or inference inside.
const bad=()=>{throw Error('WORKSHOP_EXPERIMENT_CONTRACT')};
const exact=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!keys.includes(k)))bad();return x};
const int=(x,min,max)=>{if(!Number.isInteger(x)||x<min||x>max)bad();return x};
export function validateNetworkSpec(v){
 exact(v,['weights','bias','steps','clamp']);
 const n=v.weights?.length;
 if(!Array.isArray(v.weights)||!Number.isInteger(n)||n<2||n>5||!Array.isArray(v.bias)||v.bias.length!==n)bad();
 const weights=v.weights.map(row=>{if(!Array.isArray(row)||row.length!==n)bad();return row.map(x=>int(x,-2,2))});
 const bias=v.bias.map(x=>int(x,-2,2));const steps=int(v.steps,1,12);
 exact(v.clamp,['node','value']);const clamp={node:int(v.clamp.node,0,n-1),value:int(v.clamp.value,0,1)};
 return {weights,bias,steps,clamp};
}
export function runNetworkExperiment(input){
 const {weights,bias,steps,clamp}=validateNetworkSpec(input);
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
 return {engine:'binary-network-v1',nodes:n,initialStates:count,steps,baseline:summary(baseline),intervention:summary(intervened),meanInterventionEffect};
}
