// Editorial amendments enter via the authenticated queue. The version guard fences stale edits.
export async function correctStory(env,job,publish){
  const {id,expectedVersion,reason,changes,claimChanges=[]}=job;
  const allowed=['headline_ne','summary_ne','analysis_ne','missing_ne','impact_ne','simple_ne'];
  if(!Number.isSafeInteger(expectedVersion)||expectedVersion<1||!reason||reason.length>700||!changes)throw Error('Invalid amendment');
  const fields=Object.keys(changes);
  if(!fields.length||fields.some(k=>!allowed.includes(k)||typeof changes[k]!=='string'||changes[k].length>10000||!/[\u0900-\u097f]/.test(changes[k])))throw Error('Invalid editorial field');
  const previous=await env.DB.prepare('SELECT version,payload_json FROM story_versions WHERE story_id=? ORDER BY version DESC LIMIT 1').bind(id).first();
  if(!previous)throw Error('Unknown story');
  if(previous.version!==expectedVersion){
    if(previous.version===expectedVersion+1&&fields.every(k=>JSON.parse(previous.payload_json)[k]===changes[k]))return publish(env,id);
    throw Error('Stale amendment');
  }
  const story=await env.DB.prepare("SELECT provider,model FROM stories WHERE id=? AND status IN ('published','corrected')").bind(id).first();
  if(!story)throw Error('Unpublished story');
  const updated={...JSON.parse(previous.payload_json),...changes},claimStatements=[];
  if(!Array.isArray(claimChanges)||claimChanges.length>8)throw Error('Invalid claim amendments');
  for(const c of claimChanges){
    if(!c.id||!['text_ne','explanation_ne'].every(k=>typeof c[k]==='string'&&c[k].length<=1000&&/[\u0900-\u097f]/.test(c[k])))throw Error('Invalid claim amendment');
    const old=await env.DB.prepare('SELECT text_ne,explanation_ne FROM claims WHERE id=?1 AND story_id=?2').bind(c.id,id).first();
    if(!old)throw Error('Unknown claim');
    if(Array.isArray(updated.claims)){const prior=updated.claims.find(x=>x.text_ne===old.text_ne&&x.explanation_ne===old.explanation_ne);if(prior)Object.assign(prior,{text_ne:c.text_ne,explanation_ne:c.explanation_ne})}
    claimStatements.push(env.DB.prepare('UPDATE claims SET text_ne=?3,explanation_ne=?4 WHERE id=?1 AND story_id=?2').bind(c.id,id,c.text_ne,c.explanation_ne));
  }
  const ts=Math.floor(Date.now()/1000),payload=JSON.stringify(updated);
  await env.DB.batch([
    ...claimStatements,
    env.DB.prepare('INSERT INTO story_versions(story_id,version,payload_json,reason,created_at,provider,model) VALUES(?,?,?,?,?,?,?)').bind(id,expectedVersion+1,payload,reason,ts,story.provider,story.model),
    env.DB.prepare('INSERT INTO corrections(story_id,reason,before_json,after_json,created_at) VALUES(?,?,?,?,?)').bind(id,reason,previous.payload_json,payload,ts),
    env.DB.prepare("UPDATE stories SET "+fields.map(k=>k+'=?').join(',')+",status='corrected',updated_at=MAX(updated_at+1,?) WHERE id=?").bind(...fields.map(k=>changes[k]),ts,id)
  ]);
  return publish(env,id);
}
