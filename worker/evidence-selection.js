// Coverage from genuinely different publishing origins; a feed entry is not a verdict.
const wirePatterns=[
 ['rss-nepal',/rastriya samachar|रासस|राष्ट्रिय समाचार समिति|^rss$/iu],
 ['reuters',/reuters|रोयटर्स/iu],['ap',/associated press|^ap$/iu],['afp',/agence france|^afp$/iu]
];
function origin(row){
 const byline=String(row.author||'').trim();
 const lead=String(row.snippet||'').trim().slice(0,120);
 for(const [id,pattern] of wirePatterns)if(pattern.test(byline))return 'wire:'+id;
 if(/^(?:[^\s]{1,24}[,।]\s*)?(?:रासस|राष्ट्रिय समाचार समिति|Reuters|Associated Press|Agence France-Presse)\s*[।,:/–—|-]/iu.test(lead)){
  for(const [id,pattern] of wirePatterns)if(pattern.test(lead.split(/[।,:/–—|]+/u).slice(0,2).join(' ')))return 'wire:'+id;
 }
 try{return 'host:'+new URL(row.url).hostname.replace(/^www\./u,'').toLowerCase()}catch{return 'outlet:'+String(row.source_id||'').replace(/-(?:ne|en)$/u,'')}
}
function tokens(value){return String(value||'').normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]}
function likelySyndication(a,b){
 const x=tokens(a.snippet).slice(0,210),y=tokens(b.snippet).slice(0,210);
 if(x.length>=5&&x.join(' ')===y.join(' '))return true;
 if(x.length<12||y.length<12)return false;
 const grams=t=>new Set(t.slice(0,-4).map((_,i)=>t.slice(i,i+5).join(' ')));
 const p=grams(x),q=grams(y);
 return [...p].filter(k=>q.has(k)).length/Math.min(p.size,q.size)>=0.72;
}
export function selectIndependentCoverage(primary,candidates,limit=4){
 const options=[...candidates].sort((a,b)=>String(b.snippet||'').length-String(a.snippet||'').length);
 const knownOutlet=(a,b)=>a.source_id&&b.source_id&&String(a.source_id).replace(/-(?:ne|en)$/u,'')===String(b.source_id).replace(/-(?:ne|en)$/u,'');
 const kept=[primary];
 for(const row of options){
  if(kept.length>=limit)break;
  if(!row?.id||!String(row.snippet||'').trim()||kept.some(x=>x.id===row.id||knownOutlet(x,row)||origin(x)===origin(row)||likelySyndication(x,row)))continue;
  kept.push(row);
 }
 return kept;
}
export function corroboratedClaimCount(claims,screenedSources){
 const eligible=new Set(screenedSources.map(x=>x.id));
 return claims.filter(c=>c.status==='supported'&&new Set((c.evidence_ids||[]).filter(id=>eligible.has(id))).size>=2).length;
}
