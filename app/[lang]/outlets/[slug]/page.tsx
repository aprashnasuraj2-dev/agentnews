import {notFound} from 'next/navigation';
import {outlets} from '@/lib/data/outlets';
import {Outlets} from '@/components/outlets';
export function generateStaticParams(){return outlets.map(o=>({slug:o.id}))}
export default async function OutletPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const outlet=outlets.find(o=>o.id===slug);if(!outlet)notFound();return <Outlets outlet={outlet}/>}
