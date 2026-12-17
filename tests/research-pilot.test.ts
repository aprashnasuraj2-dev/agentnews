import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {assemblePaper,parseResearchSection,researchPlan} from '../worker/research-pilot.js';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {purposeRouteAllowed} from '../worker/providers.js';

test('research plan is bounded and NVIDIA-only',()=>{
 assert.equal(researchPlan.at(-1)[0],174);
 assert.equal(purposeRouteAllowed('research_pilot',{platform:'nvidia'}),true);
 assert.equal(purposeRouteAllowed('research_pilot',{platform:'groq'}),false);
});
test('rejects short or unknown-source sections and assembles a private paper',()=>{
 const m='MEMO: A durable summary writes a compact account of the main evidence and counterargument.\n\n';
 const body='Observed and projected data are not interchangeable. [S1] '.repeat(110);
 assert.throws(()=>parseResearchSection(m+'Short [S1]', ['S1'],'jobs'),/depth/);
 assert.throws(()=>parseResearchSection(m+body.replaceAll('[S1]','[S2]'), ['S1'],'jobs'),/citation/);
 const row={key:'jobs',model:'nvidia/test',...parseResearchSection(m+body,['S1'],'jobs')};
 assert.match(assemblePaper([row],[{id:'S1',title:'Primary source',url:'https://example.org'}]),/Private working paper[\s\S]+Primary source[\s\S]+nvidia\/test/);
});
