import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {categories,type Category} from '@/lib/types';
import {labels,locale} from '@/lib/i18n';
import {Browse} from '@/components/browse';

type Params=Promise<{lang:string;slug:string}>;

export function generateStaticParams(){return categories.map(slug=>({slug}));}
export async function generateMetadata({params}:{params:Params}):Promise<Metadata>{
 const {lang,slug}=await params;
 const category=slug as Category;
 if(!categories.includes(category))return {};
 const l=locale(lang),title=labels[category][l];
 return {title,description:l==='ne'?title+'का प्रकाशित समाचार र सम्पादकीय विश्लेषण।':'Published reporting and editorial analysis: '+title+'.',alternates:{canonical:'/'+l+'/category/'+slug+'/',languages:{ne:'/ne/category/'+slug+'/',en:'/en/category/'+slug+'/'}}};
}
export default async function CategoryPage({params}:{params:Params}){
 const {slug}=await params;
 if(!categories.includes(slug as Category))notFound();
 return <Browse category={slug as Category}/>;
}
