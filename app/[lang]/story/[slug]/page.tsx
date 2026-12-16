import {Suspense} from 'react';
import {notFound} from 'next/navigation';
import {LiveStoryEntry} from '@/components/live-entry';
export function generateStaticParams(){return [{slug:'read'}]}
export const metadata={robots:{index:false,follow:true}};
export default async function StoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(slug!=='read')notFound();return <Suspense fallback={<p role="status">समाचार खुल्दैछ…</p>}><LiveStoryEntry/></Suspense>}
