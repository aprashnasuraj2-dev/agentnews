import {notFound} from 'next/navigation';
import {Literature} from '@/components/literature';
import {poems} from '@/lib/literature';
export default async function LiteraturePage({params}:{params:Promise<{lang:string;slug?:string[]}>}){
  const {slug=[]}=await params;
  if(slug.length>1)notFound();
  const section=slug[0]??'today';
  if(!['today','archive','collection'].includes(section)&&!poems.some(p=>p.id===section))notFound();
  return <Literature section={section}/>;
}
