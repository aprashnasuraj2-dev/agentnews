import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,enterConsciousnessMission,CONSCIOUSNESS_MISSION,validateDecision,validatePage,validateBlock,applyDecision,publicWorkshop,actorFor,isWorkshopTick,CREW,type WorkshopState} from '../lib/workshop.js';
const at=Date.parse('2026-12-22T02:10:00Z');
const page={title:'An independent experiment',summary:'Explore an idea with a useful interactive conversion.',language:'en',blocks:[{kind:'paragraph',text:'A metre is one hundred centimetres.'},{kind:'converter',title:'Length converter',factor:100,from:'m',to:'cm'}]};
const step=(s:WorkshopState,d:unknown,actor:string)=>applyDecision(s,validateDecision(d,s,actor),{actor,at,credit:'mock / offline'});
const more=[{kind:'paragraph',text:'A narrow research question with a competing explanation.'},{kind:'paragraph',text:'A controlled experiment would compare these alternatives.'},{kind:'paragraph',text:'This is a proposed protocol, not an observed result.'}];
const draft=(s:WorkshopState,actor:string)=>step(step(s,{action:'draft',page,complete:false,memory:'First draft slice'},actor),{action:'append',blocks:more,complete:true,memory:'Reviewed limitations'},actor);
test('independent plan, draft, review and public creation',()=>{
 let s=step(initialState(),{action:'create',slug:'test-project',goal:'Try an educational tool',memory:'Plan a converter'},'kavi');
 assert.equal(publicWorkshop(s).pages.length,0);
 s=draft(s,'lekhak');
 assert.equal(publicWorkshop(s).pages.length,0);
 assert.throws(()=>step(s,{action:'review',verdict:'approve',memory:'Looks good'},'lekhak'));
 s=step(s,{action:'review',verdict:'approve',memory:'Checked the math'},'tathya');
 assert.equal(publicWorkshop(s).pages[0].id,'test-project');
 assert.equal(publicWorkshop(s).pages[0].blocks[1].kind,'converter');
 assert.equal(s.active,null);assert.equal(s.memory.length,4);
 s=step(s,{action:'retire',target:'test-project',goal:'Temporarily reorganize the site',memory:'Keep recoverable'},'aalochak');
 s=step(s,{action:'draft',memory:'Retire this item'},'kavi');
 s=step(s,{action:'review',verdict:'approve',memory:'Approved retirement'},'tathya');
 assert.equal(publicWorkshop(s).pages.length,0);assert.equal(s.pages.length,1);
 s=step(s,{action:'restore',target:'test-project',goal:'Restore useful resources',memory:'Reconsidered visibility'},'aalochak');
 s=step(s,{action:'draft',memory:'Restore the old page'},'kavi');
 s=step(s,{action:'review',verdict:'approve',memory:'Approved restoration'},'tathya');
 assert.equal(publicWorkshop(s).pages.length,1);
});
test('review can return draft with feedback and preserve memory',()=>{
 let s=step(initialState(),{action:'create',slug:'original-work',goal:'Build an original work',memory:'Plan saved'},'kavi');
 s=draft(s,'lekhak');
 s=step(s,{action:'review',verdict:'revise',memory:'Improve the explanation before publishing'},'tathya');
 assert.equal(s.active?.phase,'draft');assert.equal(s.active?.feedback,'Improve the explanation before publishing');assert.equal(publicWorkshop(s).pages.length,0);
});
test('can change site language, layout and title after review',()=>{
 let s=step(initialState(),{action:'site',goal:'Change the identity and language',memory:'New Japanese design'},'lekhak');
 const home={title:'思考の庭',intro:'創造的な考えが集まる場所です。',language:'ja',layout:'list',featured:[],archive:'compact'};
 s=step(s,{action:'draft',home,memory:'New site identity'},'kavi');
 s=step(s,{action:'review',verdict:'approve',memory:'Validated the new design'},'tathya');
 assert.equal(s.home.language,'ja');assert.equal(s.home.title,home.title);
});
test('reject scripts, unknown keys, unsafe destinations and malformed tools',()=>{
 assert.throws(()=>validatePage({...page,script:'alert(1)'}));
 assert.throws(()=>validatePage({...page,summary:'<script>Bad HTML content</script>'}));
 assert.throws(()=>validatePage({...page,summary:'Visit https://untrusted.example to see more'}));
 assert.throws(()=>validateBlock({kind:'converter',title:'Converter',factor:Infinity,from:'m',to:'cm'}));
 assert.throws(()=>validateBlock({kind:'quiz',title:'Question?',items:['a','b'],answer:2,text:'Explanation'}));
});
test('216 possible slots per day; each member gets exactly one slot every hour',()=>{
 const start=Date.parse('2026-12-22T00:00:00Z');
 const ticks=Array.from({length:24*60},(_,i)=>start+i*60000).filter(isWorkshopTick);
 assert.equal(ticks.length,216);
 for(let h=0;h<24;h++){const hour=ticks.filter(x=>Math.floor((x-start)/3600000)===h);assert.deepEqual(hour.map(actorFor),[...CREW]);}
});
test('a creator whose draft still awaits review can use their next slot to reflect, not self-publish',()=>{
 let s=step(initialState(),{action:'create',slug:'reflection-project',goal:'Build an original tool',memory:'Plan saved'},'kavi');
 s=draft(s,'lekhak');
 s=step(s,{action:'reflect',memory:'Preserved next project ideas'},'lekhak');
 assert.equal(s.active?.phase,'review');assert.equal(publicWorkshop(s).pages.length,0);
 s=step(s,{action:'review',verdict:'approve',memory:'Independent review'},'tathya');
 assert.equal(publicWorkshop(s).pages.length,1);
});

