import {BRAND_NAME} from '../lib/brand.js';
import {PUBLIC_ORIGIN,socialImagePath,normalizeStoryId,shortStoryPath} from '../lib/social-preview.js';
// Crawlable article-specific metadata for published news on the existing static reader.
export function escapeAttribute(v){return String(v||'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll("'",'&#39;')}
export function shareMetadata(story,canonical){
 const lang=new URL(canonical).pathname.startsWith('/en/')?'en':'ne';
 const image=escapeAttribute(PUBLIC_ORIGIN+socialImagePath(story)),title=escapeAttribute(story.headline_ne);
 const flat=String(story.summary_ne||'').replace(/\s+/gu,' ').trim();
 const desc=escapeAttribute(flat.length<=300?flat:flat.slice(0,300).replace(/\s+\S*$/u,'')+'…');
 const url=escapeAttribute(canonical),alias=story.id?escapeAttribute(PUBLIC_ORIGIN+shortStoryPath(story,lang)):url;
 const alt=escapeAttribute('सांकेतिक सम्पादकीय चित्र: '+story.headline_ne);
 const published=Number(story.published_at),modified=Number(story.updated_at);
 const iso=n=>Number.isFinite(n)&&n>0&&n<253402300799?new Date(n*1000).toISOString():null;
 const dateTag=(prop,value)=>value?'<meta property="article:'+prop+'_time" content="'+value+'">':'';
 return '<title>'+title+' | '+BRAND_NAME+'</title><meta name="description" content="'+desc+'"><link rel="canonical" href="'+url+'"><meta property="og:type" content="article"><meta property="og:locale" content="ne_NP"><meta property="og:site_name" content="'+BRAND_NAME+'"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+alias+'"><meta property="og:image" content="'+image+'"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="'+alt+'">'+dateTag('published',iso(published))+dateTag('modified',iso(modified))+'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+image+'"><meta name="twitter:image:alt" content="'+alt+'"><meta name="twitter:title" content="'+title+'"><meta name="twitter:description" content="'+desc+'">';
}
export async function renderSharedStory(env,request,ctx){
 const url=new URL(request.url),id=normalizeStoryId(url.searchParams.get('id')||'');
 if(!(/^[\p{L}\p{M}\p{N}_-]{1,180}$/u.test(id))||!['GET','HEAD'].includes(request.method))return env.ASSETS.fetch(request);
 const canonical=url.origin+url.pathname+'?id='+encodeURIComponent(id),key=new Request(canonical+'&appearance=share-v3');
 if(request.method==='GET'){const hit=await caches.default.match(key);if(hit)return hit}
 const asset=await env.ASSETS.fetch(request);if(!asset.ok||!asset.headers.get('content-type')?.includes('text/html'))return asset;
 const bundle=await env.PUBLIC_CACHE.get('story:'+id,'json');if(!bundle?.story?.headline_ne||(bundle.story.id!==id&&bundle.story.slug!==id))return asset;
 const publicCanonical=bundle.story.id?PUBLIC_ORIGIN+url.pathname+'?id='+encodeURIComponent(bundle.story.id):canonical;
 const response=new HTMLRewriter().on('title,meta[name="description"],link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"],meta[property^="article:"]',{element(e){e.remove()}}).on('head',{element(e){e.append(shareMetadata(bundle.story,publicCanonical),{html:true})}}).transform(asset);
 const headers=new Headers(response.headers);headers.set('cache-control','public,max-age=300,s-maxage=300');headers.delete('etag');headers.delete('content-length');const result=new Response(response.body,{status:response.status,headers});if(request.method==='GET')ctx.waitUntil(caches.default.put(key,result.clone()).catch(()=>{}));return result;
}
