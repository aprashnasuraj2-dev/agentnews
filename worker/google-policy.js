/* eslint-disable */
// Google Gemini Developer API, not Vertex AI. Discovery does not prove free eligibility.
// Pricing checked 2026-12-15: https://ai.google.dev/gemini-api/docs/pricing
const FREE_TEXT_MODELS=Object.freeze(['gemini-3.5-flash-lite','gemini-3.8-flash','gemini-4-hydrogen']);
export function googleModelId(id){return String(id||'').replace(/^models\//,'')}
export function googleFreeModel(id){return FREE_TEXT_MODELS.includes(googleModelId(id))}
export function googleModelPriority(id){const i=FREE_TEXT_MODELS.indexOf(googleModelId(id));return i<0?99:i}
export function googleEnabled(env){return env.GOOGLE_FREE_PROJECT_CONFIRMED==='true'&&typeof env.google==='string'&&env.google.length>=8}
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
export function quotaDay(provider,ms=Date.now()){
 if(provider!=='google')return new Date(ms).toISOString().slice(0,10);
 const parts=Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
export function nextGoogleReset(ms=Date.now()){
 const current=quotaDay('google',ms);let lo=ms,hi=ms+26*3600000;
 while(hi-lo>1000){const mid=Math.floor((hi+lo)/2);if(quotaDay('google',mid)===current)lo=mid;else hi=mid}
 return hi;
}
function limit(v,fallback,max){const n=Number(v);return Number.isSafeInteger(n)&&n>0?Math.min(n,max):fallback}
function minKnown(a,b){const n=Number(a);return Number.isSafeInteger(n)&&n>0?Math.min(n,b):b}
export function googleLimits(env,row={}){
 const providerRpd=limit(env.GOOGLE_RPD_CAP,24,1000),providerTpd=limit(env.GOOGLE_TPD_CAP,120000,10000000);
 const modelRpd=limit(env.GOOGLE_MODEL_RPD_CAP,8,1000),modelTpd=limit(env.GOOGLE_MODEL_TPD_CAP,60000,10000000);
 return {providerRpm:limit(env.GOOGLE_RPM_CAP,3,60),providerRpd,providerTpd,providerTpm:limit(env.GOOGLE_TPM_CAP,24000,1000000),
  rpm_limit:minKnown(row.rpm_limit,2),rpd_limit:minKnown(row.rpd_limit,modelRpd),tpm_limit:minKnown(row.tpm_limit,18000),tpd_limit:minKnown(row.tpd_limit,modelTpd),
  reserveRequests:Math.min(providerRpd-1,limit(env.GOOGLE_RESERVED_REQUESTS,5,100)),reserveTokens:Math.min(Math.floor(providerTpd/2),limit(env.GOOGLE_RESERVED_TOKENS,24000,1000000))};
}
export function criticalPurpose(purpose){return ['poem','prediction','debate','satire'].includes(purpose)}
export function googleTokenEstimate(messages,maxTokens){return Math.max(64,new TextEncoder().encode(JSON.stringify(messages)).length+Math.max(0,Number(maxTokens)||0))}
export function googleErrorQuota(raw){
 let data;try{data=JSON.parse(raw)}catch{return null}
 const details=data?.error?.details;if(!Array.isArray(details))return null;
 for(const d of details){for(const v of d?.violations||[]){
  const label=String(v.quotaId||'')+' '+String(v.quotaMetric||'');const n=Number(v.quotaValue);
  const cap=Number.isSafeInteger(n)&&n>0?n:null;
  if(/perday|per_day|daily/i.test(label))return {kind:/token/i.test(label)?'tpd':'rpd',limit:cap};
  if(/perminute|per_minute/i.test(label))return {kind:/token/i.test(label)?'tpm':'rpm',limit:cap};
 }}
 return null;
}
export function googleRetryMs(raw){
 try{const d=JSON.parse(raw)?.error?.details?.find(x=>String(x['@type']||'').endsWith('RetryInfo'));const s=String(d?.retryDelay||'').match(/^(\d+(?:\.\d+)?)s$/);return s?Math.min(86400000,Math.ceil(Number(s[1])*1000)):null}catch{return null}
}
