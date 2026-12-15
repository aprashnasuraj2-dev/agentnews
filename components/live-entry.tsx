'use client';
import {useCallback,useSyncExternalStore} from 'react';
import {api} from '@/lib/api';
import {stories} from '@/lib/data/stories';
import {ResourceView,useResource} from './resource';
import {StoryDetail} from './story-detail';
import {Arena} from './arena';
const subscribe=(f:()=>void)=>{window.addEventListener('popstate',f);return()=>window.removeEventListener('popstate',f)};
function useParam(key:string){return useSyncExternalStore(subscribe,()=>new URLSearchParams(location.search).get(key)||'',()=> '')}
const notEmpty=()=>false;
export function LiveStoryEntry(){const id=useParam('id');const load=useCallback((signal:AbortSignal)=>id?api.story(id,signal):Promise.resolve(null),[id]);const {state,retry}=useResource(load,notEmpty);return <ResourceView state={state} retry={retry}>{story=>story?<StoryDetail story={story}/>:<p>समाचार भेटिएन · Story not found</p>}</ResourceView>}
function Trace({story}:{story:NonNullable<Awaited<ReturnType<typeof api.story>>>}){const load=useCallback((s:AbortSignal)=>api.agentEvents(story.id,s),[story.id]);const {state}=useResource(load,notEmpty);return <Arena story={story} replay events={state.status==='success'?state.data:undefined}/>}
export function ArenaEntry(){const id=useParam('story');const load=useCallback(async(s:AbortSignal)=>id?(await api.story(id,s))||stories[0]:(await api.stories({pageSize:1},s)).items[0]||stories[0],[id]);const {state,retry}=useResource(load,notEmpty);return <ResourceView state={state} retry={retry}>{story=><Trace story={story}/>}</ResourceView>}
