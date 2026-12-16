import test from 'node:test';
import assert from 'node:assert/strict';
import {articleEditionUrl,correctionReportUrl,readerStoryGroups,safeReaderSource,sameReportEvent} from '../lib/reader-trust';
import {editorialText,type Story} from '../lib/types';
// @ts-expect-error Worker module deliberately has no declaration file.
import {projectCorrections} from '../worker/public-corrections.js';
import {mapLiveStory} from '../lib/api';

const build=(id:string,headline:string,date='2026-12-16T06:00:00Z',url?:string):Story=>({
 id,category:'health',headline:editorialText(headline),date,demo:false,
 summary:editorialText(''),analysis:editorialText(''),missing:editorialText(''),impact:editorialText(''),simple:editorialText(''),
 readMinutes:1,framing:0,confidence:0,sourcing:0,controversy:0,claims:[],entities:[],
 sources:url?[{id:'src',url,outletId:'test',headline:editorialText(''),frame:editorialText(''),publishedAt:date,demo:false}]:[]
});
test('reader keeps a stable story ID across interface languages',()=>{
 assert.equal(articleEditionUrl('/ne/story/read/','en','story_0123456789abcdef0123'),'/en/story/read/?id=story_0123456789abcdef0123');
 assert.equal(articleEditionUrl('/en/story/read/','ne','javascript:alert(1)'),'/ne/story/read/');
 assert.equal(articleEditionUrl('/ne/','en'),'/en/');
});
test('error reporting prefills a private email draft with public story metadata only',()=>{
 const story=build('story_0123456789abcdef0123','सार्वजनिक स्वास्थ्य');
 const u=new URL(correctionReportUrl(story,'ne'));
 assert.equal(u.protocol,'mailto:');
 assert.equal(u.pathname,'aprashna.suraj@gmail.com');
 assert.equal(u.searchParams.get('subject'),'समाचार सुधार: सार्वजनिक स्वास्थ्य');
 assert.match(u.searchParams.get('body')||'',/nepaliaiagent\.pages\.dev\/n\/0123456789abcdef0123/);
 assert.match(u.searchParams.get('body')||'',/व्यक्तिगत वा गोप्य जानकारी नराख्नुहोस्/);
 assert.equal(u.searchParams.get('assignees'),null);
 assert.equal(correctionReportUrl({...story,id:'invalid'},'en'),'mailto:aprashna.suraj@gmail.com');
});
test('correction projection omits internal reasons and credential-like text while preserving exact changes',()=>{
 const before={headline_ne:'पहिलेको शीर्षक',summary_ne:'अघिल्लो विवरण',analysis_ne:'api_key: never-publish',provider:'internal',claims:[{text_ne:'पुरानो दाबी'}]};
 const after={...before,headline_ne:'सच्याइएको शीर्षक',analysis_ne:'सार्वजनिक विश्लेषण',claims:[{text_ne:'सच्याइएको दाबी'}]};
 const rows=projectCorrections([{id:1,created_at:1797405012,reason:'private operational note',before_json:JSON.stringify(before),after_json:JSON.stringify(after)}]);
 assert.deepEqual(rows,[{id:1,created_at:1797405012,changes:[{field:'headline',before:'पहिलेको शीर्षक',after:'सच्याइएको शीर्षक',excerpt:false},{field:'claim',before:'पुरानो दाबी',after:'सच्याइएको दाबी',excerpt:false}]}]);
 assert.equal(projectCorrections([{id:1,created_at:1,before_json:'invalid',after_json:'invalid'}])[0].changes.length,0);
 const prefix='एउटै अनुच्छेद '.repeat(350);
 const excerpt=projectCorrections([{id:1,created_at:1,before_json:JSON.stringify({analysis_ne:prefix+'गलत शब्द।'}),after_json:JSON.stringify({analysis_ne:prefix+'सच्याइएको शब्द।'})}])[0].changes[0];
 assert.equal(excerpt.excerpt,true);
 assert.match(excerpt.before,/गलत शब्द।$/u);
 assert.match(excerpt.after,/सच्याइएको शब्द।$/u);
});
test('reader keeps separate developments while suppressing repetitious related cards',()=>{
 const current=build('a','निजी अस्पतालमा ओपिडी शुल्क वृद्धि');
 const earlier=build('b','शुल्क वृद्धि: निजी अस्पतालमा ओपिडी सेवाको नयाँ दर','2026-12-16T05:00:00Z');
 const first=build('c','शुक्रराज ट्रपिकल सरुवा रोग अस्पतालमा स्वास्थ्य अभिलेख डिजिटल');
 const second=build('d','शुक्रराज ट्रपिकल सरुवा रोग अस्पतालमा विद्युतीय स्वास्थ्य अभिलेख प्रणाली विस्तार');
 const unrelated=build('e','स्वास्थ्य बिमा सेवा लिन राष्ट्रिय परिचयपत्र अनिवार्य');
 const grouped=readerStoryGroups(current,[current,first,second,earlier,unrelated]);
 assert.deepEqual(grouped.timeline.map(x=>x.id),['b']);
 assert.deepEqual(grouped.related.map(x=>x.id),['c','e']);
 assert.equal(sameReportEvent(build('f','अर्कै शीर्षक',undefined,'https://report.example/?p=3'),build('g','बेग्लै शीर्षक',undefined,'https://report.example/?p=4')),false);
 assert.equal(sameReportEvent(build('h','अर्कै शीर्षक',undefined,'https://report.example/news?utm_source=email'),build('i','नयाँ शीर्षक',undefined,'https://report.example/news')),true);
 assert.equal(safeReaderSource({url:'javascript:alert(1)'} as Story['sources'][number]),null);
});
test('maps cached editorial confidence evidence without changing publication time or credit',()=>{
 const story=mapLiveStory({id:'story_0123456789abcdef0123',headline_ne:'सूचना',summary_ne:'विवरण',analysis_ne:'विश्लेषण',missing_ne:'छुटेको तथ्य',impact_ne:'',category:'health',published_at:1797404000,updated_at:1797404012,editorial_format:'brief',corroborated_claim_count:1,editorial_credit:'Groq / openai/gpt-oss-120b',source_count:2,status:'corrected',
  sources:[{article_id:'a',outlet_name:'Source A',url:'https://example.org/source'}],
  claims:[{id:'c',evidence:[{article_id:'a'}]}],corrections:[{id:1,created_at:1797404012,changes:[{field:'headline',before:'Before',after:'After'}]}]});
 assert.equal(story.date,new Date(1797404000000).toISOString());
 assert.equal(story.editorialCredit,'Groq / openai/gpt-oss-120b');
 assert.deepEqual(story.claims[0].sourceIds,['a']);
 assert.equal(story.corrected,true);
 assert.equal(story.editorialFormat,'brief');
 assert.equal(story.corrections?.[0]?.changes[0]?.after,'After');
});
