const KEY='public:research:nepal-futures:v1';
const escapeText=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const hosts=['nrb.org.np','nsonepal.gov.np','worldbank.org','nea.org.np','icimod.org','npc.gov.np','ntb.gov.np'];
function sourceUrl(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h))?u.href:null;}catch{return null;}
}
export function paperBody(value){
 const lines=value.replace(/\r\n/g,'\n').split('\n');
 const refs=new Set(lines.map(l=>l.match(/^\[((?:S\d+|W-[A-Z]+))\]\s+.+?\s+—\s+(https:\/\/\S+)$/u)).filter(m=>m&&sourceUrl(m[2])).map(m=>m[1]));
 const inline=t=>escapeText(t).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\[(S\d+|W-[A-Z]+)\]/g,(full,id)=>refs.has(id)?'<a class="cite" href="#ref-'+id+'">'+full+'</a>':full);
 let out='',p=[],sub=0,list='';
 const flush=()=>{if(p.length){out+='<p>'+inline(p.join(' '))+'</p>';p=[]}};
 const close=()=>{if(list){out+='</'+list+'>';list='';}};
 for(const raw of lines){
  const line=raw.trim();if(!line||/^[-*_]{3,}$/.test(line)){flush();close();continue}
  if(/^# The Future of Nepal[,\s]/i.test(line)||/^\*\*Private working (draft|paper)/i.test(line))continue;
  const heading=line.match(/^#{1,6}\s+(.+)$/),ref=line.match(/^\[(S\d+|W-[A-Z]+)\]\s+(.+?)\s+—\s+(https:\/\/\S+)$/u),bullet=line.match(/^(-|\*|\d+\.)\s+(.+)$/);
  if(heading){flush();close();const tag=line.startsWith('###')?'h3':'h2';out+='<'+tag+' id="section-'+(++sub)+'">'+inline(heading[1])+'</'+tag+'>';continue;}
  if(ref&&sourceUrl(ref[3])){flush();close();out+='<p class="reference" id="ref-'+ref[1]+'">['+ref[1]+'] <a href="'+escapeText(sourceUrl(ref[3]))+'" rel="noopener noreferrer">'+escapeText(ref[2])+'</a></p>';continue;}
  if(bullet){flush();const tag=/\d/.test(bullet[1])?'ol':'ul';if(tag!==list){close();list=tag;out+='<'+tag+'>';}out+='<li>'+inline(bullet[2])+'</li>';continue;}
  close();p.push(line);
 }
 flush();close();return out;
}
const headers={'content-type':'text/html; charset=utf-8','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",'referrer-policy':'strict-origin-when-cross-origin'};
export async function onRequest({request,env}){
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
 let s;try{s=JSON.parse(await env.PUBLIC_CACHE.get(KEY)||'null');}catch{return new Response('Research temporarily unavailable',{status:503,headers});}
 if(!s||s.status!=='published'||typeof s.title!=='string'||typeof s.paper!=='string'||!Number.isFinite(s.published_at)||s.paper.length>750000)return new Response('No research paper has been published yet.',{status:404,headers:{...headers,'cache-control':'no-store','x-robots-tag':'noindex'}});
 const date=new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeStyle:'short',timeZone:'Asia/Kathmandu'}).format(new Date(s.published_at*1000));
 const title=escapeText(s.title),desc=escapeText(String(s.description||'A NepaliAiAgent research working paper.').slice(0,200));
 const body=request.method==='HEAD'?null:`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | NepaliAiAgent Research</title><meta name="description" content="${desc}"><link rel="canonical" href="https://nepaliaiagent.pages.dev/research/"><style>html{background:#faf7ef;color:#1e2022;font:18px/1.67 Georgia,serif}body{margin:0}a{color:#104e46}nav,main,footer{max-width:47rem;margin:auto;padding:1rem 1.2rem}nav,footer{font:1rem/1.75 system-ui,sans-serif}nav{border-bottom:1px solid #cec8b6;display:flex;justify-content:space-between;gap:1rem}h1{font-size:clamp(2.6rem,8vw,4.4rem);line-height:1.06;letter-spacing:-.04em;margin:.4em 0}.tag,.byline{font:.82rem/1.6 system-ui,sans-serif;color:#444b43}.tag{font-weight:700;letter-spacing:.09em;text-transform:uppercase}header{border-bottom:1px solid #cec8b6;padding-bottom:1.6rem;margin-bottom:2rem}h2,h3{line-height:1.22;margin:1.6em 0 .5em}h2{font-size:1.65rem}h3{font-size:1.25rem}.reference,.cite,small{font: .9rem/1.65 system-ui,sans-serif}a:focus-visible{outline:3px solid #ab570d}footer{border-top:1px solid #cec8b6}</style></head><body><nav aria-label="Site"><a href="/en/">NepaliAiAgent</a><a href="/ne/">नेपाली समाचार</a></nav><main><article><header><div class="tag">Research · Working paper</div><h1>${title}</h1><div class="byline">Published ${escapeText(date)} Nepal time · AI-assisted · Not peer reviewed</div></header>${paperBody(s.paper)}</article></main><footer>Research · NepaliAiAgent</footer></body></html>`;
 return new Response(body,{headers:{...headers,'cache-control':'public, max-age=60, s-maxage=300'}});
}