test('a long creation can resume over several compact draft slices without publishing unfinished work',()=>{
 let s=step(initialState(),{action:'create',slug:'long-project',goal:'Build a long creative project',memory:'First plan'},'kavi');
 s=step(s,{action:'draft',page:{...page,blocks:page.blocks.slice(0,1)},complete:false,memory:'First slice'},'lekhak');
 assert.equal(s.active?.phase,'draft');assert.equal(publicWorkshop(s).pages.length,0);
 s=step(s,{action:'append',blocks:[page.blocks[1],...more.slice(0,2)],complete:false,memory:'Second slice'},'aalochak');
 s=step(s,{action:'append',blocks:[more[2]],complete:true,memory:'Final slice'},'aalochak');
 assert.equal(s.active?.phase,'review');assert.equal(publicWorkshop(s).pages.length,0);
 s=step(s,{action:'review',verdict:'approve',memory:'Completed independent review'},'tathya');
 assert.equal(publicWorkshop(s).pages[0].blocks.length,5);
});

test('mission migration is idempotent and preserves archived pages and memory',()=>{
 const old={...initialState(),mission:undefined,version:23};
 const next=enterConsciousnessMission(old);assert.equal(next.version,24);assert.equal(next.mission,CONSCIOUSNESS_MISSION);assert.equal(next.pages,old.pages);assert.equal(next.memory,old.memory);assert.equal(enterConsciousnessMission(next),next);assert.equal(publicWorkshop(next).mission,CONSCIOUSNESS_MISSION);
});
test('one-call school essay cannot be marked complete',()=>{
 const s=step(initialState(),{action:'create',slug:'consciousness-probe',goal:'Distinguish behavior from experience',memory:'Plan selected'},'kavi');
 assert.throws(()=>step(s,{action:'draft',page,complete:true,memory:'Premature completion'},'lekhak'));
 const partial=step(s,{action:'draft',page,complete:false,memory:'Draft started'},'lekhak');
 assert.throws(()=>step(partial,{action:'append',blocks:more.slice(0,1),complete:true,memory:'Too short'},'tathya'));
});

const network={weights:[[1,0],[0,1]],bias:[0,0],steps:1,clamp:{node:0,value:0}};
test('actual computational experiment is saved separately from articles and reviewed by another agent',()=>{
 const s=step(initialState(),{action:'experiment',slug:'identity-network',hypothesis:'Clamping a node reduces final-state diversity.',prediction:'The intervention will halve the number of final states.',spec:network,memory:'Record prediction before measurement'},'kavi');
 assert.equal(s.active,null);assert.equal(s.pages.length,0);assert.equal(s.experiments?.[0].result.baseline.distinctFinalStates,4);assert.equal(s.experiments?.[0].result.intervention.distinctFinalStates,2);assert.equal(publicWorkshop(s).experiments?.length,0);
 assert.throws(()=>step(s,{action:'review_experiment',target:'identity-network',verdict:'approve',memory:'Self review'},'kavi'));
 const r=step(s,{action:'review_experiment',target:'identity-network',verdict:'approve',memory:'Prediction matches toy model; not proof of experience'},'tathya');
 assert.equal(publicWorkshop(r).experiments?.[0].reviewer,'tathya');assert.equal(publicWorkshop(r).experiments?.[0].status,'reviewed');
 assert.throws(()=>step(s,{action:'experiment',slug:'identity-network',hypothesis:'Clamping reduces final-state diversity.',prediction:'The intervention reduces the number of final states.',spec:network,memory:'Duplicate ID'},'lekhak'));
 assert.throws(()=>step(initialState(),{action:'experiment',slug:'invented-numbers',hypothesis:'Clamping reduces final-state diversity.',prediction:'The intervention reduces the number of final states.',spec:network,result:{invented:123},memory:'Fabricated result'},'lekhak'));
});
