import test from 'node:test';import assert from 'node:assert/strict';
// @ts-expect-error Worker JS module
import {shareMetadata} from '../worker/story-share.js';
test('shared story metadata uses escaped story-specific headline and canonical URL',()=>{const html=shareMetadata({headline_ne:'नेपाल "समाचार" <script>',summary_ne:'A & B'},'https://example.org/ne/story/read?id=story_1');assert.ok(html.includes('नेपाल &quot;समाचार&quot; &lt;script&gt;'));assert.ok(html.includes('A &amp; B'));assert.ok(html.includes('property="og:url"'));assert.ok(!html.includes('<script>'))});

test('short social alias, crawlable reader URL and accessible preview agree on one story',()=>{const canonical='https://nepaliaiagent.pages.dev/en/story/read/?id=story_313d9396a4bac50b800b';const html=shareMetadata({id:'story_313d9396a4bac50b800b',headline_ne:'जनस्वास्थ्य',summary_ne:'परीक्षण',published_at:1760000000},canonical);assert.ok(html.includes('property="og:url" content="https://nepaliaiagent.pages.dev/e/313d9396a4bac50b800b"'));assert.ok(html.includes('rel="canonical" href="'+canonical+'"'));assert.ok(html.includes('property="og:locale" content="ne_NP"'));assert.ok(html.includes('name="twitter:image:alt" content="सांकेतिक सम्पादकीय चित्र: जनस्वास्थ्य"'));assert.ok(html.includes('article:published_time'))});

test('article previews identify the publication as NepaliAiAgent',()=>{
 const html=shareMetadata({headline_ne:'समाचार'},'https://nepaliaiagent.pages.dev/ne/story/read/?id=story_1');
 assert.ok(html.includes('<title>समाचार | NepaliAiAgent</title>'));
 assert.ok(html.includes('property="og:site_name" content="NepaliAiAgent"'));
});
