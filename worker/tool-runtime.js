import {infer,parseJsonObject} from './providers.js';
import {NEPALI_EDITORIAL_POLICY,assertPublicNepali,repairPublicNepali,editorialPurpose} from './nepali-editorial.js';

const DEFAULTS=Object.freeze({maxModelCalls:4,maxToolCalls:6,maxTotalCalls:8,maxSteps:4,maxContextBytes:48_000,maxOutputChars:12_000,timeoutMs:75_000});
const MAXIMA=Object.freeze({maxModelCalls:10,maxToolCalls:12,maxTotalCalls:16,maxSteps:8,maxContextBytes:96_000,maxOutputChars:24_000,timeoutMs:420_000});
const enc=new TextEncoder();
function int(v,d,max){const n=Number(v);return Number.isSafeInteger(n)&&n>=1&&n<=max?n:d}
function limits(raw={}){
  const out={};for(const k of Object.keys(DEFAULTS))out[k]=int(raw[k],DEFAULTS[k],MAXIMA[k]);if(out.maxTotalCalls<out.maxModelCalls||out.maxTotalCalls<out.maxToolCalls)out.maxTotalCalls=Math.min(MAXIMA.maxTotalCalls,Math.max(out.maxModelCalls,out.maxToolCalls));return Object.freeze(out);
}
function safeJson(raw){
  if(typeof raw!=='string'||raw.length>6000)throw new Error('TOOL_ARGUMENT_LIMIT');
  const x=JSON.parse(raw);const walk=(v,d=0)=>{if(d>10)throw new Error('TOOL_ARGUMENT_DEPTH');if(v===null||['string','boolean','number'].includes(typeof v))return v;if(Array.isArray(v)){if(v.length>64)throw new Error('TOOL_ARGUMENT_LIMIT');return v.map(x=>walk(x,d+1))}if(typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype){const o={};for(const [k,val] of Object.entries(v)){if(['__proto__','prototype','constructor'].includes(k))throw new Error('TOOL_ARGUMENT_KEY');o[k]=walk(val,d+1)}return o}throw new Error('TOOL_ARGUMENT_TYPE')};return walk(x);
}
function contextBytes(messages){return enc.encode(JSON.stringify(messages)).byteLength}
function toolEnvelope(tools){return tools.map(t=>({type:'function',function:{name:t.name,description:t.description,parameters:t.parameters}}))}
export class ExecutionBudget{
  constructor(raw={}){this.limits=limits(raw);this.started=Date.now();this.modelCalls=0;this.toolCalls=0;this.totalCalls=0;this.steps=0;this.outputChars=0;this.routes=[]}
  checkTime(){if(Date.now()-this.started>this.limits.timeoutMs)throw new Error('EXECUTION_TIMEOUT')}
  consumeModel(){this.checkTime();if(++this.modelCalls>this.limits.maxModelCalls||++this.totalCalls>this.limits.maxTotalCalls)throw new Error('MODEL_CALL_LIMIT')}
  consumeTool(n=1){this.checkTime();this.toolCalls+=n;this.totalCalls+=n;if(this.toolCalls>this.limits.maxToolCalls||this.totalCalls>this.limits.maxTotalCalls)throw new Error('TOOL_CALL_LIMIT')}
  nextStep(){this.checkTime();if(++this.steps>this.limits.maxSteps)throw new Error('STEP_LIMIT')}
  checkContext(messages){if(contextBytes(messages)>this.limits.maxContextBytes)throw new Error('CONTEXT_LIMIT')}
  addOutput(text){this.outputChars+=String(text||'').length;if(this.outputChars>this.limits.maxOutputChars)throw new Error('OUTPUT_LIMIT')}
  receipt(){return Object.freeze({modelCalls:this.modelCalls,toolCalls:this.toolCalls,totalCalls:this.totalCalls,steps:this.steps,outputChars:this.outputChars,elapsedMs:Date.now()-this.started,routes:Object.freeze([...this.routes])})}
}
function normalizeTools(tools){
  if(!Array.isArray(tools)||tools.length>8)throw new Error('TOOL_CONFIG');
  const seen=new Set();return tools.map(t=>{if(!t||typeof t.name!=='string'||!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(t.name)||seen.has(t.name)||typeof t.description!=='string'||t.description.length>800||!t.parameters||typeof t.execute!=='function')throw new Error('TOOL_CONFIG');seen.add(t.name);return t});
}
export async function runAgent(env,{messages,tools=[],limits:rawLimits={},temperature=.2,maxTokens=1200,purpose='agent',validate,jsonSchema}={}){
  const budget=new ExecutionBudget(rawLimits),approved=normalizeTools(tools),byName=new Map(approved.map(t=>[t.name,t])),conversation=structuredClone(messages),seenCalls=new Set(),deadline=AbortSignal.timeout(budget.limits.timeoutMs);
  // Do not rewrite verse after generation: a lexical substitution can break काफिया or रदीफ.
  const publicEditorial=purpose!=='poem'&&editorialPurpose(purpose);
  if(publicEditorial){const sys=conversation.find(m=>m.role==='system');if(sys)sys.content=String(sys.content||'')+'\n\n'+NEPALI_EDITORIAL_POLICY;else conversation.unshift({role:'system',content:NEPALI_EDITORIAL_POLICY})}
  const admission=publicEditorial?(raw)=>{const repaired=assertPublicNepali(repairPublicNepali(parseJsonObject(raw)));if(validate)validate(JSON.stringify(repaired))}:validate;
  for(;;){
    budget.nextStep();budget.checkContext(conversation);budget.consumeModel();
    const r=await infer(env,{messages:conversation,tools:approved.length?toolEnvelope(approved):undefined,temperature,maxTokens,purpose,signal:deadline,validate:admission,jsonSchema});
    budget.routes.push({provider:r.provider,model:r.model,decisions:r.decisions});
    const msg=r.message||{role:'assistant',content:r.text||''};budget.addOutput(msg.content||'');
    const calls=Array.isArray(msg.tool_calls)?msg.tool_calls:[];
    if(!calls.length){const text=publicEditorial?JSON.stringify(assertPublicNepali(repairPublicNepali(parseJsonObject(msg.content||'')))):(msg.content||'');return {text,message:{...msg,content:text},route:r,receipt:budget.receipt()}};
    if(!approved.length||calls.length>4)throw new Error('UNEXPECTED_TOOL_CALL');
    budget.consumeTool(calls.length);conversation.push({role:'assistant',content:msg.content??null,tool_calls:calls});
    for(const call of calls){
      const id=String(call?.id||'');if(!id||id.length>120||seenCalls.has(id))throw new Error('TOOL_CALL_ID');seenCalls.add(id);
      const name=String(call?.function?.name||''),tool=byName.get(name);if(!tool)throw new Error('TOOL_NOT_ALLOWED');
      const args=safeJson(String(call?.function?.arguments||'{}'));const value=await tool.execute(args,{env,budget,signal:deadline});
      const content=JSON.stringify(value);if(content.length>6000)throw new Error('TOOL_RESULT_LIMIT');conversation.push({role:'tool',tool_call_id:id,name,content});
    }
  }
}
