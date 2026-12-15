import test from 'node:test';import assert from 'node:assert/strict';
// @ts-expect-error Worker JS module
import {shareMetadata} from '../worker/story-share.js';
test('shared story metadata uses escaped story-specific headline and canonical URL',()=>{const html=shareMetadata({headline_ne:'नेपाल "समाचार" <script>',summary_ne:'A & B'},'https://example.org/ne/story/read?id=story_1');assert.ok(html.includes('नेपाल &quot;समाचार&quot; &lt;script&gt;'));assert.ok(html.includes('A &amp; B'));assert.ok(html.includes('property="og:url"'));assert.ok(!html.includes('<script>'))});
