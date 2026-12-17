// Shared editorial instructions and deterministic public-language repair.
export const NEPALI_EDITORIAL_POLICY = [
 'अनिवार्य सम्पादकीय भाषा: मानक, शुद्ध, स्वाभाविक र सम्मानजनक नेपाली।',
 'सबै वास्तविक व्यक्तिको पद, विचार वा राजनीतिक पक्ष जेसुकै भए पनि समान उच्च आदरार्थी भाषा प्रयोग गर्नुहोस्। राष्ट्रपति, प्रधानमन्त्री, मन्त्री, न्यायाधीश, सांसद, कर्मचारी, श्रमिक र नागरिकका लागि उहाँ/उहाँले, गर्नुभयो, भन्नुभयो, बताउनुभयो, आह्वान गर्नुभयो, गर्नुभएको छ, हुनुहुन्छ प्रयोग गर्नुहोस्।',
 'गलत: राष्ट्रपतिले बोलायो, प्रधानमन्त्रीले भन्यो, मन्त्रीले गर्‍यो, उहाँले बतायो। सही: राष्ट्रपतिले आह्वान गर्नुभयो, प्रधानमन्त्रीले भन्नुभयो, मन्त्रीले गर्नुभयो, उहाँले बताउनुभयो।',
 'व्यक्ति र संस्था छुट्याउनुहोस्: सरकारले निर्णय गर्‍यो, अदालतले आदेश दियो, दलहरूले माग गरे; तर प्रधानमन्त्रीले निर्णय गर्नुभयो, न्यायाधीशले भन्नुभयो। कर्ता, वचन, काल र क्रियापद मिलाउनुहोस्।',
 'शीर्षक, सारांश, विश्लेषण, सरल समाचार, दाबी, स्पष्टीकरण, बहस र भविष्यवाणीमा पूर्ण वाक्य र शुद्ध शब्द प्रयोग गर्नुहोस्। अनावश्यक हिन्दी वा अङ्ग्रेजी मिश्रण नगर्नुहोस्। कविता र व्यङ्ग्यको सिर्जनात्मक शैली कायम राख्दै वास्तविक व्यक्तिको अपमान नगर्नुहोस्। निर्णय र नीतिको कडा आलोचना गर्न सकिन्छ।',
 'मूल स्रोतका हुबहु शीर्षक र उद्धरण नबदल्नुहोस्। बनावटी उद्धरण, मिति, कार्यसूची, कारण वा तथ्य नथप्नुहोस्। तथ्य, अनुमान र विचार अलग राख्नुहोस्। एकाइ र गणना जाँच्नुहोस्: १ खर्ब ९६ अर्ब भनेको २ खर्बको ९८ प्रतिशत हो, आधा होइन।',
 'उत्तर पठाउनुअघि सबै सार्वजनिक नेपाली फिल्डको भाषा, आदरार्थी क्रियापद, वाक्य र गणना यही आह्वानभित्र पुनः जाँच्नुहोस्।'
].join('\n');

const subject='(?:राष्ट्रपति|उपराष्ट्रपति|प्रधानमन्त्री|मुख्यमन्त्री|मन्त्री|सभामुख|उपसभामुख|न्यायाधीश|प्रधानन्यायाधीश|सांसद|राजदूत|अध्यक्ष|सचिव|उहाँ|वहाँ)';
const direct=new RegExp('(?:^|[^\\p{L}\\p{M}])'+subject+'(?:[ \\t]+[\\p{L}\\p{M}]+){0,4}ले(?=[ \\t])','gu');
const personSentence=new RegExp(subject+'(?:[ \\t]+[\\p{L}\\p{M}]+){0,4}ले(?=[ \\t])','u');
const low=/(?:^|[\s,;:])(?:बोलायो|भन्यो|बतायो|गर्?[‍‌]?यो|आयो|गयो|दियो|लियो|सुनायो|जनायो|राख्यो|उठायो|लेख्यो|देखायो|सोध्यो|खोल्यो|बनायो)(?=$|[\s।,.!?;:])/u;
const repairs=new Map([
 ['बोलायो','आह्वान गर्नुभयो'],['भन्यो','भन्नुभयो'],['बतायो','बताउनुभयो'],['गर्यो','गर्नुभयो'],['गर्‍यो','गर्नुभयो'],['गर्‌यो','गर्नुभयो'],
 ['आयो','आउनुभयो'],['गयो','जानुभयो'],['दियो','दिनुभयो'],['लियो','लिनुभयो'],['सुनायो','सुनाउनुभयो'],['जनायो','जनाउनुभयो'],
 ['राख्यो','राख्नुभयो'],['उठायो','उठाउनुभयो'],['लेख्यो','लेख्नुभयो'],['देखायो','देखाउनुभयो'],['सोध्यो','सोध्नुभयो'],
 ['खोल्यो','खोल्नुभयो'],['बनायो','बनाउनुभयो']
]);
const verbPattern=/(बोलायो|भन्यो|बतायो|गर्यो|गर्‍यो|गर्‌यो|आयो|गयो|दियो|लियो|सुनायो|जनायो|राख्यो|उठायो|लेख्यो|देखायो|सोध्यो|खोल्यो|बनायो)/gu;

