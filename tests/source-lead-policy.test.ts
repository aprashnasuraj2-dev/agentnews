import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker module
import {leadSourceAllowed,preferredLeadIds} from '../worker/source-lead-policy.js';
// @ts-expect-error Worker module
import {priorityPublisherLinks,readPriorityPublisher} from '../worker/priority-publishers.js';
// @ts-expect-error Worker module
import {sourceBylineTimestamp} from '../worker/publisher-dates.js';

const uj={id:'ujyalo-ne',homepage_url:'https://ujyaaloonline.com'};
const uk={id:'ukeraa-ne',homepage_url:'https://ukeraa.com'};
test('named outlets cannot anchor a story by registry, name or publisher domain',()=>{
 assert.deepEqual(preferredLeadIds,[uj.id,uk.id]);
 for(const id of ['ratopati-ne','setopati-ne','kantipur-ne'])assert.equal(leadSourceAllowed({id},{}),false);
 for(const name of ['रातोपाटी','सेतोपाटी','कान्तिपुर दैनिक','Kantipur TV'])assert.equal(leadSourceAllowed({name},{}),false);
 assert.equal(leadSourceAllowed({id:'another'}, {url:'https://en.setopati.com/story'}),false);
 assert.equal(leadSourceAllowed({id:'another'}, {canonical_url:'https://ekantipur.com./detail/22'}),false);
 for(const s of [uj,uk,{id:'official',homepage_url:'https://nepal.gov.np'}])assert.equal(leadSourceAllowed(s,{}),true);
 assert.equal(leadSourceAllowed({}, {url:'https://setopati.com.example.org/article'}),true);
});
test('the exact published byline and Nepal offset are used, not site date or first fetch time',()=>{
 const ujHTML='<div class="current-date">बुधबार, पुस १, २०८३</div><div class="published-box"><span class="date-line"> बुधबार, पुस १, २०८३ १३:२८ </span></div>';
 const ukHTML='<p class="detail__para-date"><i class="ph ph-clock"></i> पुष १, २०८३ बुधबार १४:०४:३० मा प्रकाशित</p>';
 assert.equal(new Date(sourceBylineTimestamp(uj,ujHTML)*1000).toISOString(),'2026-12-16T07:43:00.000Z');
 assert.equal(new Date(sourceBylineTimestamp(uk,ukHTML)*1000).toISOString(),'2026-12-16T08:19:30.000Z');
 assert.ok(Number.isNaN(sourceBylineTimestamp(uj,ujHTML.split('</div>')[0])));
 assert.ok(Number.isNaN(sourceBylineTimestamp(uj,ujHTML.replace('१३:२८','९९:२८'))));
});
test('priority discovery has an origin boundary and a two-page cap, and never dates old or undated items as new',async()=>{
 const html='<a href="/detail/1">first</a><a href="https://attacker.example/detail/9">outside</a><a href="/detail/2/">second</a><a href="/detail/3">third</a>';
 assert.deepEqual(priorityPublisherLinks(uj,html),[1,2,3].map(x=>'https://www.ujyaaloonline.com/detail/'+x));
 const seen:string[]=[];const now=1797410400;
 const result=await readPriorityPublisher(uj,{fetchList:async()=>html,readArticle:async(_source:unknown,url:string)=>{
  seen.push(url);return {url,publishedAt:url.endsWith('/1')?null:url.endsWith('/2')?now-100:now-28000}
 },known:async()=>false,now});
 assert.equal(seen.length,2);
 assert.equal(result.length,1);
 assert.match(result[0].url,/\/2$/);
});
