import test from 'node:test';
import assert from 'node:assert/strict';
import {readEditorialHandoff,editorialFormat,hasReaderAnalysis} from '../lib/editorial-handoff';
import {mapLiveStory} from '../lib/api';
import {editorialText} from '../lib/types';

const raw={
 decision:'rewrite',change_ne:'निर्णयको मिति र प्रस्तावको मिति छुट्याइयो।',
 reason_ne:'प्रस्तावलाई लागू निर्णय भन्न मिलेन।',uncertainty_ne:'परामर्शको नतिजा बाँकी छ।',
 evidence:[{label:'निर्णय अभिलेख',url:'https://example.org/report'}]
};
test('public story projection keeps a valid review and distinguishes analysis from a brief',()=>{
 const base={id:'story_0123456789abcdef0123',category:'national',headline_ne:'प्रस्ताव खुल्यो',summary_ne:'प्रस्ताव सार्वजनिक भयो।',analysis_ne:'विश्लेषणको अनुच्छेद।',missing_ne:'',impact_ne:''};
 const story=mapLiveStory({...base,editorial_format:'analysis',editorial_handoff:raw});
 assert.equal(story.editorialFormat,'analysis');
 assert.equal(story.editorialHandoff?.decision,'rewrite');
 assert.deepEqual(story.editorialHandoff?.evidence,[{label:'निर्णय अभिलेख',url:'https://example.org/report'}]);
 assert.equal(editorialFormat('article'),'analysis');
 assert.equal(hasReaderAnalysis(story),true);
 assert.equal(hasReaderAnalysis(mapLiveStory({...base,editorial_format:'brief'})),false);
 assert.equal(hasReaderAnalysis({analysis:editorialText('  '),sections:[{heading:'An empty section',body:'  '}]}),false);
});
test('an absent or unsubstantiated verdict is not rendered as approval; unsafe links are dropped',()=>{
 assert.equal(readEditorialHandoff(undefined),undefined);
 assert.equal(readEditorialHandoff({...raw,decision:'passed'}),undefined);
 assert.equal(readEditorialHandoff({...raw,change_ne:' '}),undefined);
 assert.equal(readEditorialHandoff({...raw,reason_ne:''}),undefined);
 const unsafe=[{label:'Script',url:'javascript:alert(1)'},{label:'Credentials',url:'https://a:b@example.org/'}];
 assert.equal(readEditorialHandoff({...raw,evidence:unsafe}),undefined);
 assert.equal(readEditorialHandoff({...raw,decision:'brief',evidence:[]})?.decision,'brief');
 assert.deepEqual(readEditorialHandoff({...raw,evidence:[...unsafe,...raw.evidence,...raw.evidence]})?.evidence,raw.evidence);
});
