import Link from 'next/link';
import {Arena} from '@/components/arena';
import {NepalArtwork} from '@/components/nepal-artwork';
import {stories} from '@/lib/data/stories';
export default async function ArenaPage({params,searchParams}:{params:Promise<{lang:string}>;searchParams:Promise<{story?:string}>}){const {lang}=await params;const {story}=await searchParams;const selected=stories.find(s=>s.id===story)??stories[0];return <div className="page-title"><h1>आलोचक · Agent Arena</h1><p><Link className="primary" href={'/'+lang+'/debate-court'}>{lang==='ne'?'आलोचक अदालत · पाठक निर्णायक':'Debate Court · reader jury'}</Link></p><NepalArtwork kind="kavi-newsroom"/><Arena story={selected} replay={Boolean(story)}/></div>}
