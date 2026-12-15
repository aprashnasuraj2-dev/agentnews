'use client';
import Image from 'next/image';
import {useEdition} from './preferences';
import {text} from '@/lib/types';
import manifest from '@/public/artwork/manifest.json';

type Artwork = keyof typeof manifest;
const descriptions = {
  'nepal-edition':text('हिमाली क्षितिज, उपत्यकाका परम्परागत छाना र साँझको उज्यालोको काल्पनिक चित्र।','Illustration of a Himalayan horizon, traditional valley rooftops and evening light.'),
  'literature-desk':text('नेपाली कागजको खुला पुस्तक, पित्तलको बत्ती र हिमाली आकृतिसहितको साहित्यिक कार्यकक्षको चित्र।','Illustrated literary desk with an open handmade-paper book, brass lamp and Himalayan motifs.'),
  'kavi-newsroom':text('नेपाली शैलीको काल्पनिक एआई समाचारकक्ष र कविता सिर्जना गर्ने कवि एजेन्टको चित्र।','Conceptual illustration of a Nepali-inspired AI newsroom and Kavi Agent.')
} as const;
export function NepalArtwork({kind,priority=false}:{kind:Artwork;priority?:boolean}){
  const {t}=useEdition();
  const asset=manifest[kind];
  const height=kind==='nepal-edition'?'clamp(130px,16vw,225px)':kind==='kavi-newsroom'?'clamp(160px,24vw,310px)':'clamp(160px,23vw,300px)';
  return <figure style={{margin:'0 0 20px',minWidth:0}}>
    <div style={{position:'relative',height,overflow:'hidden',background:'var(--navy)',border:'1px solid var(--line)',borderRadius:4}}>
      <Image src={asset.src} width={asset.width} height={asset.height} alt={t(descriptions[kind])} priority={priority} unoptimized sizes={kind==='nepal-edition'?'100vw':'(max-width: 768px) 100vw, 850px'} style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:kind==='literature-desk'?'50% 58%':'50% 58%'}}/>
    </div>
    <figcaption className="muted" style={{fontSize:'.75rem',lineHeight:1.7,marginTop:5,textAlign:'right'}}>{t(text('एआईद्वारा निर्मित सांकेतिक चित्र · वास्तविक समाचार तस्बिर होइन','AI-generated conceptual illustration · not news photography'))}</figcaption>
  </figure>
}
