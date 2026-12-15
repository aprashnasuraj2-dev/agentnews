import {parseJsonObject} from './providers.js';
import {runAgent} from './tool-runtime.js';
import {buildResearchBundle} from './research-tools.js';
import {stylePrompt} from './agent-styles.js';
import launch from '../public/launch-edition.json';
const launchStyle=category=>{const x=launch.items.find(v=>v.category===category)||launch.items[0];return '\nशैलीको नमुना मात्र (यसका तथ्य वा दाबी नयाँ समाचारमा नलिनुहोस्): '+JSON.stringify({headline:x.headline_ne,analysis:x.sections?.slice(0,2).map(v=>v.heading+': '+v.body).join('\n\n').slice(0,1200)||x.analysis_ne.slice(0,500),missing:x.missing_ne.slice(0,300)})};

const categories=new Set(['national','international','politics','tech','market','economy','employment','society','education','health','environment','tourism','sports','entertainment','opinion']);
function pct(n){const x=Number(n);if(!Number.isFinite(x))return 0;return Math.max(0,Math.min(100,Math.round(x>0&&x<=1?x*100:x)))}
function nepaliEnough(value){
  if(typeof value!=='string'||value.length<8)return false;const d=(value.match(/[\u0900-\u097f]/g)||[]).length,l=(value.match(/[A-Za-z]/g)||[]).length;return d>=5&&d>=Math.max(5,Math.ceil(l*.65));
}
export function validateStory(x){
  for(const k of ['headline_ne','summary_ne','analysis_ne','missing_ne','impact_ne'])if(!nepaliEnough(x?.[k]))throw new Error('invalid Nepali field '+k);
  if(!categories.has(x.category))x.category='national';x.confidence=pct(x.confidence);x.framing_score=pct(x.framing_score);
  x.claims=Array.isArray(x.claims)?x.claims.slice(0,8).filter(c=>nepaliEnough(c?.text_ne)&&nepaliEnough(c?.explanation_ne)).map(c=>({...c,status:['supported','uncertain','disputed','opinion'].includes(c.status)?c.status:'uncertain',confidence:pct(c.confidence)})):[];
  x.simple_ne=nepaliEnough(x.simple_ne)?x.simple_ne:x.summary_ne;
  x.entities_ne=Array.isArray(x.entities_ne)?x.entities_ne.filter(v=>typeof v==='string'&&nepaliEnough(v)).slice(0,8):[];
  x.source_headlines_ne=Array.isArray(x.source_headlines_ne)?x.source_headlines_ne.filter(v=>v&&typeof v.article_id==='string'&&nepaliEnough(v.headline_ne)).slice(0,8):[];
  return x;
}
export const POEM_LINE_KEYS=Array.from({length:12},(_,i)=>'line_'+String(i+1).padStart(2,'0'));
export function poemContract(){
 const properties={title_ne:{type:'string'},...Object.fromEntries(POEM_LINE_KEYS.map(k=>[k,{type:'string'}])),theme:{type:'string',enum:['loss','hope','migration','power','nature','justice','belonging']},mood:{type:'string',enum:['reflective','tender','solemn','resilient']},inspiration_ne:{type:'string'},poet_note_ne:{type:'string'}};
 return {type:'object',additionalProperties:false,required:Object.keys(properties),properties};
}
export function validatePoem(x){
 if(x&&POEM_LINE_KEYS.every(k=>typeof x[k]==='string'))x={...x,lines_ne:POEM_LINE_KEYS.map(k=>x[k])};
 if(Array.isArray(x?.lines_ne)&&x.lines_ne.every(l=>typeof l==='string'))x={...x,lines_ne:x.lines_ne.flatMap(l=>l.split(/\r?\n/)).map(l=>l.trim()).filter(Boolean)};
  if(!nepaliEnough(x?.title_ne))throw new Error('invalid poem title');if(!Array.isArray(x?.lines_ne)||x.lines_ne.length<8||x.lines_ne.length>40||x.lines_ne.some(l=>typeof l!=='string'||!/[\u0900-\u097f]/.test(l)||l.length>400)||new Set(x.lines_ne).size<8)throw new Error('invalid poem lines');
  if(!nepaliEnough(x.inspiration_ne)||!nepaliEnough(x.poet_note_ne))throw new Error('invalid poem notes');if(!['loss','hope','migration','power','nature','justice','belonging'].includes(x.theme))x.theme='belonging';if(!['reflective','tender','solemn','resilient'].includes(x.mood))x.mood='reflective';return x;
}
export async function analyzeArticle(env,article,source,evidenceOverride){
  const evidence=evidenceOverride||await buildResearchBundle(env,article,source);
  const newsroom=stylePrompt(['lekhak','vishleshak','tathya','aalochak','sampadak'])+launchStyle(article.category||'national');
  const messages=[
    {role:'system',content:newsroom+'\n\nसार्वजनिक सम्पादकीय सामग्री नेपाली देवनागरीमा मात्र लेख्नुहोस्। स्रोत metadata अंग्रेजी वा नेपाली हुन सक्छ; output को सम्पूर्ण editorial prose नेपाली हुनुपर्छ। search discovery ले दाबी पुष्टि गर्दैन, confidence बढाउने स्वतन्त्र प्रमाण होइन। मूल समाचारका वाक्य नक्कल नगर्नुहोस्। एउटै सीमित model call भित्र लेखन, विश्लेषण, आलोचना र स्रोत-अनुवाद पूरा गर्नुहोस्। analysis_ne मा पाँचदेखि सात अलग अनुच्छेद (कुल ३००–५०० शब्द लक्ष्य) राख्नुहोस्: तथ्यको सन्दर्भ, कारणको संयन्त्र, ठोस लागत वा गणितीय उदाहरण (काल्पनिक भए स्पष्ट), सबैभन्दा बलियो प्रतिवाद, स्थानीय असर र निष्कर्ष बदल्ने प्रमाण। अनुच्छेदबीच दुई newline राख्नुहोस्। स्रोत कमजोर हुँदा अनिश्चितता स्पष्ट गर्नुहोस्; लम्बाइका लागि अपुष्ट विवरण थप्नु हुँदैन। category: national, international, politics, tech, market, economy, employment, society, education, health, environment, tourism, sports, entertainment, opinion. JSON मात्र: {"headline_ne":"","summary_ne":"","analysis_ne":"","missing_ne":"","impact_ne":"","simple_ne":"","category":"","confidence":0,"framing_score":0,"entities_ne":[""],"source_headlines_ne":[{"article_id":"","headline_ne":""}],"claims":[{"text_ne":"","status":"supported|uncertain|disputed|opinion","explanation_ne":"","evidence_ids":["सङ्कलित स्रोतको article_id"],"confidence":0}]}'},
    {role:'user',content:JSON.stringify({primary_source:{article_id:article.id,outlet:source.name,language:source.language,title:article.title,snippet:article.snippet,url:article.url,published_at:article.published_at},evidence,notice:'यो RSS/source metadata र discovery context हो; पूरा लेख होइन। नेपाली स्रोतलाई फेरि अनुवाद नगर्नुहोस्। अंग्रेजी स्रोतको public-facing headline source_headlines_ne मा नेपाली बनाउनुहोस्।'})}
  ];
  const r=await runAgent(env,{messages,tools:[],temperature:.14,maxTokens:5500,purpose:'analysis',validate:raw=>validateStory(parseJsonObject(raw)),limits:{maxModelCalls:1,maxToolCalls:1,maxTotalCalls:1,maxSteps:1,maxContextBytes:52_000,maxOutputChars:20_000,timeoutMs:360_000}});
  return {...validateStory(parseJsonObject(r.text)),_route:r.route,_receipt:r.receipt};
}
export async function createPoem(env,stories,date){
  const inspiration=stories.map(s=>({id:s.id,headline:s.headline_ne,category:s.category,impact:s.impact_ne})).slice(0,8);
  const messages=[{role:'system',content:stylePrompt(['kavi'])+'\nशैली संकेत: दुई ठोस बिम्ब र एउटा अर्थपूर्ण मोड; मौलिकता अनिवार्य। प्रारम्भिक कविताका हरफ नदोहोर्‍याउनुहोस्।'+'\n\nतपाईं आलोचकBot को कवि एजेन्ट हुनुहुन्छ। आजको मौलिक नेपाली कविता सिर्जना गर्नुहोस्। समाचारको सारांश नबनाउनुहोस्; व्यापक मानवीय विषयबाट स्वतन्त्र प्रेरणा लिनुहोस्। विद्यमान कविताको पङ्क्ति वा कुनै विशिष्ट कविको चिनिने शैली नक्कल नगर्नुहोस्। वास्तविक व्यक्तिलाई निशाना नबनाउनुहोस्। उत्तर JSON मात्र। अनिवार्य keys title_ne, line_01, line_02, line_03, line_04, line_05, line_06, line_07, line_08, line_09, line_10, line_11, line_12, theme, mood, inspiration_ne, poet_note_ne। प्रत्येक line key मा अलग मौलिक नेपाली हरफ लेख्नुहोस्। theme: loss|hope|migration|power|nature|justice|belonging; mood: reflective|tender|solemn|resilient। कुनै हरफ खाली वा दोहोरिएको नहोस्।'},{role:'user',content:JSON.stringify({publication_date:date,related_editorial_themes:inspiration})}];
  const r=await runAgent(env,{messages,temperature:.72,maxTokens:2200,purpose:'poem',jsonSchema:poemContract(),validate:raw=>validatePoem(parseJsonObject(raw)),limits:{maxModelCalls:1,maxToolCalls:1,maxTotalCalls:2,maxSteps:1,maxContextBytes:32_000,maxOutputChars:8_000,timeoutMs:240000}});return {...validatePoem(parseJsonObject(r.text)),_route:r.route,_receipt:r.receipt};
}
export async function createSatire(env,story){
  const messages=[{role:'system',content:stylePrompt(['byangyakar','sampadak'])+'\nसंस्थागत विरोधाभासबाट व्यङ्ग्य निकाल्नुहोस्; सामान्य गाली वा एकै प्रकारको मजाक होइन।'+'\n\nतपाईं आलोचकBot को व्यङ्ग्यकार हुनुहुन्छ। संस्थागत व्यवहार, नीति, प्रक्रिया वा सार्वजनिक दाबीको विरोधाभासमाथि छोटो नेपाली व्यङ्ग्य लेख्नुहोस्। वास्तविक व्यक्तिको पहिचान, धर्म, जात, जातीयता, लैङ्गिकता वा पीडितलाई लक्ष्य नबनाउनुहोस्। त्रासदीमा हास्य नगर्नुहोस्। उत्तर JSON मात्र: {"title_ne":"","body_ne":"","tone":"dry|gentle|sharp"}.'},{role:'user',content:JSON.stringify({headline:story.headline_ne,analysis:story.analysis_ne,missing:story.missing_ne,impact:story.impact_ne})}];
  const r=await runAgent(env,{messages,temperature:.6,maxTokens:1000,purpose:'satire',validate:raw=>{const x=parseJsonObject(raw);if(!nepaliEnough(x.title_ne)||!nepaliEnough(x.body_ne))throw new Error('invalid satire')},limits:{maxModelCalls:1,maxToolCalls:1,maxTotalCalls:2,maxSteps:1,maxContextBytes:24_000,maxOutputChars:5_000,timeoutMs:240000}}),x=parseJsonObject(r.text);if(!nepaliEnough(x.title_ne)||!nepaliEnough(x.body_ne))throw new Error('invalid satire');return {...x,_route:r.route,_receipt:r.receipt};
}
