import {notFound} from 'next/navigation';
import {Literature} from '@/components/literature';
export function generateStaticParams(){return [{slug:[]},...['today','archive','collection','read'].map(x=>({slug:[x]}))]}
export default async function LiteraturePage({params}:{params:Promise<{lang:string;slug?:string[]}>}){
  const {slug=[]}=await params;
  if(slug.length>1)notFound();
  const section=slug[0]??'today';
  if(!['today','archive','collection','read'].includes(section))notFound();
  return <Literature section={section}/>;
}
