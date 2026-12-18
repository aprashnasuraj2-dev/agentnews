import assert from 'node:assert/strict';
import {test} from 'node:test';
// @ts-expect-error Worker JavaScript modules have no .d.ts.
import {collectNewsPilotEvidence} from '../worker/news-evidence-pilot.js';

const lead={id:'article_lead',url:'https://www.npr.org/example',source_id:'npr',title:'Commission fines TikTok over addictive design',
 snippet:'European Union digital regulators hit TikTok with a fine and demanded changes to the design.'};
const source={name:'NPR',language:'en'};
const doc={articleId:'article_lead',url:'https://ec.europa.eu/commission/presscorner/detail/en/ip_26_2854',
 outlet:'European Commission',source_language:'en',relevanceTerms:['TikTok','Digital Services Act','1.91 billion']};
const body=[
 'The Commission fined TikTok €1.91 billion for breaching the Digital Services Act after its investigation examined product design and systemic risks to young or vulnerable users. The authority published the amount and its final decision.',
 'The Commission distinguishes the finding from its earlier preliminary assessment and emphasizes that service changes should address how the interface reinforces compulsive behavior rather than relying on limited safety reminders.',
 'The regulatory record also discusses default settings, screen time breaks, autoplay and continued monitoring. Whether the adjustments change outcomes remains a separate question that later implementation records and behavioral data could address.',
 'A separate description explains how the investigation used technical specialists, reviewed several materials and arrived at findings about risk assessment duties, personal choices and wider implications for the platform.'
].join('</p><p>');
const payload={refCd:'IP/26/2854',isEmbargo:false,docuLanguageResource:{title:'Commission fines TikTok under the Digital Services Act',htmlContent:'<p>'+body+'</p>'}};
const reply=(obj:unknown)=>new Response(JSON.stringify(obj),{headers:{'content-type':'application/json'}});

test('thin feed and a discovery-only excerpt support only a brief and make no network requests',async()=>{
 let calls=0;
 const got=await collectNewsPilotEvidence({},{
  article:lead,source,related:[{...lead,id:'search_lead',url:'https://www.reuters.com/example',outlet:'Reuters',source_id:'reuters',snippet:body,provenance:'search_snippet'}]
 },{fetch:async()=>{calls++;throw Error('unexpected request');}});
 assert.equal(got.reason,'thin_evidence');assert.equal(got.eligible,false);assert.equal(got.evidence.length,1);assert.equal(calls,0);
});
test('substantive independent publisher evidence is reused without a fetch',async()=>{
 let calls=0;
 const got=await collectNewsPilotEvidence({},{
  article:lead,source,approvedDocument:doc,related:[{...lead,id:'independent',url:'https://www.reuters.com/example',outlet:'Reuters',source_id:'reuters',snippet:body}]
 },{fetch:async()=>{calls++;throw Error('unexpected request');}});
 assert.equal(got.reason,'independent_reporting');assert.equal(got.evidence.length,2);assert.equal(calls,0);
});
test('the one approved official document supplies substantive evidence and keeps the public source URL',async()=>{
 const requests:string[]=[];
 const got=await collectNewsPilotEvidence({},{
  article:lead,source,approvedDocument:doc
 },{fetch:async(url:string,opts:RequestInit)=>{
  requests.push(url);assert.equal(opts.redirect,'error');
  return reply(payload);
 }});
 assert.equal(got.eligible,true);assert.equal(got.reason,'official_document');
 assert.equal(got.evidence[1].url,doc.url);assert.equal(got.evidence[1].evidence_origin,'official_document');
 assert.match(got.evidence[1].snippet,/preliminary assessment/);
 assert.deepEqual(requests,['https://ec.europa.eu/commission/presscorner/api/documents?reference=IP%2F26%2F2854&language=en']);
});
test('deny hosts and story mismatches before any network request, even for apparent HTTPS',async()=>{
 for(const attempted of [
  {...doc,articleId:'other'},{...doc,url:'https://127.0.0.1/secret'},
  {...doc,url:'https://ec.europa.eu.untrusted.com/release'},
  {...doc,url:'https://ec.europa.eu:8443/commission/presscorner/detail/en/ip_26_2854'},
  {...doc,url:'https://private@ec.europa.eu/commission/presscorner/detail/en/ip_26_2854'}
 ]){
  let calls=0;
  const got=await collectNewsPilotEvidence({},{article:lead,source,approvedDocument:attempted},{fetch:async()=>{calls++;return reply(payload);}});
  assert.equal(got.eligible,false);assert.equal(calls,0);
 }
});
test('wrong document, redirect, metadata only and oversized response fail without retry',async()=>{
 for(const response of [
  reply({...payload,refCd:'IP/26/1'}),
  new Response(null,{status:302,headers:{location:'https://other.example/target'}}),
  reply({...payload,docuLanguageResource:{...payload.docuLanguageResource,htmlContent:'<meta property="og:description" content="TikTok Digital Services Act 1.91 billion">'}}),
  new Response(JSON.stringify(payload),{headers:{'content-type':'application/json','content-length':'600000'}})
 ]){
  let calls=0;
  const got=await collectNewsPilotEvidence({},{article:lead,source,approvedDocument:doc},{fetch:async()=>{calls++;return response;}});
  assert.equal(got.eligible,false);assert.equal(got.reason,'primary_document_unusable');assert.equal(calls,1);
 }
});
