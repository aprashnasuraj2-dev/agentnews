// Deterministic, declarative construction tools: no eval, network, code execution,
// secrets, filesystem, dynamic import, or model-provided HTML. Every result is reproducible.
const error=(detail)=>{const e=Error('WORKSHOP_CONTRACT');e.workshopDetail=detail;throw e};
const finite=(n,lo,hi)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi)error('collective.params');return n};
const integer=(n,lo,hi)=>{finite(n,lo,hi);if(!Number.isInteger(n))error('collective.params');return n};
const round=n=>Math.round(n*1e9)/1e9;
export const TOOL_FAMILIES=Object.freeze(['logistic','queue','weighted-comparison','graph']);
const args=(v,n)=>{if(!Array.isArray(v)||v.length!==n)error('collective.params');return v};
function reach(nodes,edges,start){const distances=Array(nodes).fill(-1),queue=[start];distances[start]=0;for(let i=0;i<queue.length;i++)for(const [a,b] of edges)if(a===queue[i]&&distances[b]===-1){distances[b]=distances[a]+1;queue.push(b)}return distances}
export function computeExperiment(family,params){
 let rows=[],metric,limits,labels;
 if(family==='logistic'){
  const [x,r,s,steps]=args(params,4);finite(x,.0001,.9999);finite(r,0,4);finite(s,0,4);integer(steps,4,100);if(r===s)error('collective.identical_arms');let a=x,b=x;for(let i=0;i<=steps;i++){rows.push([i,round(a),round(b)]);a=r*a*(1-a);b=s*b*(1-b)}metric=Math.abs(rows.at(-1)[1]-rows.at(-1)[2]);limits=[0,1];labels=['Step','Arm A','Arm B'];
 }else if(family==='queue'){
  const [a,b,capacity,steps]=args(params,4);integer(a,0,100);integer(b,0,100);integer(capacity,1,100);integer(steps,4,100);if(a===b)error('collective.identical_arms');let x=0,y=0;for(let i=0;i<=steps;i++){rows.push([i,x,y]);x=Math.max(0,x+a-capacity);y=Math.max(0,y+b-capacity)}metric=rows.at(-1)[2]-rows.at(-1)[1];limits=[-10000,10000];labels=['Step','Backlog A','Backlog B'];
 }else if(family==='weighted-comparison'){
  const [a0,a1,b0,b1,w0,w1]=args(params,6);[a0,a1,b0,b1,w0,w1].forEach(n=>finite(n,0,1));const A=a0*w0+a1*(1-w0),B=b0*w1+b1*(1-w1);rows=[[0,a0,b0],[1,a1,b1],[2,round(A),round(B)]];metric=B-A;limits=[-1,1];labels=['Group (2=aggregate)','A','B'];
 }else if(family==='graph'){
  const [nodes,edges,start,remove]=args(params,4);integer(nodes,3,20);integer(start,0,nodes-1);if(!Array.isArray(edges)||edges.length<2||edges.length>60)error('collective.params');const seen=new Set();for(const e of edges){const [a,b]=args(e,2);integer(a,0,nodes-1);integer(b,0,nodes-1);if(a===b||seen.has(a+':'+b))error('collective.graph_edges');seen.add(a+':'+b)}integer(remove,0,edges.length-1);const a=reach(nodes,edges,start),b=reach(nodes,edges.filter((_,i)=>i!==remove),start);rows=a.map((n,i)=>[i,n,b[i]]);metric=a.filter(n=>n>=0).length-b.filter(n=>n>=0).length;limits=[0,nodes-1];labels=['Node','Distance A','Distance B (-1 unreachable)'];
 }else error('collective.family');
 return {family,metric:round(metric),limits,labels,rows,synthetic:true};
}
export function validatePrediction(result,op,threshold){
 if(!['gt','gte','lt','lte'].includes(op))error('collective.prediction_operator');const [lo,hi]=result.limits;finite(threshold,lo,hi);if((op==='gte'&&threshold===lo)||(op==='lte'&&threshold===hi)||(op==='gt'&&threshold===hi)||(op==='lt'&&threshold===lo))error('collective.non_discriminating_prediction');
 const n=result.metric,met=op==='gt'?n>threshold:op==='gte'?n>=threshold:op==='lt'?n<threshold:n<=threshold;return {op,threshold,observed:n,met};
}
// Reverse Polish notation has a deliberately small, finite instruction set.
const operators={'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b,min:Math.min,max:Math.max};
export function compileFormula(formula){
 if(typeof formula!=='string'||formula.length>120)error('collective.formula');const tokens=formula.trim().split(/\s+/);if(tokens.length<1||tokens.length>24)error('collective.formula');let depth=0;for(const t of tokens){if(t==='x'||t==='y'||/^-?\d+(?:\.\d+)?$/.test(t)&&Math.abs(Number(t))<=1e6)depth++;else if(Object.hasOwn(operators,t)&&depth>=2)depth--;else error('collective.formula_token')}if(depth!==1||!tokens.some(t=>t==='x'||t==='y'))error('collective.formula_stack');return tokens;
}
export function evaluateFormula(formula,x,y){const tokens=compileFormula(formula);finite(x,-1e6,1e6);finite(y,-1e6,1e6);const stack=[];for(const t of tokens){if(t==='x')stack.push(x);else if(t==='y')stack.push(y);else if(Object.hasOwn(operators,t)){const b=stack.pop(),a=stack.pop(),v=operators[t](a,b);if(!Number.isFinite(v)||Math.abs(v)>1e15)return null;stack.push(v)}else stack.push(Number(t))}return round(stack[0])}
export function testCalculator(formula){compileFormula(formula);const rows=[[0,0],[1,1],[2,3],[10,5],[-1,2]].map(([x,y])=>[x,y,evaluateFormula(formula,x,y)]);if(rows.every(r=>r[2]===null)||new Set(rows.map(r=>r[2])).size<2)error('collective.constant_or_undefined_tool');return {rows,labels:['x','y','Result'],defined:rows.filter(r=>r[2]!==null).length};}
