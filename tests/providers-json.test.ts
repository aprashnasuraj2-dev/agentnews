import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JavaScript module
import {parseJsonObject} from '../worker/providers.js';

test('model JSON parser preserves valid JSON and repairs only literal controls inside strings',()=>{
 assert.deepEqual(parseJsonObject('{"title_ne":"समाचार","tone":"dry"}'),{title_ne:'समाचार',tone:'dry'});
 const broken='{"title_ne":"शीर्षक","body_ne":"पहिलो पङ्क्ति\nदोस्रो पङ्क्ति","tone":"dry"}';
 assert.deepEqual(parseJsonObject(broken),{title_ne:'शीर्षक',body_ne:'पहिलो पङ्क्ति\nदोस्रो पङ्क्ति',tone:'dry'});
 const escaped='{"title_ne":"शीर्षक","body_ne":"उहाँले \\"हो\\" भन्नुभयो।\nअर्को पङ्क्ति","tone":"dry"}';
 assert.deepEqual(parseJsonObject(escaped),{title_ne:'शीर्षक',body_ne:'उहाँले "हो" भन्नुभयो।\nअर्को पङ्क्ति',tone:'dry'});
 assert.throws(()=>parseJsonObject('{not valid json}'));
});
