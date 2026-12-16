import {BRAND_NAME} from '../lib/brand.js';
import {PUBLIC_ORIGIN} from '../lib/social-preview.js';
import {escapeAttribute} from './story-share.js';

export function abstractMetadata(item,locale){
 const lang=locale==='en'?'en':'ne';
 const title=escapeAttribute(item.title_ne),desc=escapeAttribute(item.dek_ne);
 const canonical=PUBLIC_ORIGIN+'/' + lang +'/abstract/read/?id='+encodeURIComponent(item.id);
 const image=PUBLIC_ORIGIN+'/og/opinion.png';
 return '<title>'+title+' | '+BRAND_NAME+'</title><meta name="description" content="'+desc+'"><link rel="canonical" href="'+canonical+'"><meta property="og:type" content="article"><meta property="og:site_name" content="'+BRAND_NAME+'"><meta property="og:locale" content="ne_NP"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+canonical+'"><meta property="og:image" content="'+image+'"><meta name="twitter:card" content="summary_large_image">';
}
export async function renderSharedAbstract(context,locale){
 const {env,request,next,waitUntil}=context;
 if(!['GET','HEAD'].includes(request.method))return next();
 const url=new URL(request.url),id=url.searchParams.get('id');
 if(!id||!/^abstract_\d{8}_[12]$/.test(id)||!env.PUBLIC_CACHE)return next();
 const key=new Request(url.origin+url.pathname+'?id='+id+'&appearance=abstract-v1');
 if(request.method==='GET'){const hit=await caches.default.match(key);if(hit)return hit;}
 const asset=await next();
 if(!asset.ok||!asset.headers.get('content-type')?.includes('text/html'))return asset;
 let bundle;try{bundle=await env.PUBLIC_CACHE.get('abstract-article:'+id,'json')}catch{return asset;}
 if(bundle?.article?.id!==id||typeof bundle.article.title_ne!=='string'||typeof bundle.article.dek_ne!=='string')return asset;
 const rewritten=new HTMLRewriter().on('title,meta[name="robots"],meta[name="description"],link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"]',{element(e){e.remove()}}).on('head',{element(e){e.append(abstractMetadata(bundle.article,locale),{html:true})}}).transform(asset);
 const headers=new Headers(rewritten.headers);headers.set('cache-control','public,max-age=300,s-maxage=300');headers.delete('etag');headers.delete('content-length');
 const result=new Response(request.method==='HEAD'?null:rewritten.body,{status:rewritten.status,headers});
 if(request.method==='GET')waitUntil(caches.default.put(key,result.clone()).catch(()=>{}));
 return result;
}
