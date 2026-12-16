export type AbstractTeaser={
  id:string;published_date:string;slot:1|2;title_ne:string;dek_ne:string;theme_ne:string;published_at:number;
  editorial_credit?:string|null;byline_ne?:string;provenance:'editorial'|'agent';
};
export type AbstractArticle=AbstractTeaser&{paragraphs_ne:string[];question_ne:string};
export const isAbstractId=(id:string)=>/^abstract_\d{8}_[12]$/.test(id);
export const abstractPath=(lang:'ne'|'en',id?:string)=>'/'+lang+'/abstract'+(id&&isAbstractId(id)?'/read/?id='+encodeURIComponent(id):'/');
export const emptyAbstractList=(rows:AbstractTeaser[])=>rows.length===0;
export const emptyAbstract=(item:AbstractArticle|null)=>item===null;
export const isAbstractTeaser=(x:unknown):x is AbstractTeaser=>{
  if(!x||typeof x!=='object')return false;
  const a=x as Partial<AbstractTeaser>;
  return typeof a.id==='string'&&isAbstractId(a.id)&&typeof a.published_date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(a.published_date)&&
    (a.slot===1||a.slot===2)&&typeof a.title_ne==='string'&&typeof a.dek_ne==='string'&&typeof a.theme_ne==='string'&&
    typeof a.published_at==='number'&&Number.isFinite(a.published_at)&&a.published_at>0&&a.published_at<253402300799;
};
async function payload(path:string,signal:AbortSignal):Promise<unknown>{
  const res=await fetch('/api/public/'+path,{signal,headers:{accept:'application/json'}});
  if(res.status===404)return null;
  if(!res.ok)throw new Error('Could not load Abstract Articles');
  return res.json();
}
export async function loadAbstractList(signal:AbortSignal):Promise<AbstractTeaser[]>{
  const data=await payload('abstract-articles',signal) as {items?:unknown[]}|null;
  return Array.isArray(data?.items)?data.items.filter(isAbstractTeaser).sort((a,b)=>b.published_at-a.published_at||a.slot-b.slot):[];
}
export async function loadAbstract(id:string,signal:AbortSignal):Promise<AbstractArticle|null>{
  if(!isAbstractId(id))return null;
  const data=await payload('abstract-article/'+encodeURIComponent(id),signal) as {article?:unknown}|null;
  const a=data?.article;
  if(!isAbstractTeaser(a)||a.id!==id||!('paragraphs_ne' in a)||!('question_ne' in a))return null;
  const {paragraphs_ne,question_ne}=a;
  return Array.isArray(paragraphs_ne)&&paragraphs_ne.length>0&&paragraphs_ne.every(p=>typeof p==='string')&&typeof question_ne==='string'?{...a,paragraphs_ne,question_ne}:null;
}
