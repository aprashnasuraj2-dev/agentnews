import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JavaScript module
import {assembleNewsDepth,articleFormat,newsContract,newsEditorialPrompt} from '../worker/editorial.js';
// @ts-expect-error Worker JavaScript module
import {purposeRouteAllowed} from '../worker/providers.js';
// @ts-expect-error Worker JavaScript module
import {publisherArticleEvidence} from '../worker/source-diversity.js';

const lead='राष्ट्रिय दैनिकका अनुसार नगरपालिकाले सडक मर्मत सुरु भएकाले बजारको मुख्य मार्ग केही दिनका लागि बन्द गरेको छ।';
const context='पहिलो चरणको काम पुलदेखि बजारको चोकसम्म सीमित छ। निर्माणस्थलमा पानीको निकास सुधार्ने, बिग्रेको सतह मर्मत गर्ने र पैदलयात्रीका लागि सुरक्षित मार्ग राख्ने योजना प्रकाशित तालिकामा उल्लेख छ।';
const focus='बजार जाने मुख्य सवारी मार्ग बन्द हुँदा यात्रु वैकल्पिक बाटोमा निर्भर हुन्छन्। मुख्य सडकको सतह मर्मत भइरहेका ठाउँमा बस्तीका पैदलमार्ग खुला रहन्छन् कि रहँदैनन् भन्ने कुरा सवारी चल्ने वा नचल्ने प्रश्नभन्दा अलग छ।';
const limit='ढिलाइ सबै यात्रुलाई उस्तै पर्छ भन्ने निष्कर्ष निकाल्न सकिँदैन। बसको नयाँ बाटो र रोक्ने स्थानको सूची आएपछि मात्र विद्यालय जाने बालबालिका र बजारमा ढुवानी गर्ने सवारीलाई पर्ने फरक असर छुट्याउन सकिन्छ।';
const draft={editorial_action:'publish',headline_ne:'बजारको मुख्य सडक मर्मतका बेला बन्द',summary_ne:lead,report_context_ne:context,analysis_focus_ne:focus,analysis_limit_ne:limit,missing_ne:'काम सकिने निश्चित मिति उल्लेख छैन।'};
test('a supported context paragraph plus distinct analytical mechanism and limits survive publication',()=>{
 const x=assembleNewsDepth(draft,lead,{depth:'standard'});
 assert.equal(x.summary_ne,lead+'\n\n'+context);
 assert.equal(x.analysis_ne,focus+'\n\n'+limit);
 assert.equal(articleFormat('standard',x),'article');
 assert.equal(Object.hasOwn(x,'analysis_focus_ne'),false);
 assert.match(newsEditorialPrompt('feature',true),/plausible alternative/);
 assert.ok(newsContract().required.includes('analysis_limit_ne'));
});
test('a thin input does not become a deep article, but keeps its precise testable follow-up',()=>{
 const question='वैकल्पिक बस मार्गको प्रकाशित सूचीमा बजारको पुरानो बिसौनी कायम छ कि छैन?';
 const x=assembleNewsDepth({...draft,analysis_limit_ne:question,missing_ne:question},lead,{depth:'brief'});
 assert.equal(x.summary_ne,lead);
 assert.equal(x.analysis_ne,focus+'\n\n'+question);
 assert.equal(x.missing_ne,'');
 assert.equal(articleFormat('brief',x),'brief');
});
test('repeated facts, generic asks and unsupported numbers do not buy depth',()=>{
 assert.throws(()=>assembleNewsDepth({...draft,analysis_focus_ne:lead},lead,{depth:'feature'}),/ANALYSIS_RESTATES_REPORT/);
 assert.throws(()=>assembleNewsDepth({...draft,analysis_limit_ne:'थप जानकारी आवश्यक छ।'},lead,{depth:'brief'}),/ANALYSIS_MISSING_SPECIFIC_TEST/);
 const x=assembleNewsDepth({...draft,report_context_ne:'खर्च ९९ प्रतिशत बढेको अनुमान छ।'},lead,{depth:'feature'});
 assert.equal(x.editorial_action,'brief');
 assert.doesNotMatch(x.summary_ne,/९९/);
});
test('Kilo exclusion is limited to analysis; admitted free alternatives and other purposes are unchanged',()=>{
 for(const platform of ['groq','nvidia','google'])assert.equal(purposeRouteAllowed('analysis',{platform}),true);
 assert.equal(purposeRouteAllowed('analysis',{platform:'kilo'}),false);
 for(const purpose of ['poem','satire','debate','court:case','prediction','translation','email'])assert.equal(purposeRouteAllowed(purpose,{platform:'kilo'}),true,purpose);
});
test('publisher evidence uses existing matched story text only, never a different article',()=>{
 const title='नगरपालिकाले बजारको मुख्य सडक मर्मत सुरु गरेको सूचना';
 const description='नगरपालिकाले बजारको मुख्य सडक बन्द गरेर क्षतिग्रस्त ढल र पैदलमार्ग मर्मत गर्न थालेको छ।';
 const html='<article class="type-post"><h1>'+title+'</h1><p>'+description+'</p><aside><p>असम्बन्धित प्रचार सामग्रीको यो ठूलो ब्लक मुख्य खबरको स्रोत होइन।</p></aside><p>'+context+'</p><p>'+focus+'</p></article>';
 const expanded=publisherArticleEvidence(html,title,description);
 assert.ok(expanded.length>description.length+100);
 assert.match(expanded,/पानीको निकास/);
 assert.doesNotMatch(expanded,/असम्बन्धित प्रचार/);
 assert.equal(publisherArticleEvidence(html+'<article><p>Another item.</p></article>',title,description),description);
 assert.equal(publisherArticleEvidence(html,title,'पालिकाले बाल खोप कार्यक्रमका लागि सबै अभिभावकलाई विद्यालयमा आउन आग्रह गरेको छ।'),'पालिकाले बाल खोप कार्यक्रमका लागि सबै अभिभावकलाई विद्यालयमा आउन आग्रह गरेको छ।');
});
test('an expanded publisher lead must use non-redundant sourced reporting, not a token one-line summary',()=>{
 const opts={depth:'feature',expandedLead:true};
 assert.equal(assembleNewsDepth(draft,lead,opts).summary_ne,lead+'\n\n'+context);
 assert.throws(()=>assembleNewsDepth({...draft,report_context_ne:lead},lead,opts),/NEWS_REPORT_MISSING_SOURCED_CONTEXT/);
 assert.match(newsEditorialPrompt('feature',true,true),/two factual paragraphs/);
});
