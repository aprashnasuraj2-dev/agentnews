import {BRAND_NAME} from '@/lib/brand.js';
import {PUBLIC_ORIGIN} from '@/lib/social-preview.js';
import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {inter,serif,neSans,neSerif} from './fonts';
import './globals.css';
export const metadata:Metadata={metadataBase:new URL(PUBLIC_ORIGIN),openGraph:{siteName:BRAND_NAME,title:BRAND_NAME,description:'Nepali-first source-linked editorial analysis.',images:[{url:'/og/national.png',width:1200,height:630}]},twitter:{card:'summary_large_image',images:['/og/national.png']},title:{default:BRAND_NAME,template:'%s | '+BRAND_NAME},description:'Nepali-first source-linked editorial analysis and original literature.',robots:{index:true,follow:true},icons:{icon:'/nepaliaiagent.svg'}};
export default function RootLayout({children}:{children:ReactNode}){return <html lang="ne" suppressHydrationWarning className={[inter.variable,serif.variable,neSans.variable,neSerif.variable].join(' ')}><body>{children}</body></html>}
