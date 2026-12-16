import {outlets} from '@/lib/data/outlets';
import {Outlets} from '@/components/outlets';
// Old bookmarks now open the published source directory, never a simulated profile.
export function generateStaticParams(){return outlets.map(o=>({slug:o.id}))}
export default function OutletPage(){return <Outlets/>}
