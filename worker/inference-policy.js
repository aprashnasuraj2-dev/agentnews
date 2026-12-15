// Pure policy: bounded attempts, rotating routes, no reasoning text presented as an answer.
export const MAX_DURABLE_DISPATCHES=3;
export function orderRoutes(routes,attempts){
 const used=new Set(attempts.map(x=>x.provider+'\n'+x.model));
 const providers=new Set(attempts.map(x=>x.provider));
 return [...routes].sort((a,b)=>Number(used.has(a.platform+'\n'+a.model_id))-Number(used.has(b.platform+'\n'+b.model_id))||Number(providers.has(a.platform))-Number(providers.has(b.platform)));
}
export function requestDeadline(purpose){return purpose==='analysis'||purpose==='debate'||purpose.startsWith('court:')?300000:180000}
export function retryableStatus(status){return [400,401,403,404,408,409,413,422,429,500,502,503,504,599].includes(status)}
export function estimateInputTokens(messages){return Math.ceil(new TextEncoder().encode(JSON.stringify(messages)).length/2)}
