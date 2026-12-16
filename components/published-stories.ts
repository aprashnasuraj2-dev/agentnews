'use client';
import {useCallback} from 'react';
import {api} from '@/lib/api';
import {useResource} from './resource';
const notEmpty=()=>false;
export function usePublishedStories(){
 const load=useCallback(async(signal:AbortSignal)=>(await api.stories({pageSize:120},signal)).items,[]);
 return useResource(load,notEmpty);
}
