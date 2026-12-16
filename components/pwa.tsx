'use client';
import {useEffect,useState,useSyncExternalStore} from 'react';
import Link from 'next/link';
import {useEdition} from './preferences';
import {route} from '@/lib/i18n';
import {text} from '@/lib/types';
const subscribe=()=>()=>{};
const read=()=>{try{return localStorage.getItem('aalochak-privacy-notice')==='1'}catch{return false}};
export function Pwa(){const {lang,t}=useEdition();const seen=useSyncExternalStore(subscribe,read,()=>true);const [dismissed,setDismissed]=useState(false);useEffect(()=>{if(process.env.NODE_ENV==='production'&&'serviceWorker' in navigator){void navigator.serviceWorker.register('/sw.js').catch(()=>{})}},[]);if(seen||dismissed)return null;return <aside role="note" className="shell" style={{paddingBlock:12}}><div className="panel controls"><span style={{flex:'1 1 220px'}}>{t(text('NepaliAiAgent ले रोजाइ र सुरक्षित समाचार यही उपकरणमा राख्छ। विज्ञापन वा ट्र्याकिङ कुकी छैन।','NepaliAiAgent stores preferences and saved stories on this device. No advertising or tracking cookies.'))} <Link className="eyebrow" href={route(lang,'privacy')}>{t(text('गोपनीयता','Privacy'))}</Link></span><button className="outline" onClick={()=>{try{localStorage.setItem('aalochak-privacy-notice','1')}catch{}setDismissed(true)}}>{t(text('बुझेँ','Understood'))}</button></div></aside>}
