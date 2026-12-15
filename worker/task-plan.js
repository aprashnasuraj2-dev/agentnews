/* eslint-disable */
// Host-owned task-plan metadata. It grants no tool, network, provider or truth authority.
const ID=/^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
function fail(code){const e=new Error('task plan refused ('+code+')');e.code=code;throw e}
export function compileTaskPlan(tasks){
  if(!Array.isArray(tasks)||tasks.length<1||tasks.length>16)fail('CONFIG');
  const map=new Map();
  for(const raw of tasks){
    if(!raw||Object.getPrototypeOf(raw)!==Object.prototype||!ID.test(raw.id)||!ID.test(raw.agent)||!['deterministic','model'].includes(raw.execution)||!Array.isArray(raw.dependsOn)||raw.dependsOn.length>16||raw.dependsOn.some(x=>!ID.test(x))||new Set(raw.dependsOn).size!==raw.dependsOn.length||map.has(raw.id))fail('TASK');
    map.set(raw.id,Object.freeze({id:raw.id,agent:raw.agent,execution:raw.execution,dependsOn:Object.freeze([...raw.dependsOn])}));
  }
  const seen=new Set(),active=new Set(),order=[];
  const visit=id=>{if(active.has(id))fail('CYCLE');if(seen.has(id))return;const t=map.get(id);if(!t)fail('DEPENDENCY');active.add(id);for(const dep of t.dependsOn)visit(dep);active.delete(id);seen.add(id);order.push(t)};
  for(const id of map.keys())visit(id);
  return Object.freeze({schema:'aalochak-task-plan/v1',tasks:Object.freeze(order),modelTasks:order.filter(x=>x.execution==='model').length});
}
export const NEWS_PLAN=compileTaskPlan([
  {id:'source_context',agent:'sankalak',execution:'deterministic',dependsOn:[]},
  {id:'editorial_synthesis',agent:'lekhak',execution:'model',dependsOn:['source_context']},
  {id:'analysis_admission',agent:'vishleshak',execution:'deterministic',dependsOn:['editorial_synthesis']},
  {id:'evidence_admission',agent:'tathya',execution:'deterministic',dependsOn:['analysis_admission']},
  {id:'critical_review',agent:'aalochak',execution:'deterministic',dependsOn:['evidence_admission']},
  {id:'publication_gate',agent:'sampadak',execution:'deterministic',dependsOn:['critical_review']}
]);
export const POEM_PLAN=compileTaskPlan([
  {id:'theme_context',agent:'collector',execution:'deterministic',dependsOn:[]},
  {id:'poem_generation',agent:'kavi',execution:'model',dependsOn:['theme_context']},
  {id:'poem_validation',agent:'editor',execution:'deterministic',dependsOn:['poem_generation']}
]);
export const SATIRE_PLAN=compileTaskPlan([
  {id:'story_context',agent:'collector',execution:'deterministic',dependsOn:[]},
  {id:'satire_generation',agent:'byangyakar',execution:'model',dependsOn:['story_context']},
  {id:'dignity_gate',agent:'editor',execution:'deterministic',dependsOn:['satire_generation']}
]);
