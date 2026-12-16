import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mapLiveStory} from '../lib/api';
import {classifyStoryDesk,geographicLane,newspaperFrontPage} from '../lib/news-edition';
import {categories} from '../lib/types';
import {searchFromUrl,searchToUrl} from '../lib/discovery';

const now=Date.parse('2026-12-16T10:00:00Z');
function story(id:string,headline_ne:string,category:string,age=1){
  return mapLiveStory({id,headline_ne,category,summary_ne:'प्रमाणमा आधारित समाचारको सार।',analysis_ne:'सम्पादकीय विश्लेषण र सन्दर्भ।',missing_ne:'पुष्टि हुन बाँकी।',impact_ne:'',published_at:now/1000-age*3600});
}

test('legacy politics is not silently assigned to Nepal',()=>{
  assert.deepEqual(classifyStoryDesk('politics','कोशी प्रदेशका दुई मन्त्रीले राजीनामा घोषणा गरे'),{category:'national',scope:'nepal'});
  assert.deepEqual(classifyStoryDesk('politics','ट्रम्पले जेलेन्स्कीलाई राष्ट्रपति पद छोड्न आह्वान'),{category:'international',scope:'world'});
  assert.deepEqual(classifyStoryDesk('politics','प्राचीन कलाबारे संसदमा विशेष छलफल'),{category:'politics',scope:'unclassified'});
  assert.deepEqual(classifyStoryDesk('politics','नेपाल र भारतबीच नयाँ सम्झौता'),{category:'politics',scope:'cross-border'});
  assert.deepEqual(classifyStoryDesk('politics','राष्ट्रपतिले संसद बोलाए','world'),{category:'international',scope:'world'});
  assert.equal(geographicLane(story('s','नेपाल र भारतबीच नयाँ सम्झौता','national')),'nepal');
  assert.equal(geographicLane(story('s','नेपाल र भारतबीच नयाँ सम्झौता','politics')),null);
});

test('separate actual leads, every desk, dated archive fallback and zero duplicate placements',()=>{
 const local=story('ne-lead','कोशी प्रदेशका दुई मन्त्रीले राजीनामा घोषणा गरे','politics');
 const world=story('world-lead','ट्रम्पले जेलेन्स्कीलाई राष्ट्रपति पद छोड्न आह्वान','politics');
 const archive=story('health-archive','अस्पतालको सार्वजनिक तथ्यांक','health',120);
 const explicit=story('ne-alt','काठमाडौँमा बस सेवा सञ्चालन','national',2);
 const ambiguous=story('other','मन्त्रालयले मन्त्रिपरिषद् बैठक बोलायो','politics',3);
 const cross=story('cross','नेपाल र भारतबीच नयाँ सम्झौता','economy',3);
 const sample=[local,{...local,id:'copy'},world,archive,explicit,ambiguous,cross,{...explicit,id:'demo',demo:true}];
 const data=newspaperFrontPage(sample,now);
 assert.equal(data.editions[0].lead?.headline.ne,local.headline.ne);
 assert.equal(data.editions[1].lead?.id,world.id);
 assert.deepEqual(data.desks.map(d=>d.category).sort(),[...categories].sort());
 assert.equal(data.desks.find(d=>d.category==='health')?.stories[0].id,archive.id);
 assert.equal(data.desks.find(d=>d.category==='economy')?.stories[0].id,cross.id);
 assert.deepEqual(data.other.map(s=>s.id),[ambiguous.id]);
 const ids=[...data.editions.flatMap(x=>[x.lead?.id,...x.latest.map(s=>s.id)]),...data.desks.flatMap(x=>x.stories.map(s=>s.id)),...data.other.map(s=>s.id)].filter(Boolean);
 assert.equal(ids.length,new Set(ids).size);
 assert.equal(ids.filter(x=>x==='ne-lead'||x==='copy').length,1);
 assert.doesNotMatch(ids.join(','),/demo/);
 assert.equal(newspaperFrontPage([archive],now).editions[0].lead,null);
});

