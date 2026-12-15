'use client';
import dynamic from 'next/dynamic';
import type {Story,AgentEvent} from '@/lib/types';
const Player=dynamic(()=>import('./player').then(m=>m.ArenaPlayer),{ssr:false,loading:()=> <div className="resource-state" role="status"><p>समाचारकक्ष लोड हुँदैछ · Loading newsroom</p><div className="skeleton-line"/></div>});
export function Arena({story,replay,mini,events}:{story:Story;replay?:boolean;mini?:boolean;events?:AgentEvent[]}){return <Player story={story} replay={replay} mini={mini} events={events}/>}
