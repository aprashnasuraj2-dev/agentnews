import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JS module
import {validatePoem,poemContract,POET_CRAFT} from '../worker/editorial.js';
const lines=['घाम झर्‍यो भत्केको आँगनमा','आमाले मेरो थाल अझै पुछ्नुभयो','ढुङ्गामा छोडेको पाइला पानीले भरियो','ढोका खुल्यो तर कोही भित्र पसेन'];
const draft={title_ne:'घरको उज्यालो',form:'free_verse',inspiration_ne:'खाली घरको एउटा साँझ',poet_note_ne:'मुक्तछन्दले बोलाइ बीचमै रोक्न दियो। ढोकाको बिम्बले अन्तिम हरफको गति थाम्छ।',theme:'loss',mood:'reflective',lines_ne:lines};
test('poetry supports subject-led forms and preserves line order',()=>{
 assert.deepEqual(poemContract().properties.form.enum,['free_verse','ghazal','satire','meditation']);
 assert.deepEqual(validatePoem(draft).lines_ne,lines);
 assert.equal(validatePoem({...draft,form:'satire'}).form,'satire');
 assert.throws(()=>validatePoem({...draft,form:'meditation'}));
 assert.throws(()=>validatePoem({...draft,form:'ghazal'}));
 assert.match(POET_CRAFT,/काफिया.*रदीफ/u);
 assert.match(POET_CRAFT,/तखल्लुस दिइएको भए/u);
});
test('invalid, Roman, punctuated duplicates, and reused recent verse cannot publish',()=>{
 assert.throws(()=>validatePoem({...draft,lines_ne:[...lines,'Roman पाठ']}));
 assert.throws(()=>validatePoem({...draft,lines_ne:[...lines,'अँध्यारो — फेरि']}));
 assert.throws(()=>validatePoem({...draft,lines_ne:[...lines,lines[0]+'।']}));
 assert.throws(()=>validatePoem(draft,[{lines_ne:[lines[2]]}]));
 assert.throws(()=>validatePoem({...draft,lines_ne:[...lines,'']} ));
});