import {BRAND_NAME} from '@/lib/brand.js';
import type {MetadataRoute} from 'next';
export const dynamic='force-static';
export default function manifest():MetadataRoute.Manifest{return {name:BRAND_NAME,short_name:BRAND_NAME,description:'Nepali editorial newsroom · source-linked analysis',id:'/ne',start_url:'/ne',scope:'/',display:'standalone',background_color:'#f7f4ed',theme_color:'#101d31',lang:'ne',icons:[{src:'/nepaliaiagent.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]}}
