/* eslint-disable */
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
      snippet:tag(block,['description','summary','content:encoded','content']).slice(0,1200)
    };
  }).filter(x=>x.title&&/^https?:\/\//i.test(x.url));
}
export function canonicalizeUrl(raw){
  const u=new URL(raw);u.hash='';for(const key of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid|ref|source)$/i.test(key))u.searchParams.delete(key);u.searchParams.sort();return u.toString();
}
export function titleKey(title){
  return title.toLocaleLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(/\s+/).filter(x=>x.length>2).slice(0,12).sort().join('-');
}
