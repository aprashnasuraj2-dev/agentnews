import {runAgent} from './tool-runtime.js';
import {parseJsonObject} from './providers.js';
import {BASE_DESIGN,DESIGN_BLOCKS,SITE_DESIGN_KEY,validateSiteDesign,publicSiteDesign} from '../lib/site-design.js';

// This agent has neither tools nor access to Git, deploys, network fetches, or editorial archives.
export async function evolveSiteDesign(env,at,{lock,startRun,finishRun},draft=runAgent){
 if(env.SITE_FREE_MODE!=='true'||!env.PUBLIC_CACHE)return;
 const slot=new Date(at).toISOString().slice(0,10);
 if(!await lock(env,'site-design:'+slot,172800))return;
 const id=await startRun(env,'site_design','scheduled',{slot});
 try{
  const previous=await env.PUBLIC_CACHE.get(SITE_DESIGN_KEY,'json');
  const current=publicSiteDesign(previous,at)||BASE_DESIGN;
  const result=await draft({...env,MAX_ROUTE_ATTEMPTS:'1'},{
   purpose:'site_design',tools:[],maxTokens:450,
   limits:{maxModelCalls:1,maxTotalCalls:1,maxSteps:1,timeoutMs:30000},
   messages:[
    {role:'system',content:'You direct a reversible homepage edition. Propose one editorially useful aesthetic change, not a random shuffle. You can reorder the four shelves, hide one shelf temporarily, and choose Nepali, English or visitor edition for the headline. Core reporting, archive and language routes stay unchanged. Only output a JSON object with order (all four unique IDs), hidden (one ID or null), language (ne, en or edition), headline (null or two short honest plain-text strings ne and en). No URLs, outside factual claims, markup or code. Returning the same plan is valid.'},
    {role:'user',content:JSON.stringify({allowed:DESIGN_BLOCKS,current})}
   ],
   validate:raw=>validateSiteDesign(parseJsonObject(raw))
  });
  const design=validateSiteDesign(parseJsonObject(result.text));
  if(JSON.stringify(design)!==JSON.stringify(current)){
   await env.PUBLIC_CACHE.put(SITE_DESIGN_KEY,JSON.stringify({design,expires:at+129600000,previous:current}),{expirationTtl:172800});
  }
  await finishRun(env,id,'succeeded',{provider:result.route?.provider,model:result.route?.model,requests:1});
 }catch(e){await finishRun(env,id,'failed',{error:'SITE_DESIGN_REJECTED',requests:1});}
}
