import test from 'node:test';
import assert from 'node:assert/strict';
import {kathmanduPoemDate,themes,moods} from '../lib/literature';
import {poems,getTodayPoem,getNextPoem,queryPoems,createPoemApi,poemReleaseTime} from '../fixtures/poem-fixtures';
import {stories} from '../lib/data/stories';

const today=Date.parse('2026-12-15T12:00:00+05:45');
test('14 unique original demo records, aligned translations, valid story references',()=>{
  assert.equal(poems.length,14);
  assert.equal(new Set(poems.map(p=>p.id)).size,14);
  assert.equal(new Set(poems.map(p=>p.date)).size,14);
  assert.equal(new Set(poems.map(p=>p.linesNe.join('\n'))).size,14);
  for(const p of poems){
    assert.equal(p.isDemo,true);
    assert.ok(themes.includes(p.theme));assert.ok(moods.includes(p.mood));
    assert.match(p.titleNe,/[\u0900-\u097f]/);
    assert.ok(p.linesNe.filter(Boolean).length>=8);
    const translation=p.linesEn;
    if(translation){
      assert.equal(p.linesNe.length,translation.length);
      p.linesNe.forEach((line,i)=>assert.equal(Boolean(line),Boolean(translation[i])));
    }
    for(const id of p.inspiredByStoryIds)assert.ok(stories.some(s=>s.id===id));
  }
});
test('one daily publication at Kathmandu midnight; no silent rotation',()=>{
  const before=Date.parse('2026-12-15T18:14:59Z'),after=before+1000;
  assert.equal(kathmanduPoemDate(before),'2026-12-15');
  assert.equal(kathmanduPoemDate(after),'2026-12-16');
  assert.equal(getTodayPoem(before)?.id,'kavi-08');
  assert.equal(getTodayPoem(after)?.id,'kavi-09');
  assert.equal(poemReleaseTime(getNextPoem(before)!),after);
  assert.equal(getTodayPoem(Date.parse('2026-12-22T12:00:00+05:45')),null);
  assert.equal(getNextPoem(Date.parse('2026-12-22T12:00:00+05:45')),null);
});
test('archive excludes future and today, filters and paginates',()=>{
  assert.equal(queryPoems({},today).total,7);
  assert.equal(queryPoems({page:2,pageSize:3},today).items.length,3);
  assert.equal(queryPoems({date:'2026-12-08'},today).items[0].id,'kavi-01');
  assert.equal(queryPoems({date:'2026-12-21'},today).total,0);
  assert.ok(queryPoems({theme:'nature',mood:'solemn'},today).items.every(p=>p.theme==='nature'&&p.mood==='solemn'));
  assert.equal(queryPoems({ids:['kavi-08']},today).items[0].id,'kavi-08');
});
test('mock endpoints reject cancellation and future detail access',async()=>{
  const api=createPoemApi(()=>today);
  assert.equal((await api.today())?.id,'kavi-08');
  assert.equal(await api.byId('kavi-14'),null);
  assert.equal(await api.byId('missing'),null);
  const controller=new AbortController();controller.abort();
  await assert.rejects(api.archive({},controller.signal),{name:'AbortError'});
});
