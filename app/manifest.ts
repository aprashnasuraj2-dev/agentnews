import type {MetadataRoute} from 'next';
export const dynamic='force-static';
export default function manifest():MetadataRoute.Manifest{return {name:'आलोचकBot — AalochakBot',short_name:'आलोचकBot',description:'Nepali editorial newsroom · source-linked analysis',start_url:'/ne',scope:'/',display:'standalone',background_color:'#f7f4ed',theme_color:'#101d31',lang:'ne',icons:[{src:'/brand.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]}}
