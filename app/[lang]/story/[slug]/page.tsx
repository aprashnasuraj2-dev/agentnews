import {notFound} from 'next/navigation';
import {stories} from '@/lib/data/stories';
import {StoryDetail} from '@/components/story-detail';
export function generateStaticParams(){return stories.map(s=>({slug:s.id}))}
export default async function StoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const story=stories.find(s=>s.id===slug);if(!story)notFound();return <StoryDetail story={story}/>}
