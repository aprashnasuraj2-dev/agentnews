import type {Story} from './types';

const place=/दोलखा|चरिकोट|चारिकोट|भीमेश्वर|जिरी|मेलुङ|मेलुंग|कालिञ्चोक|कालिन्चोक|शैलुङ|तामाकोशी|सिंगटी|\bdolakha\b|\bcharikot\b|\bjiri\b|\bbhimeshw[oa]r\b/iu;
const service=/सडक|यातायात|मार्ग|पुल|अस्पताल|स्वास्थ्य|खोप|राहदानी|नागरिकता|खानेपानी|विद्युत्?|बिजुली|सञ्चार|विद्यालय|राहत|सेवा|road|bridge|traffic|hospital|health|water|electricity|school|passport|service/iu;
const update=/आह्वान|अवरुद्ध|सुचारु|सञ्चालन|खुल्यो|बन्द|शिविर|मर्मत|विस्तार|कार्यान्वयन|समय|आपूर्ति|सूचना|अवरोध|स्थगित|सम्पन्न|निर्माण|closure|open|outage|notice|resume|repair|works|hours|change/iu;
const sevenDays=7*24*60*60*1000;
export function recentLocalServices(stories:Story[],now=Date.now()){
  return stories.filter(s=>{
    const age=now-Date.parse(s.date);
    // Require place and service in the headline or named entities, not just a passing
    // reference in analysis. Updates must have a published source and plausible date.
    const heading=[s.headline.ne,s.headline.en,...s.entities.map(x=>x.ne)].join(' ').normalize('NFC');
    const updateText=[heading,s.summary.ne].join(' ').normalize('NFC');
    return !s.demo&&!s.launch&&age>=-300_000&&age<=sevenDays&&place.test(heading)&&service.test(heading)&&update.test(updateText)&&s.sources.some(x=>x.url?.startsWith('https://'));
  }).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,8);
}
