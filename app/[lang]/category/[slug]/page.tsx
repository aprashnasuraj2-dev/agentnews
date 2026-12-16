import {notFound} from 'next/navigation';
import {categories,type Category} from '@/lib/types';
import {Browse} from '@/components/browse';
export function generateStaticParams(){return categories.map(slug=>({slug}))}
export default async function CategoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!categories.includes(slug as Category))notFound();const category=slug as Category;return <Browse category={category}/>}
