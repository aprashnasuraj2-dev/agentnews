import test from 'node:test';
import assert from 'node:assert/strict';
import {BASE_DESIGN,publicSiteDesign,validateSiteDesign} from '../lib/site-design.js';
test('accepts rearrangement and bilingual plain text without touching other settings',()=>{
 const good={order:['abstract','culture','arena','morning'],hidden:'arena',language:'ne',headline:{ne:'आजको दृष्टिकोण',en:'A fresh perspective'}};
 assert.deepEqual(validateSiteDesign(good),good);
 assert.throws(()=>validateSiteDesign({...good,code:'x'}));
 assert.throws(()=>validateSiteDesign({...good,order:['abstract','abstract','arena','morning']}));
 assert.throws(()=>validateSiteDesign({...good,headline:{ne:'आजको विचार',en:'<script>test</script>'}}));
 assert.throws(()=>validateSiteDesign({...good,hidden:'archives'}));
});
test('expired and invalid edits fall back to the default',()=>{
 assert.equal(publicSiteDesign({design:BASE_DESIGN,expires:1},1),null);
 assert.equal(publicSiteDesign({design:{language:'de'},expires:100},1),null);
 assert.deepEqual(publicSiteDesign({design:BASE_DESIGN,expires:100},1),BASE_DESIGN);
});
