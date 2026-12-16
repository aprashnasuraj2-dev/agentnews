import type {Metadata} from 'next';
import {InstallGuide} from '@/components/install-app';

export async function generateMetadata({params}:{params:Promise<{lang:string}>}):Promise<Metadata>{
 const {lang}=await params;
 return {title:lang==='ne'?'एप स्थापना':'Install the app',description:lang==='ne'?'NepaliAiAgent लाई गृह स्क्रिनमा थप्ने तरिका।':'Add NepaliAiAgent to your Home Screen or desktop.'};
}
export default function Page(){return <InstallGuide/>}
