import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JavaScript module
import {honorificViolation,assertPublicNepali,repairPublicNepali,editorialPurpose,NEPALI_EDITORIAL_POLICY} from '../worker/nepali-editorial.js';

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
