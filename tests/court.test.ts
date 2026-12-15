import test from 'node:test';import assert from 'node:assert/strict';
// @ts-expect-error Worker modules are untyped
import {COURT_STAGES,validateCourtStage,courtPrompt,courtContract} from '../worker/court.js';
test('court uses five independent bounded stages, with adversarial feedback and distinct role IDs',()=>{assert.equal(COURT_STAGES.length,5);assert.deepEqual(COURT_STAGES.map((x:{agent:string})=>x.agent),['adhivakta','pratibadi','adhivakta','pratibadi','nyayadhish']);assert.equal(COURT_STAGES.reduce((n:number,x:{turns:string[]})=>n+x.turns.length,0),8);const first=COURT_STAGES[0],valid={rounds:[{stage:'opening',text_ne:'सार्वजनिक निर्णयको लाभ र लागतका आधार खुलाउनुपर्ने प्रश्न महत्त्वपूर्ण छ। '.repeat(3),evidence_ids:['a']}]};const r=validateCourtStage(first,valid,['a']);assert.equal(r.rounds[0].side,'for');assert.throws(()=>validateCourtStage(first,{rounds:[{...valid.rounds[0],evidence_ids:['invented']}]},['a']));assert.throws(()=>validateCourtStage(first,valid,['a'],r.rounds));assert.ok(courtPrompt(COURT_STAGES[1],['a'],r.rounds).includes('पहिलेका वास्तविक वक्तव्य'));});

test('multi-turn stage contract uses portable rounds array and preserves turn order',()=>{const stage=COURT_STAGES[1],a={stage:'opening',text_ne:'सार्वजनिक स्रोतको आधारमा फरक नीति र जोखिमबारे मेरो स्पष्ट तर्क छ। '.repeat(3),evidence_ids:['a']},b={stage:'challenge',text_ne:'यस्तो दाबीलाई प्रमाणित गर्ने निकाय र जोखिमको हिसाब कहाँ छ? '.repeat(3),evidence_ids:['a']};assert.deepEqual(courtContract(stage,['a']).required,['rounds']);assert.deepEqual(validateCourtStage(stage,{rounds:[a,b]},['a']).rounds.map((x:{stage:string})=>x.stage),['opening','challenge']);assert.throws(()=>validateCourtStage(stage,{rounds:[a]},['a']));assert.ok(courtPrompt(stage,['a'],[]).includes('"rounds"'));});

test('court rejects unsupported numbers and semantic repetition',()=>{
 const stage=COURT_STAGES[0];
 const base='कर्जा विस्तारबारे उपलब्ध स्रोतले निजी क्षेत्र, बैंक, वित्तीय संस्था, वितरण, जोखिम, लगानी, उत्पादन, रोजगारी र तरलताको प्रश्न उठाएको छ।';
 const near='उपलब्ध स्रोतले कर्जा विस्तार, निजी क्षेत्र, बैंक, वित्तीय संस्था, वितरण, जोखिम, लगानी, उत्पादन, रोजगारी र तरलताको प्रश्न उठाउँछ।';
 const valid={rounds:[{stage:'opening',text_ne:base,evidence_ids:['a']}]};
 assert.doesNotThrow(()=>validateCourtStage(stage,valid,['a'],[],'कर्जा २ खर्ब विस्तार भएको छ।'));
 assert.throws(()=>validateCourtStage(stage,{rounds:[{stage:'opening',text_ne:base+' वृद्धि ८३.८ प्रतिशत थियो।',evidence_ids:['a']}]},['a'],[],'कर्जा २ खर्ब विस्तार भएको छ।'),/COURT_UNSUPPORTED_NUMERIC/);
 assert.throws(()=>validateCourtStage(stage,{rounds:[{stage:'opening',text_ne:near,evidence_ids:['a']}]},['a'],[{text_ne:base}], 'कर्जा २ खर्ब विस्तार भएको छ।'),/COURT_STAGE_REPEAT/);
});
