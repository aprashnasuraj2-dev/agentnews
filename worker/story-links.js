import {normalizeStoryId} from '../lib/social-preview.js';

const shortPrefixes={n:'ne',e:'en',l:'ne',f:'en'};
export function articleRedirect(pathname){
 const short=/^\/(n|e|l|f)\/([a-z0-9]+)\/?$/.exec(pathname);
 if(short){
  const [,prefix,value]=short, lang=shortPrefixes[prefix];
  if(prefix==='l'||prefix==='f')return /^[a-z]+$/.test(value)?'/'+lang+'/story/launch-'+value+'/':null;
  return /^[0-9a-f]{20}$/.test(value)?'/'+lang+'/story/read/?id='+normalizeStoryId(value):null;
 }
 const old=/^\/(ne|en)\/story\/(story_[a-z0-9_-]{1,150})\/?$/.exec(pathname);
 return old?'/'+old[1]+'/story/read/?id='+encodeURIComponent(old[2]):null;
}

export function redirectArticleRequest(request){
 if(!['GET','HEAD'].includes(request.method))return null;
 const path=articleRedirect(new URL(request.url).pathname);
 return path?new Response(null,{status:302,headers:{location:path,'cache-control':'public,max-age=300'}}):null;
}

export const onArticleAlias=({request,next})=>redirectArticleRequest(request)||next();
