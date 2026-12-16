#!/usr/bin/env node
// Explicit release task. 1 index GET, at most 20 detail GETs, concurrency 3, no retries/writes.
const args=process.argv.slice(2);
const target=new URL(args.find(arg=>!arg.startsWith('--'))||'https://nepaliaiagent.pages.dev');
if(target.protocol!=='https:'&&!(target.protocol==='http:'&&['localhost','127.0.0.1'].includes(target.hostname)))throw new Error('Pass a public HTTPS origin or local HTTP preview.');
const origin=target.origin, outputJson=args.includes('--json');
let reads=0;
async function read(path){
 reads++;
 const r=await fetch(origin+path,{headers:{accept:'application/json'},signal:AbortSignal.timeout(8000),redirect:'error'});
 if(!r.ok)throw new Error('HTTP '+r.status);
 return r.json();
}
const u=v=>{try{const url=new URL(v);return url.protocol==='https:'?url.href:null}catch{return null}};
const utc=v=>Number.isSafeInteger(v)&&v>0?v:0;
const nepal=v=>utc(v)?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kathmandu'}).format(v*1000)+' NPT':null;
const countWords=v=>String(v||'').trim().split(/\s+/u).filter(Boolean).length;
const index=await read('/api/public/index');
if(!Array.isArray(index.items))throw new Error('Public index did not include any items array.');
const unique=new Map();
let duplicates=0;
for(const s of index.items){
 if(!/^story_[a-f0-9]{20}$/i.test(s?.id??'')||s.is_demo||s.agent_version?.startsWith('launch-editorial'))continue;
 if(unique.has(s.id)){duplicates++;continue}
 unique.set(s.id,s);
}
const now=Math.floor(Date.now()/1000);
const sorted=[...unique.values()].sort((a,b)=>utc(b.published_at)-utc(a.published_at));
const sample=sorted.slice(0,20), rows=new Array(sample.length);
let cursor=0;
await Promise.all(Array.from({length:Math.min(3,sample.length)},async()=>{
 while(cursor<sample.length){
  const i=cursor++, entry=sample[i], link=origin+'/n/'+entry.id.slice(6);
  try{
   const {story}=await read('/api/public/story/'+encodeURIComponent(entry.id));
   if(!story||typeof story!=='object')throw new Error('Missing story');
   const issues=[], reminders=[];
   if(story.id!==entry.id)issues.push('detail_identity');
   if(story.headline_ne?.normalize('NFC').trim()!==entry.headline_ne?.normalize('NFC').trim())issues.push('headline_changed_between_snapshots');
   if(!utc(story.published_at)||story.published_at!==entry.published_at||story.published_at>now+300)issues.push('publication_timestamp');
   const indexModel=entry.model&&entry.provider?String(entry.provider)+' / '+String(entry.model):entry.editorial_credit;
   const detailModel=story.model&&story.provider?String(story.provider)+' / '+String(story.model):story.editorial_credit;
   if(!detailModel)reminders.push('model_not_recorded');
   else if(indexModel&&String(indexModel).toLowerCase()!==String(detailModel).toLowerCase())issues.push('recorded_model_mismatch');
   const sources=Array.isArray(story.sources)?story.sources:[];
   const byId=new Map(sources.map(s=>[s.article_id,u(s.url)]));
   if(!sources.length||sources.some(s=>!s.article_id||!u(s.url)))issues.push('missing_or_invalid_source');
   const supported=(Array.isArray(story.claims)?story.claims:[]).filter(c=>c.status==='supported');
   if(!supported.length)reminders.push('no_supported_claims_recorded');
   for(const claim of supported){
    const evidence=Array.isArray(claim.evidence)?claim.evidence:[];
    if(!evidence.length||evidence.some(e=>!byId.get(e.article_id)||((e.url??'')!==''&&u(e.url)!==byId.get(e.article_id))))issues.push('supported_claim_without_matching_source:'+String(claim.id||'unknown'));
   }
   rows[i]={id:entry.id,link,headline:story.headline_ne,nepalTime:nepal(story.published_at),recordedModel:detailModel??null,
     sources:sources.map(s=>({headline:s.headline_ne,url:u(s.url)})),recordedIndependentSourceCount:Number(story.source_count)||null,
     reportWords:countWords(story.summary_ne),analysisWords:countWords(story.analysis_ne),analysisParagraphs:String(story.analysis_ne||'').split(/\n\s*\n/u).filter(x=>x.trim()).length,
     issues,reminders,manualReview:'Compare headline, claims, and interpretation against the linked original sources.'};
  }catch(err){rows[i]={id:entry.id,link,issues:['detail_unavailable:'+err.message],reminders:[]}}
 }
}));
const structuralErrors=duplicates+rows.reduce((n,r)=>n+r.issues.length,0);
const report={origin,reads,sampled:sample.length,publishedInLastHour:sorted.filter(s=>utc(s.published_at)>now-3600&&utc(s.published_at)<=now).length,rowsWithRecordedCorroboration:rows.filter(r=>r.recordedIndependentSourceCount>=2).length,duplicates,structuralErrors,rows,limits:'Read-only snapshot check. Link consistency is not truth verification. URLs are not opened; visual timestamp/model and idle request assertions are separate browser tests.'};
if(outputJson)console.log(JSON.stringify(report,null,2));
else{
 console.log(`AgentNews: ${report.sampled}/20 reviewed structurally, ${report.publishedInLastHour} published in the last rolling hour, ${report.rowsWithRecordedCorroboration} sampled with multiple independent sources recorded, ${report.structuralErrors} structural findings, ${reads} GETs.`);
 for(const r of rows)console.log([r.link,r.nepalTime||'time unavailable',r.recordedModel||'model unavailable',r.analysisWords!==undefined?`${r.analysisWords} analysis words / ${r.analysisParagraphs} paragraphs`:'',...r.issues,...r.reminders].filter(Boolean).join(' | '));
 console.log(report.limits);
}
if(structuralErrors||sample.length===0)process.exitCode=1;
