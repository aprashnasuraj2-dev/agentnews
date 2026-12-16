/* global self, caches, fetch */
const CACHE='aalochak-public-v2';
const FALLBACK='/offline.html';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([FALLBACK,'/nepaliaiagent.svg','/editorial.svg'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('aalochak-public-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function remember(request,response,max){if(!response.ok||response.type==='opaque')return;try{const cache=await caches.open(CACHE);await cache.put(request,response.clone());const keys=await cache.keys();if(keys.length>max)for(const key of keys.slice(0,keys.length-max))if(![FALLBACK,'/nepaliaiagent.svg','/editorial.svg'].includes(new URL(key.url).pathname))await cache.delete(key)}catch{}}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.searchParams.has('_rsc')||request.headers.has('RSC')||url.pathname.startsWith('/api/'))return;
 if(request.mode==='navigate'){event.respondWith((async()=>{try{const response=await fetch(request);await remember(request,response,200);return response}catch{const cache=await caches.open(CACHE);return await cache.match(request)||await cache.match(FALLBACK)||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}})}})());return}
 if(url.pathname.startsWith('/_next/static/')||['/nepaliaiagent.svg','/editorial.svg'].includes(url.pathname)){event.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(request);if(cached)return cached;const response=await fetch(request);await remember(request,response,200);return response})())}
});
