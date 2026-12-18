import {text,type EditorialFormat,type EditorialHandoff,type Story} from './types';

/** A missing or malformed handoff is not evidence that a critic approved a story. */
export function readEditorialHandoff(input:unknown):EditorialHandoff|undefined {
 if(!input||typeof input!=='object')return undefined;
 const v=input as Record<string,unknown>,decision=v.decision;
 if(decision!=='approve'&&decision!=='rewrite'&&decision!=='brief'&&decision!=='hold')return undefined;
 const clean=(x:unknown,max=600)=>typeof x==='string'?x.trim().slice(0,max):'';
 const change=clean(v.change_ne),reason=clean(v.reason_ne),uncertainty=clean(v.uncertainty_ne);
 if(!reason||(decision==='rewrite'&&!change))return undefined;
 const evidence:EditorialHandoff['evidence']=[];const seen=new Set<string>();
 if(Array.isArray(v.evidence))for(const row of v.evidence.slice(0,8)){
  if(!row||typeof row!=='object')continue;
  const label=clean(row.label,160),raw=clean(row.url,2048);
  if(!label||!raw)continue;
  try{
   const url=new URL(raw);
   if(!/^https?:$/.test(url.protocol)||url.username||url.password||seen.has(url.href))continue;
   seen.add(url.href);evidence.push({label,url:url.href});
  }catch{}
 }
 if(!evidence.length&&(decision==='approve'||decision==='rewrite'))return undefined;
 return {decision,change,reason,uncertainty,evidence};
}
/** Older snapshots use article rather than analysis. */
export function editorialFormat(input:unknown):EditorialFormat|undefined {
 return input==='brief'?'brief':input==='article'||input==='analysis'?'analysis':undefined;
}
export function editorialFormatLabel(format:EditorialFormat|undefined) {
 return format==='brief'?text('संक्षिप्त खबर','Brief'):format==='analysis'?text('समाचार र विश्लेषण','Report and analysis'):undefined;
}
export function hasReaderAnalysis(story:Pick<Story,'editorialFormat'|'analysis'|'sections'>){
 return story.editorialFormat!=='brief'&&Boolean(story.analysis.ne.trim()||story.sections?.some(section=>section.body.trim()));
}
