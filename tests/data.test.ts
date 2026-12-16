import test from 'node:test';
import assert from 'node:assert/strict';
import {stories} from '../lib/data/stories';
import {outlets} from '../lib/data/outlets';
import {categories} from '../lib/types';
import {api} from '../lib/api';
import {queryStories} from '../fixtures/news-fixtures';
test('42 unique bilingual fictional stories, 3 per category',()=>{assert.equal(stories.length,42);assert.equal(new Set(stories.map(s=>s.id)).size,42);for(const category of categories)assert.equal(stories.filter(s=>s.category===category).length,3);for(const s of stories){assert.equal(s.demo,true);for(const x of [s.headline,s.summary,s.analysis,s.missing,s.impact]){assert.ok(x.en.length>5);assert.match(x.ne,/[\u0900-\u097f]/)}for(const source of s.sources)assert.ok(outlets.some(o=>o.id===source.outletId));for(const claim of s.claims)for(const id of claim.sourceIds)assert.ok(s.sources.some(source=>source.id===id))}});
test('pagination, filters, normalization',()=>{assert.equal(queryStories({category:'tech'}).total,3);assert.equal(queryStories({pageSize:5,page:2}).items.length,5);assert.equal(queryStories({search:'not-a-real-term'}).total,0);assert.ok(queryStories({search:'नेपाली'}).total>0);assert.equal(queryStories({pageSize:0}).pageSize,1)});
test('aborted adapter call rejects',async()=>{const c=new AbortController();c.abort();await assert.rejects(api.stories({},c.signal),{name:'AbortError'})});

test('editorial content stays Nepali in either interface locale',async()=>{
  const {localizeText,text,editorialText}=await import('../lib/types');
  const {funItems}=await import('../lib/data/fun');
  const {cartoons}=await import('../lib/data/cartoons');
  assert.equal(localizeText(text('खोज्नुहोस्','Search'),'en'),'Search');
  assert.equal(localizeText(editorialText('मौलिक नेपाली सामग्री'),'en'),'मौलिक नेपाली सामग्री');
  for(const item of [stories[0].headline,stories[0].analysis,stories[0].sources[0].headline,funItems[0].takes.medium,cartoons[0].title]){
    assert.equal(localizeText(item,'ne'),item.ne);
    assert.equal(localizeText(item,'en'),item.ne);
  }
  assert.equal(queryStories({search:'Open budgets'}).items[0].id,'story-01');
});

test('launch fixtures retain provenance but are excluded from the production feed',async()=>{const {launchStories}=await import('../fixtures/news-fixtures');assert.equal(launchStories.length,14);for(const category of categories){const row=launchStories.find(s=>s.category===category);assert.ok(row?.launch);assert.equal(row.demo,false);assert.ok(row.sources.length>0);assert.ok(row.sources.every(x=>x.url?.startsWith('https://')&&!x.demo));assert.ok(row.analysis.ne.length>100)}const page=await api.stories({category:'tech'});assert.equal(page.items.length,0);assert.equal(await api.story('launch-tech'),null);assert.equal(await api.story('story-01'),null)});