export function honorificViolation(value){
 if(typeof value!=='string')return false;
 const prose=value.normalize('NFC').replace(/“[^”]*”|"[^"\n]*"|‘[^’]*’/gu,' ');
 for(const m of prose.matchAll(direct)){
  const tail=prose.slice(m.index+m[0].length,m.index+m[0].length+110).split(/[।.!?;\n]/u)[0];
  const own=tail.split(/\s[\p{L}\p{M}]+ले(?=\s)/u)[0];
  if(low.test(own))return true;
 }
 return false;
}
const lexicalRepairs=[
 [/चिकित्सको(?=$|[ \t।,!?;:])/gu,'चिकित्सकको'],[/स्वास्थ्य मंत्रालय/gu,'स्वास्थ्य मन्त्रालय'],[/आँकडा/gu,'तथ्याङ्क'],[/रोगीहरू/gu,'बिरामीहरू'],[/बढाइदेखि/gu,'वृद्धिपछि'],[/नियमन तंत्र/gu,'नियमन संयन्त्र'],[/अवधी/gu,'अवधि'],[/छोटे व्यवसाय/gu,'साना व्यवसाय'],[/पुर्नारम्भ/gu,'पुनरारम्भ'],
 [/\bG20\b/gu,'जी–२०'],[/जी–२०मा/gu,'जी–२० मा'],[/\bAI\b/gu,'एआई'],[/ट्रंप/gu,'ट्रम्प'],[/पुर्तिन/gu,'पुटिन'],[/उहोंने/gu,'उहाँले'],[/युरोपीय/gu,'युरोपेली'],[/\bदो\b/gu,'दुई'],[/एवँ/gu,'र'],[/एनर्जी/gu,'ऊर्जा'],[/ईंधन/gu,'इन्धन'],[/बाजार/gu,'बजार'],[/वैश्विक/gu,'विश्वव्यापी'],[/मुलाकात/gu,'भेट'],[/डिनर/gu,'रात्रिभोज'],[/निवेश/gu,'लगानी'],[/संभावना/gu,'सम्भावना'],[/सलाह/gu,'सल्लाह'],[/स्टॉक/gu,'सेयर'],[/ट्रेंड/gu,'प्रवृत्ति'],[/दाबा/gu,'दाबी'],[/सटीक/gu,'ठ्याक्कै'],[/मॉडल/gu,'मोडल'],[/कैमरा/gu,'क्यामेरा'],[/यूक्रेन/gu,'युक्रेन'],[/रशिया/gu,'रुस'],[/दिसम्बर/gu,'डिसेम्बर'],[/\bऔर\b/gu,'र'],[/खतरा/gu,'जोखिम'],[/आबादी/gu,'जनसंख्या'],[/मजबूत/gu,'बलियो'],[/गुणवत्ता/gu,'गुणस्तर'],[/वापसी/gu,'फिर्ता'],[/दुसरा/gu,'दोस्रो'],[/\bबडा\b/gu,'ठूलो'],[/द्धारा/gu,'द्वारा'],[/के बाद/gu,'पछि'],[/बन गया/gu,'बनेको छ'],[/हर एक/gu,'हरेक'],[/एआई\s+को/gu,'एआईको'],[/विषयहरूको बारेमा/gu,'विषयमा'],[/को बारेमा/gu,'बारे']
];
export function repairNewsroomLexicon(value){
 if(typeof value!=='string')return value;
 let out=value.normalize('NFC');for(const [pattern,replacement] of lexicalRepairs)out=out.replace(pattern,replacement);return out.replace(/\r\n?/gu,'\n').replace(/[^\S\n]+([।,!?;:])/gu,'$1').replace(/[^\S\n]{2,}/gu,' ').replace(/\n[ \t]*\n(?:[ \t]*\n)*/gu,'\n\n');
}
export function repairHonorifics(value){
 if(typeof value!=='string')return value;
 return value.normalize('NFC').split(/(?<=[।.!?;\n])/u).map(sentence=>{
  if(!personSentence.test(sentence))return sentence;
  return sentence.replace(verbPattern,v=>repairs.get(v)||v);
 }).join('');
}
export function repairPublicNepali(value){
 const visit=(v,k='')=>{
  if(['excerpt','original_headline','source_headlines_ne','entities_ne'].includes(k))return v;
  if(typeof v==='string')return (k.endsWith('_ne')||/^line_\d\d$/.test(k))?v.split(/(“[^”]*”|‘[^’]*’|"[^"\n]*")/u).map((part,i)=>i%2?part:repairNewsroomLexicon(repairHonorifics(part))).join(''):v;
  if(Array.isArray(v))return v.map(x=>visit(x,k));
  if(v&&typeof v==='object'){for(const [key,x] of Object.entries(v))v[key]=visit(x,key);return v}
  return v;
 };
 return visit(value);
}
export function assertPublicNepali(value){
 const repaired=repairPublicNepali(value);
 const visit=(v,k='')=>{
  if(['excerpt','original_headline','source_headlines_ne','entities_ne'].includes(k))return;
  if(typeof v==='string'){if((k.endsWith('_ne')||/^line_\d\d$/.test(k))&&honorificViolation(v))throw new Error('NEPALI_HONORIFIC:'+k);return}
  if(Array.isArray(v)){for(const x of v)visit(x,k);return}
  if(v&&typeof v==='object')for(const [key,x] of Object.entries(v))visit(x,key);
 };
 visit(repaired);return repaired;
}
export const editorialPurpose=p=>['analysis','poem','abstract_article','satire','prediction','debate','illustration','cartoon'].includes(p)||p.startsWith('court:');

const newsroomOutletAliases=['अनलाइनखबर','अनलाइन खबर','खबरहब','नेपालप्रेस','उज्यालो','उकेरा'];
const escapeCredit=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function stripHeadlinePublisherCredit(value,outlets=[]){
 if(typeof value!=='string')return value;
 const input=value.normalize('NFC').trim();
 const labels=[...new Set([...outlets,...newsroomOutletAliases].filter(x=>typeof x==='string'&&x.trim()&&x.length<=100).map(x=>x.trim().normalize('NFC')))].sort((a,b)=>b.length-a.length);
 const known=labels.map(escapeCredit).join('|');
 const stripNamed=new RegExp('^(?:'+known+')\\s*(?:(?:का|को)\\s*अनुसार|(?:को\\s*)?(?:समाचार|रिपोर्ट|प्रतिवेदन)\\s*(?:अनुसार|मुताबिक))\\s*[,，:：]?\\s*','iu');
 const stripExplicit=/^([^,:।!?]{1,85}?)\s*(?:ले\s+(?:रिपोर्ट|समाचार|रिपोर्टिङ)\s+(?:गरेको|गरेअनुसार|प्रकाशित गरेको|जनाए)\s*(?:अनुसार|मुताबिक)?|(?:को\s+)?(?:समाचार|रिपोर्ट)\s*(?:अनुसार|मुताबिक))\s*[,，:：]?\s*/u;
 let clean=input.replace(stripNamed,'');
 if(clean===input){
  const explicit=input.match(stripExplicit);
  // A study, a report by an official body, or a speaker can be material to the claim.
  if(explicit&&!/अध्ययन|अनुसन्धान|प्रहरी|मन्त्रालय|आयोग|समिति|सङ्गठन|संगठन|अदालत|सरकार|विभाग|सङ्घ|संघ|प्रतिनिधि/u.test(explicit[1]))clean=input.slice(explicit[0].length);
 }
 const suffix=new RegExp('\\s*(?:[।:：,，–—-]|\\()\\s*(?:स्रोत\\s*[:：]\\s*)?(?:'+known+')\\s*(?:(?:का|को)\\s*अनुसार)?\\s*\\)?$','iu');
 clean=clean.replace(suffix,'').replace(/^\s*[,，:：]+\s*/u,'').trim();
 return /[\u0904-\u0939]/u.test(clean)?clean:input;
}
