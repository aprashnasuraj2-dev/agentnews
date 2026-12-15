/* eslint-disable */
import {parseJsonObject} from './providers.js';
import {runAgent} from './tool-runtime.js';
import {buildResearchBundle} from './research-tools.js';

const categories=new Set(['national','international','politics','tech','market','economy','employment','society','education','health','environment','tourism','sports','entertainment','opinion']);
function pct(n){const x=Number(n);if(!Number.isFinite(x))return 0;return Math.max(0,Math.min(100,Math.round(x>0&&x<=1?x*100:x)))}
function nepaliEnough(value){
  if(typeof value!=='string'||value.length<8)return false;const d=(value.match(/[\u0900-\u097f]/g)||[]).length,l=(value.match(/[A-Za-z]/g)||[]).length;return d>=5&&d>=Math.max(5,Math.ceil(l*.65));
}
export function validateStory(x){
  for(const k of ['headline_ne','summary_ne','analysis_ne','missing_ne','impact_ne'])if(!nepaliEnough(x?.[k]))throw new Error('invalid Nepali field '+k);
  if(!categories.has(x.category))x.category='national';x.confidence=pct(x.confidence);x.framing_score=pct(x.framing_score);
  x.claims=Array.isArray(x.claims)?x.claims.slice(0,8).filter(c=>nepaliEnough(c?.text_ne)&&nepaliEnough(c?.explanation_ne)).map(c=>({...c,status:['supported','uncertain','disputed','opinion'].includes(c.status)?c.status:'uncertain',confidence:pct(c.confidence)})):[];
  return x;
}
export function validatePoem(x){
  if(!nepaliEnough(x?.title_ne))throw new Error('invalid poem title');if(!Array.isArray(x?.lines_ne)||x.lines_ne.length<8||x.lines_ne.length>40||x.lines_ne.some(l=>l&&!/[\u0900-\u097f]/.test(l)))throw new Error('invalid poem lines');
  if(!nepaliEnough(x.inspiration_ne)||!nepaliEnough(x.poet_note_ne))throw new Error('invalid poem notes');if(!['loss','hope','migration','power','nature','justice','belonging'].includes(x.theme))x.theme='belonging';if(!['reflective','tender','solemn','resilient'].includes(x.mood))x.mood='reflective';return x;
}
export async function analyzeArticle(env,article,source){
  const evidence=await buildResearchBundle(env,article);
  const messages=[
    {role:'system',content:'तपाईं आलोचकBot को सम्पादकीय विश्लेषक हुनुहुन्छ। सार्वजनिक सम्पादकीय सामग्री नेपाली देवनागरीमा मात्र लेख्नुहोस्। अंग्रेजी वाक्य नलेख्नुहोस्; सम्भव भएसम्म विदेशी नाम पनि देवनागरीमा लिप्यन्तरण गर्नुहोस्। उपलब्ध स्रोत metadata अंग्रेजीमा हुन सक्छ, तर तपाईंको सबै सम्पादकीय output नेपाली हुनुपर्छ। मूल समाचारको वाक्य नक्कल नगर्नुहोस्। तथ्य र व्याख्या छुट्याउनुहोस्। search discovery ले दाबी पुष्टि गर्दैन र confidence बढाउने प्रमाण मानिँदैन; त्यो केवल थप खोज/छुटेको सन्दर्भको संकेत हो। उपलब्ध नभएको तथ्य नबनाउनुहोस्। category: national, international, politics, tech, market, economy, employment, society, education, health, environment, tourism, sports, entertainment, opinion. Schema: {"headline_ne":"","summary_ne":"","analysis_ne":"","missing_ne":"","impact_ne":"","category":"","confidence":0,"framing_score":0,"claims":[{"text_ne":"","status":"supported|uncertain|disputed|opinion","explanation_ne":"","confidence":0}]}'},
    {role:'user',content:JSON.stringify({source:{outlet:source.name,title:article.title,snippet:article.snippet,url:article.url,published_at:article.published_at},evidence,notice:'यो RSS/source metadata र discovery context हो; पूरा लेख होइन। public output नेपालीमा मात्र राख्नुहोस्।'})}
  ];
  const r=await runAgent(env,{messages,tools:[],temperature:.16,maxTokens:1100,purpose:'analysis',limits:{maxModelCalls:1,maxToolCalls:1,maxTotalCalls:1,maxSteps:1,maxContextBytes:48_000,maxOutputChars:9000,timeoutMs:55_000}});
  return {...validateStory(parseJsonObject(r.text)),_route:r.route,_receipt:r.receipt};
}
export async function createPoem(env,stories,date){
  const inspiration=stories.map(s=>({id:s.id,headline:s.headline_ne,category:s.category,impact:s.impact_ne})).slice(0,8);
  const messages=[{role:'system',content:'तपाईं आलोचकBot को कवि एजेन्ट हुनुहुन्छ। आजको मौलिक नेपाली कविता सिर्जना गर्नुहोस्। समाचारको सारांश नबनाउनुहोस्; व्यापक मानवीय विषयबाट स्वतन्त्र प्रेरणा लिनुहोस्। विद्यमान कविताको पङ्क्ति वा कुनै विशिष्ट कविको चिनिने शैली नक्कल नगर्नुहोस्। वास्तविक व्यक्तिलाई निशाना नबनाउनुहोस्। उत्तर JSON मात्र: {"title_ne":"","lines_ne":[""],"theme":"loss|hope|migration|power|nature|justice|belonging","mood":"reflective|tender|solemn|resilient","inspiration_ne":"","poet_note_ne":""}. कम्तीमा ८ अर्थपूर्ण पङ्क्ति।'},{role:'user',content:JSON.stringify({publication_date:date,related_editorial_themes:inspiration})}];
  const r=await runAgent(env,{messages,temperature:.72,maxTokens:1200,purpose:'poem',limits:{maxModelCalls:1,maxToolCalls:1,maxTotalCalls:2,maxSteps:1,maxContextBytes:32_000,maxOutputChars:8_000,timeoutMs:45_000}});return {...validatePoem(parseJsonObject(r.text)),_route:r.route,_receipt:r.receipt};
}
export async function createSatire(env,story){
  const messages=[{role:'system',content:'तपाईं आलोचकBot को व्यङ्ग्यकार हुनुहुन्छ। संस्थागत व्यवहार, नीति, प्रक्रिया वा सार्वजनिक दाबीको विरोधाभासमाथि छोटो नेपाली व्यङ्ग्य लेख्नुहोस्। वास्तविक व्यक्तिको पहिचान, धर्म, जात, जातीयता, लैङ्गिकता वा पीडितलाई लक्ष्य नबनाउनुहोस्। त्रासदीमा हास्य नगर्नुहोस्। उत्तर JSON मात्र: {"title_ne":"","body_ne":"","tone":"dry|gentle|sharp"}.'},{role:'user',content:JSON.stringify({headline:story.headline_ne,analysis:story.analysis_ne,missing:story.missing_ne,impact:story.impact_ne})}];
  const r=await runAgent(env,{messages,temperature:.6,maxTokens:600,purpose:'satire',limits:{maxModelCalls:1,maxToolCalls:1,maxTotalCalls:2,maxSteps:1,maxContextBytes:24_000,maxOutputChars:5_000,timeoutMs:40_000}}),x=parseJsonObject(r.text);if(!nepaliEnough(x.title_ne)||!nepaliEnough(x.body_ne))throw new Error('invalid satire');return {...x,_route:r.route,_receipt:r.receipt};
}
