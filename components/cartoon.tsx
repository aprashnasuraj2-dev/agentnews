'use client';
import Link from 'next/link';
import {useEdition} from './preferences';
import {route,numeral} from '@/lib/i18n';
import {text as t} from '@/lib/types';

export const publishedCartoonDate='2026-12-16';
const title=t('ढोका खुल्यो, अब प्रश्न भित्र पसून्','The door is open. Now let the questions in.');
const source='https://president.gov.np/functions-duties-and-powers-of-the-president-as-per-the-constitution-of-nepal/';
function Illustration({label}:{label:string}){return <svg role="img" aria-label={label} viewBox="0 0 860 470" style={{width:'100%',height:'auto',display:'block'}} xmlns="http://www.w3.org/2000/svg">
 <rect x="1" y="1" width="858" height="468" rx="12" fill="#f4ebd7" stroke="#d5c8aa" strokeWidth="2"/>
 <path d="M50 389H810M322 389V149L559 74 796 149V389M315 149H801" fill="none" stroke="#213a48" strokeWidth="7" strokeLinejoin="round"/>
 <path d="M352 169V374M750 169V374M378 169V374M724 169V374" stroke="#213a48" strokeWidth="6"/>
 <path d="M469 385V184H648V385" fill="#213a48" stroke="#213a48" strokeWidth="6"/>
 <path d="M487 195L582 164V369L487 388Z" fill="#a53047" stroke="#213a48" strokeWidth="5" strokeLinejoin="round"/>
 <circle cx="568" cy="275" r="6" fill="#f5ddb4"/>
 <path d="M582 381L628 314 760 388Z" fill="#f4c768" opacity=".9"/>
 <g fill="#fffdf2" stroke="#213a48" strokeWidth="5" strokeLinejoin="round">
  <path d="M83 215h125v70h-30l-32 31 4-31H83Z"/>
  <path d="M188 113h129v74h-28l-32 30 4-30h-73Z"/>
  <path d="M239 269h132v71h-30l-25 29 5-29h-82Z"/>
 </g>
 <g fontFamily="sans-serif" fontSize="48" fontWeight="700" textAnchor="middle" fill="#a53047"><text x="143" y="269">?</text><text x="252" y="170">?</text><text x="305" y="325">?</text></g>
 <path d="M360 237q52-3 93 20m-22-20 24 20-27 12" fill="none" stroke="#a53047" strokeWidth="4" strokeLinecap="round"/>
 <path d="M54 427H806" stroke="#b8a68b" strokeWidth="2"/>
 </svg>}
export function CartoonDetail(){const {lang,t:tr,pref}=useEdition();return <article className="article">
 <p className="eyebrow">{tr(t('सम्पादकीय कार्टुन · विचार','Editorial cartoon · opinion'))}</p>
 <h1>{tr(title)}</h1><p><time dateTime={publishedCartoonDate}>{numeral(publishedCartoonDate,pref.neDigits)}</time> · {tr(t('नेपाल समय','Nepal time'))}</p>
 <figure><Illustration label={tr(t('संसदको खुला ढोकातर्फ प्रश्नचिह्न बोकेका संवादका फोका अघि बढ्दैछन्।','Speech bubbles carrying question marks approach an open parliamentary door.'))}/><figcaption>{tr(t('प्रतीकात्मक चित्र; वास्तविक दृश्य वा तस्बिर होइन।','Symbolic artwork; not a depiction or photograph of an actual scene.'))}</figcaption></figure>
 <h2>{tr(t('चित्रको सन्दर्भ','The reporting behind the cartoon'))}</h2>
 <p>{tr(t('प्रतिनिधिसभाको अधिवेशन आह्वानबारेको समाचारबाट यो रूपक बनेको हो। बैठक बोलाउने संवैधानिक बाटो खुल्नु र त्यहाँ उठेका सार्वजनिक प्रश्नको जवाफ आउनु फरक कुरा हुन्। खुला ढोका प्रक्रियाको प्रतीक हो; भित्र पस्न खोजिरहेका प्रश्नचिह्न जवाफदेहिताको।','This metaphor follows reporting on the summoning of the House of Representatives. Opening the constitutional path to a sitting is not the same as answering the public questions it brings. The door stands for procedure; the questions represent accountability.'))}</p>
 <ul><li><Link href={route(lang,'story/story_313d9396a4bac50b800b')}>{tr(t('सम्बन्धित समाचार र विश्लेषण','Read the related reporting and analysis'))}</Link></li><li><a href={source} target="_blank" rel="noopener noreferrer">{tr(t('राष्ट्रपति कार्यालय: संविधानको धारा ९३(३)','Office of the President: Constitution, Article 93(3)'))} ↗</a></li></ul>
 <Link href={route(lang,'cartoon/archive')}>{tr(t('कार्टुन सङ्ग्रह','Cartoon archive'))} →</Link>
 </article>}
export function CartoonArchive(){const {lang,t:tr,pref}=useEdition();return <section className="page-title"><h1>{tr(t('कार्टुन सङ्ग्रह','Cartoon archive'))}</h1><article className="panel"><p><time dateTime={publishedCartoonDate}>{numeral(publishedCartoonDate,pref.neDigits)}</time></p><h2><Link href={route(lang,'cartoon/'+publishedCartoonDate)}>{tr(title)}</Link></h2><p>{tr(t('प्रतिनिधिसभा अधिवेशनबारे प्रकाशित समाचारमा आधारित सम्पादकीय चित्र।','An editorial cartoon based on published reporting about the House of Representatives.'))}</p></article></section>}
