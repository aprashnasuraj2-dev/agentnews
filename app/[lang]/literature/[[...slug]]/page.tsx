import {notFound} from 'next/navigation';
import {Literature} from '@/components/literature';
import {poems} from '@/lib/literature';
export function generateStaticParams(){return [{slug:[]},...['today','archive','collection','read','launch-poem',...poems.map(p=>p.id)].map(x=>({slug:[x]}))]}
export default async function LiteraturePage({params}:{params:Promise<{lang:string;slug?:string[]}>}){
  const {slug=[]}=await params;
  if(slug.length>1)notFound();
  const section=slug[0]??'today';
  if(!['today','archive','collection','read','launch-poem'].includes(section)&&!poems.some(p=>p.id===section))notFound();
  return <Literature section={section}/>;
}
