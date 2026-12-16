'use client';
import {useEdition} from './preferences';
import {usePublishedStories} from './published-stories';
import {StoryCard} from './editorial';
import {recentLocalServices} from '@/lib/local-service';
import {text as pair} from '@/lib/types';

const officials=[
 {label:pair('जिल्ला प्रशासन कार्यालय, दोलखा','District Administration Office, Dolakha'),note:pair('कार्यालयका पछिल्ला सूचना र सेवा विवरण','Latest district notices and service information'),url:'https://daodolakha.moha.gov.np/en/latest'},
 {label:pair('भीमेश्वर नगरपालिकाका आपत्कालीन सम्पर्क','Bhimeshwor Municipality emergency directory'),note:pair('चरिकोट आसपासका आधिकारिक सम्पर्क नम्बर','Official emergency contacts for the Charikot area'),url:'https://bhimeshwormun.gov.np/en/emergency-numbers'},
 {label:pair('जिरी नगरपालिका','Jiri Municipality'),note:pair('स्थानीय सेवा, वडा र सूचनाको आधिकारिक वेबसाइट','Official site for municipal and ward services and notices'),url:'https://jirimun.gov.np/en'},
];
export function LocalServiceDesk(){
 const {t,lang}=useEdition();
 const {state}=usePublishedStories();
 const dateFormat=new Intl.DateTimeFormat(lang==='ne'?'ne-NP':'en-GB',{timeZone:'Asia/Kathmandu',dateStyle:'medium'});
 const stories=(state.status==='success'||state.status==='offline')?recentLocalServices(state.data??[]):[];
 return <>
  <header className="page-title"><h1>{t(pair('दोलखा सेवा सूचना','Dolakha service updates'))}</h1>
   <p>{t(pair('दोलखाका सडक, स्वास्थ्य र सार्वजनिक सेवाबारे स्रोतसहित प्रकाशित खबर। यात्रा वा सेवा लिनुअघि सम्बन्धित कार्यालयबाट पछिल्लो अवस्था पुष्टि गर्नुहोस्।','Source-linked reporting on roads, health and public services in Dolakha. Check the responsible office before travelling or relying on a service update.'))}</p>
  </header>
  <section aria-labelledby="local-officials">
   <h2 id="local-officials">{t(pair('आधिकारिक सूचना र सम्पर्क','Official notices and contacts'))}</h2>
   <ul>{officials.map(o=><li key={o.url}><a href={o.url} rel="noopener noreferrer">{t(o.label)} ↗</a><p className="muted">{t(o.note)}</p></li>)}</ul>
  </section>
  <section aria-labelledby="local-reporting">
   <h2 id="local-reporting">{t(pair('पछिल्ला सात दिनका प्रकाशित खबर','Published updates from the last seven days'))}</h2>
   {stories.length?<div className="story-grid">{stories.map(s=><div key={s.id}><p className="muted"><time dateTime={s.date}>{dateFormat.format(new Date(s.date))}</time> · {t(pair('प्रकाशित','Published'))}</p><StoryCard story={s}/></div>)}</div>:
    <p className="muted" role="status">{state.status==='loading'?t(pair('प्रकाशित खबर लोड हुँदैछन्।','Loading published stories.')):state.status==='success'?t(pair('यो अवधिका लागि स्रोतसहितको नयाँ स्थानीय खबर भेटिएन। माथिका आधिकारिक सूचना हेर्नुहोस्।','No source-linked local story was found for this period. Check the official notices above.')):t(pair('प्रकाशित खबर अहिले लोड भएनन्। माथिका आधिकारिक लिङ्क उपलब्ध छन्।','Published stories could not be loaded. The official links above remain available.'))}</p>}
  </section>
 </>;
}
