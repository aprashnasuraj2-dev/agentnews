import {test} from 'node:test';
import assert from 'node:assert/strict';
import {frontPage,normalizeSearch,searchAlternatives,matchesSearch,searchFromUrl,searchToUrl} from '../lib/discovery';
import {text,type Story} from '../lib/types';

function story(id:string,date:string,sourceNames:string[]=[],category:Story['category']='national'){return {id,date,category,analysis:text('प्रमाणको विश्लेषण।','Analysis of evidence.'),sources:sourceNames.map(outletName=>({outletName}))} as Story;}

test('the editorial lead can outrank a newer thin item without disturbing chronology',()=>{
 const fresh=story('new','2026-12-16T08:30:00Z',['Outlet A'],'entertainment');
 const rich=story('rich','2026-12-16T07:30:00Z',['Outlet A','Outlet B','Outlet C'],'health');
 const other=story('other','2026-12-16T06:30:00Z',['Outlet C'],'national');
 const stale=story('stale','2026-12-14T08:30:00Z',['Outlet A','Outlet B','Outlet C'],'health');
 const edition=frontPage([stale,rich,other,fresh,fresh]);
 assert.equal(edition?.lead.id,'rich');
 assert.deepEqual(edition?.latest.map(x=>x.id),['new','other','stale']);
});

test('cross-script search recognizes common aliases and consultable numbers',()=>{
 const corpus=['निजी अस्पतालमा ओपिडी शुल्क','शुल्क १३ देखि २७ प्रतिशतले बढेको छ।','रवि लामिछाने'];
 for(const term of ['OPD','ओपीडी','ओपिडी','२७','27','Ravi Lamichhane','lamichane ओपिडी'])assert.equal(matchesSearch(corpus,searchAlternatives(term)),true,term);
 assert.equal(matchesSearch(corpus,searchAlternatives('नेपाल army')),false);
 assert.equal(normalizeSearch('काठमाडौँ १२३'), 'काठमाडौँ 123');
});

test('copyable filters round-trip and fixed desk cannot be overridden by URL',()=>{
 const q=searchFromUrl('?q=OPD&topic=health&days=3&source=ABC&framing=50&sort=coverage&page=2');
 const url=searchToUrl('https://site.test/ne/search/?other=1',q);
 assert.deepEqual(searchFromUrl(new URL(url,'https://site.test').search),q);
 assert.equal(searchFromUrl('?topic=health&days=900&page=-5','tech').category,'tech');
 assert.equal(searchFromUrl('?days=900&page=-5').page,1);
 assert.match(url,/other=1/);
});
