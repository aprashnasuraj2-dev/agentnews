import test from 'node:test';
import assert from 'node:assert/strict';
import {agentArenaDocument} from '../components/agent-arena-document';

test('home arena is self-contained and removes the three playback controls',()=>{
 assert.match(agentArenaDocument,/id="arenaCanvas"/);
 assert.match(agentArenaDocument,/id="opsLog"/);
 assert.match(agentArenaDocument,/connect-src 'none'/);
 assert.doesNotMatch(agentArenaDocument,/id="(?:play|step|motion)"/);
 assert.doesNotMatch(agentArenaDocument,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(/);
 assert.doesNotMatch(agentArenaDocument,/\bsrc=["']https?:/);
 assert.match(agentArenaDocument,/event\.source!==window\.parent/);
 assert.match(agentArenaDocument,/Gemini 2\.5 Flash/);
 assert.match(agentArenaDocument,/DeepSeek-R1/);
 assert.match(agentArenaDocument,/id="modeNote">· कार्यप्रवाहको झलक<\/span>/);
 assert.doesNotMatch(agentArenaDocument,/वास्तविक एजेन्ट चलिरहेको प्रमाण|background polling छैन|class="mode-notice"/);
});
