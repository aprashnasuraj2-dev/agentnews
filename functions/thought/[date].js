import {publicProjection} from '../../worker/public-projection.js';
const HOME='https://nepaliaiagent.pages.dev';
const CATALOG='public:morning-thought:v1';
const art={date:'2026-12-18',path:'/og/morning-thought-20261218.jpg',alt:'लोकता कागजमा पेन्सिलको सीधा रेखा मेटिएको ठाउँबाट अर्को दिशातिर मोडिएको चित्र।'};
const text=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const headers={'content-type':'text/html; charset=utf-8','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'referrer-policy':'strict-origin-when-cross-origin'};
const notFound=()=>new Response('यो मितिको बिहानको विचार भेटिएन।',{status:404,headers:{...headers,'cache-control':'no-store','x-robots-tag':'noindex'}});
const parse=v=>v?JSON.parse(v):null;
const dateIsValid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const speechDate=new Intl.DateTimeFormat('ne-NP',{dateStyle:'long',timeStyle:'short',timeZone:'Asia/Kathmandu'});

export async function onRequest({request,env,params}){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
 const date=params.date;
 if(!dateIsValid(date))return notFound();
 let item;
 try {
  item=parse(await env.PUBLIC_CACHE.get('public:morning-thought:'+date))?.item;
  if(!item) item=parse(await env.PUBLIC_CACHE.get(CATALOG))?.items?.find(x=>x.day===date);
 }catch{return new Response('अहिले विचार उपलब्ध भएन।',{status:503,headers});}
 if(item?.day!==date||!Number.isFinite(item.published_at)||!['title_ne','thought_ne','question_ne'].every(k=>typeof item[k]==='string'&&item[k].length>0&&item[k].length<2000))return notFound();
 const safe=publicProjection(item),url=HOME+'/thought/'+date+'/',title=text(safe.title_ne),question=text(safe.question_ne),when=new Date(safe.published_at*1000);
 if(!Number.isFinite(when.getTime()))return notFound();
 const viaWhatsApp='https://wa.me/?text='+encodeURIComponent(safe.title_ne+'\n'+safe.question_ne+'\n'+url);
 const viaFacebook='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url);
 const byline=safe.editorial_credit?'<span>'+text(safe.editorial_credit)+'</span>':'';
 const paragraphs=safe.thought_ne.split(/\u2028+|\n\s*\n/u).filter(Boolean).map(p=>'<p class="thought">'+text(p)+'</p>').join('');
 const illustrated=date===art.date&&safe.title_ne==='आफू गलत ठहरिने ढोका';
 const imageMeta=illustrated?'<meta property="og:image" content="'+HOME+art.path+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="'+text(art.alt)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="'+HOME+art.path+'"><meta name="twitter:image:alt" content="'+text(art.alt)+'">':'<meta property="og:image" content="'+HOME+'/og/newsroom.png"><meta name="twitter:card" content="summary">';
 const illustration=illustrated?'<figure class="hero"><img src="'+art.path+'" width="1200" height="630" fetchpriority="high" alt="'+text(art.alt)+'"><figcaption>सम्पादकीय चित्र</figcaption></figure>':'';
 const revised=safe.editorially_revised?'<span>सम्पादकीय परिमार्जनसहित</span>':'';
 const body=`<!doctype html><html lang="ne"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | बिहानको विचार · NepaliAiAgent</title><meta name="description" content="${question}"><link rel="canonical" href="${url}"><meta property="og:type" content="article"><meta property="og:title" content="${title}"><meta property="og:description" content="${question}"><meta property="og:url" content="${url}"><meta property="og:locale" content="ne_NP"><meta property="og:site_name" content="NepaliAiAgent">${imageMeta}<style>html{color:#212620;background:#faf7ee;font:18px/1.75 system-ui,sans-serif}body{margin:0}main,nav{box-sizing:border-box;width:min(100%,43rem);margin:auto;padding:1rem clamp(1rem,6vw,2.5rem)}nav{border-bottom:1px solid #d6cbb0}a{color:#085448}a:focus-visible{outline:3px solid #946215;outline-offset:3px}h1{line-height:1.35;font-size:clamp(1.9rem,6vw,3.15rem);margin:.35em 0}.kicker,.byline,.share{font-size:.86rem}.byline,.share{display:flex;gap:.5rem 1rem;flex-wrap:wrap}.byline{color:#414638}.hero{margin:1.4rem 0}.hero img{display:block;width:100%;height:auto;border-radius:.35rem}.hero figcaption{font-size:.78rem;color:#4b4a3b;margin-top:.35rem}.thought{margin:1rem 0}.thought:first-of-type{margin-top:1.6rem}.question{border-inline-start:3px solid #966720;padding-inline-start:.85rem;font-size:1.1rem;font-weight:650}.share{margin-top:2rem;padding-block:1rem;border-top:1px solid #d6cbb0}label{display:block;font-size:.84rem}input{box-sizing:border-box;width:100%;font:inherit;font-size:.85rem;padding:.5rem;color:inherit;background:white;border:1px solid #958d79;border-radius:.3rem}</style></head><body><nav><a href="/ne/#morning-thought">← बिहानको विचार · NepaliAiAgent</a></nav><main><article><p class="kicker">बिहानको विचार</p><h1>${title}</h1><div class="byline"><time datetime="${when.toISOString()}">${speechDate.format(when)} नेपाल समय</time>${byline}${revised}</div>${illustration}${paragraphs}<p class="question">${question}</p></article><section aria-label="साझा गर्नुहोस्"><div class="share"><a href="${text(viaWhatsApp)}" rel="noopener noreferrer">WhatsApp मा साझा गर्नुहोस्</a><a href="${text(viaFacebook)}" rel="noopener noreferrer">Facebook मा साझा गर्नुहोस्</a></div><label for="post-link">प्रतिलिपि गर्न यो विचारको लिङ्क</label><input id="post-link" type="url" inputmode="url" value="${url}" readonly spellcheck="false"></section></main></body></html>`;
 return new Response(request.method==='HEAD'?null:body,{headers:{...headers,'cache-control':'public,max-age=60,s-maxage=180'}});
}