test('geographic search is shareable and rejects invented scope',()=>{
 const query=searchFromUrl('?edition=world&topic=health');
 assert.equal(query.edition,'world');
 assert.match(searchToUrl('https://nepaliaiagent.pages.dev/ne/search/',query),/edition=world/);
 assert.equal(searchFromUrl('?edition=made-up').edition,undefined);
});

test('an opinion of a public event remains visible separately from its straight-news report',()=>{
 const report=story('report','नेपालमा नयाँ सेयर सूचक आरम्भ','economy');
 const opinion=story('opinion','ऋणभन्दा बजार नियमको पारदर्शिता महत्त्वपूर्ण','opinion');
 const source={id:'source',outletId:'media',headline:report.headline,frame:report.summary,publishedAt:report.date,demo:false,url:'https://example.org/shared-report'};
 const edition=newspaperFrontPage([{...report,sources:[source]},{...opinion,sources:[source]}],now);
 assert.equal(edition.editions[0].lead?.id,report.id);
 assert.equal(edition.desks.find(d=>d.category==='opinion')?.stories[0].id,opinion.id);
});


test('an ambiguous legacy headline uses specific reported Nepal context, not publisher language',()=>{
  assert.deepEqual(classifyStoryDesk('politics','मन्त्रिपरिषद्को बैठक सुरु',undefined,'प्रकाशित रिपोर्टअनुसार काठमाडौँको सिंहदरबारस्थित मन्त्रिपरिषद् कार्यालयमा बैठक सुरु भयो।'),{category:'national',scope:'nepal'});
  assert.deepEqual(classifyStoryDesk('politics','राष्ट्रपतिले अधिवेशन आह्वान गर्नुभयो',undefined,'नेपालको संविधानको धारा ९३ बमोजिम अनुरोध गरिएको थियो।'),{category:'national',scope:'nepal'});
  assert.deepEqual(classifyStoryDesk('politics','इम्बोस्ड नम्बरप्लेट जडान ठप्प',undefined,'बीबीसी नेपालीले अदालतको फैसलाको प्रतीक्षा भइरहेको रिपोर्ट गरेको छ।'),{category:'politics',scope:'unclassified'});
});

test('homepage leads rank separately within an inclusive two-hour window, with no older fallback',()=>{
 const current=story('fresh-ne','नेपालमा नयाँ बस सेवा सञ्चालन','national',0.15);
 const boundary=story('edge-ne','नेपालमा विपद् राहतको सार्वजनिक प्रतिवेदन','national',2);
 const expired=story('stale-world','जर्मनीमा नयाँ निर्वाचन घोषणा','international',2+1/3600);
 const future=story('future-world','फ्रान्समा नयाँ निर्वाचन घोषणा','international',-1/3600);
 const outlets=['a','b','c'].map(id=>({id,outletId:id,headline:boundary.headline,frame:boundary.summary,publishedAt:boundary.date,demo:false,url:'https://example.org/'+id}));
 const dated=(article:typeof boundary)=>({...article,sources:outlets.map(s=>({...s,id:article.id+s.id,url:s.url+'/'+article.id,headline:article.headline}))});
 const stories=[current,dated(boundary),dated(expired),dated(future)];
 const atCutoff=newspaperFrontPage(stories,now);
 assert.equal(atCutoff.editions[0].lead?.id,boundary.id);
 assert.equal(atCutoff.editions[1].lead,null);
 assert.ok(atCutoff.editions[1].latest.some(s=>s.id===expired.id)||atCutoff.desks.some(d=>d.stories.some(s=>s.id===expired.id)));
 assert.equal(newspaperFrontPage(stories,now+1).editions[0].lead?.id,current.id);
 const freshWorld=story('fresh-world','अस्ट्रेलियामा संसदको बैठक','international',0.5);
 assert.equal(newspaperFrontPage([...stories,freshWorld],now).editions[1].lead?.id,freshWorld.id);
});
