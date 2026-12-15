'use client';
import dynamic from 'next/dynamic';
import type {Story} from '@/lib/types';
const Player=dynamic(()=>import('./player').then(m=>m.ArenaPlayer),{ssr:false,loading:()=> <div className="resource-state" role="status"><p>समाचारकक्ष लोड हुँदैछ · Loading newsroom</p><div className="skeleton-line"/></div>});
export function Arena({story,replay,mini}:{story:Story;replay?:boolean;mini?:boolean}){return <Player story={story} replay={replay} mini={mini}/>}
