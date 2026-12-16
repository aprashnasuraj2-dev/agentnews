import {AbstractArchive} from '@/components/abstract-articles';
import {PUBLIC_ORIGIN} from '@/lib/social-preview.js';
import type {Metadata} from 'next';

export async function generateMetadata({params}:{params:Promise<{lang:string}>}):Promise<Metadata>{
 const {lang}=await params;const ne=lang==='ne';
 return {title:ne?'Abstract Articles · विचार प्रयोग':'Abstract Articles',description:ne?'समाचार होइन: परिचित कुरालाई फरक कोणबाट जाँच्ने मौलिक नेपाली निबन्ध।':'Original Nepali thought experiments, not news reports.',alternates:{canonical:PUBLIC_ORIGIN+'/'+(ne?'ne':'en')+'/abstract/',languages:{ne:PUBLIC_ORIGIN+'/ne/abstract/',en:PUBLIC_ORIGIN+'/en/abstract/'}}};
}
export default function AbstractPage(){return <AbstractArchive/>}
