// Do not expose operational metadata in public content or browser responses.
const restricted=new Set(['provider','model','agent_version','agentVersion','receipt','receipt_pin','previous_receipt_pin','request_count','actual_tokens','latency_ms','elapsed_ms','run_id','run','operation_key','lease_token','lease_until','next_attempt_at','valid_until','reason','error','metadata_json','metadata','content_hash','raw_text','raw_html','tick_minutes','minimum_interval_minutes','max_feeds_per_tick','runs','attempts','full_rebuild','origin','api_key','apikey','secret','authorization','token','repository','repo','repo_url','github_url','worker_id','account_id','database_id','namespace_id','binding','bindings','headers']);
const sensitiveText=/(?:github\.com\/aprashnasuraj|workers\.dev|agentnews\.internal|\b(?:api[_ -]?key|bearer token|lease.token|execution.fence|inference_retry|quota exceeded|backoff|truncated_model_output|NEPALI_HONORIFIC)\b)/i;
export function publicProjection(value){
 if(Array.isArray(value))return value.map(publicProjection);
 if(value&&typeof value==='object'){const out={};for(const [key,v] of Object.entries(value)){if(restricted.has(key)||/secret|credential|password|api[_-]?key|receipt[_-]?pin/i.test(key))continue;if((key==='message'||key==='message_ne')&&typeof v==='string'&&sensitiveText.test(v)){out[key]='समाचारकक्षमा काम जारी छ।';continue}out[key]=publicProjection(v)}return out}
 return value;
}
