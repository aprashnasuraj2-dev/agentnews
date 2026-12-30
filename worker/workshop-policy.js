// Workshop-only route recovery. The persisted run ledger is the circuit-breaker
// state; the normal free-tier governor remains authoritative for every dispatch.
const key=(provider,model)=>provider+'\n'+model;
export const WORKSHOP_ROUTE_POLICY='collective-v1';
export const workshopQualityError=error=>/^WORKSHOP_(VALIDATION_|TRUNCATED$)/.test(error||'');
export function workshopRouteHistory(rows,now){
 const states=new Map();
 for(const row of [...rows].sort((a,b)=>b.started_at-a.started_at)){
  if(!row.provider||!row.model||!['failed','succeeded'].includes(row.state)||row.started_at>now)continue;
  // Quality is specific to the changed task contract, not provider availability.
  if(workshopQualityError(row.error))continue;
  const id=key(row.provider,row.model);
  let s=states.get(id);
  if(!s){s={lastAt:row.started_at,failures:0,ended:false,lastError:null};states.set(id,s)}
  if(s.ended)continue;
  if(row.state==='succeeded'){s.ended=true;continue}
  if(!s.failures)s.lastError=row.error||'WORKSHOP_INFERENCE_FAILED';
  // Previous request profiles should seed a single cooldown, not inherit a six-hour
  // breaker after their inputs and output contract have changed. Keep all previous
  // truncations for budget adaptation. The free-tier admission governor is unchanged.
  if(row.route_policy!==WORKSHOP_ROUTE_POLICY){if(!s.failures)s.failures=1;s.ended=true;continue}
  s.failures++;
 }
 for(const s of states.values()){
  // A permanent-looking request rejection deserves fewer probes than a transient error.
  const base=/^WORKSHOP_PROVIDER_HTTP_(400|401|403|404)/.test(s.lastError||'')?1800:600;
  s.retryAt=s.failures?s.lastAt+Math.min(21600,base*2**Math.min(6,s.failures-1)):0;
 }
 return states;
}
export function workshopQualityHistory(rows,now,profile){
 const states=new Map();
 for(const row of [...rows].sort((a,b)=>b.started_at-a.started_at)){
  if(!profile||row.route_policy!==WORKSHOP_ROUTE_POLICY||row.task_profile!==profile||!row.provider||!row.model||row.started_at>now||row.state!=='succeeded'&&!workshopQualityError(row.error))continue;
  const id=key(row.provider,row.model);let s=states.get(id);if(!s){s={failures:0,lastAt:row.started_at,ended:false};states.set(id,s)}
  if(s.ended)continue;if(row.state==='succeeded'){s.ended=true;continue}if(workshopQualityError(row.error))s.failures++;
 }
 for(const s of states.values())s.retryAt=s.failures?s.lastAt+Math.min(1800,300*2**Math.min(3,s.failures-1)):0;
 return states;
}
export function workshopRoutes(routes,rows,now,probe=false,profile=null,diagnostics=null){
 const states=workshopRouteHistory(rows,now),quality=workshopQualityHistory(rows,now,profile);
 const rank=r=>{
  const s=states.get(key(r.platform,r.model_id));
  if(s?.failures)return probe?0:2;
  return s?probe?1:0:probe?2:1;
 };
 return routes.filter(r=>{const id=key(r.platform,r.model_id),s=states.get(id),q=quality.get(id);
  const blocked=s?.failures&&s.retryAt>now?'transport-cooldown':q?.failures&&q.retryAt>now?'task-quality-cooldown':null;
  if(blocked)diagnostics?.push({provider:r.platform,model:r.model_id,decision:'skipped',reason:blocked,retryAt:blocked==='transport-cooldown'?s.retryAt:q.retryAt});
  return !blocked;
 }).sort((a,b)=>{
  // Prefer another qualified model for the specific task when quality repeatedly fails.
  const qd=Number(!!quality.get(key(a.platform,a.model_id))?.failures)-Number(!!quality.get(key(b.platform,b.model_id))?.failures);
  if(qd&&!probe)return qd;
  const delta=rank(a)-rank(b);if(delta)return delta;
  const x=states.get(key(a.platform,a.model_id)),y=states.get(key(b.platform,b.model_id));
  // Probe the least recently attempted eligible failed pair, not always the first one.
  return x?.failures&&y?.failures?x.lastAt-y.lastAt:0;
 });
}
export function workshopTokenBudget(route,base,rows,now,profile=null){
 const truncations=rows.filter(r=>r.provider===route.platform&&r.model===route.model_id&&r.state==='failed'&&r.error==='WORKSHOP_TRUNCATED'&&(!profile||r.task_profile===profile)&&r.started_at<=now&&r.started_at>=now-21600).length;
 // Keep the adaptive ceiling for six hours even after a success; otherwise the
 // route would bounce back to the original inadequate budget every other turn.
 // Reserve the full allowance using the existing token governor.
 // Collective steps are structurally bounded and do not inflate the output budget on repeated truncation.
 if(profile?.startsWith('collective:'))return Math.min(700,base);
 return truncations?Math.min(1400,Math.max(base,truncations>=2?1400:1000)):base;
}
export function workshopHttpCategory(raw){
 // Classify upstream errors, never persist raw provider text or request content.
 const s=String(raw||'');
 if(/failed to generate json|json_validate_failed|invalid json|json validation/i.test(s))return 'JSON';
 if(/unsupported|not supported|unknown parameter|unrecognized|invalid parameter/i.test(s))return 'PARAMETER';
 if(/context length|context window|maximum context|too many tokens/i.test(s))return 'CONTEXT';
 return null;
}

// A canary is only a ranking of routes that already passed admission filtering.
// Probe slots rotate unqualified-for-this-release model pairs fairly, never increase attempts.
export function prioritizeCanaries(routes,rows,passed,probe){
 if(!probe||!Array.isArray(passed))return routes;
 const ready=new Set(passed),last=new Map();
 for(const r of rows){const id=r.provider+'|'+r.model;last.set(id,Math.max(last.get(id)??0,Number(r.started_at)||0))}
 return [...routes].sort((a,b)=>{const x=a.platform+'|'+a.model_id,y=b.platform+'|'+b.model_id;const delta=Number(ready.has(x))-Number(ready.has(y));if(delta)return delta;if(ready.has(x))return 0;return (last.get(x)??0)-(last.get(y)??0)});
}

