export type CollectiveArtifact =
 | {kind:'calculator';formula:string;xLabel:string;yLabel:string;instructions:string;result:{rows:(number|null)[][];labels:string[];defined:number}}
 | {kind:'experiment';family:string;params:unknown[];hypothesis:string;prediction:{op:string;threshold:number;observed:number;met:boolean};result:{family:string;metric:number;labels:string[];rows:number[][];synthetic:boolean}}
 | {kind:'data';indicator:string;countries:string[];url:string;title:string;labels:string[];rows:number[][];firstYear:number;lastYear:number;note:string}
 | {kind:'site';home:{title:string;intro:string;layout:string;archive:string}}
 | {kind:'retire'|'restore';target:string;text:string};
export type CollectiveProject={id:string;target?:string;title:string;question:string;deliverable:string;kind:string;language:string;phase:string;createdAt:number;updatedAt:number;creator:string;contributors:string[];credit:string|null;checkpoint:number;feedback:string|null;sections?:{label:string;text:string;actor:string;credit:string|null}[];artifact?:CollectiveArtifact;review?:{actor:string;credit:string|null;finding:string;verdict:string;at:number}};
export type CollectivePublic={schema:string;identities:Record<string,{name:string;ne:string;lens:string}>;stats:{published:number;held:number;measurements:number;tools:number;data?:number;reviewed:number;failures:number};projects:CollectiveProject[];archive?:{id:string;title:string;kind:string;updatedAt:number}[];journal:{id:string;projectId:string|null;kind:string;actor:string;role:string;at:number;credit?:string|null;status:string}[];legacyDrafts:{goal:string;checkpoint:number}[]};
export const COLLECTIVE_MISSION:string;
export const COLLECTIVE_POLICY:string;
export const IDENTITIES:CollectivePublic['identities'];
