import {readEditorialHandoff} from './editorial-handoff';
import type {AgentEvent,EditorialHandoff} from './types';
// Browser-only replay store: it never fetches, polls, or asks the backend for more work.
export type ArenaTrace={storyId:string;headline?:string;recordedAt?:number;events:AgentEvent[];handoff?:EditorialHandoff;reviewKnown?:boolean};
const key='aalochak:recorded-newsroom:v1';
const traces=new Map<string,ArenaTrace>();const listeners=new Set<()=>void>();let latest:ArenaTrace|null=null,restored=false;
export function subscribeArenaTrace(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn)}}
export function getArenaTrace(storyId?:string){return storyId?traces.get(storyId)||null:latest}
function install(trace:ArenaTrace){
 if(typeof trace.storyId!=='string'||!trace.storyId||!Array.isArray(trace.events))return;
 const events=trace.events.filter(e=>e&&!e.demo&&typeof e.message?.ne==='string'&&typeof e.agent==='string'&&Number.isFinite(e.at)).slice(0,40);
 const raw=trace.handoff, handoff=raw?readEditorialHandoff({decision:raw.decision,change_ne:raw.change,reason_ne:raw.reason,uncertainty_ne:raw.uncertainty,evidence:raw.evidence}):undefined;
 const previous=traces.get(trace.storyId);
 if(!events.length&&!handoff&&!previous)return;
 const bounded={storyId:trace.storyId.slice(0,128),headline:typeof trace.headline==='string'?trace.headline.slice(0,500):previous?.headline,recordedAt:Number.isFinite(trace.recordedAt)&&Math.abs(trace.recordedAt||0)<8.64e15?trace.recordedAt:previous?.recordedAt,handoff:trace.reviewKnown===true?handoff:handoff||previous?.handoff,events:(events.length?events:previous?.events||[]).map(e=>({...e,message:{ne:e.message.ne.slice(0,1500),en:(typeof e.message.en==='string'?e.message.en:e.message.ne).slice(0,1500)}}))};
 traces.delete(bounded.storyId);traces.set(bounded.storyId,bounded);
 if(!latest||latest.storyId===bounded.storyId||(bounded.recordedAt||0)>=(latest.recordedAt||0))latest=bounded;
 if(traces.size>5){const first=[...traces.keys()].find(id=>id!==latest?.storyId);if(first)traces.delete(first)}
}
export function restoreArenaTraces(){
 if(typeof window==='undefined'||restored)return;restored=true;
 try{const raw=sessionStorage.getItem(key);if(raw){const rows=JSON.parse(raw);if(Array.isArray(rows))for(const row of rows.slice(-5))if(row&&typeof row.storyId==='string')install(row)}}catch{}
 listeners.forEach(fn=>fn());
}
export function rememberArenaTrace(trace:ArenaTrace){
 if(typeof window==='undefined')return;restoreArenaTraces();install(trace);
 try{sessionStorage.setItem(key,JSON.stringify([...traces.values()]))}catch{}
 listeners.forEach(fn=>fn());
}
