import {notFound} from 'next/navigation';
import {stories} from '@/lib/data/stories';
import {LiveStoryEntry} from '@/components/live-entry';
import {StoryDetail} from '@/components/story-detail';
export function generateStaticParams(){return [{slug:'read'},...stories.map(s=>({slug:s.id}))]}
export default async function StoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(slug==='read')return <LiveStoryEntry/>;const story=stories.find(s=>s.id===slug);if(!story)notFound();return <StoryDetail story={story}/>}
