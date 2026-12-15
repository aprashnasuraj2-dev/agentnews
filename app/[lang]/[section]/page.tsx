import {notFound} from 'next/navigation';
import {ExtraPage,type Section} from '@/components/extra-pages';
const names=['fact-check','corrections','methodology','saved','history','my-feed','briefing','digest','week-in-review','about','privacy','contact','offline'] as const;
export function generateStaticParams(){return names.map(section=>({section}))}
export default async function SectionPage({params}:{params:Promise<{section:string}>}){const {section}=await params;if(!names.includes(section as Section))notFound();return <ExtraPage section={section as Section}/>}
