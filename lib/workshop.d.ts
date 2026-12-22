export type WorkshopBlock =
 | {kind:'paragraph'|'heading'|'quote';text:string}
 | {kind:'list'|'checklist';title:string;items:string[]}
 | {kind:'quiz';title:string;items:string[];answer:number;text:string}
 | {kind:'converter';title:string;factor:number;from:string;to:string};
export type WorkshopDraft={title:string;summary:string;language:string;blocks:WorkshopBlock[]};
export type WorkshopPage=WorkshopDraft&{id:string;created_at:number;updated_at:number;creator:string;reviewer:string;credit:string|null};
export type WorkshopHome={title:string;intro:string;language:string;layout:'grid'|'list';featured:string[];archive:'compact'|'open'};
export type PublicWorkshop={mission?:string;enabled:boolean;version:number;home:WorkshopHome;phase:string;pages:WorkshopPage[];last_actor:string|null;last_at:number|null};
export type ProjectKind='create'|'revise'|'retire'|'restore'|'site';
export type WorkshopActive={action:ProjectKind;target:string|null;goal:string;phase:'draft'|'review';planner:string;writer:string|null;candidate:WorkshopDraft|WorkshopHome|null;feedback:string|null;credit?:string|null};
export type WorkshopState={mission?:string;version:number;active:WorkshopActive|null;pages:(WorkshopPage&{retired:boolean})[];home:WorkshopHome;memory:{actor:string;note:string;at:number}[]};
export type WorkshopDecision={action:'reflect';memory:string}|{action:ProjectKind;goal:string;target:string|null;memory:string}|{action:'draft';candidate:WorkshopDraft|WorkshopHome|null;memory:string;complete:boolean}|{action:'review';verdict:'approve'|'revise'|'abandon';memory:string};
export const CREW:readonly string[];
export const WORKSHOP_KEY:string;
export const CONSCIOUSNESS_MISSION:string;
export function enterConsciousnessMission(state:WorkshopState):WorkshopState;
export function defaultHome():WorkshopHome;
export function initialState():WorkshopState;
export function validateBlock(value:unknown):WorkshopBlock;
export function validatePage(value:unknown,partial?:boolean):WorkshopDraft;
export function validateHome(value:unknown,pages:WorkshopState['pages']):WorkshopHome;
export function validateDecision(value:unknown,state:WorkshopState,actor?:string):WorkshopDecision;
export function applyDecision(state:WorkshopState,decision:WorkshopDecision,options:{actor:string;at:number;credit:string|null}):WorkshopState;
export function publicWorkshop(state:WorkshopState,enabled?:boolean):PublicWorkshop;
export const WORKSHOP_MINUTES:readonly number[];
export function actorFor(at:number):string;
export function isWorkshopTick(at:number):boolean;
