import {PUBLIC_ORIGIN,socialImagePath,normalizeStoryId} from '../lib/social-preview.js';
// Crawlable article-specific metadata for published news on the existing static reader.
export function escapeAttribute(v){return String(v||'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll("'",'&#39;')}
export function shareMetadata(story,canonical){const image=escapeAttribute(PUBLIC_ORIGIN+socialImagePath(story)),title=escapeAttribute(story.headline_ne),desc=escapeAttribute(String(story.summary_ne||'').slice(0,350)),url=escapeAttribute(canonical);return '<title>'+title+' | आलोचकBot</title><meta name="description" content="'+desc+'"><link rel="canonical" href="'+url+'"><meta property="og:type" content="article"><meta property="og:site_name" content="आलोचकBot"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+image+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Editorial illustration for '+title+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+image+'"><meta name="twitter:title" content="'+title+'"><meta name="twitter:description" content="'+desc+'">'}
export async function renderSharedStory(env,request,ctx){
 const url=new URL(request.url),id=normalizeStoryId(url.searchParams.get('id')||'');
 if(!(/^[\p{L}\p{M}\p{N}_-]{1,180}$/u.test(id))||!['GET','HEAD'].includes(request.method))return env.ASSETS.fetch(request);
 const canonical=url.origin+url.pathname+'?id='+encodeURIComponent(id),key=new Request(canonical);
 if(request.method==='GET'){const hit=await caches.default.match(key);if(hit)return hit}
 const asset=await env.ASSETS.fetch(request);if(!asset.ok||!asset.headers.get('content-type')?.includes('text/html'))return asset;
 const bundle=await env.PUBLIC_CACHE.get('story:'+id,'json');if(!bundle?.story?.headline_ne||(bundle.story.id!==id&&bundle.story.slug!==id))return asset;
 const publicCanonical=bundle.story.id?PUBLIC_ORIGIN+url.pathname+'?id='+encodeURIComponent(bundle.story.id):canonical;
 const response=new HTMLRewriter().on('title,meta[name="description"],link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"]',{element(e){e.remove()}}).on('head',{element(e){e.append(shareMetadata(bundle.story,publicCanonical),{html:true})}}).transform(asset);
 const headers=new Headers(response.headers);headers.set('cache-control','public,max-age=300,s-maxage=300');headers.delete('etag');headers.delete('content-length');const result=new Response(response.body,{status:response.status,headers});if(request.method==='GET')ctx.waitUntil(caches.default.put(key,result.clone()).catch(()=>{}));return result;
}
