import type {ReactNode} from 'react';
import {notFound} from 'next/navigation';
import {PreferencesProvider} from '@/components/preferences';
import {Masthead,Footer} from '@/components/layout';
import {Pwa} from '@/components/pwa';
export function generateStaticParams(){return [{lang:'ne'},{lang:'en'}]}
export default async function Edition({children,params}:{children:ReactNode;params:Promise<{lang:string}>}){const {lang}=await params;if(lang!=='ne'&&lang!=='en')notFound();return <PreferencesProvider lang={lang}><Masthead/><main id="main" className="shell">{children}</main><Pwa/><Footer/></PreferencesProvider>}
