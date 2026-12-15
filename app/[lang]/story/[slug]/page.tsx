import {PUBLIC_ORIGIN,socialImagePath} from '@/lib/social-preview.js';
import {notFound} from 'next/navigation';
import {launchStories} from '@/lib/api';
import {stories} from '@/lib/data/stories';
import {LiveStoryEntry} from '@/components/live-entry';
import {StoryDetail} from '@/components/story-detail';
export function generateStaticParams(){return [{slug:'read'},...[...launchStories,...stories].map(s=>({slug:s.id}))]}
export async function generateMetadata({params}:{params:Promise<{slug:string;lang:string}>}){const {slug,lang}=await params;const item=launchStories.find(s=>s.id===slug);return item?{title:item.headline.ne,description:item.summary.ne,openGraph:{type:'article',title:item.headline.ne,description:item.summary.ne,url:PUBLIC_ORIGIN+'/'+lang+'/story/'+slug+'/',siteName:'आलोचकBot',images:[{url:PUBLIC_ORIGIN+socialImagePath(item),width:1200,height:630,alt:item.headline.ne}]},twitter:{card:'summary_large_image',title:item.headline.ne,description:item.summary.ne,images:[PUBLIC_ORIGIN+socialImagePath(item)]},robots:{index:true,follow:true}}:{robots:{index:slug==='read',follow:true}}}
export default async function StoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(slug==='read')return <LiveStoryEntry/>;const story=[...launchStories,...stories].find(s=>s.id===slug);if(!story)notFound();return <StoryDetail story={story}/>}
