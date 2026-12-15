import Link from 'next/link';
import {ArenaEntry} from '@/components/live-entry';
import {NepalArtwork} from '@/components/nepal-artwork';
export default async function ArenaPage({params}:{params:Promise<{lang:string}>}){const {lang}=await params;return <div className="page-title"><h1>आलोचक · Agent Arena</h1><p><Link className="primary" href={'/'+lang+'/debate-court'}>{lang==='ne'?'आलोचक अदालत · पाठक निर्णायक':'Debate Court · reader jury'}</Link></p><NepalArtwork kind="kavi-newsroom"/><ArenaEntry/></div>}
