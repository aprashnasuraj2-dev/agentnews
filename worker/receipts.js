/* eslint-disable */
// Durable duplicate-dispatch fence + hash-linked execution receipts.
// Receipts deliberately exclude prompts, generated prose and credentials.
import {bindFence} from './durable-work.js';
const enc=new TextEncoder();
async function sha(value){const b=await crypto.subtle.digest('SHA-256',enc.encode(value));return 'sha256:'+Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}
function safeId(v,max=240){return typeof v==='string'&&v.length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)}
export async function claimInvocation(env,{operationKey,runId,version}){
  if(!safeId(operationKey)||!safeId(runId,96)||!safeId(version,128))throw new Error('INVOCATION_SHAPE');
  const now=Math.floor(Date.now()/1000);await bindFence(env,operationKey,runId);
  const w=env.__work;
  const r=w?await env.DB.prepare("INSERT OR IGNORE INTO execution_fences(operation_key,run_id,version,state,claimed_at) SELECT ?1,?2,?3,'consumed_or_unknown',?4 WHERE EXISTS(SELECT 1 FROM newsroom_work WHERE id=?5 AND lease_token=?6 AND state='leased' AND phase='before_dispatch' AND lease_until>?4)").bind(operationKey,runId,version,now,w.id,w.token).run():await env.DB.prepare("INSERT OR IGNORE INTO execution_fences(operation_key,run_id,version,state,claimed_at) VALUES(?1,?2,?3,'consumed_or_unknown',?4)").bind(operationKey,runId,version,now).run();
  return (r.meta?.changes||0)>0;
}
export async function completeInvocation(env,operationKey){await env.DB.prepare("UPDATE execution_fences SET state='completed',finished_at=?2 WHERE operation_key=?1 AND state='consumed_or_unknown'").bind(operationKey,Math.floor(Date.now()/1000)).run()}
export async function markInvocationUnknown(env,operationKey){if(operationKey)await env.DB.prepare("UPDATE execution_fences SET finished_at=COALESCE(finished_at,?2) WHERE operation_key=?1").bind(operationKey,Math.floor(Date.now()/1000)).run()}
export async function sealExecutionReceipt(env,{runId,operationKey,version,plan,subjectId,artifactId,status,route,execution,sourceHashes=[]}){
  const existing=await env.DB.prepare('SELECT id,run_id,receipt_pin,previous_receipt_pin,payload_json FROM execution_receipts WHERE operation_key=?1').bind(operationKey).first();
  if(existing){const old=JSON.parse(existing.payload_json);if(existing.run_id!==runId||old.artifactId!==artifactId||old.subjectId!==subjectId||old.status!==status)throw new Error('RECEIPT_REPLAY_MISMATCH');return {id:existing.id,receiptPin:existing.receipt_pin,previousReceiptPin:existing.previous_receipt_pin}}
  const previous=await env.DB.prepare('SELECT receipt_pin FROM execution_receipts ORDER BY created_at DESC,id DESC LIMIT 1').first();
  const payload={schema:'aalochak-execution-receipt/v1',runId,operationKey,version,plan,subjectId,artifactId,status,route:{provider:route?.provider||null,model:route?.model||null},execution:{modelCalls:Number(execution?.modelCalls)||0,toolCalls:Number(execution?.toolCalls)||0,totalCalls:Number(execution?.totalCalls)||0,steps:Number(execution?.steps)||0,elapsedMs:Number(execution?.elapsedMs)||0},sourceHashes:[...new Set(sourceHashes.map(String))].sort().slice(0,16),previousReceiptPin:previous?.receipt_pin||null,authority:'execution-metadata-only'};
  const payloadJson=JSON.stringify(payload);if(payloadJson.length>16000)throw new Error('RECEIPT_LIMIT');const pin=await sha(payloadJson),id='receipt_'+crypto.randomUUID().replaceAll('-',''),created=Math.floor(Date.now()/1000);
  await env.DB.prepare("INSERT INTO execution_receipts(id,run_id,operation_key,receipt_pin,previous_receipt_pin,payload_json,created_at) VALUES(?1,?2,?3,?4,?5,?6,?7)").bind(id,runId,operationKey,pin,payload.previousReceiptPin,payloadJson,created).run();
  return {id,receiptPin:pin,previousReceiptPin:payload.previousReceiptPin};
}
