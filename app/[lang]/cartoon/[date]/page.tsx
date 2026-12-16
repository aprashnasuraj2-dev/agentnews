import {notFound} from 'next/navigation';
import {CartoonDetail} from '@/components/cartoon';
export function generateStaticParams(){return [{date:'2026-12-16'}]}
export default async function ArchiveDate({params}:{params:Promise<{date:string}>}){const {date}=await params;if(date!=='2026-12-16')notFound();return <CartoonDetail/>}
