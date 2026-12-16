import type {AgentEvent} from './types';
/** Infer a recorded desk transition only from a trace that contains a publish event. */
export function finalRecordedHandoff(events:readonly AgentEvent[]){
 const recorded=events.filter(e=>!e.demo).sort((a,b)=>a.id-b.id);
 const position=recorded.findLastIndex(e=>e.stage==='publish');
 if(position<1)return null;
 const to=recorded[position];
 for(let i=position-1;i>=0;i--){
  const from=recorded[i];
  if(from.agent!==to.agent)return {from,to};
 }
 return null;
}
