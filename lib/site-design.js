export const SITE_DESIGN_KEY='public:site-design:v1';
export const DESIGN_BLOCKS=Object.freeze(['morning','arena','culture','abstract']);
export const BASE_DESIGN=Object.freeze({order:DESIGN_BLOCKS,hidden:null,language:'edition',headline:null});
const copy=s=>typeof s==='string'&&s.length>=4&&s.length<=72&&!/[<>]/u.test(s)&&Array.from(s,c=>c.codePointAt(0)).every(n=>n>=32&&n!==127&&!(n>=8234&&n<=8238)&&!(n>=8294&&n<=8297));
export function validateSiteDesign(v){
 if(!v||typeof v!=='object'||Object.keys(v).some(k=>!['order','hidden','language','headline'].includes(k)))throw Error('SITE_DESIGN_KEYS');
 if(!Array.isArray(v.order)||v.order.length!==DESIGN_BLOCKS.length||new Set(v.order).size!==DESIGN_BLOCKS.length||v.order.some(x=>!DESIGN_BLOCKS.includes(x)))throw Error('SITE_DESIGN_ORDER');
 if(v.hidden!==null&&!DESIGN_BLOCKS.includes(v.hidden))throw Error('SITE_DESIGN_HIDDEN');
 if(!['edition','ne','en'].includes(v.language))throw Error('SITE_DESIGN_LANGUAGE');
 if(v.headline!==null&&(!v.headline||Object.keys(v.headline).sort().join(',')!=='en,ne'||!copy(v.headline.ne)||!copy(v.headline.en)||!/[\u0900-\u097f]/u.test(v.headline.ne)||!/[a-z]/i.test(v.headline.en)))throw Error('SITE_DESIGN_COPY');
 return {order:v.order.slice(),hidden:v.hidden,language:v.language,headline:v.headline===null?null:{ne:v.headline.ne,en:v.headline.en}};
}
export function publicSiteDesign(version,now=Date.now()){
 try{return version&&Number.isSafeInteger(version.expires)&&version.expires>now&&version.expires<=now+172800000?validateSiteDesign(version.design):null}catch{return null}
}
