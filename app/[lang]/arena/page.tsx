import {Arena} from '@/components/arena';
import {NepalArtwork} from '@/components/nepal-artwork';
import {stories} from '@/lib/data/stories';
export default async function ArenaPage({searchParams}:{searchParams:Promise<{story?:string}>}){const {story}=await searchParams;const selected=stories.find(s=>s.id===story)??stories[0];return <div className="page-title"><h1>आलोचक · Agent Arena</h1><NepalArtwork kind="kavi-newsroom"/><Arena story={selected} replay={Boolean(story)}/></div>}
