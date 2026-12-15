import {notFound} from 'next/navigation';
import {cartoons} from '@/lib/data/cartoons';
import {CartoonDetail} from '@/components/cartoon';
export function generateStaticParams(){return cartoons.map(c=>({date:c.date}))}
export default async function ArchiveDate({params}:{params:Promise<{date:string}>}){const {date}=await params;const cartoon=cartoons.find(c=>c.date===date);if(!cartoon)notFound();return <CartoonDetail cartoon={cartoon}/>}
