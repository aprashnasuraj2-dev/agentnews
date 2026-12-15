import {notFound} from 'next/navigation';
import {LiveStoryEntry} from '@/components/live-entry';
export function generateStaticParams(){return [{slug:'read'}]}
export const metadata={robots:{index:false,follow:true}};
export default async function StoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(slug!=='read')notFound();return <LiveStoryEntry/>}
