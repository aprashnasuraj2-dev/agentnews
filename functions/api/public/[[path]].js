import {publicProjection} from '../../../worker/public-projection.js';
import {normalizeStoryId} from '../../../lib/social-preview.js';
export async function onRequest(context){
  if(context.request.method!=='GET'&&context.request.method!=='HEAD')return new Response('Method not allowed',{status:405});
  const parts=context.params.path?(Array.isArray(context.params.path)?context.params.path.join('/'):String(context.params.path)).split('/').filter(Boolean):[];
  let key=null;
  if(parts[0]==='index')key='public:index:v1';
  else if(parts.length===2&&parts[0]==='collective-project'&&/^c-[a-z0-9]+$/.test(parts[1]))key='collective-project:'+parts[1];
  else if(parts.length===1&&parts[0]==='morning-thought')key='public:morning-thought:v1';
  else if(parts.length===1&&parts[0]==='activity')key='public:activity:v1';
  
  else if(parts[0]==='accountability'&&parts.length===2&&['prediction','debate'].includes(parts[1]))key='public:accountability:'+parts[1]+':v1';
  else if(parts[0]==='fun')key='public:fun:v1';
  else if(parts.length===1&&parts[0]==='abstract-articles')key='public:abstract-articles:v1';
  else if(parts.length===2&&parts[0]==='abstract-article'&&/^abstract_\d{8}_[12]$/u.test(parts[1]))key='abstract-article:'+parts[1];
  else if(parts[0]==='poems')key='public:poems:v1';
  else if(parts[0]==='poem'&&parts[1]==='today')key='public:poem:today:v1';
  else if(parts[0]==='poem'&&parts[1])key='poem:'+decodeURIComponent(parts.slice(1).join('/'));
  else if(parts[0]==='story'&&parts[1])key='story:'+normalizeStoryId(decodeURIComponent(parts.slice(1).join('/')));
  if(!key)return new Response(JSON.stringify({ok:false,error:'not found'}),{status:404,headers:{'content-type':'application/json; charset=utf-8','cache-control':'public,max-age=60'}});
  const cacheKey=new Request(new URL(context.request.url).origin+'/api/public/'+parts.map(encodeURIComponent).join('/')+'?presentation=reader-v4');
  if(context.request.method==='GET'){const hit=await caches.default.match(cacheKey);if(hit)return hit;}
  const value=await context.env.PUBLIC_CACHE.get(key);
  if(!value)return new Response(JSON.stringify({ok:false,error:'snapshot not found'}),{status:404,headers:{'content-type':'application/json; charset=utf-8','cache-control':'public,max-age=30'}});
  let clean;try{clean=JSON.stringify(publicProjection(JSON.parse(value)))}catch{return new Response('Content unavailable',{status:503})}
  const response=new Response(context.request.method==='HEAD'?null:clean,{headers:{'content-type':'application/json; charset=utf-8','cache-control':(key==='public:activity:v1'||key==='public:morning-thought:v1')?'public,max-age=30,s-maxage=30':'public,max-age=300,stale-while-revalidate=86400','x-content-type-options':'nosniff'}});
  if(context.request.method==='GET')context.waitUntil(caches.default.put(cacheKey,response.clone()).catch(()=>{}));return response;
}
