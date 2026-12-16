import Link from 'next/link';
import {BRAND_NAME} from '@/lib/brand.js';
import type {Metadata} from 'next';
import {ArenaEntry} from '@/components/live-entry';
import {NepalArtwork} from '@/components/nepal-artwork';
import {PUBLIC_ORIGIN} from '@/lib/social-preview.js';
export async function generateMetadata({params}:{params:Promise<{lang:string}>}):Promise<Metadata>{const {lang}=await params;const ne=lang==='ne',title=ne?'ए आई एजेन्ट समाचारकक्ष':'AI Agent Newsroom',description=ne?'सङ्कलकदेखि सम्पादकसम्म — नेपाली समाचार, आलोचनात्मक विश्लेषण र बहस तयार हुने प्रक्रिया हेर्नुहोस्।':'Explore how editorial AI agents collect, analyze, challenge and prepare Nepali news.';const url=PUBLIC_ORIGIN+'/'+(ne?'ne':'en')+'/arena/';return {title,description,alternates:{canonical:url,languages:{ne:PUBLIC_ORIGIN+'/ne/arena/',en:PUBLIC_ORIGIN+'/en/arena/'}},openGraph:{title,description,url,type:'website',siteName:BRAND_NAME,images:[{url:'/og/newsroom.png',width:1200,height:630,alt:BRAND_NAME+' Newsroom'}]},twitter:{card:'summary_large_image',title,description,images:['/og/newsroom.png']}}}
export default async function ArenaPage({params}:{params:Promise<{lang:string}>}){const {lang}=await params;return <div className="page-title"><h1>{lang==='ne'?'ए आई एजेन्ट समाचारकक्ष':'AI Agent Newsroom'}</h1><p><Link className="primary" href={'/'+lang+'/debate-court'}>{lang==='ne'?'आलोचक अदालत':'Debate Court'}</Link></p><ArenaEntry/><NepalArtwork kind="kavi-newsroom"/></div>}
