'use client';
import {useEdition} from './preferences';
import {text as t} from '@/lib/types';
import {numeral} from '@/lib/i18n';
import {Browse} from './browse';

const report='https://www.nrb.org.np/contents/uploads/2026/12/Current-Macroeconomic-and-Financial-Situation-EnglishBased-on-Four-Months-data-of-2026.27.pdf#page=11';
const figures=[
 [t('नेप्से सूचक','NEPSE index'),'2,540.58','2,648.90'],
 [t('बजार पुँजीकरण (रु. अर्ब)','Market capitalization (NPR billion)'),'4,265.68','4,559.71'],
 [t('सूचीकृत कम्पनी','Listed companies'),'283','305'],
] as const;
export function Market(){const {t:tr,pref}=useEdition();return <>
 <Browse category="market" beforeResults={<article className="article">
 <p className="eyebrow">{tr(t('राष्ट्र बैंकको प्रतिवेदनमा आधारित','Based on Nepal Rastra Bank data'))}</p>
 <h2>{tr(t('नेप्सेको वार्षिक तुलना: सूचक बढ्यो, तर त्यसले सबै कम्पनीको कथा भन्दैन','NEPSE year over year: the index rose, but it does not tell every company’s story'))}</h2>
 <p>{tr(t('राष्ट्र बैंकको चारमहिने प्रतिवेदनले सन् २०२५ र २०२६ को नोभेम्बर मध्यको बजार तुलना गर्छ। यो आजको कारोबार मूल्य होइन।','Nepal Rastra Bank’s four-month report compares mid-November 2025 and mid-November 2026. These are historical figures, not today’s prices.'))}</p>
 <div className="table-wrap"><table><thead><tr><th scope="col">{tr(t('सूचक','Measure'))}</th><th scope="col">{numeral(tr(t('नोभेम्बर मध्य 2025','Mid-November 2025')),pref.neDigits)}</th><th scope="col">{numeral(tr(t('नोभेम्बर मध्य 2026','Mid-November 2026')),pref.neDigits)}</th></tr></thead><tbody>{figures.map(([label,a,b])=><tr key={label.en}><th scope="row">{tr(label)}</th><td>{numeral(a,pref.neDigits)}</td><td>{numeral(b,pref.neDigits)}</td></tr>)}</tbody></table></div>
 <h3>{tr(t('अङ्कले के देखाउँछ?','What these figures show'))}</h3>
 <p>{tr(t('दुई मितिबीच सूचक करिब ४.३ प्रतिशतले बढ्यो। बजार पुँजीकरण करिब ६.९ प्रतिशतले बढ्यो। पुँजीकरणले कुल सूचीकृत सेयरको बजार मूल्य देखाउँछ; त्यो बजारमा त्यति नै नयाँ पैसा भित्रिएको वा त्यति नै कारोबार भएको मापन होइन। सूचीकृत कम्पनीको सङ्ख्या पनि बढेकाले दुई अङ्कलाई एउटै तरिकाले पढ्न मिल्दैन।','The index rose about 4.3% across the two dates, while capitalization rose about 6.9%. Capitalization is the value of listed shares, not a measure of cash entering the market or daily trading turnover. The number of listed companies also changed, so the two measures are not interchangeable.'))}</p>
 <p>{tr(t('पछिल्लो तुलनामा बैंक, वित्तीय संस्था र बीमा कम्पनीको हिस्सा कुल पुँजीकरणको ५२.२ प्रतिशत थियो। त्यसैले बजारको समग्र अङ्क हेर्दा क्षेत्रगत वितरण पनि हेर्नुपर्छ। यस प्रतिवेदनले कति कम्पनीको मूल्य बढ्यो, मूल्य किन बदलियो वा अर्को सत्रमा के हुन्छ भन्ने बताउँदैन।','Banks, other financial institutions and insurers accounted for 52.2% of market capitalization at the latest comparison date. Sector composition matters when reading the aggregate. This report does not establish how many companies gained, why individual prices moved, or what happens next.'))}</p>
 <p><a href={report} target="_blank" rel="noopener noreferrer">{tr(t('मूल स्रोत: नेपाल राष्ट्र बैंक, पृष्ठ ११','Primary source: Nepal Rastra Bank, page 11'))} ↗</a>{' · '}<a href="https://nepalstock.com/" target="_blank" rel="noopener noreferrer">{tr(t('आजको कारोबारका लागि नेप्से','For current trading data, see NEPSE'))} ↗</a></p>
 </article>}/>
 </>}
