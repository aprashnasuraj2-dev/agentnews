import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JavaScript module
import {honorificViolation,assertPublicNepali,repairPublicNepali,repairNewsroomLexicon,editorialPurpose,NEPALI_EDITORIAL_POLICY} from '../worker/nepali-editorial.js';
// @ts-expect-error Worker JavaScript module
import {unsupportedNumericTokens} from '../worker/editorial.js';

test('detect explicit low-register verbs for human subjects',()=>{
 for(const s of ['राष्ट्रपतिले संसद् अधिवेशन बोलायो।','राष्ट्रपति रामचन्द्र पौडेलले अधिवेशन बोलायो।','प्रधानमन्त्रीले भन्यो।','मन्त्रीले निर्णय गर्‍यो।','उहाँले बतायो।'])assert.equal(honorificViolation(s),true,s);
});
test('respectful people, institutional verbs and quoted sources remain valid',()=>{
 for(const s of ['राष्ट्रपतिले अधिवेशन आह्वान गर्नुभयो।','राष्ट्रपति पौडेलले आह्वान गर्नुभएको छ।','सरकारले निर्णय गर्‍यो।','दलहरूले माग गरे।','राष्ट्रपतिले सरकारले निर्णय गर्‍यो भन्नुभयो।','स्रोतले “राष्ट्रपतिले बोलायो” लेखेको थियो।'])assert.equal(honorificViolation(s),false,s);
});
test('editorial admission repairs nested prose while preserving exact excerpts',()=>{
 const value={claims:[{text_ne:'राष्ट्रपतिले बोलायो'}],opening:{text_ne:'प्रधानमन्त्रीले भन्यो'},evidence:[{excerpt:'राष्ट्रपतिले बोलायो'}]};
 const repaired=repairPublicNepali(structuredClone(value));
 assert.equal(repaired.claims[0].text_ne,'राष्ट्रपतिले आह्वान गर्नुभयो');
 assert.equal(repaired.opening.text_ne,'प्रधानमन्त्रीले भन्नुभयो');
 assert.equal(repaired.evidence[0].excerpt,'राष्ट्रपतिले बोलायो');
 const admitted=assertPublicNepali(structuredClone(value));
 assert.equal(admitted.claims[0].text_ne,'राष्ट्रपतिले आह्वान गर्नुभयो');
 assert.equal(admitted.opening.text_ne,'प्रधानमन्त्रीले भन्नुभयो');
 assert.equal(admitted.evidence[0].excerpt,'राष्ट्रपतिले बोलायो');
 assert.ok(editorialPurpose('court:judge'));assert.ok(editorialPurpose('poem'));assert.equal(editorialPurpose('qualification'),false);assert.ok(NEPALI_EDITORIAL_POLICY.includes('९८ प्रतिशत'));
});


test('numeric provenance rejects invented public dates and amounts',()=>{
 const evidence='Public Pro waitlist uses AI. G20 leaders met in 2026. रकम १ खर्ब ९६ अर्ब।';
 assert.deepEqual(unsupportedNumericTokens({headline_ne:'पब्लिक प्रो २०२७ मा सार्वजनिक हुन्छ',summary_ne:'',analysis_ne:'',missing_ne:'',impact_ne:'',simple_ne:'',claims:[]},evidence),['2027']);
 assert.deepEqual(unsupportedNumericTokens({headline_ne:'जी२० छलफल २०२६ मा भयो',summary_ne:'रकम १ खर्ब ९६ अर्ब',analysis_ne:'',missing_ne:'',impact_ne:'',simple_ne:'',claims:[]},evidence),[]);
 assert.deepEqual(unsupportedNumericTokens({headline_ne:'समाचार',summary_ne:'',analysis_ne:'लागत ९८ प्रतिशत बढ्यो',missing_ne:'',impact_ne:'',simple_ne:'',claims:[]},evidence),['98']);
 assert.deepEqual(unsupportedNumericTokens({headline_ne:'समाचार',summary_ne:'९० हजार घटना उल्लेख छन्',analysis_ne:'',missing_ne:'',impact_ne:'',simple_ne:'',claims:[]},'over 90,000 cases were reported'),[]);
 assert.deepEqual(unsupportedNumericTokens({headline_ne:'समाचार',summary_ne:'१.६९ अर्ब रुपैयाँ',analysis_ne:'',missing_ne:'',impact_ne:'',simple_ne:'',claims:[]},'Rs1.69 billion'),[]);
 assert.deepEqual(unsupportedNumericTokens({headline_ne:'समाचार',summary_ne:'९० प्रतिशत बढ्यो',analysis_ne:'',missing_ne:'',impact_ne:'',simple_ne:'',claims:[]},'90,000 cases'),['90']);
});

test('newsroom lexicon normalizes common English and Hindi calques without touching evidence fields',()=>{
 assert.equal(repairNewsroomLexicon('G20मा एनर्जी एवँ AI को बाजार बारे'), 'जी–२० मा ऊर्जा र एआईको बजार बारे');
 const x=repairPublicNepali({summary_ne:'वैश्विक एनर्जी बाजारमा निवेशको संभावना',evidence:[{excerpt:'G20 Energy AI market'}]});
 assert.equal(x.summary_ne,'विश्वव्यापी ऊर्जा बजारमा लगानीको सम्भावना');
 assert.equal(x.evidence[0].excerpt,'G20 Energy AI market');
});
