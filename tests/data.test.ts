import test from 'node:test';
import assert from 'node:assert/strict';
import {stories} from '../lib/data/stories';
import {outlets} from '../lib/data/outlets';
import {categories} from '../lib/types';
import {queryStories,api} from '../lib/api';
test('42 unique bilingual fictional stories, 3 per category',()=>{assert.equal(stories.length,42);assert.equal(new Set(stories.map(s=>s.id)).size,42);for(const category of categories)assert.equal(stories.filter(s=>s.category===category).length,3);for(const s of stories){assert.equal(s.demo,true);for(const x of [s.headline,s.summary,s.analysis,s.missing,s.impact]){assert.ok(x.en.length>5);assert.match(x.ne,/[\u0900-\u097f]/)}for(const source of s.sources)assert.ok(outlets.some(o=>o.id===source.outletId));for(const claim of s.claims)for(const id of claim.sourceIds)assert.ok(s.sources.some(source=>source.id===id))}});
test('pagination, filters, normalization',()=>{assert.equal(queryStories({category:'tech'}).total,3);assert.equal(queryStories({pageSize:5,page:2}).items.length,5);assert.equal(queryStories({search:'not-a-real-term'}).total,0);assert.ok(queryStories({search:'नेपाली'}).total>0);assert.equal(queryStories({pageSize:0}).pageSize,1)});
test('aborted adapter call rejects',async()=>{const c=new AbortController();c.abort();await assert.rejects(api.stories({},c.signal),{name:'AbortError'})});
