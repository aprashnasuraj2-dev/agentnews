import {BRAND_NAME} from '@/lib/brand.js';
import type {MetadataRoute} from 'next';

export const dynamic='force-static';
export default function manifest():MetadataRoute.Manifest{
 return {
  name:BRAND_NAME,short_name:BRAND_NAME,
  description:'नेपाली समाचार, स्रोतसहितको विश्लेषण र मौलिक साहित्य।',
  id:'/ne',start_url:'/ne/',scope:'/',display:'standalone',
  background_color:'#f7f4ed',theme_color:'#101d31',lang:'ne',dir:'ltr',categories:['news','education'],
  icons:[
   {src:'/icons/app-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
   {src:'/icons/app-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
   {src:'/icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
   {src:'/nepaliaiagent.svg',sizes:'any',type:'image/svg+xml',purpose:'any'},
  ],
  shortcuts:[
   {name:'समाचार',url:'/ne/'},
   {name:'सुरक्षित समाचार',url:'/ne/saved/'},
   {name:'एजेन्ट एरिना',url:'/ne/arena/'},
  ],
 };
}
