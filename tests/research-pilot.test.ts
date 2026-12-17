import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {assemblePaper,readIteration} from '../worker/research-pilot.js';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {purposeRouteAllowed} from '../worker/providers.js';

test('only NVIDIA can perform research inference',()=>{
 assert.equal(purposeRouteAllowed('research_pilot',{platform:'nvidia'}),true);
 assert.equal(purposeRouteAllowed('research_pilot',{platform:'groq'}),false);
});
test('an open-ended iteration can update chapters or request only trusted series',()=>{
 const x=readIteration('MODE: revision\nSECTION: Jobs and Skills\nMEMO: Replace claim\nNEXT_EVIDENCE: JOBS\n---\n# Jobs\nNew research');
 assert.equal(x.section,'jobs-and-skills');assert.equal(x.kind,'revision');assert.equal(x.nextEvidence,'JOBS');assert.equal(x.body,'# Jobs\nNew research');
 assert.equal(readIteration('MODE: research\nNEXT_EVIDENCE: https://example.org\n---\nUseful finding.').nextEvidence,'');
 assert.equal(readIteration('A short evidence note survives.').body,'A short evidence note survives.');
 assert.match(assemblePaper([{...x,model:'nvidia/test'}],null,[{id:'S1',title:'Primary evidence',url:'https://example.org'}]),/Private working draft[\s\S]+New research[\s\S]+Primary evidence/);
});
