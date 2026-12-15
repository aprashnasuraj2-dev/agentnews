'use client';
import {useState} from 'react';
import {useEdition} from '@/components/preferences';
import {text} from '@/lib/types';
const t=text;
const questions=[
['सबैलाई मन परेको योजना','A plan loved by everyone','नगरको प्रस्तावित योजना','The municipality’s proposed plan'],
['अभूतपूर्व सफलता','Unprecedented success','पहिलो चरणको विवरण','First-phase report'],
['पूर्ण रूपमा असफल नीति','A completely failed policy','नीतिको समीक्षा','Review of the policy'],
['चमत्कारी एआई','Miracle AI','अनुवाद परीक्षण','Translation test'],
['बजार अब सधैँ बढ्छ','The market will rise forever','आजको कारोबार','Today’s session'],
['जनताले एकमतले स्वीकारे','People unanimously approved','सुनुवाइ आयोजना भयो','A hearing was held'],
['समस्या एकै दिनमा समाप्त','The problem ended in one day','नयाँ सेवा सुरु भयो','A new service began'],
['अयोग्य साबित भएका सबै','Everyone proved incompetent','छनोटको नतिजा','Selection results'],
['कहिल्यै नदेखिएको उपलब्धि','An achievement never seen before','सार्वजनिक प्रतिवेदन','Public report'],
['एउटै सही समाधान','The only correct solution','एउटा प्रस्तावित विकल्प','One proposed option'],
['शुल्क तिर्ने सबै खुसी','Everyone paying the fee is happy','शुल्क तालिका','Fee schedule'],
['पूर्ण निष्पक्ष छनोट','Absolutely fair selection','प्रकाशित मापदण्ड','Published criteria'],
['देशकै उत्कृष्ट सेवा','The best service in the country','सेवा परीक्षण','Service pilot'],
['कुनै जोखिम बाँकी छैन','No risk remains','जोखिम नक्सा','Risk map'],
['आलोचना गर्नेहरू सबै गलत','All critics are wrong','समीक्षाका विषय','Review topics'],
['नयाँ योजना पक्कै सफल','The new plan will certainly succeed','योजनाको मस्यौदा','Draft plan'],
['अर्थतन्त्रको सम्पूर्ण समाधान','The complete solution to the economy','व्यवसाय सहायता योजना','Business support plan'],
['सबै समस्या प्रविधिले हल गर्छ','Technology solves every problem','डिजिटल पाठको परीक्षण','Digital lesson trial'],
['इतिहासकै सबैभन्दा राम्रो कार्यक्रम','The best program in history','कार्यक्रमको बजेट','Program budget'],
['प्रश्न गर्नुपर्ने केही छैन','Nothing needs questioning','सार्वजनिक निर्णय','Public decision']
] as const;
export function BiasGame(){const {t:tr}=useEdition();const [index,setIndex]=useState(0);const [score,setScore]=useState(0);const [answer,setAnswer]=useState<boolean|null>(null);const done=index>=questions.length;const q=questions[Math.min(index,questions.length-1)];const biased=t(q[0],q[1]),neutral=t(q[2],q[3]);const options=index%2===0?[biased,neutral]:[neutral,biased];function choose(which:number){if(answer!==null)return;const good=which===index%2;setAnswer(good);if(good)setScore(s=>s+1)}return <section className="panel"><h2>{tr(t('पक्षपाती भाषा चिन्नुहोस्','Spot the bias'))}</h2><p>{tr(t('प्रमाणबिना निष्कर्ष वा अतिशयोक्ति गर्ने अभिव्यक्ति छान्नुहोस्।','Choose the expression that makes an unsupported conclusion or exaggerates.'))}</p><p className="meta">{score} / {questions.length} · {done?tr(t('सम्पन्न','Completed')):index+1}</p>{done?<button className="primary" onClick={()=>{setIndex(0);setScore(0);setAnswer(null)}}>{tr(t('फेरि खेल्नुहोस्','Play again'))}</button>:<><div className="controls">{options.map((option,i)=><button className="outline" disabled={answer!==null} key={i} onClick={()=>choose(i)}>{tr(option)}</button>)}</div>{answer!==null&&<><p role="status">{answer?tr(t('ठीक!','Correct!')):tr(t('यो पटक मिलेन।','Not this time.'))} {tr(t('प्रमाणको सीमा नाघेको अभिव्यक्ति: ','The unsupported expression: '))}{tr(biased)}</p><button className="primary" onClick={()=>{setIndex(i=>i+1);setAnswer(null)}}>{tr(t('अर्को','Next'))}</button></>}</>}</section>}
