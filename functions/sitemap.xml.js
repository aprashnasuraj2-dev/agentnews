import {PUBLIC_ORIGIN as origin} from '../lib/social-preview.js';
const desks=['national','international','tech','market','economy','employment','society','education','health','environment','tourism','sports','entertainment','opinion'];
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export async function onRequestGet(context){
 const actual=origin;const key=new Request(actual+'/sitemap.xml?edition=abstract-v1'),hit=await caches.default.match(key);if(hit)return hit;
 let index={items:[]};try{index=JSON.parse(await context.env.PUBLIC_CACHE.get('public:index:v1')||'{"items":[]}')}catch{}
 const paths=['','arena','debate-court','forgotten','predictions','literature','abstract/','fun','cartoon','methodology',...desks.map(c=>'category/'+c),...(index.items||[]).slice(0,240).map(s=>'story/read?id='+encodeURIComponent(s.id))];
 let abstracts=[];try{abstracts=(JSON.parse(await context.env.PUBLIC_CACHE.get('public:abstract-articles:v1')||'{"items":[]}').items||[]).filter(x=>/^abstract_\d{8}_[12]$/.test(x.id)).map(x=>'abstract/read/?id='+encodeURIComponent(x.id))}catch{}
 const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['ne','en'].flatMap(lang=>[...paths,...abstracts].map(p=>'<url><loc>'+escape(actual+'/'+lang+(p?'/'+p:''))+'</loc></url>')).join('')+'</urlset>';
 const response=new Response(xml,{headers:{'content-type':'application/xml; charset=utf-8','cache-control':'public,max-age=3600,s-maxage=3600'}});context.waitUntil(caches.default.put(key,response.clone()).catch(()=>{}));return response;
}
