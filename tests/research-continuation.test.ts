import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync,type SQLInputValue} from 'node:sqlite';
import {readFileSync} from 'node:fs';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {assembleContinuation,continuationId,continuationStages,runResearchContinuation,validateContinuationText} from '../worker/research-continuation.js';

test('blocks recycled evidence maps and unknown references',()=>{
 const chapter=continuationStages[0];
 assert.throws(()=>validateContinuationText('### Evidence Mapping Matrix\nSome prose. [S1]',chapter,[],['S1']),/needs_prose/);
 assert.throws(()=>validateContinuationText('Unsupported number. [S9]',chapter,[],['S1']),/unknown_source/);
 assert.equal(validateContinuationText('Keep causal claims separate from observations. [S1]',chapter,[],['S1']),'Keep causal claims separate from observations. [S1]');
 assert.equal(validateContinuationText('A useful private draft with no inline label.',chapter,[],['S1']),'A useful private draft with no inline label.');
 assert.equal(validateContinuationText('A traceable baseline cites **S1**.',chapter,[],['S1']),'A traceable baseline cites [S1].');
 assert.equal(assembleContinuation([],[]),null);
});
test('duplicate delivery advances once and a restarted worker writes the next chapter',async()=>{
 const db=new DatabaseSync(':memory:');
 for(const name of ['0016_research_pilot.sql','0017_research_pilot_iterations.sql'])db.exec(readFileSync('worker/migrations/'+name,'utf8'));
 const t=Math.floor(Date.now()/1000);
 db.prepare('INSERT INTO research_pilot_runs(id,started_at,deadline,source_json,due_at) VALUES (?,?,?,?,?)').run(continuationId,t,t+600,JSON.stringify([{id:'S1',title:'Official source',url:'https://example.org'}]),t);
 const queue: Array<{id:string,phase:number}>=[];let calls=0;
 const env={DB:{prepare(sql:string){return {bind(...values:SQLInputValue[]){
  const order:number[]=[];const parsed=sql.replace(/\?(\d+)/g,(_all,n)=>{order.push(Number(n)-1);return '?'});
  const st=db.prepare(parsed),p=order.length?order.map(i=>values[i]):values;
  return {first:async()=>st.get(...p),all:async()=>({results:st.all(...p)}),run:async()=>({meta:st.run(...p)})};
 }}},batch:async(stmts:Array<{run:()=>Promise<unknown>}>)=>{db.exec('BEGIN');try{const rs=[];for(const st of stmts)rs.push(await st.run());db.exec('COMMIT');return rs;}catch(e){db.exec('ROLLBACK');throw e;}}},
 RESEARCH_JOBS:{send:async(job:{id:string,phase:number})=>{queue.push(job)}}};
 const gen=async()=>({provider:'nvidia',model:'nvidia/test',text:'Original text for stage '+(++calls)+'. A source anchors the claim. [S1]'});
 const job={id:continuationId,phase:0};
 await runResearchContinuation(env,job,async()=>{},gen);
 await runResearchContinuation(env,job,async()=>{},gen);
 assert.equal(calls,1);
 assert.equal(queue[0].phase,1);
 db.prepare('UPDATE research_pilot_runs SET due_at=?').run(t);
 await runResearchContinuation(env,queue[0],async()=>{},gen);
 assert.equal(calls,2);
 assert.deepEqual(db.prepare('SELECT section FROM research_pilot_steps ORDER BY seq').all().map(x=>x.section),['method','migration']);
});
