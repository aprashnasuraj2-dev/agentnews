/* eslint-disable */
import {parseJsonObject} from './providers.js';
import {runAgent} from './tool-runtime.js';

const categories=new Set(['national','international','politics','tech','market','economy','employment','society','education','health','environment','tourism','sports','entertainment','opinion']);
function pct(n){const x=Number(n);if(!Number.isFinite(x))return 0;return Math.max(0,Math.min(100,Math.round(x>0&&x<=1?x*100:x)))}
function nepaliEnough(value){return typeof value==='string'&&value.length>=8&&/[\u0900-\u097f]/.test(value)}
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
function newsroomTools(env,article){
  return [
    {name:'related_coverage',description:'Read up to five bounded metadata/snippet records from other fetched articles in the same local coverage cluster. No web access and no writes.',parameters:{type:'object',properties:{},additionalProperties:false},execute:async()=>({items:(await env.DB.prepare("SELECT r.id,r.title,r.snippet,r.url,r.author,r.published_at,s.name outlet FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.cluster_key=?1 AND r.id<>?2 ORDER BY r.published_at DESC LIMIT 5").bind(article.cluster_key,article.id).all()).results})},
    {name:'headline_history',description:'Read bounded observed headline history for the current source article to detect title changes. No web access and no writes.',parameters:{type:'object',properties:{},additionalProperties:false},execute:async()=>({items:(await env.DB.prepare("SELECT title,seen_at FROM headline_history WHERE article_id=?1 ORDER BY seen_at DESC LIMIT 8").bind(article.id).all()).results})},
    {name:'source_context',description:'Read bounded source registry metadata for outlets represented in this cluster, including configured trust level and feed identity. No article bodies, no web access and no writes.',parameters:{type:'object',properties:{},additionalProperties:false},execute:async()=>({items:(await env.DB.prepare("SELECT DISTINCT s.id,s.name,s.homepage_url,s.language,s.trust_level,s.last_fetched_at FROM raw_articles r JOIN sources s ON s.id=r.source_id WHERE r.cluster_key=?1 ORDER BY s.trust_level DESC LIMIT 8").bind(article.cluster_key).all()).results})}
  ];
}
export async function analyzeArticle(env,article,source){
  const tools=env.AGENT_TOOLS_ENABLED==='true'?newsroomTools(env,article):[];
  const messages=[
    {role:'system',content:'तपाईं आलोचकBot को सम्पादकीय विश्लेषक हुनुहुन्छ। उत्तर नेपाली देवनागरीमा JSON वस्तुका रूपमा मात्र दिनुहोस्। मूल समाचारको वाक्य नक्कल नगर्नुहोस्। तथ्य र व्याख्या छुट्याउनुहोस्। एउटै स्रोत भए confidence कम राख्नुहोस् र missing_ne मा स्वतन्त्र पुष्टि नपुगेको कुरा स्पष्ट लेख्नुहोस्। उपलब्ध नभएको तथ्य नबनाउनुहोस्। उपलब्ध newsroom tools आवश्यक परे मात्र प्रयोग गर्नुहोस्; tool परिणामहरू पनि स्रोत-सन्दर्भ हुन्, स्वतः प्रमाणित सत्य होइनन्। category: national, international, politics, tech, market, economy, employment, society, education, health, environment, tourism, sports, entertainment, opinion. Schema: {"headline_ne":"","summary_ne":"","analysis_ne":"","missing_ne":"","impact_ne":"","category":"","confidence":0,"framing_score":0,"claims":[{"text_ne":"","status":"supported|uncertain|disputed|opinion","explanation_ne":"","confidence":0}]}'},
    {role:'user',content:JSON.stringify({outlet:source.name,title:article.title,snippet:article.snippet,url:article.url,published_at:article.published_at,notice:'यो RSS/source metadata हो; पूरा लेख होइन। उपलब्ध विवरणभन्दा बाहिर तथ्य नबनाउनुहोस्।'})}
  ];
  const r=await runAgent(env,{messages,tools,temperature:.18,maxTokens:1400,purpose:'analysis',limits:{maxModelCalls:3,maxToolCalls:3,maxTotalCalls:5,maxSteps:3,maxContextBytes:40_000,maxOutputChars:10_000,timeoutMs:65_000}});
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
