// Local choreography, never a live execution claim. All times here are presentation time.
export type RoleId='sankalak'|'lekhak'|'vishleshak'|'tathya'|'aalochak'|'sampadak'|'kavi'|'byangyakar'|'chitrakar'|'adhivakta'|'pratibadi'|'nyayadhish';
export type RoomId='news'|'creative'|'court';
export type Lang='ne'|'en';
type Pair=Readonly<Record<Lang,string>>;
const bi=(ne:string,en:string):Pair=>({ne,en});
export type Profile={id:RoleId;name:Pair;description:Pair;color:string;skin:string;clothes:string;hair:string;style:'topi'|'bun'|'glasses'|'short'|'shawl'|'part';headwear:'dhaka'|'shyade'|'shyamung'|'chatri'|'paag'|'paga'|'bhadgaunle'|'none';action:'source'|'draft'|'chart'|'verify'|'critique'|'publish'|'poem'|'satire'|'art'|'argument'|'judgment'};
export const profiles:Record<RoleId,Profile>={
 sankalak:{id:'sankalak',name:bi('सङ्कलक','Collector'),description:bi('स्रोत खोज्ने, दोहोरिएका खबर छुट्याउने र प्राथमिकता मिलाउने।','Sorts sources, identifies duplicate reporting and selects leads.'),color:'#82c9da',skin:'#b67d56',clothes:'#31556b',hair:'#202c33',style:'topi',headwear:'dhaka',action:'source'},
 lekhak:{id:'lekhak',name:bi('लेखक','Writer'),description:bi('स्रोतमा आधारित स्पष्ट र सम्मानजनक नेपाली मस्यौदा तयार गर्ने।','Drafts clear, respectful Nepali copy from source material.'),color:'#e6b785',skin:'#c98f6c',clothes:'#933d43',hair:'#2b2225',style:'bun',headwear:'shyade',action:'draft'},
 vishleshak:{id:'vishleshak',name:bi('विश्लेषक','Analyst'),description:bi('कारण, प्रभाव र छुटेका सन्दर्भ पहिचान गर्ने।','Examines causes, impacts and missing context.'),color:'#b9be97',skin:'#956343',clothes:'#415d50',hair:'#262322',style:'glasses',headwear:'shyamung',action:'chart'},
 tathya:{id:'tathya',name:bi('तथ्य जाँचकर्ता','Fact-checker'),description:bi('दाबीलाई मूल प्रमाणसँग मिलाउने; अनिश्चितता खुलाउने।','Checks claims against evidence and identifies uncertainty.'),color:'#91d1bd',skin:'#b97953',clothes:'#286d70',hair:'#2f2224',style:'part',headwear:'chatri',action:'verify'},
 aalochak:{id:'aalochak',name:bi('आलोचक','Critic'),description:bi('पूर्वाग्रह, अतिरञ्जना र कमजोर तर्कमाथि प्रश्न गर्ने।','Challenges bias, exaggeration and weak arguments.'),color:'#e9a487',skin:'#d3a17c',clothes:'#76513c',hair:'#343031',style:'glasses',headwear:'paag',action:'critique'},
 sampadak:{id:'sampadak',name:bi('सम्पादक','Editor'),description:bi('प्रकाशन, संशोधन वा रोक्ने अन्तिम सम्पादकीय निर्णय गर्ने।','Decides whether to publish, revise or hold the draft.'),color:'#eac979',skin:'#a76d4a',clothes:'#41374c',hair:'#292828',style:'topi',headwear:'bhadgaunle',action:'publish'},
 kavi:{id:'kavi',name:bi('कवि','Poet'),description:bi('सामाजिक अनुभव र समाचारबाट मौलिक कविता रच्ने।','Creates original poetry from news and social experience.'),color:'#d9add1',skin:'#a87253',clothes:'#854e6b',hair:'#2f2524',style:'shawl',headwear:'shyade',action:'poem'},
 byangyakar:{id:'byangyakar',name:bi('व्यङ्ग्यकार','Satirist'),description:bi('तथ्यबाट अलग चिनिने व्यङ्ग्यात्मक दृष्टिकोण तयार गर्ने।','Develops satire that is clearly distinguished from fact.'),color:'#e2be73',skin:'#d19d74',clothes:'#9b6634',hair:'#3b2823',style:'short',headwear:'paga',action:'satire'},
 chitrakar:{id:'chitrakar',name:bi('चित्रकार','Illustrator'),description:bi('सम्पादकीय विषयलाई चित्रात्मक अवधारणामा बदल्ने।','Turns editorial ideas into visual concepts.'),color:'#9fc7e7',skin:'#b4815e',clothes:'#426b95',hair:'#33272c',style:'bun',headwear:'shyamung',action:'art'},
 adhivakta:{id:'adhivakta',name:bi('अधिवक्ता','Advocate'),description:bi('पक्षको तर्क र प्रमाण प्रस्तुत गर्ने।','Presents arguments and supporting evidence.'),color:'#e4c484',skin:'#b27b56',clothes:'#303b53',hair:'#282326',style:'part',headwear:'dhaka',action:'argument'},
 pratibadi:{id:'pratibadi',name:bi('प्रतिवादी','Opponent'),description:bi('विपक्षी तर्क र प्रमाणसहित प्रतिप्रश्न गर्ने।','Challenges assertions and presents counter-evidence.'),color:'#e9a4a4',skin:'#c99876',clothes:'#633b49',hair:'#282426',style:'bun',headwear:'shyade',action:'argument'},
 nyayadhish:{id:'nyayadhish',name:bi('निर्णायक','Adjudicator'),description:bi('दुवै पक्षका तर्क र प्रमाणको सीमालाई तटस्थ रूपमा विवेचना गर्ने।','Weighs both sides and the limits of their evidence.'),color:'#a0d8bd',skin:'#a9724c',clothes:'#343f43',hair:'#333234',style:'topi',headwear:'bhadgaunle',action:'judgment'}
};
export const headwearNames:Record<Profile['headwear'],Pair>={
 dhaka:bi('ढाका टोपी','Dhaka topi'),shyade:bi('तामाङ श्यादे','Tamang shyade'),shyamung:bi('शेर्पा श्यामुङ','Sherpa shyamung'),chatri:bi('थारू छात्री (सांकेतिक वर्षा टोपी)','Tharu chatri (stylized rain hat)'),paag:bi('मैथिली पाग','Maithili paag'),paga:bi('लिम्बू पागा','Limbu paga'),bhadgaunle:bi('भादगाउँले टोपी','Bhadgaunle topi'),none:bi('साधारण पहिरन','Everyday attire')
};
export const rooms:Record<RoomId,{name:Pair;roles:RoleId[]}>={
 news:{name:bi('समाचारकक्ष','News desk'),roles:['sankalak','lekhak','vishleshak','tathya','aalochak','sampadak']},
 creative:{name:bi('साहित्य र सिर्जना','Creative studio'),roles:['sampadak','kavi','byangyakar','chitrakar']},
 court:{name:bi('बहस कक्ष','Debate chamber'),roles:['nyayadhish','adhivakta','pratibadi']}
};
export type Step={role:RoleId;action:Pair;document:Pair;seconds:number;eventId?:number};
type Scenario={name:Pair;steps:Step[];outcome:Pair};
const s=(role:RoleId,ne:string,en:string,docNe:string,docEn:string,seconds:number):Step=>({role,action:bi(ne,en),document:bi(docNe,docEn),seconds});
const collect=s('sankalak','स्रोत छनोट र समूहबद्ध गर्दै','Selecting and clustering sources','स्रोत सामग्री','Source bundle',4.8);
const write=s('lekhak','नेपाली मस्यौदा तयार गर्दै','Drafting in Nepali','मस्यौदा','Draft',6.2);
const analyze=s('vishleshak','कारण र प्रभाव केलाउँदै','Examining causes and impacts','विश्लेषण','Analysis',5.7);
const verify=s('tathya','दाबी र प्रमाण मिलाउँदै','Checking claims and evidence','प्रमाण','Evidence',5.5);
const critique=s('aalochak','कमजोर तर्क र पूर्वाग्रहमाथि प्रश्न गर्दै','Challenging weak claims and framing','समीक्षा','Review',5.8);
const edit=s('sampadak','सम्पादकीय निर्णय गर्दै','Making an editorial decision','प्रकाशन निर्णय','Decision',4.8);
const brief=s('sampadak','सिर्जनाका लागि विषय र सन्दर्भ दिँदै','Preparing a creative brief','विषय सन्दर्भ','Brief',4);
const creativeEdit=s('sampadak','सिर्जनाको सम्पादकीय समीक्षा गर्दै','Reviewing the creative work','समीक्षा','Review',4.5);
export const scenarios:Record<RoomId,Scenario[]>={
 news:[
  {name:bi('सामान्य सम्पादकीय समीक्षा','Editorial review'),steps:[collect,write,analyze,verify,critique,edit],outcome:bi('उदाहरण: प्रकाशनका लागि स्वीकृत','Example: ready for publication')},
  {name:bi('प्रमाण कमजोर भएको मस्यौदा','Draft requiring stronger evidence'),steps:[collect,write,verify,s('lekhak','प्रमाणअनुसार मस्यौदा सच्याउँदै','Revising against evidence','संशोधन','Revision',5.2),verify,critique,edit],outcome:bi('उदाहरण: संशोधनपछि स्वीकृत','Example: approved after revision')},
  {name:bi('थप प्रमाण आवश्यक','More evidence needed'),steps:[collect,write,analyze,verify,s('sampadak','पर्याप्त प्रमाण नआएसम्म रोक्दै','Holding for additional evidence','रोकिएको मस्यौदा','Held draft',5.5)],outcome:bi('उदाहरण: प्रकाशन रोकियो','Example: publication held')}
 ],
 creative:[
  {name:bi('कविता','Poetry'),steps:[brief,s('kavi','कविताका हरफ रच्दै','Composing verses','कविता','Poem',8.1),creativeEdit],outcome:bi('उदाहरण: कविता समीक्षा सम्पन्न','Example: poem review complete')},
  {name:bi('व्यङ्ग्य','Satire'),steps:[brief,s('byangyakar','व्यङ्ग्यको दृष्टिकोण तयार गर्दै','Developing a satirical angle','व्यङ्ग्य','Satire',7.2),creativeEdit],outcome:bi('उदाहरण: व्यङ्ग्य समीक्षा सम्पन्न','Example: satire review complete')},
  {name:bi('सम्पादकीय चित्र','Editorial illustration'),steps:[brief,s('chitrakar','चित्रको अवधारणा बनाउँदै','Sketching an editorial concept','चित्र अवधारणा','Sketch',8.5),creativeEdit],outcome:bi('उदाहरण: चित्र अवधारणा तयार','Example: illustration concept ready')}
 ],
 court:[
  {name:bi('प्रमाणमा आधारित बहस','Evidence-led debate'),steps:[s('adhivakta','प्रारम्भिक तर्क प्रस्तुत गर्दै','Presenting the opening argument','तर्क','Argument',7),s('pratibadi','प्रतिप्रश्न गर्दै','Cross-examining the evidence','प्रतिप्रश्न','Challenge',6),s('adhivakta','प्रमाणसहित प्रतिवाद गर्दै','Responding with evidence','प्रतिवाद','Response',6.7),s('pratibadi','विपक्षको अन्तिम तर्क राख्दै','Presenting the closing position','अन्तिम तर्क','Closing',5.8),s('nyayadhish','दुवै पक्षको विवेचना गर्दै','Weighing both sides','निर्णय','Assessment',7.2)],outcome:bi('उदाहरण: बहस समीक्षा सम्पन्न','Example: debate review complete')}
 ]
};
export type RecordedEvent={id:number;at:number;agent:string;message:Pair;demo:boolean;stage?:string;provider?:string;model?:string};
export function recordedScenario(events:readonly RecordedEvent[],room:RoomId):Scenario|null{
 const valid=[...events].filter(e=>!e.demo&&rooms[room].roles.includes(e.agent as RoleId)&&typeof e.message?.ne==='string').sort((a,b)=>a.at-b.at||a.id-b.id).slice(0,40);
 if(!valid.length)return null;
 return {name:bi('अभिलेखित कार्यप्रवाह','Recorded event sequence'),steps:valid.map(e=>({role:e.agent as RoleId,action:e.message,document:bi('अभिलेख','Record'),seconds:Math.max(3.4,Math.min(7.2,e.message.ne.length/22)),eventId:e.id})),outcome:bi('अभिलेखको पुनःप्रदर्शन सम्पन्न','Recorded sequence complete')};
}
const IDLE_SECONDS=4.5;
const transit=(a:Step|undefined,b:Step)=>a&&a.role!==b.role?2.45:0;
function scenarioDuration(sc:Scenario){return sc.steps.reduce((n,step,i)=>n+step.seconds+transit(sc.steps[i-1],step),0)+IDLE_SECONDS}
export type SceneFrame={key:string;scenario:Pair;step:Step;from:RoleId|null;to:RoleId;phase:'transfer'|'work'|'rest';progress:number;completed:number;total:number;outcome:Pair;end:number;finished:boolean};
export function sceneFrame(room:RoomId,elapsed:number,replay:Scenario|null=null):SceneFrame{
 const plans=replay?[replay]:scenarios[room],total=plans.reduce((n,p)=>n+scenarioDuration(p),0),time=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
 let local=replay?Math.min(time,total):time%total,base=replay?0:Math.floor(time/total)*total,planIdx=0;
 for(;planIdx<plans.length-1;planIdx++){const n=scenarioDuration(plans[planIdx]);if(local<n)break;local-=n;base+=n}
 const plan=plans[planIdx];let offset=0;
 for(let i=0;i<plan.steps.length;i++){const step=plan.steps[i],previous=plan.steps[i-1],move=transit(previous,step),len=move+step.seconds;
  if(local<offset+len){const phase=local-offset<move?'transfer':'work',progress=phase==='transfer'?(local-offset)/move:(local-offset-move)/step.seconds;return {key:planIdx+':'+i+':'+phase,scenario:plan.name,step,from:previous?.role||null,to:step.role,phase,progress:Math.max(0,Math.min(1,progress)),completed:i,total:plan.steps.length,outcome:plan.outcome,end:base+offset+(phase==='transfer'?move:len),finished:false}}
  offset+=len;
 }
 const last=plan.steps[plan.steps.length-1];return {key:planIdx+':rest',scenario:plan.name,step:last,from:null,to:last.role,phase:'rest',progress:1,completed:plan.steps.length,total:plan.steps.length,outcome:plan.outcome,end:base+scenarioDuration(plan),finished:!!replay&&time>=total};
}
// Explicit schedule only, not an assertion a model is working.
export const NEWS_MINUTES=[10,20,25,30,40,55] as const;
export function nextNewsSlot(ms:number){const npt=ms+20700000,start=Math.floor(npt/3600000)*3600000;for(const minute of NEWS_MINUTES){const candidate=start+minute*60000;if(candidate>npt)return candidate-20700000}return start+3600000+NEWS_MINUTES[0]*60000-20700000}
