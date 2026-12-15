import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Worker JS modules are intentionally untyped.
import {kathmanduDay,followupDebt,accuracy,validateAccountability,validateResolution,predictionContract} from '../worker/accountability.js';
test('Kathmandu day changes at 18:15 UTC',()=>{assert.equal(kathmanduDay(Date.parse('2026-12-15T18:14:59Z')),'2026-12-15');assert.equal(kathmanduDay(Date.parse('2026-12-15T18:15:00Z')),'2026-12-16')});
test('follow-up debt bounded and accuracy excludes unknown',()=>{assert.equal(followupDebt(14),0);assert.equal(followupDebt(47),99);assert.equal(followupDebt(100),100);assert.equal(accuracy(0,0),null);assert.equal(accuracy(2,1),66.7)});
const forecast={forecast_ne:'यस अधिवेशनमा विधेयक पारित हुनेछ।',resolution_rule_ne:'आधिकारिक संसदीय अभिलेखबाट निर्णय गरिनेछ।',reasoning_ne:'प्रकाशित स्रोतअनुसार यो अनुमान गरिएको हो।',probability:60,deadline:'2027-01-01',evidence_ids:['a']};
test('forecast admission rejects invalid dates, invented evidence and confidence',()=>{assert.equal(validateAccountability('prediction',forecast,'2026-12-15',['a']).probability,60);for(const x of [{deadline:'2026-12-15'},{deadline:'2027-02-30'},{deadline:'2027-12-01'},{evidence_ids:['fake']},{probability:100}])assert.throws(()=>validateAccountability('prediction',{...forecast,...x},'2026-12-15',['a']))});
test('court requires eight ordered, distinct adversarial turns and valid source references',()=>{
 const stages=[['for','opening'],['against','opening'],['for','challenge'],['against','answer'],['against','challenge'],['for','answer'],['for','closing'],['against','closing']];
 const rounds=stages.map(([side,stage],i)=>({side,stage,text_ne:'यस प्रस्तावको आधार र त्यसको प्रभावबारे गम्भीर प्रश्न उठ्छ '+i+(stage==='challenge'?'?':'।'),evidence_ids:['a']}));
 const x={motion_ne:'प्रस्तावित नीतिको औचित्यमाथि बहस।',lede_ne:'प्रमाणको आधारमा सार्वजनिक हितबारे कठोर बहस।',judgment_ne:'दुवै पक्षका आधार र सीमालाई तुलना गरियो।',uncertainty_ne:'अझै धेरै प्रश्न अनुत्तरित छन्।',reader_question_ne:'यो निर्णयबाट सबैभन्दा धेरै असर कसलाई पर्छ?',rounds};
 assert.equal(validateAccountability('debate',x,'2026-12-15',['a']).rounds.length,8);
 assert.throws(()=>validateAccountability('debate',{...x,rounds:rounds.slice(0,7)},'2026-12-15',['a']));
 assert.throws(()=>validateAccountability('debate',{...x,rounds:[rounds[1],rounds[0],...rounds.slice(2)]},'2026-12-15',['a']));
 assert.throws(()=>validateAccountability('debate',{...x,rounds:rounds.map((r,i)=>i===2?{...r,text_ne:'प्रश्न नभएको तर लामो निरर्थक वक्तव्य यो हो।'}:r)},'2026-12-15',['a']));
 assert.throws(()=>validateAccountability('debate',{...x,rounds:rounds.map((r,i)=>i===3?{...r,evidence_ids:['fake']}:r)},'2026-12-15',['a']));
});

test('outcome review requires exact excerpts from two independent sources',()=>{
 const sources=[{article_id:'a',outlet_name:'A',source_id:'a',author:'Reuters',url:'https://example.com/a',content_hash:'a',snippet:'The bill passed before the deadline in the official parliamentary record.'},{article_id:'b',outlet_name:'B',source_id:'b',author:'Independent',url:'https://example.com/b',content_hash:'b',snippet:'The parliament approved the bill before the specified date.'}];
 const review={sources};
 const proposal={result:'correct',explanation_ne:'दुवै स्रोतमा परिणामको स्पष्ट प्रमाण उपलब्ध छ।',evidence:[{article_id:'a',excerpt:'The bill passed before the deadline'},{article_id:'b',excerpt:'The parliament approved the bill'}]};
 assert.equal(validateResolution(proposal,review).result,'correct');
 assert.equal(validateResolution({...proposal,evidence:[proposal.evidence[0],{article_id:'b',excerpt:'invented evidence from the report'}]},review),null);
 assert.equal(validateResolution(proposal,{sources:[sources[0],{...sources[1],author:'Reuters'}]}),null);
 assert.equal(validateResolution(null,review),null);
});

test('prediction contract uses actual future dates and exact source IDs; validation names failed fields',()=>{const c=predictionContract('2026-12-15',['a','b']);assert.equal(c.deadlines[0],'2026-12-22');assert.equal(c.deadlines.at(-1),'2027-03-15');assert.deepEqual(c.schema.properties.evidence_ids.items.enum,['a','b']);assert.throws(()=>validateAccountability('prediction',{...forecast,evidence_ids:['fake'],probability:0.5},'2026-12-15',['a']),/INVALID_FORECAST:evidence_ids,probability/)});
