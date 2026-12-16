'use client';
import {useSearchParams} from 'next/navigation';
import {useCallback,useSyncExternalStore} from 'react';
import {normalizeStoryId} from '@/lib/social-preview.js';
import {api} from '@/lib/api';
import {ResourceView,useResource} from './resource';
import {StoryDetail} from './story-detail';
import {ArenaExperience} from './arena-experience';
const subscribe=(f:()=>void)=>{window.addEventListener('popstate',f);return()=>window.removeEventListener('popstate',f)};
function useParam(key:string){return useSyncExternalStore(subscribe,()=>new URLSearchParams(location.search).get(key)||'',()=> '')}
const notEmpty=()=>false;
export function LiveStoryEntry(){const id=normalizeStoryId(useSearchParams().get('id')||'');return <LiveStoryResource key={id} id={id}/>}
function LiveStoryResource({id}:{id:string}){const load=useCallback((signal:AbortSignal)=>id?api.story(id,signal):Promise.resolve(null),[id]);const {state,retry}=useResource(load,notEmpty);return <ResourceView state={state} retry={retry}>{story=>story?<StoryDetail story={story}/>:<p>समाचार भेटिएन · Story not found</p>}</ResourceView>}
export function ArenaEntry(){const storyId=useParam('story');return <ArenaExperience key={storyId} storyId={normalizeStoryId(storyId)||undefined}/>}

