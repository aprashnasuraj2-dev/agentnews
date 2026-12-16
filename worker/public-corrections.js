// This is a publication-time projection, never a public read of the correction log.
// Only previously public article fields may leave the newsroom. Never include raw
// version payloads, operator reasons, tokens, model traces or contact information.
const fields={'headline_ne':'headline','summary_ne':'report','analysis_ne':'analysis','missing_ne':'missing','simple_ne':'simple'};
const privateContent=/(?:\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|-----BEGIN [A-Z ]+PRIVATE KEY-----|\b(?:api[_ -]?key|secret token|authorization|bearer|password)\s*[:=]\s*\S+)/i;
function parse(text){try{const o=JSON.parse(text);return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch{return {}}}
function pair(field,before,after){
  if(typeof before!=='string'||typeof after!=='string'||before===after||privateContent.test(before)||privateContent.test(after))return null;
  const old=[...before],next=[...after];
  if(old.length<=1000&&next.length<=1000)return {field,before,after,excerpt:false};
  let start=0;while(start<Math.min(old.length,next.length)&&old[start]===next[start])start++;
  let suffix=0;while(suffix<Math.min(old.length,next.length)-start&&old[old.length-1-suffix]===next[next.length-1-suffix])suffix++;
  const begin=Math.max(0,start-100);
  const excerpt=a=>{const end=Math.min(a.length,Math.min(begin+1000,Math.max(start+46,a.length-suffix+100)));return (begin?'…':'')+a.slice(begin,end).join('')+(end<a.length?'…':'')};
  return {field,before:excerpt(old),after:excerpt(next),excerpt:true};
}
export function projectCorrections(rows){
  if(!Array.isArray(rows))return [];
  return rows.slice(0,5).flatMap(row=>{
    const id=Number(row.id),created=Number(row.created_at);
    if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(created)||created<1)return [];
    const before=parse(row.before_json),after=parse(row.after_json);
    const changes=Object.entries(fields).flatMap(([key,field])=>{const c=pair(field,before[key],after[key]);return c?[c]:[]});
    if(Array.isArray(before.claims)&&before.claims.length===after.claims?.length&&Array.isArray(after.claims)){
      for(let i=0;i<Math.min(8,before.claims.length);i++){
        const c=pair('claim',before.claims[i]?.text_ne,after.claims[i]?.text_ne);
        if(c)changes.push(c);
      }
    }
    return [{id,created_at:created,changes:changes.slice(0,8)}];
  });
}
