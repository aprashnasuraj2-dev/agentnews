import {text as t,type StoryCategory,type Language} from './types';
export const labels:Record<StoryCategory,ReturnType<typeof t>> = {
 national:t('राष्ट्रिय राजनीति','National politics'), international:t('अन्तर्राष्ट्रिय राजनीति','International politics'),
 tech:t('प्रविधि र एआई','IT & AI'), market:t('सेयर बजार','Share market'), economy:t('अर्थतन्त्र र व्यवसाय','Economy & business'),
 employment:t('वैदेशिक रोजगारी','Employment & remittance'), society:t('समाज','Society'), education:t('शिक्षा','Education'),
 health:t('स्वास्थ्य','Health'), environment:t('वातावरण र जलवायु','Environment & climate'), tourism:t('पर्यटन','Tourism'),
 sports:t('खेलकुद','Sports'), entertainment:t('मनोरञ्जन','Entertainment'), opinion:t('विचार','Opinion'),
 politics:t('राजनीति','Politics'), other:t('अन्य समाचार','Other news')
};
export const ui = {
 home:t('गृहपृष्ठ','Home'), search:t('खोज्नुहोस्','Search'), arena:t('ए आई एजेन्ट समाचारकक्ष','AI Agent Newsroom'),
 fun:t('व्यङ्ग्य','Satire'), cartoon:t('सम्पादकीय कार्टुन','Editorial cartoon'),
 demo:t('काल्पनिक नमुना · वास्तविक समाचार होइन','DEMO DATA · Not real news'),
 top:t('आजका मुख्य विश्लेषण','Top analyses'), lead:t('मुख्य विश्लेषण','Lead analysis'),
 sources:t('स्रोत','sources'), read:t('मिनेट पढाइ','min read'), compare:t('दृष्टिकोण तुलना','Coverage comparison'),
 missing:t('के छुटेको छ?','What is missing?'),
 analysis:t('आलोचनात्मक विश्लेषण','Critical analysis'), methodology:t('कार्यविधि','Methodology'),
 outlets:t('स्रोत परिचय','Outlets'), saved:t('सुरक्षित समाचार','Saved stories'), fact:t('तथ्य परीक्षण','Fact-check hub'),
 corrections:t('सुधार अभिलेख','Corrections'), subscribe:t('न्युजलेटर','Newsletter'), offline:t('इन्टरनेट सम्पर्क छैन','Offline'),
 retry:t('फेरि प्रयास गर्नुहोस्','Retry'), empty:t('कुनै सामग्री भेटिएन।','No matching content.'),
 loading:t('सामग्री आउँदैछ','Loading content'), error:t('सामग्री खोल्न सकिएन।','Unable to load content.'),
 next:t('अर्को','Next'), previous:t('अघिल्लो','Previous'), close:t('बन्द गर्नुहोस्','Close'),
};
export function locale(value:string):Language{return value==='en'?'en':'ne'}
export function numeral(value:string|number,ne:boolean):string{return String(value).replace(/[0-9]/g,d=>ne?'०१२३४५६७८९'[Number(d)]:d)}
export function route(lang:Language,path=''):string{if(path.startsWith('literature/')&&!/^literature\/(today|archive|collection|read|launch-poem|kavi-\d+)$/.test(path))return '/'+lang+'/literature/read?id='+encodeURIComponent(path.slice(11));if(path.startsWith('story/')&&!/^story\/(story-\d+|launch-[a-z]+)$/.test(path)&&path!=='story/read')return '/'+lang+'/story/read?id='+encodeURIComponent(path.slice(6));return '/'+lang+(path?'/'+path.replace(/^\/+/, ''):'')}
