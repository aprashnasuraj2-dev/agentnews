'use client';
import {createContext,useContext,useEffect,useSyncExternalStore,useMemo,type ReactNode} from 'react';
import {localizeText,type Language,type Text} from '@/lib/types';
type Pref={theme:'light'|'dark';neDigits:boolean;saved:string[];followed:string[];history:string[]};
const initial:Pref={theme:'light',neDigits:true,saved:[],followed:[],history:[]};
let cached=initial,hydrated=false;
const listeners=new Set<()=>void>();
function read():Pref{if(!hydrated&&typeof window!=='undefined'){hydrated=true;try{const p=JSON.parse(localStorage.getItem('aalochak-preferences-v1')??'null') as Partial<Pref>|null;if(p){const list=(x:unknown)=>Array.isArray(x)?x.filter((v):v is string=>typeof v==='string').slice(0,250):[];cached={theme:p.theme==='dark'?'dark':'light',neDigits:p.neDigits!==false,saved:list(p.saved),followed:list(p.followed),history:list(p.history)}}}catch{}}return cached}
function subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn)}}
function update(patch:Partial<Pref>){cached={...read(),...patch};try{localStorage.setItem('aalochak-preferences-v1',JSON.stringify(cached))}catch{}for(const fn of listeners)fn()}
type ContextValue={lang:Language;t:(s:Text)=>string;pref:Pref;update:typeof update;toggleSave:(id:string)=>void;toggleFollow:(id:string)=>void;record:(id:string)=>void};
const Context=createContext<ContextValue|null>(null);
export function PreferencesProvider({lang,children}:{lang:Language;children:ReactNode}){const pref=useSyncExternalStore(subscribe,read,()=>initial);useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dataset.theme=pref.theme},[lang,pref.theme]);const value=useMemo(()=>({lang,t:(s:Text)=>localizeText(s,lang),pref,update,toggleSave:(id:string)=>{const p=read();update({saved:p.saved.includes(id)?p.saved.filter(x=>x!==id):[id,...p.saved].slice(0,250)})},toggleFollow:(id:string)=>{const p=read();update({followed:p.followed.includes(id)?p.followed.filter(x=>x!==id):[id,...p.followed].slice(0,250)})},record:(id:string)=>{const p=read();if(p.history[0]!==id)update({history:[id,...p.history.filter(x=>x!==id)].slice(0,100)})}}),[lang,pref]);return <Context.Provider value={value}>{children}</Context.Provider>}
export function useEdition(){const v=useContext(Context);if(!v)throw new Error('Edition provider required');return v}
