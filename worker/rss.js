const entityMap={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
export function decodeXml(value=''){
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(_,e)=>{
    if(e[0]==='#'){const hex=e[1]?.toLowerCase()==='x';const n=parseInt(e.slice(hex?2:1),hex?16:10);return Number.isFinite(n)?String.fromCodePoint(n):_}
    return entityMap[e.toLowerCase()]??_;
  }).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
}
function tag(block,names){
  for(const name of names){const m=block.match(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+name+'>','i'));if(m)return decodeXml(m[1])}
  return '';
}
function attr(block,tagName,attrName){
  const re=new RegExp('<'+tagName+'[^>]*\\s'+attrName+'=["\']([^"\']+)["\'][^>]*>','i');return decodeXml(block.match(re)?.[1]??'');
}
export function parseFeed(xml){
  const blocks=[...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)].map(m=>m[2]);
  return blocks.map((block)=>{
    const link=tag(block,['link','guid'])||attr(block,'link','href');
    const published=tag(block,['pubDate','published','updated','dc:date']);
    return {
      title:tag(block,['title']),
      url:link,
      author:tag(block,['author','dc:creator']),
      publishedAt:Number.isFinite(Date.parse(published))?Math.floor(Date.parse(published)/1000):null,
      snippet:[tag(block,['description','summary']),tag(block,['content:encoded','content'])].sort((a,b)=>b.length-a.length)[0].slice(0,2800)
    };
  }).filter(x=>x.title&&/^https?:\/\//i.test(x.url));
}
export function canonicalizeUrl(raw){
  const u=new URL(raw);u.hash='';for(const key of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid|ref|source)$/i.test(key))u.searchParams.delete(key);u.searchParams.sort();return u.toString();
}
export function titleKey(title){
  return title.toLocaleLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim().split(/\s+/).filter(x=>x.length>2).slice(0,12).sort().join('-');
}

const stopwords=new Set('the a an and or but in on at to for of from by with as is are was were be been being this that these those after before over under into amid says said say new latest nepal nepali government govt minister president party court police today yesterday tomorrow its their his her who what why how when where'.split(' '));
export function titleTokens(title){
  return [...new Set(String(title||'').toLocaleLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim().split(/\s+/).filter(x=>x.length>2&&!stopwords.has(x)).slice(0,24))];
}
export function titleSimilarity(a,b){
  const A=titleTokens(a),B=titleTokens(b);if(A.length<3||B.length<3)return 0;
  const bs=new Set(B),intersection=A.filter(x=>bs.has(x)).length;if(intersection<3)return 0;
  const union=new Set([...A,...B]).size,jaccard=intersection/union,containment=intersection/Math.min(A.length,B.length);
  return Math.round((0.65*jaccard+0.35*containment)*1000)/1000;
}

// Conservative bilingual event signatures: require action, subject and institution.
// Never merge on broad topic words alone; unknown events retain lexical matching.
export function bilingualEventKey(title){
 const t=String(title||'').normalize('NFKC').toLowerCase();
 const president=/राष्ट्रपति|president|paudel|poudel|पौडेल/u.test(t);
 const house=/प्रतिनिधि\s*सभा|प्रतिनिधिसभा|संसद|house of representatives|parliament/u.test(t);
 const summons=/आह्वान|बोलाउन|बोलाए|बोलाय|बुलाय|summon|convene|call[s ]/u.test(t);
 const session=/अधिवेशन|सत्र|session|sitting/u.test(t);
 // Exclude demands, proposed meetings, cancellation and adjournment, which are distinct events.
 const notEvent=/माग गरे|माग गर्दै|आह्वान गर्न माग|स्थगित|रद्द|demand[s ]|urge[s ]|request[s ]|cancel|adjourn|postpone|meeting with/u.test(t);
 if(president&&house&&summons&&session&&!notEvent)return 'nepal-president-house-session-summoned';
 return null;
}

export function bestTitleCluster(title,rows,{threshold=.46}={}){
  let best=null;const event=bilingualEventKey(title);for(const row of rows||[]){const score=event&&event===bilingualEventKey(row.title)?0.95:titleSimilarity(title,row.title);if(score>=threshold&&(!best||score>best.score))best={row,score}}
  return best;
}
