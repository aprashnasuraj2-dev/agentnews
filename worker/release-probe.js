// Queue-only release qualification; no public endpoint, no publication, one fence per workload.
import launch from '../fixtures/launch-edition.json';
import {courtContext,advanceCourt} from './court.js';
import {analyzeArticle,createPoem,createSatire} from './editorial.js';
import {accountabilitySystem,validateAccountability,kathmanduDay,predictionContract} from './accountability.js';
import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';
export const RELEASE_PROBE_ID='launch-2026-12-15-v4';
export const RELEASE_PROBE_KINDS=['analysis','poem','satire','prediction','debate'];
export async function releaseProbe(env,kind){
 const scoped={...env,MAX_ROUTE_ATTEMPTS:'2',RESEARCH_ENRICHMENT_ENABLED:'false'},day=kathmanduDay(),story=launch.items.find(x=>x.category==='economy'),sources=story.sources;
 if(kind==='analysis'){
  const primary=sources[0],article={id:primary.article_id,title:primary.headline_ne,snippet:story.summary_ne,url:primary.url,category:story.category};
  return analyzeArticle(scoped,article,{name:primary.outlet_name,language:'ne'},{source_language:'ne',related_coverage:sources.map(v=>({id:v.article_id,outlet:v.outlet_name,title:v.headline_ne,url:v.url})),notice:'Release reference material, not live reporting'});
 }
 if(kind==='debate'){const caseId='probe:'+RELEASE_PROBE_ID,selected={story,sources:sources.map(v=>({...v,snippet:story.summary_ne}))};const c=await courtContext(scoped,day,selected,{caseId,reference:true});const result=await advanceCourt(scoped,day,c.ctx,c.progress);return {...result.data,_route:result.route,_receipt:result.receipt};}
 if(kind==='poem')return createPoem(scoped,[story],day);
 if(kind==='satire')return createSatire(scoped,launch.items[0]);
 if(kind!=='prediction'&&kind!=='debate')throw new Error('invalid release probe');
 const contract=kind==='prediction'?predictionContract(day,sources.map(v=>v.article_id)):null;
 const r=await runAgent(scoped,{messages:[{role:'system',content:accountabilitySystem(kind)+(contract?'\n'+contract.instruction:'')+' केवल JSON। परीक्षण सामग्री सार्वजनिक नगर्नुहोस्।'},{role:'user',content:JSON.stringify({day,allowed_deadlines:contract?.deadlines,allowed_evidence_ids:contract?.source_ids,story,sources,notice:'Public launch reference for format validation only; no publication'})}],temperature:.3,maxTokens:kind==='debate'?4200:2000,purpose:kind,jsonSchema:contract?.schema,validate:raw=>validateAccountability(kind,parseJsonObject(raw),day,sources.map(v=>v.article_id)),limits:{maxModelCalls:1,maxToolCalls:1,maxTotalCalls:1,maxSteps:1,maxContextBytes:24000,maxOutputChars:18000,timeoutMs:360000}});
 return {...validateAccountability(kind,parseJsonObject(r.text),day,sources.map(v=>v.article_id)),_route:r.route,_receipt:r.receipt};
}
