/* eslint-disable */
import {infer,parseJsonObject} from './providers.js';

const categories=new Set(['national','international','politics','tech','market','economy','employment','society','education','health','environment','tourism','sports','entertainment','opinion']);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Math.round(Number(n)||0)));
function nepaliEnough(value){return typeof value==='string'&&value.length>=8&&/[\u0900-\u097f]/.test(value)}
export function validateStory(x){
  for(const k of ['headline_ne','summary_ne','analysis_ne','missing_ne','impact_ne'])if(!nepaliEnough(x?.[k]))throw new Error('invalid Nepali field '+k);
  if(!categories.has(x.category))x.category='national';
  x.confidence=clamp(x.confidence,0,100);x.framing_score=clamp(x.framing_score,0,100);
  x.claims=Array.isArray(x.claims)?x.claims.slice(0,8).filter(c=>nepaliEnough(c?.text_ne)&&nepaliEnough(c?.explanation_ne)).map(c=>({...c,status:['supported','uncertain','disputed','opinion'].includes(c.status)?c.status:'uncertain',confidence:clamp(c.confidence,0,100)})):[];
  return x;
}
export function validatePoem(x){
  if(!nepaliEnough(x?.title_ne))throw new Error('invalid poem title');
  if(!Array.isArray(x?.lines_ne)||x.lines_ne.length<8||x.lines_ne.length>40||x.lines_ne.some(l=>l&&!/[\u0900-\u097f]/.test(l)))throw new Error('invalid poem lines');
  if(!nepaliEnough(x.inspiration_ne)||!nepaliEnough(x.poet_note_ne))throw new Error('invalid poem notes');
  if(!['loss','hope','migration','power','nature','justice','belonging'].includes(x.theme))x.theme='reflection';
  if(!['reflective','tender','solemn','resilient'].includes(x.mood))x.mood='reflective';
  return x;
}
export async function analyzeArticle(env,article,source){
  const messages=[
    {role:'system',content:`तपाईं आलोचकBot को सम्पादकीय विश्लेषक हुनुहुन्छ। उत्तर नेपाली देवनागरीमा मात्र JSON वस्तुका रूपमा दिनुहोस्। मूल समाचारको वाक्य नक्कल नगर्नुहोस्। तथ्य र व्याख्या छुट्याउनुहोस्। एउटै स्रोत भए confidence कम राख्नुहोस् र missing_ne मा स्वतन्त्र पुष्टि नपुगेको कुरा स्पष्ट लेख्नुहोस्। शीर्षक सनसनीपूर्ण नबनाउनुहोस्। कुनै व्यक्तिमाथि अपुष्ट आरोपलाई तथ्यका रूपमा नलेख्नुहोस्। category मध्ये एउटा मात्र: national, international, politics, tech, market, economy, employment, society, education, health, environment, tourism, sports, entertainment, opinion. Schema: {"headline_ne":"","summary_ne":"","analysis_ne":"","missing_ne":"","impact_ne":"","category":"","confidence":0,"framing_score":0,"claims":[{"text_ne":"","status":"supported|uncertain|disputed|opinion","explanation_ne":"","confidence":0}]}`},
    {role:'user',content:JSON.stringify({outlet:source.name,title:article.title,snippet:article.snippet,url:article.url,published_at:article.published_at,notice:'यो स्रोत-सन्दर्भ हो; पूरा लेख होइन। उपलब्ध विवरणभन्दा बाहिर तथ्य नबनाउनुहोस्।'})}
  ];
  const r=await infer(env,{messages,temperature:.18,maxTokens:1900,purpose:'analysis'});return {...validateStory(parseJsonObject(r.text)),_route:r};
}
export async function createPoem(env,stories,date){
  const inspiration=stories.map(s=>({id:s.id,headline:s.headline_ne,category:s.category,impact:s.impact_ne})).slice(0,10);
  const messages=[
    {role:'system',content:`तपाईं आलोचकBot को 'कवि' एजेन्ट हुनुहुन्छ। आजको नेपाली कविता सिर्जना गर्नुहोस्। कविता समाचारको सारांश होइन; दिनका व्यापक मानवीय विषय—वियोग, आशा, प्रवास, शक्ति, प्रकृति, न्याय वा अपनत्व—बाट स्वतन्त्र रूपमा प्रेरित होस्। कुनै विद्यमान कविताको पङ्क्ति, विशिष्ट कविको चिनिने शैली वा signature line नक्कल नगर्नुहोस्। वास्तविक नाम भएका व्यक्तिलाई निशाना नबनाउनुहोस्। धर्म, जात, जातीयता वा लैङ्गिक पहिचानलाई व्यङ्ग्यको लक्ष्य नबनाउनुहोस्। त्रासदी र पीडितलाई गरिमाका साथ व्यवहार गर्नुहोस्। उत्तर JSON मात्र: {"title_ne":"","lines_ne":["",...],"theme":"loss|hope|migration|power|nature|justice|belonging","mood":"reflective|tender|solemn|resilient","inspiration_ne":"","poet_note_ne":""}. कम्तीमा ८ अर्थपूर्ण पङ्क्ति, प्राकृतिक र व्याकरणिक नेपाली।`},
    {role:'user',content:JSON.stringify({publication_date:date,related_editorial_themes:inspiration})}
  ];
  const r=await infer(env,{messages,temperature:.72,maxTokens:1500,purpose:'poem'});return {...validatePoem(parseJsonObject(r.text)),_route:r};
}
export async function createSatire(env,story){
  const messages=[
    {role:'system',content:`तपाईं आलोचकBot को व्यङ्ग्यकार हुनुहुन्छ। संस्थागत व्यवहार, नीति, प्रक्रिया वा सार्वजनिक दाबीको विरोधाभासमाथि छोटो, बुद्धिमत्तापूर्ण नेपाली व्यङ्ग्य लेख्नुहोस्। वास्तविक व्यक्तिको पहिचानलाई आक्रमण नगर्नुहोस्। धर्म, जात, जातीयता, लैङ्गिकता वा पीडितलाई लक्ष्य नबनाउनुहोस्। त्रासदीमा हास्य नगर्नुहोस्। उत्तर JSON मात्र: {"title_ne":"","body_ne":"","tone":"dry|gentle|sharp"}.`},
    {role:'user',content:JSON.stringify({headline:story.headline_ne,analysis:story.analysis_ne,missing:story.missing_ne,impact:story.impact_ne})}
  ];
  const r=await infer(env,{messages,temperature:.65,maxTokens:700,purpose:'satire'}),x=parseJsonObject(r.text);
  if(!nepaliEnough(x.title_ne)||!nepaliEnough(x.body_ne))throw new Error('invalid satire');
  return {...x,_route:r};
}
