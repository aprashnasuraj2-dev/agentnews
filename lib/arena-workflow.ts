// Pure device-side choreography. No server state, I/O or inference.
export const roles=[
 {id:'sankalak',ne:'सङ्कलक',en:'Collector',x:60,y:65,c:'#79d9ed',glyph:'source'},
 {id:'lekhak',ne:'लेखक',en:'Writer',x:180,y:65,c:'#f4ca85',glyph:'write'},
 {id:'vishleshak',ne:'विश्लेषक',en:'Analyst',x:300,y:65,c:'#b9a8f5',glyph:'chart'},
 {id:'aalochak',ne:'आलोचक',en:'Critic',x:60,y:176,c:'#f0a6ad',glyph:'search'},
 {id:'tathya',ne:'तथ्य',en:'Fact desk',x:180,y:176,c:'#83dfc2',glyph:'check'},
 {id:'sampadak',ne:'सम्पादक',en:'Editor',x:300,y:176,c:'#9bd6f4',glyph:'publish'},
 {id:'kavi',ne:'कवि',en:'Poet',x:60,y:287,c:'#cbb6fa',glyph:'write'},
 {id:'byangyakar',ne:'व्यङ्ग्यकार',en:'Satirist',x:180,y:287,c:'#f3c67b',glyph:'spark'},
 {id:'chitrakar',ne:'चित्रकार',en:'Illustrator',x:300,y:287,c:'#b5c6fa',glyph:'image'},
 {id:'adhivakta',ne:'अधिवक्ता',en:'Advocate',x:60,y:398,c:'#f3cb80',glyph:'scale'},
 {id:'pratibadi',ne:'प्रतिवादी',en:'Opponent',x:180,y:398,c:'#f1a4aa',glyph:'scale'},
 {id:'nyayadhish',ne:'न्यायाधीश',en:'Judge',x:300,y:398,c:'#83dfc2',glyph:'scale'}
] as const;
export type RoleId=typeof roles[number]['id'];
export type Step={role:RoleId;ne:string;en:string;doc:string;seconds:number};
export const lanes:readonly {id:string;ne:string;en:string;offset:number;steps:readonly Step[]}[]=[
 {id:'news',ne:'समाचार',en:'News',offset:0,steps:[
 {role:'sankalak',ne:'स्रोत सङ्कलन र छनोट',en:'Collect and select sources',doc:'RSS',seconds:5},
 {role:'lekhak',ne:'नेपाली मस्यौदा',en:'Draft in Nepali',doc:'DRAFT',seconds:6},
 {role:'vishleshak',ne:'कारण र प्रभाव',en:'Analyze causes and impact',doc:'CONTEXT',seconds:6},
 {role:'tathya',ne:'प्रमाण र सन्दर्भ जाँच',en:'Verify evidence',doc:'EVIDENCE',seconds:5},
 {role:'aalochak',ne:'प्रतिवाद र छुटेका प्रश्न',en:'Challenge assumptions',doc:'REVIEW',seconds:6},
 {role:'sampadak',ne:'सम्पादकीय निर्णय',en:'Editorial admission',doc:'EDITION',seconds:5}]},
 {id:'creative',ne:'सिर्जना',en:'Creative',offset:8,steps:[
 {role:'sampadak',ne:'विषयको सन्दर्भ',en:'Topic context',doc:'BRIEF',seconds:5},
 {role:'kavi',ne:'कविताको सिर्जना',en:'Compose poetry',doc:'POEM',seconds:7},
 {role:'byangyakar',ne:'व्यङ्ग्यको सिर्जना',en:'Develop satire',doc:'SATIRE',seconds:6},
 {role:'chitrakar',ne:'चित्रको अवधारणा',en:'Illustration concept',doc:'ART',seconds:6}]},
 {id:'court',ne:'अदालत',en:'Court',offset:13,steps:[
 {role:'adhivakta',ne:'प्रारम्भिक तर्क',en:'Opening argument',doc:'CASE',seconds:6},
 {role:'pratibadi',ne:'प्रतिप्रश्न र विपक्षी तर्क',en:'Cross-examination',doc:'CHALLENGE',seconds:6},
 {role:'adhivakta',ne:'प्रमाणसहित प्रतिवाद',en:'Evidence-led rebuttal',doc:'RESPONSE',seconds:6},
 {role:'pratibadi',ne:'अन्तिम विपक्षी तर्क',en:'Closing rebuttal',doc:'CLOSING',seconds:5},
 {role:'nyayadhish',ne:'तर्क र प्रमाणको विवेचना',en:'Examine both arguments',doc:'JUDGMENT',seconds:6}]}
];
export const TRANSFER=2;
export function workflowFrame(steps:readonly Step[],elapsed:number){
 const total=steps.reduce((n,s)=>n+s.seconds,0);let local=((elapsed%total)+total)%total,index=0;
 for(;index<steps.length-1&&local>=steps[index].seconds;index++)local-=steps[index].seconds;
 return {index,step:steps[index],previous:steps[(index+steps.length-1)%steps.length],next:steps[(index+1)%steps.length],phase:local<TRANSFER?'transfer' as const:'work' as const,progress:Math.min(1,local/TRANSFER)};
}
