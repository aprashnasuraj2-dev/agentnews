import test from 'node:test';
import assert from 'node:assert/strict';
import {formatNepalPublication} from '../lib/article-meta';
import {shortStoryPath} from '../lib/social-preview.js';
// @ts-expect-error Worker JS module
import {articleRedirect,redirectArticleRequest} from '../worker/story-links.js';
// @ts-expect-error Worker JS module
import {publicProjection} from '../worker/public-projection.js';
// @ts-expect-error Worker JS module
import {meaningChangingTranslation} from '../worker/editorial.js';
// @ts-expect-error Worker JS module
import {parseFeed} from '../worker/rss.js';

test('old short URLs and prior release URLs resolve to the exact article ID',()=>{
 const id='313d9396a4bac50b800b';
 assert.equal(articleRedirect('/n/'+id),'/ne/story/read/?id=story_'+id);
 assert.equal(articleRedirect('/e/'+id+'/'),'/en/story/read/?id=story_'+id);
 assert.equal(articleRedirect('/n/not-an-id'),null);
 assert.equal(articleRedirect('/f/national'),'/en/story/launch-national/');
 const legacy='story_release_20261216_politics_1';
 assert.equal(articleRedirect('/ne/story/'+legacy+'/'),'/ne/story/read/?id='+legacy);
 assert.equal(shortStoryPath({id:legacy},'en'),'/en/story/read/?id='+legacy);
 assert.equal(redirectArticleRequest(new Request('https://example.test/n/'+id)).headers.get('location'),'/ne/story/read/?id=story_'+id);
});

test('Nepal publication clock crosses midnight at the correct minute',()=>{
 const date='2026-12-15T18:30:00.000Z';
 assert.match(formatNepalPublication(date,'en',false),/16 December 2026.*00:15/);
 assert.match(formatNepalPublication(date,'ne',true),/००:१५/);
});

test('public footprint only shows a publisher article model, never execution metadata',()=>{
 const data={story:{id:'story_abc',headline_ne:'समाचार',published_at:1797360000,provider:'groq',model:'openai/gpt-oss-120b',api_key:'redact',receipt:'redact'},events:[{id:1,model:'hidden',provider:'hidden'}]};
 assert.deepEqual(publicProjection(data),{story:{id:'story_abc',headline_ne:'समाचार',published_at:1797360000,editorial_credit:'Groq / openai/gpt-oss-120b'},events:[{id:1}]});
 assert.equal(publicProjection({...data.story,model:'private: credential !'}).editorial_credit,undefined);
 assert.equal(publicProjection({...data.story,model:null,editorial_credit:'untrusted'}).editorial_credit,undefined);
 assert.equal(publicProjection({...data.story,provider:'editorial-repair',model:'recorded-model'}).editorial_credit,'Editorial revision / recorded-model');
});

test('blocks known translation errors without blocking their accurate versions',()=>{
 const sources=[{title:'Arrest amid anti-gang operation',snippet:'Police seek extradition.'}];
 assert.equal(meaningChangingTranslation({summary_ne:'एनजीओ विरोधी अभियान चल्यो।'},sources),true);
 assert.equal(meaningChangingTranslation({simple_ne:'व्यक्तिको निर्यात खोजिएको छ।'},sources),true);
 assert.equal(meaningChangingTranslation({summary_ne:'आपराधिक गिरोहविरुद्ध कारबाही चल्यो। अधिकारीहरूले प्रत्यर्पण खोजिरहेका छन्।'},sources),false);
});

test('uses fuller text already supplied by the publisher RSS feed',()=>{
 const [row]=parseFeed('<rss><item><title>Publisher report</title><link>https://example.test/story</link><description>Brief</description><content:encoded><![CDATA[<p>Full publisher context.</p>]]></content:encoded></item></rss>');
 assert.equal(row.snippet,'Full publisher context.');
});
