import {categories,type Category,type Query,type Story,type StoryCategory} from './types';

const hours=(n:number)=>n*3600000;
const serviceDesks = new Set<StoryCategory>(['national','health','economy','employment','education','environment','society']);
const time=(s:Pick<Story,'date'>)=>Date.parse(s.date)||0;
const outletCount=(s:Pick<Story,'sources'>)=>new Set(s.sources.map(source=>source.outletName||source.outletId).filter(Boolean)).size;
export function leadScore(s:Story,newest:number){
  const age=Math.max(0,Math.min(24,(newest-time(s))/hours(1)));
  const evidence=Math.min(3,outletCount(s))*6;
  const depth=Math.min(4,Math.floor(s.analysis.ne.trim().split(/\s+/u).length/45));
  return (serviceDesks.has(s.category)?4:0)+evidence+depth-age*.65;
}
export function frontPage(items:Story[]){
  const chronological=[...new Map(items.map(s=>[s.id,s])).values()].sort((a,b)=>time(b)-time(a)||a.id.localeCompare(b.id));
  if(!chronological.length)return null;
  const newest=time(chronological[0]);
  const eligible=chronological.filter(s=>!s.demo&&!s.launch&&time(s)>=newest-hours(24));
  const lead=[...eligible].sort((a,b)=>leadScore(b,newest)-leadScore(a,newest)||time(b)-time(a)||a.id.localeCompare(b.id))[0]||chronological[0];
  const updates=chronological.filter(s=>s.id!==lead.id);
  return {lead,latest:updates.slice(0,5),more:updates.slice(5,11)};
}

const aliasGroups=[
  ['opd','ओपिडी','ओपीडी','बहिरङ्ग','बहिरंग'], ['nepse','नेप्से'], ['ai','एआई','ए आई','कृत्रिम बुद्धिमत्ता'],
  ['nepal','नेपाल'], ['kathmandu','काठमाडौँ','काठमाडौं','काठमाण्डौ'], ['dolakha','दोलखा'], ['charikot','चरिकोट'],
  ['koshi','कोशी','कोसी'], ['gandaki','गण्डकी'], ['pokhara','पोखरा'], ['raswapa','rastriya swatantra party','रास्वपा','राष्ट्रिय स्वतन्त्र पार्टी'],
  ['rabi','ravi','रवि'], ['lamichhane','lamichane','लामिछाने'], ['hydropower','जलविद्युत्','जलविद्युत'],
  ['share market','stock market','सेयर बजार','शेयर बजार'], ['parliament','संसद्','संसद','प्रतिनिधिसभा'],
  ['nepal rastra bank','nrb','नेपाल राष्ट्र बैंक','राष्ट्र बैंक'],['emr','इएमआर','विद्युतीय स्वास्थ्य अभिलेख'],
];
export function normalizeSearch(value:string){
  return value.normalize('NFC').toLowerCase().replace(/[०-९]/g,d=>String('०१२३४५६७८९'.indexOf(d)))
    .replace(/[\u200c\u200d]/g,'').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
}
const aliases=new Map(aliasGroups.flatMap(group=>group.map(key=>[normalizeSearch(key),group.map(normalizeSearch)] as const)));
export function searchAlternatives(value:string){const term=normalizeSearch(value).slice(0,160);return !term?[]:aliases.has(term)?[aliases.get(term)!]:term.split(' ').filter(Boolean).map(token=>aliases.get(token)||[token]);}
export function matchesSearch(values:string[],terms:string[][]){
  if(!terms.length)return true;
  const hay=values.map(normalizeSearch);
  return terms.every(group=>group.some(term=>hay.some(v=>/^[a-z0-9 ]+$/.test(term)?(' '+v+' ').includes(' '+term+' '):v.includes(term))));
}

const sortValues=['latest','coverage','controversy'] as const;
export function searchFromUrl(raw:string,category?:Category):Query{
  const p=new URLSearchParams(raw), c=p.get('topic') as Category, sort=p.get('sort') as NonNullable<Query['sort']>;
  const days=Number(p.get('days')),page=Number(p.get('page')),edition=p.get('edition');
  return {category:category??(categories.includes(c)?c:undefined),edition:edition==='nepal'||edition==='world'?edition:undefined,search:(p.get('q')||'').slice(0,160),outlet:(p.get('source')||'').slice(0,160)||undefined,days:[1,3].includes(days)?days:undefined,maxFraming:p.get('framing')==='50'?50:undefined,sort:sortValues.includes(sort)?sort:'latest',page:Number.isSafeInteger(page)&&page>0?Math.min(1000,page):1,pageSize:9};
}
export function searchToUrl(current:string,q:Query,fixedCategory?:Category){
  const u=new URL(current);
  for(const key of ['q','topic','edition','source','days','framing','sort','page'])u.searchParams.delete(key);
  if(q.search?.trim())u.searchParams.set('q',q.search);
  if(q.category&&!fixedCategory)u.searchParams.set('topic',q.category);
  if(q.edition)u.searchParams.set('edition',q.edition);
  if(q.outlet)u.searchParams.set('source',q.outlet);
  if(q.days)u.searchParams.set('days',String(q.days));
  if(q.maxFraming===50)u.searchParams.set('framing','50');
  if(q.sort&&q.sort!=='latest')u.searchParams.set('sort',q.sort);
  if(q.page&&q.page>1)u.searchParams.set('page',String(q.page));
  return u.pathname+u.search+u.hash;
}
