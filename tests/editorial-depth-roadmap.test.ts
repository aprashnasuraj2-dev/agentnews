import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JavaScript module
import {parseFeed, cleanFeedExcerpt} from '../worker/rss.js';
// @ts-expect-error Worker JavaScript module
import {selectIndependentCoverage, corroboratedClaimCount} from '../worker/evidence-selection.js';
// @ts-expect-error Worker JavaScript module
import {assertPublicNepali} from '../worker/nepali-editorial.js';
// @ts-expect-error Worker JavaScript module
import {articleFormat, meaningChangingTranslation, preserveReportedFeeRange, unsupportedNumericTokens, stripUnsupportedNumericSentences} from '../worker/editorial.js';
import {recentLocalServices} from '../lib/local-service';
import type {Story} from '../lib/types';

test('RSS retains the longer supplied body and strips feed chrome and non-content markup',()=>{
 const src='<rss><channel><item><title>अस्पतालको सूचना</title><link>https://example.test/update</link><description>छोटो सामग्री Continue reading “अस्पतालको सूचना”</description><content:encoded><![CDATA[<p>अस्पतालले परामर्श शुल्कको तालिका सार्वजनिक गरेको छ।</p><script>xyz tracker</script><p>तालिकामा विभागअनुसार अलग शुल्क छ।</p>Read more →]]></content:encoded></item></channel></rss>';
 const [x]=parseFeed(src);
 assert.equal(x.snippet,'अस्पतालले परामर्श शुल्कको तालिका सार्वजनिक गरेको छ। तालिकामा विभागअनुसार अलग शुल्क छ।');
 assert.equal(cleanFeedExcerpt('टेकेको पुल बन्द छ। Continue reading "पुल बन्द"'),'टेकेको पुल बन्द छ।');
 assert.equal(parseFeed('<feed><entry><title>Update</title><link rel="self" href="https://example.test/feed"/><link href="https://example.test/story" rel="alternate"/><author><name>Reuters</name><uri>https://example.test/about</uri></author><summary>Publisher evidence</summary></entry></feed>')[0].author,'Reuters');
});

test('multiple republishers or duplicate excerpts do not supply independent corroboration',()=>{
 const a={id:'a',url:'https://news.test/a',author:'Reuters',snippet:'A single original wire report contains several lines of detail concerning a new public works approval announced today.'};
 const b={id:'b',url:'https://other.test/b',author:'Reuters',snippet:'This is a second wire rewrite but remains the same credit.'};
 const c={id:'c',url:'https://clone.test/c',author:'',snippet:a.snippet+' A digest shared this verbatim.'};
 const d={id:'d',url:'https://office.test/d',author:'District office',snippet:'The works decision was recorded in the district board minutes. Meeting members approved it after a review.'};
 const picked=selectIndependentCoverage(a,[b,c,d]);
 const short={...a,author:'',snippet:'Exactly the same short provider excerpt'};
 assert.equal(selectIndependentCoverage(short,[{...c,snippet:short.snippet}]).length,1);
 assert.deepEqual(picked.map((x:{id:string})=>x.id),['a','d']);
 assert.equal(corroboratedClaimCount([{status:'supported',evidence_ids:['a','a','b']},{status:'supported',evidence_ids:['a','d']},{status:'uncertain',evidence_ids:['a','d']}],picked),1);
});

test('publication language gate preserves paragraphs and original quotes; verified long prose is separate from briefs',()=>{
 const first='अस्पतालको शुल्क १३ देखि २७ प्रतिशतसम्म बढेको रिपोर्टमा उल्लेख छ।';
 const second='नयाँ तालिका सार्वजनिक भएको हो कि होइन भन्ने स्पष्ट छैन।';
 const value=assertPublicNepali({summary_ne:first+'\n \n'+second,analysis_ne:'बिरामीको उपचारमा चिकित्सको परामर्श महत्त्वपूर्ण छ।\n\nप्राप्त सूचनाले वास्तविक खर्च देखाउँदैन।',missing_ne:'स्रोतले “चिकित्सको शुल्क” लेखेको छ।'});
 assert.equal(value.summary_ne,first+'\n\n'+second);
 assert.match(value.analysis_ne,/चिकित्सकको/);
 assert.match(value.analysis_ne,/\n\n/);
 assert.match(value.missing_ne,/“चिकित्सको शुल्क”/);
 const x={editorial_action:'publish',summary_ne:first,analysis_ne:second};
 assert.equal(articleFormat('feature',x),'brief');
 const full={...x,summary_ne:first.repeat(7)+'\n\n'+second,analysis_ne:second.repeat(6)+'\n\n'+first};
 assert.equal(articleFormat('standard',full),'article');
 assert.equal(articleFormat('brief',full),'brief');
});

test('OPD headline percentage range is retained and legal status and gender mistranslations are rejected',()=>{
 const title='अस्पतालमा ओपिडी शुल्क १३ देखि २७ प्रतिशतसम्म बढ्यो !';
 const value={summary_ne:'निजी अस्पतालको परामर्श शुल्क बढेको छ।'};
 preserveReportedFeeRange(value,title);
 assert.match(value.summary_ne,/१३ देखि २७ प्रतिशत/);
 assert.equal(stripUnsupportedNumericSentences('शुल्क १३–२७ प्रतिशत बढ्यो।',title),'शुल्क १३–२७ प्रतिशत बढ्यो।');
 assert.equal(unsupportedNumericTokens({summary_ne:'शुल्क ६३–८० प्रतिशत बढ्यो।'},title).length,1);
 const source=[{title:'Young doctor pleads not guilty to Fremantle manslaughter',snippet:'The case concerns a 63-year-old man.'}];
 assert.equal(meaningChangingTranslation({headline_ne:'६३ वर्षीया मृत्युदोषीको आरोप'},source),true);
 assert.equal(meaningChangingTranslation({headline_ne:'डाक्टरले गैरइरादतन हत्याको अभियोग अस्वीकार गर्नुभयो'},source),false);
});

test('Dolakha desk only highlights recent, sourced service coverage directly about the area',()=>{
 const now=Date.parse('2026-12-16T05:00:00Z');
 const story=(id:string,headline:string,changes:Partial<Story>={})=>({id,headline:{ne:headline,en:headline},date:new Date(now).toISOString(),entities:[],summary:{ne:'प्रकाशित जानकारी।',en:''},sources:[{url:'https://example.test/notice'}],...changes} as Story);
 const rows=[story('new','चरिकोटमा सडक मर्मत हुँदै'),story('remote','पोखरामा सडक मर्मत हुँदै'),story('sport','दोलखाको खेलकुद नतिजा'),story('stale','दोलखामा विद्युत् सेवा सुचारु',{date:'2026-12-01T00:00:00Z'}),story('no-source','दोलखामा स्वास्थ्य शिविर',{sources:[]})];
 assert.deepEqual(recentLocalServices(rows,now).map(s=>s.id),['new']);
});
